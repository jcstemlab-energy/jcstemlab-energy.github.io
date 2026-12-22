// One source for the homepage previews and their shareable detail pages.
(() => {
    'use strict';

    const grid = document.getElementById('research-areas-container');
    const article = document.getElementById('research-content');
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
