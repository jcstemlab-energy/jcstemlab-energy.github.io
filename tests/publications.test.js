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

const latest = home.match(/<section id="latest-publications"[^>]*>([\s\S]*?)<\/section>/)?.[1] || '';
const works = home.match(/<section id="landmark-publications"[^>]*>([\s\S]*?)<\/section>/)?.[1] || '';

test('latest publications retain up to 20 distinct team papers, with all directions represented', () => {
    assert.ok(latest.includes('>Latest Publications</h2>'));
    const links = doiLinks(latest);
    assert.ok(links.length > 4 && links.length <= 20, 'Expand the old four-paper selection, capped at 20');
    assert.equal(new Set(links).size, links.length);
    assert.deepEqual(links, library.filter(p => p.featured).sort((a, b) => a.featured - b.featured).map(p => p.doi));
    for (const area of groups) assert.ok(library.some(p => p.featured && p.area === area));
    assert.ok(latest.includes('href="pages/publications.html"'));
});

test('Landmark Publications follows the latest list and contains only the approved Dong papers', () => {
    assert.ok(works.includes('>Landmark Publications</h2>'));
    assert.ok(home.indexOf(works) > home.indexOf(latest));
    const groups = works.split('class="papers"').slice(1);
    const highImpact = ['10.1109/tsg.2017.2753802', '10.1109/tpwrs.2016.2631891',
        '10.1016/j.est.2021.103023', '10.1109/tpwrs.2013.2278852'];
    const interdisciplinary = ['10.1038/s41467-020-17623-5', '10.1016/j.xcrp.2026.103261'];
    assert.deepEqual(groups.map(doiLinks), [highImpact, interdisciplinary]);
    const ids = [...highImpact, ...interdisciplinary];
    assert.deepEqual(doiLinks(works), ids);
    assert.deepEqual(doiLinks(home).filter(doi => ids.includes(doi)), ids);
    const articles = Array.from(works.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/g), m => m[1]);
    assert.equal(articles.length, ids.length);
    assert.match(articles[0], /2019[\s\S]*IEEE Transactions on Smart Grid[\s\S]*Short-Term Residential Load Forecasting/);
    assert.match(articles[1], /2017[\s\S]*IEEE Transactions on Power Systems[\s\S]*The 2015 Ukraine Blackout/);
    assert.match(articles[4], /2020[\s\S]*Nature Communications/);
    assert.match(articles[5], /2026[\s\S]*Cell Reports Physical Science/);
    for (const article of articles) assert.match(article, /<details class="by">[\s\S]*(Zhao Yang|Z\.\s?Y\.) Dong/);
});

test('the homepage headings and archive return link agree in all three languages', () => {
    const { translate } = require('../js/i18n.js').createTranslator(require('../js/i18n-content.js'));
    const archive = read('pages/publications.html');
    assert.ok(archive.includes('href="../index.html#publications">Back to Latest Publications</a>'));
    for (const [lang, title, back] of [['zh-Hans', '最新论文', '返回最新论文'], ['zh-Hant', '最新論文', '返回最新論文']]) {
        assert.equal(translate('Latest Publications', lang), title);
        assert.equal(translate('Back to Latest Publications', lang), back);
        assert.equal(translate('Landmark Publications', lang), lang === 'zh-Hans' ? '标志性学术成果' : '標誌性學術成果');
        assert.equal(translate('Highly Cited Papers', lang), '高被引代表作');
        assert.equal(translate('Nature Portfolio & Cell Press', lang), 'Nature、Cell 系列子刊');
    }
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
