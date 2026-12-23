// Both team views use the same registry, including its display order and pending portraits.
(() => {
    'use strict';
    const directory = document.getElementById('directory');
    const target = directory || document.querySelector('#team .groups');
    if (!target) return;

    const root = new URL('../', document.currentScript.src);
    const picker = document.getElementById('choice');
    const anchors = {
        'Lab Director': 'director',
        'Faculty': 'faculty',
        'Laboratory Supervisor and Industry-Academia-Research Manager': 'lab-manager',
        'Postdoctoral Researchers': 'postdocs',
        'Current PhD Students': 'phd',
        'Current MPhil Students': 'mphil',
        'Visitors': 'visitors',
        'Former Postdoctoral Researchers': 'former-postdocs'
    };

    function node(tag, className, text) {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (text) element.textContent = text;
        return element;
    }

    function link(href, text, className) {
        const a = node('a', className, text);
        a.href = href;
        return a;
    }

    function profile(member) {
        const url = new URL('data/people/profile.html', root);
        url.searchParams.set('id', member.id);
        url.searchParams.set('from', directory ? 'directory' : 'team');
        return url.href;
    }

    function card(member, director) {
        const hasPhoto = member.avatar && !member.avatarPending;
        const article = node('article', hasPhoto ? 'person portrait' : 'person pending');
        article.id = 'member-' + member.id;
        if (hasPhoto) {
            const photo = link(profile(member), '', 'photo');
            const avatar = node('img');
            avatar.alt = member.title;
            avatar.width = avatar.height = 320;
            avatar.loading = director ? 'eager' : 'lazy';
            if (member.avatarPosition) avatar.style.objectPosition = member.avatarPosition;
            avatar.src = new URL(member.avatar, root);
            photo.append(avatar);
            article.append(photo);
        }
        const bio = node('div', 'bio');
        if (director) bio.append(node('div', 'director-label', 'Lab Director'));
        const heading = node('h3');
        heading.append(link(profile(member), member.title));
        bio.append(heading);
        for (const role of member.role || []) {
            if (director && role.text === 'Lab Director') continue;
            bio.append(node('p', role.highlighted ? 'rank' : '', role.text));
        }
        const addresses = node('div', 'addresses');
        for (const item of member.socialLinks || []) {
            if (!/^(https?:\/\/|mailto:|tel:)/i.test(item.url)) continue;
            const contact = link(item.url);
            contact.title = item.title || item.type;
            contact.setAttribute('aria-label', contact.title);
            const icon = node('i', item.icon || 'fas fa-link');
            icon.setAttribute('aria-hidden', 'true');
            contact.append(icon);
            addresses.append(contact);
        }
        if (addresses.childElementCount) bio.append(addresses);
        article.append(bio);
        return article;
    }

    function groupView(group) {
        const id = anchors[group.name] || group.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        if (!directory) {
            const details = node('details', 'roster');
            const names = node('div');
            for (const member of group.members) {
                const name = link(profile(member), member.title);
                name.id = 'member-' + member.id;
                names.append(name);
            }
            details.append(node('summary', '', group.name), names);
            return details;
        }
        const section = node('section', 'group');
        section.id = id;
        const title = node('div', 'ruled');
        title.append(node('h2', '', group.name));
        const people = node('div', 'members');
        for (const member of group.members) people.append(card(member, id === 'director'));
        section.append(title, people);
        picker.add(new Option(group.name, id));
        return section;
    }

    async function load() {
        try {
            const response = await fetch(new URL('data/team-members.json?v=bai26fall', root));
            if (!response.ok) throw Error(response.status);
            const {categories} = await response.json();
            const groups = categories.flatMap(c => c.subcategories)
                .filter(g => g.members.length && (directory || g.name !== 'Lab Director'));
            if (!groups.length) throw Error('No members');
            target.replaceChildren(...groups.map(groupView));
            if (picker) {
                picker.onchange = () => {
                    if (picker.value) location.hash = picker.value;
                    picker.selectedIndex = 0;
                };
            }
            const selected = document.getElementById(location.hash.slice(1));
            if (selected && target.contains(selected)) {
                const roster = selected.closest('details');
                if (roster) roster.open = true;
                selected.scrollIntoView({behavior:'instant', block: roster ? 'center' : 'start'});
            }
        } catch (error) {
            console.error('Team:', error);
            const retry = node('button', 'plain', 'Reload team members');
            retry.onclick = load;
            target.replaceChildren(retry);
        }
    }
    load();
})();
