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
const topicDeclaration = indexHtml.match(/const topics = (\{[\s\S]*?\});/);
const topics = topicDeclaration ? JSON.parse(topicDeclaration[1]) : null;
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

test('the four research thrusts retain their icons and have substantive, distinct topic lists', () => {
    assert.match(indexHtml, /"Smart grid": "fas fa-bolt"/);
    assert.match(indexHtml, /"Smart cities": "fas fa-city"/);
    assert.ok(topics, 'research cards need concise topic lists');
    assert.deepEqual(Object.keys(topics), Object.keys(research));
    for (const items of Object.values(topics)) {
        assert.ok(Array.isArray(items) && items.length >= 3 && items.length <= 4);
        assert.equal(new Set(items).size, items.length);
        assert.ok(items.every(item => item.trim().length > 0));
    }
    assert.match(topics['Renewable energy systems grid connection'].join(' '), /voltage and frequency stability/i);
    assert.match(topics['Smart grid'].join(' '), /topology-aware state estimation/i);
    assert.match(topics['Smart cities'].join(' '), /data-centre energy systems/i);
    assert.match(topics['Computational methods for power system operations and planning'].join(' '), /carbon markets/i);
    assert.match(indexHtml, /createElement\('ul'\)/);
    assert.match(indexHtml, /className = 'research-topics'/);
    assert.match(indexHtml, /createElement\('li'\)/);
    assert.doesNotMatch(indexHtml, /const descriptions =/);
    assert.doesNotMatch(indexHtml, /"Smart grid and smart cities":/);
});

test('about section lists the same four research thrusts in order', () => {
    assert.match(aboutSection.replace(/\s+/g, ' '), /four core research thrusts are renewable energy systems grid connection, smart grid, smart cities, and computational methods for power system operations and planning\./);
    assert.match(aboutSection, /Explainable AI, physics-informed learning, optimisation and data analytics/);
    assert.match(aboutSection, /academic and industry collaboration/);
});

test('About presents the host institution and funder separately with local official logos', () => {
    assert.match(aboutSection, /<h2 class="section-title">About<\/h2>\s*<div class="about-grid">/);
    assert.match(aboutSection, /<aside class="about-affiliations"/);
    const affiliations = [...aboutSection.matchAll(/<div class="about-affiliation">([\s\S]*?)<\/div>/g)].map(match => match[1]);
    assert.equal(affiliations.length, 2);
    assert.match(affiliations[0], /<p class="about-affiliation-label">Host Institution<\/p>/);
    assert.match(affiliations[0], /src="assets\/sponsor\/cityu-logo\.svg"/);
    assert.match(affiliations[0], /alt="City University of Hong Kong"/);
    assert.match(affiliations[1], /<p class="about-affiliation-label">Funded by<\/p>/);
    assert.match(affiliations[1], /src="assets\/sponsor\/JC\.png"/);
    assert.match(affiliations[1], /alt="Hong Kong Jockey Club Charities Trust"/);
    assert.ok(fs.existsSync(path.join(projectRoot, 'assets/sponsor/cityu-logo.svg')));
    assert.ok(fs.existsSync(path.join(projectRoot, 'assets/sponsor/JC.png')));
    assert.doesNotMatch(aboutSection, /style="font-family:/);
    assert.match(indexHtml.slice(indexHtml.indexOf('</section>', indexHtml.indexOf('<section id="about"'))), /src="assets\/sponsor\/JC\.png"[^>]*class="funding-logo"/);
});

test('research programmes present the four technical workstreams separately from the research thrusts', () => {
    const titles = Array.from(researchSection.matchAll(/<dt>([^<]+)<\/dt>/g), match => match[1]);
    assert.deepEqual(titles, [
        'Intelligent and Resilient Future Grid Infrastructure',
        'Zero-Carbon Electrified Transport Technologies',
        'Heterogeneous Energy Storage for Generalised Battery Resources',
        'Prosumer-Centred Electricity Market Mechanisms and Applications'
    ]);
    const details = Array.from(researchSection.matchAll(/<dd>([^<]+)<\/dd>/g), match => match[1].replace(/\s+/g, ' ').trim());
    assert.equal([...researchSection.matchAll(/<div class="research-programme">\s*<dt>[^<]+<\/dt>\s*<dd>[^<]+<\/dd>\s*<\/div>/g)].length, 4);
    assert.equal(details.length, 4);
    assert.match(details[0], /cascading-failure risk analysis/);
    assert.match(details[1], /federated learning/);
    assert.match(details[2], /solid-state transformers/);
    assert.match(details[3], /green hydrogen credits/);
});

test('expanded About, research cards and programme content have complete translations in both Chinese variants', () => {
    const plainText = section => Array.from(section.matchAll(/<(p|h3|dt|dd)(?:\s[^>]*)?>([^<]+)<\/\1>/g),
        ([, , text]) => text.replace(/\s+/g, ' ').trim());
    assert.ok(topics);
    const text = [...plainText(aboutSection), ...plainText(researchSection), ...Object.values(topics).flat(),
        ...Array.from(aboutSection.matchAll(/(?:alt|aria-label)="([^"]+)"/g), match => match[1])];
    assert.ok(text.length >= 30);
    for (const source of text) {
        for (const language of ['zh-Hans', 'zh-Hant']) {
            assert.notEqual(translate(source, language), source, language + ': ' + source);
            assert.match(translate(source, language), /\p{Script=Han}/u);
        }
    }
});
