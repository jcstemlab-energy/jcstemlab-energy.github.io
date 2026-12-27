const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const loader = fs.readFileSync(path.resolve(__dirname, '../js/profile-loader.js'), 'utf8');
const renderSocialLinks = vm.runInNewContext(loader.slice(loader.indexOf('function getMemberIdFromUrl')) + '\nrenderSocialLinks');
const roster = require('../data/team-members.json');

test('profile education shows degrees without institutions or years and distinguishes ongoing study', () => {
    const renderEducation = vm.runInNewContext(loader.slice(loader.indexOf('function getMemberIdFromUrl')) + '\nrenderEducation');
    for (const group of roster.categories.flatMap(c => c.subcategories)) {
        for (const member of group.members) {
            if (!member.education?.length) continue;
            const html = renderEducation(member.education);
            for (const {degree, institution, year} of member.education) {
                assert.ok(html.includes(degree), member.id);
                assert.ok(!html.includes(institution), member.id + ': school visible');
                assert.ok(!html.includes(year), member.id + ': year visible');
            }
            const ongoing = group.name === 'Current PhD Students'
                ? member.education.filter(e => e.degree.startsWith('PhD')).length : 0;
            assert.equal((html.match(/in progress/g) || []).length, ongoing, member.id);
        }
    }
});

test('the team directory loads and labels the icons used by member profiles', () => {
    const team = fs.readFileSync(path.resolve(__dirname, '../pages/team.html'), 'utf8');
    const directory = fs.readFileSync(path.resolve(__dirname, '../js/team-loader.js'), 'utf8');
    assert.ok(team.includes('font-awesome/'), 'the directory must load the contact icon font');
    assert.match(directory, /node\('i', item\.icon/);
    assert.match(directory, /setAttribute\('aria-label', contact\.title\)/);
    for (const group of roster.categories.flatMap(c => c.subcategories)) {
        for (const member of group.members) {
            for (const item of member.socialLinks || []) {
                assert.ok(item.icon && item.title, member.id);
            }
        }
    }
});

test('profile links can display the contact value as clickable text', () => {
    const html = renderSocialLinks([
        { url: 'mailto:example@cityu.edu.hk', title: 'Email', icon: 'fas fa-envelope', label: 'example@cityu.edu.hk' },
        { url: 'tel:+85234427718', title: 'Tel:', icon: 'fas fa-phone', label: '3442 7718' }
    ]);
    assert.match(html, /href="mailto:example@cityu\.edu\.hk"[^>]*>[^<]*<i[^>]*><\/i>\s*<span>example@cityu\.edu\.hk<\/span>/);
    assert.match(html, /href="tel:\+85234427718"[^>]*>[^<]*<i[^>]*><\/i>\s*<span>3442 7718<\/span>/);
});

test('unlabelled profiles retain compact icon links', () => {
    const html = renderSocialLinks([{ url: 'mailto:example@cityu.edu.hk', title: 'Email', icon: 'fas fa-envelope' }]);
    assert.match(html, /href="mailto:example@cityu\.edu\.hk"/);
    assert.doesNotMatch(html, /<span>/);
});

test('Shelley Liu has the supplied work contacts and portrait', () => {
    const members = roster.categories.flatMap(group => group.subcategories.flatMap(section => section.members));
    const member = members.find(entry => entry.id === 'lab-manager-shelley-liu');
    assert.equal(member.avatarPending, undefined);
    assert.equal(member.avatar, 'data/people/shelleyliu-pole-removed.jpg');
    assert.ok(fs.existsSync(path.resolve(__dirname, '..', member.avatar)));
    assert.deepEqual(member.socialLinks.map(({url, label}) => [url, label]), [
        ['mailto:shelley.liu@cityu.edu.hk', 'shelley.liu@cityu.edu.hk'],
        ['tel:+85234427718', '3442 7718']
    ]);
});
