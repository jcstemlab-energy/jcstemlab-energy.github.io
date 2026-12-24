const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const home = read('index.html');
const studies = read('pages/research-details.html');
const library = require('../data/publications.json');
const groups = Object.values(require('../data/research.json')).map(area => area.slug);
const doiLinks = html => Array.from(html.matchAll(/href="https:\/\/doi.org\/([^"]+)"/gi), m => m[1].toLowerCase());

test('the homepage selects up to 20 distinct team papers, with all directions represented', () => {
    const links = doiLinks(home.split('id="publications"')[1].split('</section>')[0]);
    assert.ok(links.length > 4 && links.length <= 20, 'Expand the old four-paper selection, capped at 20');
    assert.equal(new Set(links).size, links.length);
    assert.deepEqual(links, library.filter(p => p.featured).sort((a, b) => a.featured - b.featured).map(p => p.doi));
    for (const area of groups) assert.ok(library.some(p => p.featured && p.area === area));
    assert.ok(home.includes('href="pages/publications.html"'));
});

test('the archive contains reviewed journal papers, not the original site template', () => {
    assert.doesNotMatch(read('pages/publications.html'), /yuguang-fang|Prof\. Fang/);
    assert.equal(new Set(library.map(p => p.doi)).size, library.length);
    for (const p of library) {
        assert.match(p.doi, /^10\.\d+\/\S+$/);
        assert.ok(p.title && p.authors && p.venue && groups.includes(p.area));
        assert.match(p.authors, /Zhao\s?Yang Dong|Z\.Y\. Dong/i);
    }
});

for (const area of groups) {
    test(area + ': cited studies precede recent papers, with translated text and matching team profiles', () => {
        const html = studies.split('<template data-category="' + area + '"')[1].split('</template>')[0];
        const selected = [...html.matchAll(/<details [^>]*data-selection="(.*?)"[^>]*>([\s\S]*?)<\/details>/g)];
        assert.deepEqual(selected.map(m => m[1]), ['cited', 'recent']);
        const rows = library.filter(p => p.area === area);
        assert.deepEqual(selected.flatMap(m => doiLinks(m[2])), rows.map(p => p.doi));
        const citing = html.slice(0, html.indexOf('id="papers"'));
        for (const [, group, body] of selected) {
            const papers = rows.filter(p => Boolean(p.citations) === (group === 'cited'));
            assert.ok(papers.length > 0);
            assert.deepEqual(doiLinks(body), papers.map(p => p.doi));
            assert.ok(body.includes('<small>' + papers.length + '</small>'));
            assert.match(body, /<summary><span data-cn="[^"]+" data-hk="[^"]+">/);
            if (group === 'cited') {
                assert.ok(papers.every((p, i) => p.citations >= 100 && (!i || p.citations <= papers[i-1].citations)));
            }
            const entries = body.split('class="paper"').slice(1);
            assert.equal(entries.length, papers.length);
            assert.ok(entries.some(entry => citing.includes('href="#' + entry.match(/id="([^"]+)"/)[1] + '"')));
            for (const [i, entry] of entries.entries()) {
                const names = new Set([...entry.matchAll(/data-profile="([^"]+)"/g)].map(m => m[1]));
                assert.ok(names.has('faculty-zydong') && names.size >= 2, papers[i].title);
                assert.ok(entry.includes(papers[i].title.replaceAll('&', '&amp;')));
            }
        }
        const all = doiLinks(html.slice(html.indexOf('id="papers"')));
        assert.equal(new Set(all).size, all.length, 'Do not repeat existing entries in the same bibliography');
    });
}

test('publication archive uses a single renderer and each paper has a DOI link', () => {
    const archive = read('pages/publications.html');
    assert.ok(archive.includes('id="publications-by-year"'));
    assert.doesNotMatch(archive, /function renderPublications\(/);
    assert.match(read('script.js'), /https:\/\/doi\.org\/['"] \+ pub\.doi/);
    const { createTranslator } = require('../js/i18n.js');
    const { translate } = createTranslator(require('../js/i18n-content.js'));
    for (const label of ['All publications', 'More publications', 'Published online']) {
        for (const lang of ['zh-Hans', 'zh-Hant']) assert.match(translate(label, lang), /\p{Script=Han}/u);
    }
});
