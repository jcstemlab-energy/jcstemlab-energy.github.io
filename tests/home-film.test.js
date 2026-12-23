const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const hero = home.match(/<section class="hero">[\s\S]*?<\/section>/)[0];

test('the hero serves one muted inline local loop with a still fallback', () => {
    const videos = hero.match(/<video\b[^>]*>/g) || [];
    assert.equal(videos.length, 1);
    const [video] = videos;
    for (const flag of ['muted', 'playsinline', 'loop']) assert.ok(video.includes(flag), flag);
    assert.doesNotMatch(video, /controls/);
    assert.match(video, /poster="assets\/home\/wind-pv.jpg"/);
    const clip = hero.match(/data-src="(assets\/home\/[^"]+\.mp4)"/)[1];
    const file = fs.readFileSync(path.join(root, clip));
    const header = file.indexOf('mvhd');
    assert.ok(header > 0 && file[header + 4] === 0);
    assert.equal(file.readUInt32BE(header + 20) / file.readUInt32BE(header + 16), 8);
    assert.ok(file.length < 1.5 * 1024 * 1024, 'keep the background below 1.5 MiB');
});

test('power animation retains the three original series without the preview deck', () => {
    for (const name of ['wind-day','sun-day','battery-day']) assert.ok(hero.includes('id="' + name + '"'));
    assert.ok(home.includes('js/hero-film.js'));
    assert.ok(hero.includes('class="power-cursor"'));
    assert.doesNotMatch(home, /class="deck"|class="optionbar"|data-mode="soft"|type="range"|localhost:/);
});
