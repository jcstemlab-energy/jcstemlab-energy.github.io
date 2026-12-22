const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const read = file => fs.readFileSync(require('node:path').join(__dirname, '..', file), 'utf8');
const home = read('index.html');
const team = read('pages/team.html');

test('team and campus introduction come before news in the page and both menus', () => {
    const sequence = ['research','team','about','latest-news','publications','join-us','contact'];
    const ids = [...home.matchAll(/<(?:section|footer)\b[^>]*\bid="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(ids.filter(id => sequence.includes(id)), sequence);
    assert.equal((home.match(/<section\b/g) || []).length, (home.match(/<\/section>/g) || []).length);
    assert.ok(home.includes('class="campus-header"'));
    assert.ok(home.includes('href="pages/team.html"'));
    for (const page of [home, team]) {
        for (const block of [/<nav[^>]*>([\s\S]*?)<\/nav>/, /<div[^>]*id="menu"[^>]*>([\s\S]*?)<\/div>/]) {
            const links = page.match(block)?.[1] || '';
            assert.deepEqual([...links.matchAll(/href="[^"]*#([\w-]+)"/g)].map(m=>m[1]),sequence);
        }
    }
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
