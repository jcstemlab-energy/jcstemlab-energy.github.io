const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { createTranslator } = require('../js/i18n.js');
const content = require('../js/i18n-content.js');

const homepage = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const joinSection = homepage.match(/<section id="join-us"[^>]*>([\s\S]*?)<\/section>/)[1];
const cards = [...joinSection.matchAll(/<article class="join-opportunity">([\s\S]*?)<\/article>/g)];
const { translate } = createTranslator(content);

test('Join Us advertises all four recruitment types with the existing contact details', () => {
    const titles = cards.map(card => card[1].match(/<h3 class="join-opportunity-title">([^<]+)<\/h3>/)[1]);
    assert.deepEqual(titles, ['PhD students', 'Post Doc', 'MPhil', 'Research Assistant (RA)']);
    for (const [, card] of cards) {
        assert.match(card, /href="data\/people\/profile.html\?id=lab-manager-shelley-liu">Shelley Liu<\/a>/);
        assert.match(card, /href="mailto:shelley\.liu@cityu\.edu\.hk">shelley\.liu@cityu\.edu\.hk<\/a>/);
        assert.match(card, /href="tel:\+85234427718">3442 7718<\/a>/);
    }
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
    const intro = joinSection.match(/<p\b[^>]*>\s*(We are always looking[^<]+)<\/p>/)[1].replace(/\s+/g, ' ').trim();
    assert.match(intro, /MPhil students/);
    assert.match(intro, /research assistants/);
    assert.match(intro, /undergraduate students, and visiting researchers/);
    for (const language of ['zh-Hans', 'zh-Hant']) {
        const translated = translate(intro, language);
        assert.match(translated, /研究型[硕碩]士生（MPhil）/);
        assert.match(translated, /研究助理（RA）/);
        assert.match(translated, /本科生及[访訪][问問]研究人[员員]/);
    }
});

test('the funding and recruitment enquiry note includes the new roles in all languages', () => {
    const note = joinSection.match(/<p\b[^>]*>\s*(For enquiries[^<]+)<\/p>/)[1].replace(/\s+/g, ' ').trim();
    assert.match(note, /research funding, project investment/);
    assert.match(note, /MPhil students/);
    assert.match(note, /research assistants/);
    for (const language of ['zh-Hans', 'zh-Hant']) {
        const translated = translate(note, language);
        assert.match(translated, /科研[经經][费費]、[项項]目投[资資][对對]接/);
        assert.match(translated, /研究型[硕碩]士生/);
        assert.match(translated, /研究助理/);
        assert.match(translated, /[刘劉][梦夢]舒/);
    }
});
