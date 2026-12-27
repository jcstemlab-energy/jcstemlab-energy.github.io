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

test('every public page shares one mirror field at 20% of the preview strength', () => {
    const pages = fs.readdirSync(path.join(__dirname, '..', 'pages')).filter(f => f.endsWith('.html'));
    const theme = home.match(/href="(assets\/brand\.css\?v=[^"]+)"/)[1];
    for (const file of ['index.html', 'data/people/profile.html', ...pages.map(f => 'pages/' + f)]) {
        const prefix = '../'.repeat(file.split('/').length - 1);
        const html = read(file);
        assert.ok(html.includes(`href="${prefix}${theme}"`), file);
        assert.ok(html.includes(`href="${prefix}assets/NOTICE.txt"`), file);
    }
    const css = read('assets/brand.css');
    assert.match(css, /--mirror-density:\s*0?\.2\b/);
    assert.ok(css.includes('solar-mirror-field.jpg'));
    assert.ok(fs.existsSync(path.join(__dirname, '../assets/solar-mirror-field.jpg')));
    assert.ok(!read('assets/home/landing.css').includes('grid-map.webp'));
});

test('About keeps the three campus photos and adds the lab photo with its own stop and 10% backdrop', () => {
    const reel = home.match(/<div class="reel"[\s\S]*?<article class="note">/)[0];
    const photos = [...reel.matchAll(/class="scene"[^>]*><img[^>]*src="assets\/home\/([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(photos, ['campus-cityu.webp', 'campus-shaw.webp', 'campus-yeung.webp', 'campus-lab.jpg']);
    for (const photo of photos) assert.ok(fs.existsSync(path.join(__dirname, '../assets/home', photo)), photo);
    assert.equal((reel.match(/class="stop"/g) || []).length, photos.length);
    assert.equal((reel.match(/class="scene" aria-hidden="false"/g) || []).length, 1);
    assert.ok(reel.includes('class="wash" aria-hidden="true"'));
    assert.match(read('assets/home/landing.css'), /\.wash\s*\{[^}]*opacity:\s*(?:0?\.1|10%)[;}]/);
});

test('home uses the name index and four interactive research cards', () => {
    assert.equal((home.match(/class="toggle"/g)||[]).length,4);
    for (const cls of ['wind-index','gather','to-team','expand','slide-tools'])
        assert.ok(home.includes('class="' + cls + '"'), cls);
    assert.ok(!home.includes('tracery'));
    assert.equal((detail.match(/class="plate"/g)||[]).length,8);
});

test('public copy omits editing notes and automatic prompts', () => {
    for (const file of ['index.html', 'pages/research-details.html', 'pages/video-player.html',
        'pages/all-news.html', 'pages/publications.html', 'pages/seminar-detail.html',
        'pages/research-index.html', 'data/people/profile.html','js/i18n-content.js']) {
        const prose = read(file);
        assert.ok(!/cropped for display|scaled for display|alternate display palette|各图下方列有|各圖下方列有|按版面比例|按卡片裁切|按屏幕比例裁切|All rights reserved|JC STEM Lab of Smart City[.,]|\b(?:alert|confirm|prompt)\s*\(/i.test(prose), file);
    }
    assert.ok(!/Some studies predate|appear in bold|加入实验室之前|加入實驗室之前|<sup>†/.test(detail));
    assert.ok(detail.includes('data-profile="postdoc-tianjing-wang"'));
    assert.ok(!/Please (return to homepage|try again later)|Member with ID/.test(read('js/profile-loader.js')));
});

test('photo attribution stays out of page content, including translated and dynamic footers', () => {
    const files = ['index.html', 'data/people/profile.html', 'js/i18n-content.js', 'js/research.js',
        ...fs.readdirSync(path.join(__dirname, '..', 'pages')).filter(f => f.endsWith('.html')).map(f => 'pages/' + f)];
    for (const file of files) {
        assert.ok(!/photo credits?|图片来源|圖片來源|study-credits|#credits\b|题图：|題圖：|commons\.wikimedia\.org/i.test(read(file)), file);
    }
    const places = [...detail.matchAll(/<small class="place"[^>]*>(.*?)<\/small>/gs)];
    assert.equal(places.length, 4);
    for (const [, label] of places) assert.doesNotMatch(label, /<a\b|CC BY|Malcolm Koo/);
    assert.ok(home.includes('<summary>Visitor map</summary>') && home.includes('id="clstr_globe"'));
});

test('third-party licence notices accompany the media assets', () => {
    for (const page of [home, detail]) assert.ok(page.includes('rel="license"') && page.includes('assets/NOTICE.txt'));
    const notices = read('assets/NOTICE.txt');
    for (const author of ['Amble', 'Alexkom000', 'WiNG', 'Benjamin Moore', 'Malcolm Koo', 'Kevink1103', 'Fabian Hofmann']) {
        assert.ok(notices.includes(author), author);
    }
    assert.ok(notices.includes('creativecommons.org/licenses/') && notices.includes('commons.wikimedia.org/'));
});
