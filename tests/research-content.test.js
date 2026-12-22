const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const projectRoot = path.resolve(__dirname, '..');
const research = JSON.parse(
    fs.readFileSync(path.join(projectRoot, 'data', 'research.json'), 'utf8')
);
const indexHtml = fs.readFileSync(path.join(projectRoot, 'index.html'), 'utf8');
const { createTranslator } = require('../js/i18n.js');
const { translate } = createTranslator(require('../js/i18n-content.js'));
const detailsHtml = fs.readFileSync(path.join(projectRoot, 'pages', 'research-details.html'), 'utf8');
const aboutSection = indexHtml.match(/<section id="about"[^>]*>([\s\S]*?)<\/section>/)[1];
const researchSection = indexHtml.match(/<section id="research"[^>]*>([\s\S]*?)<\/section>/)[1];

test('smart grid and smart cities are separate research thrusts', () => {
    assert.deepEqual(Object.keys(research), [
        'Renewable energy systems grid connection',
        'Smart grid',
        'Smart cities',
        'Computational methods for power system operations and planning'
    ]);
    assert.equal(Object.hasOwn(research, 'Smart grid and smart cities'), false);
});

test('research cards have four distinct destinations and four matching topic explanations each', () => {
    const cards = [...researchSection.matchAll(/<a class="research-card" href="pages\/research-details\.html\?category=([\w-]+)"[^>]*>([\s\S]*?)<\/a>/g)];
    assert.equal(cards.length, 4, 'all four links must be present without JavaScript');
    assert.doesNotMatch(researchSection, /<template/);
    Object.entries(research).forEach(([name, area], i) => {
        const [, slug, body] = cards[i];
        assert.equal(slug, area.slug);
        assert.ok(body.includes('>' + name + '</h3>'));
        assert.ok(body.includes(area.icon));
        assert.deepEqual([...body.matchAll(/<li>([^<]+)<\/li>/g)].map(m => m[1]), Object.keys(area.topics));
    });
    assert.doesNotMatch(researchSection, /research-programme|Key Research Programmes|section-subtitle/);
    assert.equal(new Set(Object.values(research).map(area => area.slug)).size, 4);
    const required = [/voltage and frequency stability/i, /topology-aware state estimation/i, /data-centre energy systems/i, /carbon markets/i];
    Object.values(research).forEach((area, i) => {
        assert.match(area.slug, /^[a-z]+(?:-[a-z]+)*$/);
        assert.match(area.icon, /^fas fa-/);
        assert.ok(area.summary.trim());
        const titles = Object.keys(area.topics);
        assert.equal(titles.length, 4);
        assert.match(titles.join(' '), required[i]);
        for (const [title, description] of Object.entries(area.topics)) {
            assert.ok(title.trim() && description.trim() && title !== description);
        }
    });
});

test('the detail template links back to the research section and uses the energy lab identity', () => {
    assert.match(detailsHtml, /href="\.\.\/index\.html#research" class="back-to-research"/);
    assert.match(detailsHtml, /JC STEM Lab of Future Energy Systems/);
    assert.doesNotMatch(detailsHtml, /JC STEM Lab of Smart City|#seminar/);
    assert.ok(detailsHtml.includes('js/research.js'));
});

test('visitor statistics and reveal animations never gate the research cards', () => {
    assert.match(indexHtml.match(/<script[^>]+id="clstr_globe"[^>]*>/)[0], /\basync\b/);
    const script = fs.readFileSync(path.join(projectRoot, 'script.js'), 'utf8');
    const reveal = script.match(/const revealElements = (.+);/)[1];
    assert.ok(reveal.includes(':not(#research)') && !reveal.includes('.research-card'));
});

test('English About copy does not mix languages or duplicate the lab name', () => {
    assert.doesNotMatch(aboutSection, /\p{Script=Han}/u);
    assert.equal((aboutSection.match(/JC STEM Lab of Future Energy Systems<\/b>/g) || []).length, 1);
});

test('about section lists the same four research thrusts in order', () => {
    assert.match(aboutSection.replace(/\s+/g, ' '), /four core research thrusts are renewable energy systems grid connection, smart grid, smart cities, and computational methods for power system operations and planning\./);
    assert.match(aboutSection, /Explainable AI, physics-informed learning, optimisation and data analytics/);
    assert.match(aboutSection, /academic and industry collaboration/);
});

test('About displays CityU and the lab, with the funding logo only in its own section', () => {
    assert.match(aboutSection, /<h2 class="section-title">About<\/h2>\s*<div class="about-grid">/);
    assert.match(aboutSection, /<aside class="about-affiliations"/);
    const affiliations = [...aboutSection.matchAll(/<div class="about-affiliation">([\s\S]*?)<\/div>/g)].map(match => match[1]);
    assert.equal(affiliations.length, 2);
    assert.match(affiliations[0], /src="assets\/sponsor\/cityu-logo\.svg"/);
    assert.match(affiliations[0], /alt="City University of Hong Kong"/);
    assert.match(affiliations[1], /src="assets\/logo\.png"/);
    assert.match(affiliations[1], /alt="JC STEM Lab of Future Energy Systems"/);
    assert.doesNotMatch(aboutSection, /Funded by|sponsor\/JC\.png/);
    assert.ok(fs.existsSync(path.join(projectRoot, 'assets/sponsor/cityu-logo.svg')));
    assert.ok(fs.existsSync(path.join(projectRoot, 'assets/logo.png')));
    assert.doesNotMatch(aboutSection, /style="font-family:/);
    assert.match(indexHtml.slice(indexHtml.indexOf('</section>', indexHtml.indexOf('<section id="about"'))), /src="assets\/sponsor\/JC\.png"[^>]*class="funding-logo"/);
});

test('each direction has its agreed programme and the original technical coverage', () => {
    const programmes = Object.values(research).map(area => area.programme);
    assert.ok(programmes.every(Boolean), 'each detail must have a related programme');
    assert.deepEqual(programmes.map(item => item.title), [
        'Heterogeneous Energy Storage for Generalised Battery Resources',
        'Intelligent and Resilient Future Grid Infrastructure',
        'Zero-Carbon Electrified Transport Technologies',
        'Prosumer-Centred Electricity Market Mechanisms and Applications'
    ]);
    assert.match(programmes[0].description, /solid-state transformers/);
    assert.match(programmes[1].description, /cascading-failure risk analysis/);
    assert.match(programmes[2].description, /federated learning/);
    assert.match(programmes[3].description, /green hydrogen credits/);
    for (const programme of programmes) assert.ok(!indexHtml.includes(programme.description));
});

test('expanded About, research cards and programme content have complete translations in both Chinese variants', () => {
    const plainText = section => Array.from(section.matchAll(/<(p|h3|dt|dd)(?:\s[^>]*)?>([^<]+)<\/\1>/g),
        ([, , text]) => text.replace(/\s+/g, ' ').trim());
    // Detail translations travel with each study. Check every prose block rather
    // than duplicating the page in the shared homepage dictionary.
    const localized = [...detailsHtml.matchAll(/<(\w+)\b([^>]*\bdata-cn="[^"]+"[^>]*)>/g)];
    assert.ok(localized.length > 0, 'study translations are missing');
    for (const [, , attrs] of localized) {
        for (const attr of ['data-cn', 'data-hk']) {
            const value = attrs.match(new RegExp(attr + '="([^"]+)"'))?.[1];
            assert.match(value || '', /\p{Script=Han}/u, attr + ': ' + attrs);
        }
    }
    for (const [, , attrs, source] of detailsHtml.matchAll(/<(p|h1|h2|h3|dt|dd|figcaption)([^>]*)>([^<]+)<\/\1>/g)) {
        assert.match(attrs, /\bdata-cn=/, 'untranslated detail: ' + source);
    }
    const text = [...plainText(aboutSection), ...plainText(researchSection),
        ...Array.from(aboutSection.matchAll(/(?:alt|aria-label)="([^"]+)"/g), match => match[1]),
        'Back to Research Thrusts', 'Related Research Programme', 'Research Thrusts'];
    for (const [title, area] of Object.entries(research)) {
        assert.ok(area.topics && area.programme, title);
        text.push(title, area.summary, ...Object.entries(area.topics).flat(), area.programme.title, area.programme.description);
    }
    for (const source of text) {
        for (const language of ['zh-Hans', 'zh-Hant']) {
            assert.notEqual(translate(source, language), source, language + ': ' + source);
            assert.match(translate(source, language), /\p{Script=Han}/u);
        }
    }
});
