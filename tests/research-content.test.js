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
    const cards = [...researchSection.matchAll(/<a href="pages\/research-details\.html\?category=([\w-]+)"[^>]*>([\s\S]*?)<\/a>/g)];
    assert.equal(cards.length, 4, 'all four links must be present without JavaScript');
    assert.doesNotMatch(researchSection, /<template/);
    Object.entries(research).forEach(([name, area], i) => {
        const [, slug, body] = cards[i];
        assert.equal(slug, area.slug);
        const heading = body.match(/<h3>([^<]+)<\/h3>/)[1];
        assert.equal(heading, ['Renewable Energy Integration', 'Smart Grid', 'Smart Cities', 'Power System Computation'][i]);
        const photo = body.match(/<img [^>]*src="([^"]+)" alt="([^"]+)"/);
        assert.ok(photo && fs.existsSync(path.join(projectRoot, photo[1])), name);
        assert.match(body, /<p>[^<]+<\/p>/);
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
    assert.doesNotMatch(researchSection, /\shidden\b|data-reveal|opacity:0/);
    assert.doesNotMatch(indexHtml, /src="script\.js/);
});

test('English About copy does not mix languages or duplicate the lab name', () => {
    assert.doesNotMatch(aboutSection, /\p{Script=Han}/u);
    assert.equal((aboutSection.replace(/<[^>]+>/g, '').match(/JC STEM Lab of Future Energy Systems/g) || []).length, 1);
});

test('about section lists the same four research thrusts in order', () => {
    assert.match(aboutSection.replace(/\s+/g, ' '), /four core research thrusts are renewable energy systems grid connection, smart grid, smart cities, and computational methods for power system operations and planning\./);
    assert.match(aboutSection, /Explainable AI, physics-informed learning, optimisation and data analytics/);
    assert.match(aboutSection, /academic and industry collaboration/);
});

test('About displays CityU and the lab, with the funding logo only in its own section', () => {
    assert.match(aboutSection, /<h2 id="about-heading">About the Lab<\/h2>/);
    assert.ok(aboutSection.includes('class="expand"'));
    assert.ok(aboutSection.indexOf('class="marks"') > aboutSection.lastIndexOf('</button>'));
    assert.match(aboutSection, /src="assets\/home\/logo.png"[^>]*alt="City University of Hong Kong · JC STEM Lab of Future Energy Systems"/);
    assert.doesNotMatch(aboutSection, /Funded by|sponsor\/JC\.png/);
    assert.ok(fs.existsSync(path.join(projectRoot, 'assets/sponsor/cityu-logo.svg')));
    assert.ok(fs.existsSync(path.join(projectRoot, 'assets/home/logo.png')));
    assert.doesNotMatch(aboutSection, /style="font-family:/);
    assert.match(indexHtml.slice(indexHtml.indexOf('</section>', indexHtml.indexOf('<section id="about"'))), /class="funding-logo"[^>]*src="assets\/sponsor\/JC\.png"/);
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
