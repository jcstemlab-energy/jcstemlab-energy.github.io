const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'pages/research-details.html'), 'utf8');
const areas = require('../data/research.json');
const members = new Set(require('../data/team-members.json').categories
    .flatMap(c => c.subcategories.flatMap(g => g.members.map(m => m.id))));
const templates = new Map(Array.from(html.matchAll(/<template data-category="([^"]+)" data-name="([^"]+)">([\s\S]*?)<\/template>/g),
    ([, slug, name, body]) => [slug, { name, body }]));

for (const [name, { slug }] of Object.entries(areas)) {
    test(slug + ': all four illustrated topics and their papers ship with the page', () => {
        const page = templates.get(slug);
        assert.ok(page, 'Missing study for ' + slug);
        assert.equal(page.name, name, 'Support links using the original category name');
        const { body } = page;
        assert.equal((body.match(/<h1\b/g) || []).length, 1);
        assert.equal((body.match(/class="story"/g) || []).length, 4);
        const spread = body.match(/<section class="spread[^]*?<\/section>/)[0];
        assert.equal((spread.match(/class="plate"/g) || []).length, 2);
        assert.equal((spread.match(/<figcaption>/g) || []).length, 2);
        assert.ok(spread.includes('https://doi.org/10.'));
        assert.ok(spread.includes('creativecommons.org/licenses/'));
        assert.equal((body.replace(spread, '').match(/<figure>/g) || []).length, 4);
        assert.equal((body.match(/<details class="category"/g) || []).length, 4);
        for (const [, img] of body.matchAll(/(?:data-)?src="([^"]+)"/g)) {
            assert.ok(fs.existsSync(path.join(root, 'pages', img)), img);
        }
        const sources = [...body.matchAll(/<img [^>]*>/g)];
        assert.ok(sources.length >= 5);
        for (const [img] of sources.slice(1)) {
            assert.match(img, /alt="[^"]+"/);
            assert.match(img, /data-cn="[^"]+"/);
            assert.match(img, /data-hk="[^"]+"/);
        }
        const ids = new Set([...body.matchAll(/class="paper" id="([\w-]+)"/g)].map(m => m[1]));
        const refs = [...body.matchAll(/class="cite" href="#([\w-]+)"/g)].map(m => m[1]);
        assert.ok(refs.length >= 8 && ids.size >= 8);
        for (const id of refs) assert.ok(ids.has(id), id);
        const bibliography = body.slice(body.indexOf('class="paper"'));
        const dois = new Set([...bibliography.matchAll(/href="https:\/\/doi\.org\/(10\.[^"]+)"/g)].map(m => m[1]));
        assert.equal(dois.size, ids.size, 'One unique DOI per paper');
        for (const row of body.split('class="paper"').slice(1)) {
            assert.match(row.split('</div></div>')[0], /<strong><a data-profile="/);
        }
        for (const [, id] of body.matchAll(/data-profile="([^"]+)"/g)) {
            assert.ok(members.has(id), id);
        }
    });
}

test('Research detail typography follows the home page in all three languages', () => {
    const shared = fs.readFileSync(path.join(root, 'js/i18n.css'), 'utf8');
    const css = fs.readFileSync(path.join(root, 'research-studies.css'), 'utf8');
    assert.ok(html.includes('assets/brand.css'));
    assert.ok(html.includes('js/i18n.css'));
    assert.ok(shared.includes('--sans: "Source Sans 3", "Segoe UI", Arial, sans-serif'));
    assert.ok(shared.includes(':lang(zh-Hans) { --sans: "Source Sans 3", "PingFang SC", "Microsoft YaHei"'));
    assert.ok(shared.includes(':lang(zh-Hant) { --sans: "Source Sans 3", "PingFang TC", "Microsoft JhengHei"'));
    assert.match(css, /body\s*\{[^}]*font:[^;]*var\(--sans\)/);
    assert.match(css, /--serif:\s*"Source Serif 4"/);
});

for (const [slug, {body}] of templates) {
    test(slug + ': complete figures with linked paper credit and translated descriptions', () => {
        const topics = body.slice(body.indexOf('<article class="wrap">'));
        for (const [, figure] of topics.matchAll(/<figure>([\s\S]+?)<\/figure>/g)) {
            const src = figure.match(/<img [^>]*src="([^"]+)"/)?.[1];
            assert.ok(src && !src.endsWith('.svg'), src);
            assert.ok(figure.includes('data-src="' + src + '"'));
            const caption = figure.match(/<figcaption>([\s\S]+?)<\/figcaption>/)?.[1];
            assert.ok(caption?.includes('https://doi.org/10.'));
            assert.ok(/href="https:\/\/doi\.org\/[^"]+" title="[^"]+"/.test(caption), 'Missing full paper credit');
            assert.ok(/href="https:\/\/[^"]+(?:\.pdf#page=\d+|\.html)"[^>]*>Fig\. \d+<\/a>/.test(caption), 'Missing figure source');
            assert.ok(caption.includes('data-cn=') && caption.includes('data-hk='));
            assert.ok(caption.includes('creativecommons.org/licenses/'));
        }
    });
}
