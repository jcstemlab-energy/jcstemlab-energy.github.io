const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const read = file => fs.readFileSync(require('node:path').join(__dirname, '..', file), 'utf8');
const home = read('index.html');
const team = read('pages/team.html');

test('project and industry partner have their own sections, without extra top-level links', () => {
    const ids = [...home.matchAll(/<(?:section|footer)\b[^>]*\bid="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(ids.slice(ids.indexOf('research'), ids.indexOf('team')+1), ['research', 'project', 'team']);
    assert.deepEqual(ids.slice(ids.indexOf('join-us')), ['join-us', 'industry-partner', 'contact']);
});

test('About precedes Research and Team in the page and both navigation menus', () => {
    const sequence = ['about','research','team','latest-news','publications','join-us','contact'];
    const ids = [...home.matchAll(/<(?:section|footer)\b[^>]*\bid="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(ids.filter(id => sequence.includes(id)), sequence);
    assert.equal((home.match(/<section\b/g) || []).length, (home.match(/<\/section>/g) || []).length);
    assert.ok(home.includes('class="slide-tools"'));
    assert.ok(home.includes('href="pages/team.html"'));
    for (const page of [home, team, read('pages/all-news.html')]) {
        assert.ok(page.includes('mobile-toggle'));
        for (const block of [/<nav[^>]*>([\s\S]*?)<\/nav>/, /<div[^>]*id="menu"[^>]*>([\s\S]*?)<\/div>/]) {
            const links = page.match(block)?.[1] || '';
            assert.deepEqual([...links.matchAll(/href="[^"]*#([\w-]+)"/g)].map(m=>m[1]),sequence);
        }
    }
    const studyNav = read('pages/research-details.html').match(/<nav id="global"[^>]*>([\s\S]*?)<\/nav>/)[1];
    assert.deepEqual([...studyNav.matchAll(/data-site="([^"]+)"/g)].map(m => m[1]), sequence);
    for (const file of ['pages/publications.html', 'data/people/profile.html']) {
        const nav = read(file).match(/<ul class="nav-links">([\s\S]*?)<\/ul>/)[1];
        assert.deepEqual([...nav.matchAll(/index\.html#([\w-]+)"/g)].map(m => m[1]), sequence, file);
        assert.ok(read(file).includes('class="mobile-toggle"'), file);
    }
});

test('ordinary links do not force new tabs in the markup or dynamically loaded content', () => {
    const files = [
        'index.html', 'pages/team.html', 'pages/research-details.html', 'pages/publications.html',
        'pages/all-news.html', 'data/people/profile.html', 'data/profile-info.json',
        'js/team-loader.js', 'js/profile-loader.js', 'js/research.js', 'js/home-news.js', 'script.js'
    ];
    const forcedTabs = files.filter(file => /['"]_blank['"]|window\.open\s*\(/i.test(read(file)));
    assert.deepEqual(forcedTabs, []);
});

test('home, directory and details use the same local typefaces and brand controls', () => {
    const detail = read('pages/research-details.html');
    for (const page of [home, team, detail, read('data/people/profile.html'), read('pages/all-news.html')]) {
        assert.ok(page.includes('assets/brand.css'));
        assert.ok(page.includes('js/i18n.css'));
    }
    assert.ok(detail.includes('class="language-switch"'));
    assert.match(read('js/i18n.js'), /switcher\.className = 'language-switch'/);
    const theme = read('assets/brand.css');
    assert.match(theme, /\.to-team[^{]*\{[^}]*background:\s*var\(--lab\)/);
    for (const font of ['sourceserif4','sourcesans3']) {
        assert.ok(theme.includes('fonts/' + font + '.woff2'));
        assert.ok(read('assets/fonts/' + font + '.woff2').startsWith('wOF2'));
    }
    assert.match(read('research-studies.css'), /--accent:\s*var\(--primary\)/);
});

test('the team directory has a single fixed return control, not a link per group', () => {
    assert.equal((team.match(/aria-label="Back to top"/g) || []).length,1);
    assert.match(read('assets/home/site.css'), /\.back-to-top\s*\{[^}]*position:\s*fixed/);
});

test('vertical portraits preserve the full frame against white', () => {
    const people = require('../data/team-members.json').categories.flatMap(c => c.subcategories.flatMap(g=>g.members));
    for (const id of ['phd26-zhangtao','phd26-duanzehao']) {
        const member = people.find(m=>m.id === id);
        assert.ok(member && !member.avatarPending);
        assert.ok(fs.existsSync(require('node:path').join(__dirname, '..', member.avatar)));
    }
    assert.ok(team.includes('class="directory"'));
    assert.match(read('assets/home/site.css'), /\.photo img\s*\{[^}]*object-fit:\s*contain/);
    assert.match(read('assets/home/site.css'), /\.photo img\s*\{[^}]*background:\s*#fff/);
});
