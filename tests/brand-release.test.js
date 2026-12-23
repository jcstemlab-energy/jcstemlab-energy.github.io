const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const home = read('index.html');
const detail = read('pages/research-details.html');

test('language controls read Traditional / EN / Simplified, with English as the default', () => {
    const script = read('js/i18n.js');
    const options = script.match(/const options = (.+);/)[1];
    const expected = ['zh-Hant', 'en', 'zh-Hans'];
    assert.deepEqual([...options.matchAll(/\['([^']+)'/g)].map(m=>m[1]), expected);
    assert.deepEqual([...detail.matchAll(/<button data-lang="([^"]+)"/g)].map(m=>m[1]), expected);
    assert.match(script, /let language = 'en'/);
    assert.ok(detail.includes('data-lang="en" aria-pressed="true"'));
});

test('published pages use the approved theme, not preview routing or embedded datasets', () => {
    for (const file of ['index.html','pages/research-details.html','pages/all-news.html','pages/team.html',
        'pages/mphil.html','pages/phd.html','pages/postdoc.html','pages/ra.html','data/people/profile.html']) {
        const page = read(file);
        assert.ok(page.includes('assets/brand.css'), file);
        assert.ok(!/localhost:|people-v\d+\.html|\/files\/lab-|;base64,|· Preview/.test(page),file);
    }
    assert.ok(home.includes('js/home-news.js') && home.includes('js/team-loader.js'));
    const css = read('assets/brand.css');
    for (const hex of ['#17285f','#cc103c']) assert.ok(css.toLowerCase().includes(hex));
});

test('home uses the campus reel, name index and four interactive research cards', () => {
    assert.equal((home.match(/class="scene"/g)||[]).length,3);
    assert.equal((home.match(/class="toggle"/g)||[]).length,4);
    for (const cls of ['wind-index','gather','to-team','expand','slide-tools'])
        assert.ok(home.includes('class="' + cls + '"'), cls);
    assert.ok(!home.includes('tracery'));
    assert.equal((detail.match(/class="plate"/g)||[]).length,8);
});

test('public copy omits editing notes and automatic prompts while retaining attribution', () => {
    for (const file of ['index.html', 'pages/research-details.html', 'pages/video-player.html',
        'pages/all-news.html', 'pages/publications.html', 'pages/seminar-detail.html',
        'pages/research-index.html', 'data/people/profile.html','js/i18n-content.js']) {
        const prose = read(file);
        assert.ok(!/cropped for display|scaled for display|alternate display palette|各图下方列有|各圖下方列有|按版面比例|按卡片裁切|按屏幕比例裁切|All rights reserved|JC STEM Lab of Smart City[.,]|\b(?:alert|confirm|prompt)\s*\(/i.test(prose), file);
    }
    assert.ok(home.includes('creativecommons.org/licenses/') && home.includes('commons.wikimedia.org/'));
    assert.ok(!/Some studies predate|appear in bold|加入实验室之前|加入實驗室之前|<sup>†/.test(detail));
    assert.ok(detail.includes('data-profile="postdoc-tianjing-wang"'));
    assert.ok(!/Please (return to homepage|try again later)|Member with ID/.test(read('js/profile-loader.js')));
});
