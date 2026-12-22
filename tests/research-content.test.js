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
const descriptions = JSON.parse(indexHtml.match(/const descriptions = (\{[\s\S]*?\});/)[1]);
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

test('the four research thrusts retain their icons and have substantive, distinct descriptions', () => {
    assert.match(indexHtml, /"Smart grid": "fas fa-bolt"/);
    assert.match(indexHtml, /"Smart cities": "fas fa-city"/);
    assert.deepEqual(Object.keys(descriptions), Object.keys(research));
    assert.match(descriptions['Renewable energy systems grid connection'], /voltage and frequency stability/);
    assert.match(descriptions['Smart grid'], /topology-aware state estimation/);
    assert.match(descriptions['Smart cities'], /data-centre energy systems/);
    assert.match(descriptions['Computational methods for power system operations and planning'], /carbon markets and economic systems/);
    assert.doesNotMatch(indexHtml, /"Smart grid and smart cities":/);
});

test('about section lists the same four research thrusts in order', () => {
    assert.match(aboutSection.replace(/\s+/g, ' '), /four core research thrusts are renewable energy systems grid connection, smart grid, smart cities, and computational methods for power system operations and planning\./);
    assert.match(aboutSection, /Explainable AI, physics-informed learning, optimisation and data analytics/);
    assert.match(aboutSection, /academic and industry collaboration/);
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
    assert.equal(details.length, 4);
    assert.match(details[0], /cascading-failure risk analysis/);
    assert.match(details[1], /federated learning/);
    assert.match(details[2], /solid-state transformers/);
    assert.match(details[3], /green hydrogen credits/);
});

test('expanded About, research cards and programme content have complete translations in both Chinese variants', () => {
    const plainText = section => Array.from(section.matchAll(/<(p|h3|dt|dd)(?:\s[^>]*)?>([^<]+)<\/\1>/g),
        ([, , text]) => text.replace(/\s+/g, ' ').trim());
    const text = [...plainText(aboutSection), ...plainText(researchSection), ...Object.values(descriptions)];
    assert.ok(text.length >= 17);
    for (const source of text) {
        for (const language of ['zh-Hans', 'zh-Hant']) {
            assert.notEqual(translate(source, language), source, language + ': ' + source);
            assert.match(translate(source, language), /\p{Script=Han}/u);
        }
    }
});
