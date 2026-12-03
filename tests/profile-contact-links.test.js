const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const loader = fs.readFileSync(path.resolve(__dirname, '../js/profile-loader.js'), 'utf8');
const renderSocialLinks = vm.runInNewContext(loader.slice(loader.indexOf('function getMemberIdFromUrl')) + '\nrenderSocialLinks');
const roster = require('../data/team-members.json');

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

test('Shelley Liu has the supplied work contacts and portrait, with biography still unpublished', () => {
    const members = roster.categories.flatMap(group => group.subcategories.flatMap(section => section.members));
    const member = members.find(entry => entry.id === 'lab-manager-shelley-liu');
    assert.equal(member.biography, '');
    assert.equal(member.avatarPending, undefined);
    assert.equal(member.avatar, 'data/people/shelleyliu.jpg');
    assert.ok(fs.existsSync(path.resolve(__dirname, '..', member.avatar)));
    assert.deepEqual(member.socialLinks.map(({url, label}) => [url, label]), [
        ['mailto:shelley.liu@cityu.edu.hk', 'shelley.liu@cityu.edu.hk'],
        ['tel:+85234427718', '3442 7718']
    ]);
});
