const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { createTranslator } = require('../js/i18n.js');
const content = require('../js/i18n-content.js');

const homepage = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const joinSection = homepage.match(/<section id="join-us"[^>]*>([\s\S]*?)<\/section>/)[1];
const { translate } = createTranslator(content);

test('Join Us advertises all four recruitment types with the existing contact details', () => {
    const introduction = joinSection.match(/<p>(We welcome[^<]+)<\/p>/)[1];
    assert.match(introduction, /PhD and MPhil study, postdoctoral positions and research assistant roles/);
    assert.match(joinSection, /href="data\/people\/profile.html\?id=lab-manager-shelley-liu"[^>]*>Shelley Liu<\/a>/);
    assert.match(joinSection, /href="mailto:shelley\.liu@cityu\.edu\.hk">shelley\.liu@cityu\.edu\.hk<\/a>/);
    assert.match(joinSection, /href="tel:\+85234427718">3442 7718<\/a>/);
});

test('the added recruitment titles are translated to both Chinese variants', () => {
    for (const [english, simplified, traditional] of [
        ['MPhil', '研究型硕士生（MPhil）', '研究型碩士生（MPhil）'],
        ['Research Assistant (RA)', '研究助理（RA）', '研究助理（RA）']
    ]) {
        assert.equal(translate(english, 'en'), english);
        assert.equal(translate(english, 'zh-Hans'), simplified);
        assert.equal(translate(english, 'zh-Hant'), traditional);
    }
});

test('the recruitment introduction includes the new roles and preserves other advertised opportunities', () => {
    const intro = joinSection.match(/<p\b[^>]*>\s*(We welcome[^<]+)<\/p>/)[1].replace(/\s+/g, ' ').trim();
    assert.match(intro, /MPhil study/);
    assert.match(intro, /research assistant roles/);
    assert.match(intro, /Undergraduate students and visiting researchers/);
    for (const language of ['zh-Hans', 'zh-Hant']) {
        const translated = translate(intro, language);
        assert.match(translated, /研究型[硕碩]士生（MPhil）/);
        assert.match(translated, /研究助理（RA）/);
        assert.match(translated, /本科生及[访訪][问問]研究人[员員]/);
    }
});

test('the shared funding, investment and recruitment contact is translated', () => {
    const note = joinSection.match(/<p>(For recruitment[^<]+)<a/)[1];
    assert.match(note, /research funding and project investment/);
    for (const language of ['zh-Hans', 'zh-Hant']) {
        const translated = translate(note, language);
        assert.match(translated, /招生、招聘、科研[经經][费費][与與][项項]目投[资資]/);
        assert.match(translate('Shelley Liu', language), /[刘劉][梦夢]舒/);
    }
});
