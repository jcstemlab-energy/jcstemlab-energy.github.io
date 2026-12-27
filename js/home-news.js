// The archive and homepage share the same stories. Optional card copy is in news.json.
(() => {
    'use strict';
    const grid = document.querySelector('.newsgrid');
    function node(tag, cls, text) {
        const el = document.createElement(tag);
        if (cls) el.className = cls;
        if (text) el.textContent = text;
        return el;
    }

    function image(src, alt = '') {
        const img = node('img');
        img.alt = alt;
        img.loading = 'lazy';
        img.src = src;
        return img;
    }

    function dialog(button, cls, closeLabel, date) {
        const panel = node('dialog', cls);
        const bar = node('div', 'boxbar');
        const close = node('button', 'close', '×');
        close.setAttribute('aria-label', closeLabel);
        close.onclick = () => panel.close();
        if (date) {
            bar.append(node('time', '', date), close);
            panel.append(bar);
        } else panel.append(close);
        button.setAttribute('aria-haspopup', 'dialog');
        button.onclick = () => panel.showModal();
        panel.addEventListener('click', event => {
            if (event.target !== panel) return;
            const rect = panel.getBoundingClientRect();
            if (event.clientX < rect.left || event.clientX > rect.right ||
                event.clientY < rect.top || event.clientY > rect.bottom) panel.close();
        });
        return panel;
    }

    function story(item, index) {
        const card = node('article', 'story s' + index);
        const open = node('button');
        const title = item.shortTitle || item.title;
        const date = item.eventDate || item.date;
        const images = item.images || [];
        if (images.length) {
            const cover = node('div', 'nimage');
            cover.append(image(images[0]));
            open.append(cover);
        }
        const copy = node('div', 'nbody');
        copy.append(node('time', '', date), node('h3', '', title));
        if (index === 0 && item.summary) copy.append(node('p', '', item.summary));
        open.append(copy);

        const box = dialog(open, 'storybox', 'Close news', date);
        const heading = node('h3', '', item.title);
        heading.id = 'story-title-' + index;
        box.setAttribute('aria-labelledby', heading.id);
        box.append(heading, node('p', '', item.content));
        const gallery = node('div', 'photos');
        images.forEach((src, i) => {
            const preview = node('button');
            preview.setAttribute('aria-label', 'Enlarge photo ' + (i + 1));
            preview.append(image(src, title));
            const viewer = dialog(preview, 'enlarge', 'Close photo');
            viewer.setAttribute('aria-label', title);
            viewer.append(image(src, title));
            gallery.append(preview, viewer);
        });
        box.append(gallery);
        for (const {text, url} of item.links || []) {
            if (!/^https?:\/\//i.test(url)) continue;
            const p = node('p');
            const a = node('a', '', text);
            a.href = url;
            p.append(a);
            box.append(p);
        }
        card.append(open, box);
        return card;
    }

    const all = document.body.classList.contains('news-archive');
    const awards = node('section', 'student-awards');
    awards.id = 'student-awards';
    const heading = node(all ? 'h2' : 'h3', '', 'Student Awards');
    heading.id = 'student-awards-title';
    awards.setAttribute('aria-labelledby', heading.id);
    awards.append(heading, node('p', 'section-note', 'Information coming soon.'));
    grid.after(awards);

    const source = new URL('../data/news.json', document.currentScript.src);
    function load() {
        return fetch(source).then(response => {
            if (!response.ok) throw Error(response.status);
            return response.json();
        }).then(items => grid.replaceChildren(...(all ? items : items.slice(0, 3)).map(story)))
        .catch(() => {
            const retry = node('button', 'plain', 'Reload news');
            retry.onclick = load;
            grid.replaceChildren(retry);
        });
    }
    load();
})();
