const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { createTranslator } = require('../js/i18n.js');
const content = require('../js/i18n-content.js');

test('the featured opening precedes the four roles and links to the trilingual RA notice', () => {
    const match = joinSection.match(/<a class="join-highlight" href="pages\/ra\.html">([\s\S]*?)<\/a>/);
    assert.ok(match && match.index < joinSection.indexOf('class="join-opportunities"'));
    const topic = fs.readFileSync(path.join(__dirname, '../pages/ra.html'), 'utf8')
        .match(/<p class="focus">([^<]+)<\/p>/)[1];
    for (const [en, cn, hk] of [
        ['Now hiring', '正在招聘', '正在招聘'],
        ['Research Assistant · Multiple positions', '研究助理（RA） · 多名', '研究助理（RA） · 多名'],
        [topic, '电力电子变流器先进控制与新能源并网技术', '電力電子變流器先進控制與新能源併網技術'],
        ['View job details', '查看招聘启事', '查看招聘啟事']
    ]) {
        assert.ok(match[1].includes('>' + en + '<'), en);
        assert.equal(translate(en, 'zh-Hans'), cn);
        assert.equal(translate(en, 'zh-Hant'), hk);
    }
});

const homepage = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const joinSection = homepage.match(/<section id="join-us"[^>]*>([\s\S]*?)<\/section>/)[1];
const { translate } = createTranslator(content);

test('Join the Lab has four distinct role enquiries in the requested order and in all three languages', () => {
    const roles = [
        ['MPhil', 'Master of Philosophy', '研究型硕士生', '研究型碩士生'],
        ['PhD', 'Doctor of Philosophy', '博士生', '博士生'],
        ['RA', 'Research Assistant', '研究助理', '研究助理'],
        ['Postdoc', 'Postdoctoral Researcher', '博士后研究员', '博士後研究員']
    ];
    const cards = [...joinSection.matchAll(/<a class="join-opportunity" href="([^"]+)">([\s\S]*?)<\/a>/g)];
    assert.equal(cards.length, roles.length);
    cards.forEach(([, href, card], index) => {
        const [role, english, simplified, traditional] = roles[index];
        assert.equal(href, 'pages/' + role.toLowerCase() + '.html');
        assert.equal(card.match(/<h3\b[^>]*>([^<]+)<\/h3>/)?.[1], role);
        assert.ok(card.includes('>' + english + '<'), role);
        assert.equal(translate(english, 'zh-Hans'), simplified);
        assert.equal(translate(english, 'zh-Hant'), traditional);
    });
});

test('Join Us advertises all four recruitment types with the existing contact details', () => {
    const introduction = joinSection.match(/<p>(We welcome[^<]+)<\/p>/)[1];
    assert.match(introduction, /PhD and MPhil study, postdoctoral positions and research assistant roles/);
    assert.match(joinSection, /href="data\/people\/profile.html\?id=lab-manager-shelley-liu&amp;from=join-us"[^>]*>Shelley Liu<\/a>/);
    assert.match(joinSection, /href="mailto:shelley\.liu@cityu\.edu\.hk">shelley\.liu@cityu\.edu\.hk<\/a>/);
    assert.match(joinSection, /href="tel:\+85234427718">3442 7718<\/a>/);
});

test('role pages have a local return path and only RA advertises specific requirements', () => {
    for (const role of ['ra','mphil','phd','postdoc']) {
        const file = path.join(__dirname, '..', 'pages', role + '.html');
        assert.ok(fs.existsSync(file), role);
        const html = fs.readFileSync(file, 'utf8');
        const main = html.match(/<main\b[^>]*>([\s\S]+?)<\/main>/)[1];
        assert.match(main, /class="section-return" href="\.\.\/index.html#join-us"/);
        assert.match(main, /mailto:shelley\.liu@cityu\.edu\.hk"/);
        assert.match(main, /Shelley Liu/);
        if (role === 'ra') {
            for (const term of ['INPC','ANPC','DPWM','PCS','MATLAB/Simulink','HIL','FPGA']) assert.ok(main.includes(term),term);
            assert.match(main, /master’s degree or higher/i);
            assert.match(main, /one or more/i);
        } else {
            assert.match(main, /tel:\+85234427718/);
            assert.doesNotMatch(main, /requirements|master’s degree/i);
        }
        for (const [, str] of main.matchAll(/>([^<>]+)</g)) {
            if (!/[a-z]/i.test(str) || /@|https:/.test(str)) continue;
            const decoded = str.replaceAll('&amp;', '&');
            for (const lang of ['zh-Hans','zh-Hant']) assert.notEqual(translate(decoded, lang), decoded, decoded);
        }
    }
});

test('detail pages offer section returns and member links distinguish sources', () => {
    for (const [file, hash] of Object.entries({
        'pages/team.html':'team', 'pages/publications.html':'publications',
        'pages/all-news.html':'latest-news', 'data/people/profile.html':'team',
        'pages/seminar-detail.html':'latest-news', 'pages/research-index.html':'research'
    })) {
        const html = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
        assert.ok(html.includes('class="section-return" href="' + (file.startsWith('data')?'../../':'../') + 'index.html#' + hash + '"'), file);
    }
    assert.match(homepage, /faculty-zydong&amp;from=about/);
    assert.match(homepage, /lab-manager-shelley-liu&amp;from=join-us/);
    const study = fs.readFileSync(path.join(__dirname, '../pages/research-details.html'), 'utf8');
    const sections = study.split('<template data-category=');
    assert.equal(sections.length, 5); // fallback and four study pages
    for (const section of sections) assert.match(section, /class="back"[^>]*>Back to Research Thrusts/);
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
