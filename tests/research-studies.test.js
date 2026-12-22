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
        assert.equal((body.match(/<figure>/g) || []).length, 4);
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
        const dois = new Set([...body.matchAll(/href="https:\/\/doi\.org\/(10\.[^"]+)"/g)].map(m => m[1]));
        assert.equal(dois.size, ids.size, 'One unique DOI per paper');
        for (const row of body.split('class="paper"').slice(1)) {
            assert.match(row.split('</div></div>')[0], /<strong><a data-profile="/);
        }
        for (const [, id] of body.matchAll(/data-profile="([^"]+)"/g)) {
            assert.ok(members.has(id), id);
        }
    });
}
