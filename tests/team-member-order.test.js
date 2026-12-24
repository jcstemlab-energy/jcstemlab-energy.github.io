const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const teamData = JSON.parse(
    fs.readFileSync(path.resolve(__dirname, '..', 'data', 'team-members.json'), 'utf8')
);
const indexHtml = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');
const meetOurTeam = teamData.categories.find(category => category.name === 'Meet Our Team');

function membersIn(subcategoryName) {
    const subcategory = meetOurTeam.subcategories.find(item => item.name === subcategoryName);
    return subcategory ? subcategory.members : [];
}

test('Shelley Liu is listed once in the supervisor section immediately after Visiting Scholars', () => {
    const heading = 'Lab manager';
    const groups = meetOurTeam.subcategories;
    assert.deepEqual(groups.map(group => group.name), [
        'Lab Director', 'Faculty', 'Postdoctoral Researchers', 'Current PhD Students',
        'Current MPhil Students', 'Visiting Scholars', heading, 'Research Finance Assistant',
        'Former Postdoctoral Researchers'
    ]);
    const entries = groups.flatMap(group => group.members
        .filter(member => member.title === 'Shelley Liu' || member.id === 'lab-manager-shelley-liu')
        .map(member => [group.name, member.id, member.title]));
    assert.deepEqual(entries, [[heading, 'lab-manager-shelley-liu', 'Shelley Liu']]);
});

test('postdoctoral researchers follow the approved order', () => {
    assert.deepEqual(
        membersIn('Postdoctoral Researchers').map(member => member.title),
        [
            'Dr. JIA, Yubin',
            'Dr. ZHANG, Zhijun',
            'Dr. CHENG, Yuheng',
            'Dr. LIN, Zhihao',
            'Dr. LIU, Boxin',
            'Dr. MENG, Xiangyu',
            'Dr. MI, Zhongjie',
            'Dr. PAN, Chunyang',
            'Dr. ZHAO, Qianlin',
            'Dr. ZHENG, Zuqing'
        ]
    );
});

test('Wang and Wong are listed only among former postdoctoral researchers', () => {
    for (const id of ['postdoc-tianjing-wang', 'postdoc-yuk-sum-wong']) {
        const categories = meetOurTeam.subcategories.flatMap(({name, members}) =>
            members.filter(member => member.id === id).map(() => name)
        );
        assert.deepEqual(categories, ['Former Postdoctoral Researchers'], id);
    }
});

test('Mr. HUANG, Zuliang belongs to the 25 Spring cohort', () => {
    const member = membersIn('Current PhD Students').find(
        item => item.title === 'Mr. HUANG, Zuliang'
    );

    assert.deepEqual(member.role[0], {
        text: 'PhD Student @ 25 Spring',
        highlighted: true
    });
});

test('Mr. HE, Yuzhe starts in 26 Summer and Ms. BAI, Jiayi in 26 Fall', () => {
    for (const [id, term] of [['phd26-heyuzhe', '26 Summer'], ['phd26-baijiayi', '26 Fall']]) {
        const member = membersIn('Current PhD Students').find(item => item.id === id);
        assert.ok(member, id);
        assert.deepEqual(member.role[0], {
            text: `PhD Student @ ${term}`,
            highlighted: true
        }, id);
    }
});

test('current PhD students are ordered by entry cohort and then surname', () => {
    assert.deepEqual(
        membersIn('Current PhD Students').map(member => member.title),
        [
            'Ms. LI, Tong',
            'Mr. HUANG, Zuliang',
            'Mr. LUO, Chenxiang',
            'Mr. WANG, Haosheng',
            'Mr. WANG, Jialiang',
            'Mr. ZHANG, Yuchi',
            'Ms. ZHAO, Yue',
            'Mr. ZHOU, Yujie',
            'Mr. DUAN, Juntao',
            'Mr. HU, Jiaxiang',
            'Mr. HE, Yuzhe',
            'Mr. WANG, Bo',
            'Ms. BAI, Jiayi',
            'Mr. DUAN, Zehao',
            'Mr. LIU, Yuheng',
            'Ms. TAO, Yiying',
            'Mr. ZHANG, Tao',
            'Mr. LEI, Jiale'
        ]
    );
});

test('new profiles use their listed appointments and show only supplied portraits', () => {
    const all = meetOurTeam.subcategories.flatMap(group => group.members);
    for (const [id, group, position, pending = false] of [
        ['faculty-yuanliang', 'Faculty', 'Associate Professor'],
        ['faculty-wangjian', 'Faculty', 'Associate Professor'],
        ['faculty-qujiaqi', 'Faculty', 'Hong Kong Scholar, Associate Professor'],
        ['postdoc-qianlin-zhao', 'Postdoctoral Researchers', 'Postdoctoral Research Fellow'],
        ['postdoc-xiangyu-meng', 'Postdoctoral Researchers', 'Postdoctoral Research Fellow'],
        ['postdoc-boxin-liu', 'Postdoctoral Researchers', 'Postdoctoral Research Fellow'],
        ['postdoc-zhongjie-mi', 'Postdoctoral Researchers', 'Postdoctoral Research Fellow'],
        ['phd26-duanzehao', 'Current PhD Students', 'PhD Student @ 26 Fall'],
        ['mphil-wanghaozhe', 'Current MPhil Students', 'MPhil Student'],
        ['phd25-zhaoyue', 'Current PhD Students', 'PhD Student @ 25 Fall'],
        ['phd25-wangjialiang', 'Current PhD Students', 'PhD Student @ 25 Fall', true],
        ['phd26-zhangtao', 'Current PhD Students', 'PhD Student @ 26 Fall'],
        ['visitor-daipeipei', 'Visiting Scholars', 'Visiting Fellow']
    ]) {
        const matches = all.filter(member => member.id === id);
        assert.equal(matches.length, 1, id);
        const [member] = matches;
        assert.ok(membersIn(group).includes(member), id);
        assert.deepEqual(member.role[0], { text: position, highlighted: true });
        assert.equal(Boolean(member.avatarPending), pending, id);
        if (!pending) assert.ok(fs.existsSync(path.resolve(__dirname, '..', member.avatar)), id);
        assert.ok(member.socialLinks.every(link => /^(mailto:|https:\/\/)/.test(link.url)), id);
    }
});

test('homepage preserves the approved category and member order from team data', () => {
    assert.doesNotMatch(indexHtml, /(?:members|subcategories)\.sort\s*\(/);
});
