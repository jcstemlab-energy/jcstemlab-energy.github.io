// Keep static homepage links in sync and serve the selected study at its original URL.
(() => {
    'use strict';

    const grid = document.getElementById('research-areas-container');
    const article = document.getElementById('research-content');
    if (article && document.querySelector('template[data-category]')) {
        mountStudy();
        return;
    }

    // The template contains the copy, artwork references and bibliography together.
    // Moving just the selected fragment into the DOM avoids requests for the other topics.
    function mountStudy() {
        const one = selector => document.querySelector(selector);
        const nodes = selector => Array.from(document.querySelectorAll(selector));
        const params = new URLSearchParams(location.search);
        const key = params.get('category');
        const template = nodes('template[data-category]').find(node =>
            node.dataset.category === key || node.dataset.name === key);
        if (template) {
            document.body.dataset.study = template.dataset.category;
            article.replaceChildren(template.content);
        } else if (key) {
            one('#research-error').hidden = false;
        }

        const menu = one('.menu');
        const nav = one('#global');
        const viewer = one('dialog');
        const words = nodes('[data-cn]');
        for (const node of words) {
            node.dataset.en = node.tagName === 'IMG' ? node.alt : node.textContent;
        }
        function setLanguage(code, updateURL) {
            if (!['zh-Hans', 'zh-Hant', 'en'].includes(code)) code = 'en';
            document.documentElement.lang = code;
            const field = code === 'en' ? 'en' : code === 'zh-Hans' ? 'cn' : 'hk';
            for (const node of words) {
                if (node.tagName === 'IMG') node.alt = node.dataset[field];
                else node.textContent = node.dataset[field];
            }
            const labName = {en:'JC STEM Lab of Future Energy Systems', cn:'赛马会未来能源系统创科实验室', hk:'賽馬會未來能源系統創科實驗室'};
            document.title = one('h1').textContent + ' | ' + labName[field];
            nav.setAttribute('aria-label', {en:'Main navigation', cn:'主导航', hk:'主導覽'}[field]);
            nodes('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === code)));
            nodes('[data-site]').forEach(a => a.href = '../index.html?lang=' + code + '#' + a.dataset.site);
            for (const a of nodes('[data-profile], .endlinks a:last-child')) {
                const profile = new URL('../data/people/profile.html', location.href);
                profile.searchParams.set('id', a.dataset.profile || 'faculty-zydong');
                profile.searchParams.set('lang', code);
                if (template) {
                    profile.searchParams.set('from', 'study');
                    profile.searchParams.set('study', template.dataset.category);
                    const paper = a.closest('.paper');
                    if (paper?.id) profile.searchParams.set('paper', paper.id);
                }
                a.href = profile.href;
            }
            for (const a of nodes('.alternative')) {
                const url = new URL(a.href);
                url.searchParams.set('lang', code);
                a.href = url.href;
            }
            one('.close').setAttribute('aria-label', {en:'Close', hk:'關閉', cn:'关闭'}[field]);
            menu.setAttribute('aria-label', {en:'Menu', hk:'選單', cn:'菜单'}[field]);
            viewer.setAttribute('aria-label', {en:'Research figure', cn:'研究配图', hk:'研究配圖'}[field]);
            if (updateURL) {
                const url = new URL(location.href);
                url.searchParams.set('lang', code);
                history.replaceState(null, '', url);
            }
            try { localStorage.setItem('jcstemlab-language', code); } catch { /* Private mode */ }
        }
        let language = params.get('lang');
        if (!language) {
            try { language = localStorage.getItem('jcstemlab-language'); } catch { /* Default to English */ }
        }
        setLanguage(language, false);
        nodes('[data-lang]').forEach(b => b.onclick = () => setLanguage(b.dataset.lang, true));

        function revealPaper(hash) {
            const paper = hash && document.getElementById(hash.slice(1));
            if (!paper || !paper.classList.contains('paper')) return;
            paper.closest('details').open = true;
            return paper;
        }
        nodes('.cite').forEach(a => a.addEventListener('click', () => revealPaper(a.hash)));
        revealPaper(location.hash)?.scrollIntoView({behavior:'instant'});
        window.addEventListener('hashchange', () => revealPaper(location.hash));
        menu.onclick = () => menu.setAttribute('aria-expanded', String(nav.classList.toggle('open')));
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && nav.classList.contains('open')) {
                menu.click();
                menu.focus();
            }
        });
        const preview = one('dialog img');
        for (const link of nodes('figure button')) {
            link.onclick = () => {
                if (!viewer.showModal) {
                    location.assign(link.dataset.src);
                    return;
                }
                preview.alt = link.querySelector('img')?.alt || link.querySelector('.details').textContent;
                preview.src = link.dataset.src;
                one('dialog p').textContent = preview.alt;
                viewer.showModal();
            };
        }
        one('.close').onclick = () => viewer.close();
        viewer.onclick = event => { if (event.target === viewer) viewer.close(); };
    }

    // Legacy pages may still point at the original JSON-backed markup.
    const source = new URL('../data/research.json?v=20261222b', document.currentScript.src);

    function syncLanguage() {
        const links = document.querySelectorAll('.research-card, .back-to-research, .research-detail .logo-link');
        for (const link of links) {
            const url = new URL(link.href);
            url.searchParams.set('lang', document.documentElement.lang);
            link.href = url.href;
        }
    }

    function renderCards(areas) {
        const template = document.getElementById('research-card-template');
        const cards = document.createDocumentFragment();
        for (const [name, area] of Object.entries(areas)) {
            // Resolve the relative link against the page, not the template's about:blank document.
            const card = document.importNode(template.content.firstElementChild, true);
            card.search = new URLSearchParams({ category: area.slug });
            card.querySelector('i').className = area.icon;
            const title = card.querySelector('h3');
            title.textContent = name;
            title.id = 'research-' + area.slug;
            card.setAttribute('aria-labelledby', title.id);
            const list = card.querySelector('ul');
            for (const topic of Object.keys(area.topics)) {
                const item = document.createElement('li');
                item.textContent = topic;
                list.appendChild(item);
            }
            cards.appendChild(card);
        }
        grid.replaceChildren(cards);
    }

    function renderDetail(areas) {
        const category = new URLSearchParams(location.search).get('category');
        // Existing links may use the full English name instead of a slug.
        const entry = Object.entries(areas).find(([name, area]) => category === area.slug || category === name);
        if (!entry) {
            document.getElementById('research-error').hidden = false;
            return;
        }

        const [name, area] = entry;
        document.title = name + ' | JC STEM Lab of Future Energy Systems';
        article.querySelector('i').className = area.icon;
        article.querySelector('h1').textContent = name;
        article.querySelector('header p').textContent = area.summary;
        const topics = article.querySelector('.research-topic-grid');
        for (const [topic, description] of Object.entries(area.topics)) {
            const section = document.createElement('section');
            const title = document.createElement('h2');
            title.textContent = topic;
            const text = document.createElement('p');
            text.textContent = description;
            section.append(title, text);
            topics.appendChild(section);
        }
        article.querySelector('.research-programme h3').textContent = area.programme.title;
        article.querySelector('.research-programme p').textContent = area.programme.description;
        article.hidden = false;
    }

    // Direct links and the return link should work even when storage is disabled.
    new MutationObserver(syncLanguage).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    syncLanguage();
    // New homepages already contain real links. Only older cached templates need renderCards.
    if (grid && grid.querySelector('.research-card')) return;
    fetch(source)
        .then(response => {
            if (!response.ok) throw new Error('Research data: ' + response.status);
            return response.json();
        })
        .then(areas => {
            if (grid) renderCards(areas);
            else renderDetail(areas);
            syncLanguage();
        })
        .catch(error => {
            console.error(error);
            if (grid) grid.textContent = 'Research topics could not be loaded. Please refresh the page.';
            else document.getElementById('research-error').hidden = false;
        });
})();
