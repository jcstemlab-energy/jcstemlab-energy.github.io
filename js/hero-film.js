(() => {
    const hero = document.querySelector('.hero');
    const video = hero.querySelector('video');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced.matches || navigator.connection?.saveData) return;

    const cursor = hero.querySelector('.power-cursor');
    const points = cursor.querySelectorAll('i');
    const clip = hero.querySelector('#elapsed rect');
    const night = hero.querySelector('.night');
    const sunset = hero.querySelector('.sunset');
    const grain = hero.querySelector('.grain');

    // Existing SVG profiles have a sample every six minutes, with solar from 06 to 18.
    const series = ['#wind-day', '#sun-day', '#battery-day', '.clear-sky'].map(selector => {
        const path = hero.querySelector(selector).getAttribute('d');
        return Array.from(path.matchAll(/[ML][\d.]+ ([-.\d]+)/g), match => Number(match[1]));
    });

    function value(index, hour) {
        const position = (hour - (index === 1 || index === 3 ? 6 : 0)) * 10;
        const i = Math.floor(position);
        const y = series[index][i] ?? 259;
        return y + ((series[index][i + 1] ?? 259) - y) * (position - i);
    }

    // Keep the texture independent of the video, so it never softens the text or chart.
    const tile = document.createElement('canvas');
    tile.width = tile.height = 192;
    const ctx = tile.getContext('2d');
    const noise = ctx.createImageData(192, 192);
    for (let i = 0; i < noise.data.length; i += 4) {
        const grey = Math.random() * 255;
        noise.data.set([grey, grey, grey, 255], i);
    }
    ctx.putImageData(noise, 0, 0);
    grain.style.backgroundImage = 'url(' + tile.toDataURL() + ')';

    const pad = n => String(n).padStart(2, '0');
    let lastFrame = -1;
    let animation;
    function draw() {
        animation = requestAnimationFrame(draw);
        const frame = Math.floor(video.currentTime * 25);
        if (!video.videoWidth || frame === lastFrame || !video.duration) return;
        lastFrame = frame;
        const fraction = hero.demoTime ?? (video.currentTime / video.duration);
        const hour = fraction * 24;
        const minutes = Math.round(hour * 60);
        cursor.dataset.time = pad(Math.floor(minutes / 60)) + ':' + pad(minutes % 60);
        cursor.style.left = fraction * 100 + '%';
        clip.setAttribute('width', 4 + fraction * 600);
        points.forEach((point, i) => {
            point.hidden = i === 1 && (hour < 6 || hour > 18);
            point.style.top = value(i, hour) / 328 * 100 + '%';
        });

        const dusk = Math.abs(hour - 12) - 6;
        const darkness = (1 + Math.tanh(dusk * .85)) / 2;
        // Smooth cloud dips so the accelerated day does not flicker.
        let cloud = 0;
        for (let k = -6; k <= 6; k++) {
            const t = hour + k * .1;
            cloud += (7 - Math.abs(k)) * Math.max(0, value(1, t) - value(3, t));
        }
        night.style.opacity = .035 + .69 * darkness + .33 * Math.min(1, cloud / (49 * 77));
        sunset.style.opacity = .73 * Math.exp(-dusk * dusk / 2.15);
        if (frame % 2 === 0) {
            grain.style.transform = 'translate(' + Math.random() * 175 + 'px,' + Math.random() * 175 + 'px)';
        }
    }

    let visible = false;
    video.addEventListener('playing', () => {
        hero.classList.add('playing');
        cancelAnimationFrame(animation);
        draw();
    });
    video.addEventListener('pause', () => cancelAnimationFrame(animation));
    video.addEventListener('error', () => {
        cancelAnimationFrame(animation);
        hero.classList.remove('playing');
        video.hidden = true;
    });

    function updatePlayback() {
        if (!visible || document.hidden || reduced.matches) {
            video.pause();
            return;
        }
        if (!video.src) video.src = video.dataset.src;
        video.play().catch(() => {}); // Autoplay may be blocked; leave the poster in place.
    }
    document.addEventListener('visibilitychange', updatePlayback);
    reduced.addEventListener('change', updatePlayback);
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        updatePlayback();
    }).observe(hero);
})();
