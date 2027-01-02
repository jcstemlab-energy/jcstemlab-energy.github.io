const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const content = require('../js/i18n-content.js');
const { createTranslator, fingerprint, localizePageLink } = require('../js/i18n.js');
const team = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'team-members.json'), 'utf8'));

test('each tab carries its own language to site pages, preserving IDs, sections and external URLs', () => {
    const site = 'https://jcstemlab-energy.github.io';
    for (const path of ['/data/people/profile.html?id=faculty-zydong', '/index.html#team', '/pages/research-details.html?category=smart-grid']) {
        const url = new URL(path, site);
        for (const lang of ['zh-Hant', 'zh-Hans', 'en']) {
            localizePageLink(url, lang, site);
            assert.deepEqual(url.searchParams.getAll('lang'), [lang]);
        }
        url.searchParams.delete('lang');
        assert.equal(url.href, site + path);
    }
    for (const href of ['https://example.org/paper.html', 'mailto:lab@example.org', 'tel:123', site + '/figure.jpg']) {
        const url = new URL(href);
        localizePageLink(url, 'zh-Hant', site);
        assert.equal(url.href, href);
    }
});

test('language translation preserves exact English and safely falls back for unknown content', () => {
    const { translate } = createTranslator(content);
    for (const text of ['  Research\n', 'A new untranslated research topic', 'mailto:name@cityu.edu.hk', 'WANG, Bo']) {
        assert.equal(translate(text, 'en'), text);
        assert.equal(translate(text, 'unsupported-language'), text);
    }
    assert.equal(translate('A new untranslated research topic', 'zh-Hans'), 'A new untranslated research topic');
    assert.equal(translate('Dr. WONG, Yuk Sum', 'zh-Hant'), 'Dr. WONG, Yuk Sum');
    assert.equal(translate('  Smart Grid\n', 'zh-Hant'), '  智能電網\n');
});

test('cohorts, qualifications, date ranges and profile titles switch in both Chinese variants', () => {
    const { translate } = createTranslator(content);
    assert.equal(translate('PhD Student @ 25 Spring', 'zh-Hans'), '博士生 · 2025年春季');
    assert.equal(translate('MEng & BEng @ Central South University', 'zh-Hant'), '工學碩士及學士 · 中南大學');
    assert.equal(translate('2026 - Now', 'zh-Hans'), '2026 - 至今');
    assert.equal(translate('Accepted Papers in 2026', 'zh-Hant'), '2026年已錄用論文');
    assert.equal(translate('WANG, Bo | JC STEM Lab of Future Energy Systems', 'zh-Hans'), '王礴 | 赛马会未来能源系统创科实验室');
});

test('confirmed member names switch in Chinese and pending names stay in English', () => {
    const { translate } = createTranslator(content);
    const members = team.categories.flatMap(category => category.subcategories.flatMap(group => group.members));
    assert.equal(members.length, 52);
    const pendingNames = new Set([
        'postdoc-yuk-sum-wong', 'postdoc-zhongjie-mi', 'mphil-wanghaozhe', 'phd25-zhaoyue',
        'phd26-chenhanxi'
    ]);
    for (const member of members) {
        assert.equal(translate(member.title, 'en'), member.title);
        assert.doesNotMatch(member.title, /^(?:Mr|Ms|Miss|Mrs)\b/);
        for (const language of ['zh-Hans', 'zh-Hant']) {
            assert.doesNotMatch(translate(member.title, language), /先生|女士|小姐|太太/);
            if (pendingNames.has(member.id)) {
                assert.equal(translate(member.title, language), member.title);
            } else {
                const namePattern = /^(?:Prof|Dr)\. /.test(member.title)
                    ? /^[\p{Script=Han}]+(教授|博士)$/u
                    : /^[\p{Script=Han}]+$/u;
                assert.match(translate(member.title, language), namePattern, member.id);
                assert.equal(translate(`${member.title} | JC STEM Lab of Future Energy Systems`, language),
                    `${translate(member.title, language)} | ${translate('JC STEM Lab of Future Energy Systems', language)}`);
            }
        }
    }
});

test('owner-confirmed name spellings are exact in both Chinese variants', () => {
    const { translate } = createTranslator(content);
    for (const [english, simplified, traditional] of [
        ['Dr. JIA, Yubin', '贾玉斌博士', '賈玉斌博士'],
        ['Dr. DAI, Peipei', '代培培博士', '代培培博士'],
        ['Prof. YUAN, Liang', '袁亮教授', '袁亮教授'],
        ['Prof. WANG, Jian', '王健教授', '王健教授'],
        ['Dr. QU, Jiaqi', '曲佳琪博士', '曲佳琪博士'],
        ['Dr. MENG, Xiangyu', '孟祥宇博士', '孟祥宇博士'],
        ['DUAN, Zehao', '段泽浩', '段澤浩'],
        ['ZHANG, Tao', '张涛', '張濤'],
        ['Shelley Liu', '刘梦舒', '劉夢舒'],
        ['Dr. WANG, Tianjing', '王甜婧博士', '王甜婧博士'],
        ['TAO, Yiying', '陶怡颖', '陶怡穎'],
        ['Dr. ZHANG, Zhijun', '张智俊博士', '張智俊博士'],
        ['Dr. LIN, Zhihao', '林志浩博士', '林志浩博士'],
        ['Dr. ZHENG, Zuqing', '郑祖卿博士', '鄭祖卿博士'],
        ['HE, Yuzhe', '何羽喆', '何羽喆'],
        ['LEI, Jiale', '雷嘉乐', '雷嘉樂']
    ]) {
        assert.equal(translate(english, 'zh-Hans'), simplified);
        assert.equal(translate(english, 'zh-Hant'), traditional);
    }
});

test('confirmed Chinese names match across the team list, profile title and biography', () => {
    const { translate, registerProfiles } = createTranslator(content);
    registerProfiles(team);
    const members = team.categories.flatMap(c => c.subcategories.flatMap(g => g.members));
    for (const [id, short, hans, hant, suffix] of [
        ['faculty-lichaojie', 'Chaojie Li', '李超杰', '李超杰', '教授'],
        ['postdoc-boxin-liu', 'Boxin Liu', '刘博欣', '劉博欣', '博士'],
        ['postdoc-qianlin-zhao', 'Qianlin Zhao', '赵倩林', '趙倩林', '博士'],
        ['phd25-wangjialiang', 'Jialiang Wang', '王嘉良', '王嘉良', ''],
        ['phd24-zhangkeyang', 'Keyang Zhang', '张可扬', '張可揚', ''],
        ['phd25-wangyibo', 'Yibo Wang', '王一博', '王一博', '']
    ]) {
        const member = members.find(m => m.id === id);
        assert.ok(member, id);
        const intro = member.biography.split('\n\n')[0];
        assert.equal(translate(short, 'en'), short);
        assert.equal(translate(intro, 'en'), intro);
        for (const [lang, name] of [['zh-Hans', hans], ['zh-Hant', hant]]) {
            assert.equal(translate(short, lang), name);
            assert.equal(translate(member.title, lang), name + suffix);
            assert.ok(translate(intro, lang).startsWith(name), id);
        }
    }
});

test('Yan Xu and Zhao Xu have distinct Faculty entries and Chinese names', () => {
    const { translate } = createTranslator(content);
    const faculty = team.categories.flatMap(c => c.subcategories).find(g => g.name === 'Faculty').members;
    const yan = faculty.find(m => m.id === 'faculty-xuyan');
    const zhao = faculty.find(m => m.id === 'faculty-xuzhao');
    assert.ok(yan && zhao);
    assert.equal(yan.title, 'Prof. XU, Yan');
    assert.deepEqual(yan.socialLinks.map(link => link.url), [
        'mailto:xuyan@ntu.edu.sg',
        'https://scholar.google.com/citations?user=ZAhePQ4AAAAJ&hl=en',
        'https://eexuyan.github.io/soda/index.html'
    ]);
    assert.equal(yan.interests.length, 3);
    assert.equal(yan.education.length, 3);
    for (const [lang, name] of [['zh-Hans', '许昭'], ['zh-Hant', '許昭']]) {
        assert.equal(translate('Yan Xu', lang), '徐岩');
        assert.equal(translate(yan.title, lang), '徐岩教授');
        assert.equal(translate(zhao.title, lang), name + '教授');
    }
});

test('Sunhua Huang keeps his translated profile name without a biography or research interests', () => {
    const { translate } = createTranslator(content);
    const huang = team.categories.flatMap(c => c.subcategories.flatMap(g => g.members))
        .find(m => m.id === 'faculty-huangsunhua');
    assert.equal(huang.biography, '');
    assert.deepEqual(huang.interests, []);
    assert.equal(translate('Sunhua Huang', 'en'), 'Sunhua Huang');
    for (const [lang, name] of [['zh-Hans', '黄孙华'], ['zh-Hant', '黃孫華']]) {
        assert.deepEqual(content.biographies[huang.id][lang], []);
        assert.equal(translate('Sunhua Huang', lang), name);
        assert.equal(translate(huang.title, lang), name + '教授');
    }
});

test('Xiaojing Zeng has a translated finance section between the lab manager and former postdocs', () => {
    const { translate, registerProfiles } = createTranslator(content);
    registerProfiles(team);
    const groups = team.categories.flatMap(category => category.subcategories);
    const index = groups.findIndex(group => group.name === 'Research Finance Assistant');
    assert.deepEqual(groups.slice(index - 1, index + 2).map(group => group.name),
        ['Lab manager', 'Research Finance Assistant', 'Former Postdoctoral Researchers']);
    const group = groups[index];
    assert.equal(group.members.length, 1);
    const [zeng] = group.members;
    assert.equal(zeng.id, 'finance-xiaojing-zeng');
    assert.equal(groups.flatMap(g => g.members).filter(m => m.id === zeng.id || m.title === zeng.title).length, 1);
    assert.ok(fs.existsSync(path.join(__dirname, '..', zeng.avatar)));
    const email = 'jxzeng2222@cityu.edu.cn';
    assert.deepEqual(zeng.socialLinks.map(({url, label}) => [url, label]), [['mailto:' + email, email]]);
    assert.deepEqual(zeng.role, [{text: group.name, highlighted: true}]);
    for (const [lang, name, heading, duties] of [
        ['en', 'Xiaojing Zeng', 'Research Finance Assistant', /research projects.*budgets.*reimbursement.*finance office/],
        ['zh-Hans', '曾小静', '科研财务助理', /科研项目.*预算、报销与财务对接/],
        ['zh-Hant', '曾小靜', '科研財務助理', /科研項目.*預算、報銷與財務對接/]
    ]) {
        assert.equal(translate(zeng.title, lang), name);
        assert.equal(translate(group.name, lang), heading);
        assert.match(translate(zeng.biography, lang), duties);
    }
});

test('the section after Visiting Scholars matches Shelley Liu’s role in each language', () => {
    const { translate, registerProfiles } = createTranslator(content);
    registerProfiles(team);
    const groups = team.categories.find(category => category.name === 'Meet Our Team').subcategories;
    const group = groups[groups.findIndex(g => g.name === 'Visiting Scholars') + 1];
    const shelley = group.members.find(m => m.id === 'lab-manager-shelley-liu');
    const intro = shelley.biography.split('\n\n')[0];
    for (const [lang, heading] of [
        ['en', 'Lab manager'],
        ['zh-Hans', '实验室主管、产学研经理'],
        ['zh-Hant', '實驗室主管、產學研經理']
    ]) {
        assert.equal(translate(group.name, lang), heading);
        assert.ok(translate(intro, lang).includes(lang === 'en' ? 'Lab Manager' : heading));
    }
});

test('team and navigation labels use consistent academic terminology', () => {
    const { translate } = createTranslator(content);
    for (const [source, hans, hant] of [
        ['Project', '科研项目', '科研項目'],
        ['Advisory Panel', '顾问委员会', '顧問委員會'],
        ['Student Awards', '学生获奖', '學生獲獎'],
        ['Industry Partner', '产业合作伙伴', '產業合作夥伴'],
        ['Information coming soon.', '资料待更新', '資料待更新'],
        ['Visiting Scholars', '访问学者', '訪問學者'],
        ['Visiting Fellow', '访问研究员', '訪問研究員'],
        ['Former Postdoctoral Researchers', '往届博士后', '歷屆博士後'],
        ['Publications', '学术论文', '學術論文'],
        ['Latest News', '最新动态', '最新動態']
    ]) {
        assert.equal(translate(source, 'zh-Hans'), hans);
        assert.equal(translate(source, 'zh-Hant'), hant);
    }
});

test('Shelley Liu biography uses the updated funding and intellectual property wording in all three languages', () => {
    const { translate, registerProfiles } = createTranslator(content);
    registerProfiles(team);
    const member = team.categories.flatMap(category => category.subcategories.flatMap(group => group.members))
        .find(member => member.id === 'lab-manager-shelley-liu');
    const [, experience, responsibilities] = member.biography.split('\n\n');
    assert.match(experience, /funding of over a hundred million yuan/);
    assert.doesNotMatch(experience, /100 million RMB/);
    assert.match(responsibilities, /managing intellectual property and facilitating its commercialization/);
    assert.match(responsibilities, /among other duties\.$/);
    assert.match(translate(experience, 'zh-Hans'), /累计管理资金超亿元人民币。/);
    assert.match(translate(experience, 'zh-Hant'), /累計管理資金超億元人民幣。/);
    assert.match(translate(responsibilities, 'zh-Hans'), /知识产权管理与转化.*等职务。$/);
    assert.match(translate(responsibilities, 'zh-Hant'), /知識產權管理與轉化.*等職務。$/);
});

test('the homepage omits only the department head role and keeps the director’s full fellowships', () => {
    const { translate, registerProfiles } = createTranslator(content);
    registerProfiles(team);
    const member = team.categories.flatMap(category => category.subcategories.flatMap(group => group.members))
        .find(member => member.id === 'faculty-zydong');
    const home = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    const portrait = home.match(/class="director-portrait"[\s\S]*?<\/aside>/)[0];
    assert.ok(portrait.includes('id="member-' + member.id + '"'), 'home card is the return target from the profile');
    const lines = [...portrait.matchAll(/<(?:small|p)>([^<]+)<\/(?:small|p)>/g)].map(row => row[1]);
    const head = 'Head, Department of Electrical Engineering, City University of Hong Kong';
    const roles = member.role.map(role => role.text);
    assert.ok(roles.includes(head), 'the directory and profile still list the department head role');
    assert.deepEqual(lines, roles.filter(text => text !== head));
    for (const [text, hans, hant] of [
        ['Fellow of the Hong Kong Academy of Engineering (HKAE)', '香港工程院（HKAE）院士', '香港工程院（HKAE）院士'],
        ['Fellow of the Institute of Electrical and Electronics Engineers (IEEE)', '电气与电子工程师协会（IEEE）会士', '電機及電子工程師學會（IEEE）會士'],
        ['Fellow of the Hong Kong Institution of Engineers (HKIE)', '香港工程师学会（HKIE）资深会员', '香港工程師學會（HKIE）資深會員']
    ]) {
        assert.ok(portrait.includes(text), text);
        assert.deepEqual(member.role.filter(entry => entry.text === text), [{text, highlighted: true}]);
        assert.equal(translate(text, 'zh-Hans'), hans);
        assert.equal(translate(text, 'zh-Hant'), hant);
    }
    assert.match(member.biography, /Fellow of the Hong Kong Academy of Engineering and IEEE/);
    for (const language of ['zh-Hans', 'zh-Hant']) {
        assert.match(translate(member.biography, language), /香港工程院院士及 IEEE [会會]士/);
    }
});

test('Chaojie Li and Sunhua Huang have no school details in public data or translations', () => {
    const { translate, registerProfiles } = createTranslator(content);
    registerProfiles(team);
    const members = team.categories.flatMap(c => c.subcategories.flatMap(g => g.members));
    const school = /universit|college|institute of|department of|school|cityu|\.edu\b|\.ac\.|大[学學]|[学學]院|院校|學校|学校|城大/i;
    for (const id of ['faculty-lichaojie', 'faculty-huangsunhua']) {
        const member = members.find(m => m.id === id);
        assert.ok(member, id);
        assert.equal(member.education.length, 0);
        assert.equal(member.socialLinks.length, 0);
        assert.doesNotMatch(JSON.stringify([member, content.biographies[id]]), school);
        for (const language of ['zh-Hans', 'zh-Hant']) {
            for (const text of [member.title, ...member.role.map(r => r.text), ...member.interests]) {
                assert.doesNotMatch(translate(text, language), school);
            }
        }
    }
});

test('the director and faculty keep their university affiliations and translated biographies', () => {
    const { translate, registerProfiles } = createTranslator(content);
    registerProfiles(team);
    const members = team.categories.flatMap(c => c.subcategories.flatMap(g => g.members));
    for (const [id, en, hans, hant] of [
        ['faculty-zydong', 'City University of Hong Kong', '香港城市大学', '香港城市大學'],
        ['faculty-xuzhao', 'The Hong Kong Polytechnic University', '香港理工大学', '香港理工大學']
    ]) {
        const m = members.find(member => member.id === id);
        assert.ok(m.role.some(r => r.text.includes(en)), id);
        assert.ok(m.biography.includes(en), id);
        assert.ok(translate(m.biography, 'zh-Hans').includes(hans), id);
        assert.ok(translate(m.biography, 'zh-Hant').includes(hant), id);
    }
});

test('non-faculty roles and biographies omit school names in all three languages', () => {
    const { translate } = createTranslator(content);
    const school = /\b(?:universit(?:y|ies)|college|school|institute of technology|CityU(?:HK)?|PolyU|UNSW|NTU|HKUST|Stanford|Clare Hall)\b|大[学學]|[学學]校|城大|分校/i;
    for (const { name, members } of team.categories.flatMap(c => c.subcategories)) {
        if (name === 'Lab Director' || name === 'Faculty') continue;
        for (const member of members) {
            const bio = content.biographies[member.id];
            for (const text of [member.biography, ...bio['zh-Hans'], ...bio['zh-Hant']]) {
                assert.doesNotMatch(text, school, member.id);
            }
            for (const role of member.role || []) {
                for (const lang of ['en', 'zh-Hans', 'zh-Hant']) {
                    assert.doesNotMatch(translate(role.text, lang), school, member.id);
                }
            }
        }
    }
});

test('every current member has complete simplified and traditional profile translations', () => {
    const { translate, registerProfiles } = createTranslator(content);
    registerProfiles(team);
    for (const category of team.categories) {
        for (const group of category.subcategories) {
            for (const member of group.members) {
                const biography = content.biographies[member.id];
                assert.ok(biography, member.id);
                assert.equal(biography.fingerprint, fingerprint(member.biography));
                const text = [
                    ...(member.role || []).map(role => role.text),
                    ...(member.interests || []),
                    ...(member.education || []).flatMap(item => [item.degree, item.institution]),
                    ...member.biography.split(/\n\n+/).filter(paragraph => paragraph.trim())
                ];
                for (const source of text) {
                    for (const language of ['zh-Hans', 'zh-Hant']) {
                        assert.notEqual(translate(source, language), source, `${member.id}: ${language}: ${source}`);
                    }
                }
            }
        }
    }
});

test('research publication status and the punctuation after inline names are localised', () => {
    const study = fs.readFileSync(path.join(__dirname, '..', 'pages', 'research-details.html'), 'utf8');
    assert.doesNotMatch(study, /·\s+Online publication/);
    const { translate } = createTranslator(content);
    for (const lang of ['zh-Hans', 'zh-Hant']) {
        assert.equal(translate('.', lang), '。');
        assert.match(translate('Led by', lang), /由$/);
    }
    assert.equal(translate('.', 'en'), '.');
});

test('seminars translate the speaker details, title, abstract and biography in both variants', () => {
    const seminars = require('../data/seminars.json');
    for (const seminar of seminars) {
        const { translate, registerSeminar } = createTranslator(content);
        assert.ok(seminar['zh-Hans'] && seminar['zh-Hant'], seminar.id);
        registerSeminar(seminar);
        for (const field of ['title', 'abstract', 'biography', 'date', 'name', 'affiliation']) {
            const source = seminar[field] ?? seminar.speaker[field];
            assert.equal(translate(source, 'en'), source);
            for (const lang of ['zh-Hans', 'zh-Hant']) {
                const text = translate(source, lang);
                assert.equal(text, seminar[lang][field]);
                assert.match(text, /\p{Script=Han}/u);
            }
        }
    }
});

test('edited biographies cannot accidentally receive an outdated translation', () => {
    const { translate, registerProfiles } = createTranslator(content);
    const changed = structuredClone(team);
    const member = changed.categories[0].subcategories[0].members[0];
    member.biography += ' New research appointment.';
    registerProfiles(changed);
    assert.equal(translate(member.biography, 'zh-Hans'), member.biography);
});
