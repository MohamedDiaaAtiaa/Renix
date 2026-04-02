/* ═══════════════════════════════════════════════════════════
   RENIX — PORTFOLIO APPLICATION
   ═══════════════════════════════════════════════════════════ */

(function () {
    'use strict';

    // ─── STORAGE KEYS ────────────────────────────────────────
    const STORAGE = {
        ITEMS: 'renix_portfolio_items',
        SUBMISSIONS: 'renix_submissions',
        SETTINGS: 'renix_settings',
    };

    // ─── SEED DATA ───────────────────────────────────────────
    function seedDemoData() {
        if (localStorage.getItem(STORAGE.ITEMS)) return;

        const items = [
            {
                id: 'demo-1',
                title: 'Medieval Castle Build',
                description: 'A massive medieval castle featuring detailed interiors, towers, and a working drawbridge system. Built with custom meshes and lighting.',
                mediaList: [
                    { type: 'image', data: generatePlaceholder(800, 500, '#1a0a2e', '#6d28d9', '🏰 Castle Front') },
                    { type: 'image', data: generatePlaceholder(800, 500, '#1a0a2e', '#9333ea', '🏰 Castle Interior') },
                    { type: 'image', data: generatePlaceholder(800, 500, '#1a0a2e', '#a855f7', '🏰 Castle Tower') },
                ],
                price: '5000',
                currency: 'robux',
                forSale: true,
                date: '2026-03-15',
            },
            {
                id: 'demo-2',
                title: 'Neon City Map',
                description: 'Cyberpunk-themed city with neon lights, animated billboards, and an immersive night atmosphere.',
                mediaList: [
                    { type: 'image', data: generatePlaceholder(800, 500, '#0a1628', '#3b82f6', '🌃 Neon City') },
                    { type: 'image', data: generatePlaceholder(800, 500, '#0a1628', '#60a5fa', '🌃 City Streets') },
                ],
                price: '8500',
                currency: 'robux',
                forSale: true,
                date: '2026-02-20',
            },
            {
                id: 'demo-3',
                title: 'Fantasy Forest Map',
                description: 'Enchanted forest with glowing flora, particle effects, ambient sounds, and hidden pathways.',
                mediaList: [
                    { type: 'image', data: generatePlaceholder(800, 500, '#0a2818', '#22c55e', '🌲 Forest') },
                ],
                price: '',
                currency: 'robux',
                forSale: false,
                date: '2026-01-10',
            },
            {
                id: 'demo-4',
                title: 'Space Station Interior',
                description: 'Sci-fi space station with working airlocks, zero-gravity zones, and holographic displays. Includes scripted event system.',
                mediaList: [
                    { type: 'image', data: generatePlaceholder(800, 500, '#0d0d1a', '#8b5cf6', '🚀 Space Main') },
                    { type: 'image', data: generatePlaceholder(800, 500, '#0d0d1a', '#6366f1', '🚀 Control Room') },
                ],
                price: '25',
                currency: 'usd',
                forSale: true,
                date: '2026-03-28',
            },
        ];

        localStorage.setItem(STORAGE.ITEMS, JSON.stringify(items));
    }

    function generatePlaceholder(w, h, bg, accent, label) {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');

        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, bg);
        grad.addColorStop(1, accent);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        ctx.lineWidth = 1;
        for (let x = 0; x < w; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
        for (let y = 0; y < h; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

        const circGrad = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, 160);
        circGrad.addColorStop(0, accent + '40');
        circGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = circGrad;
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 32px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, w / 2, h / 2);

        return canvas.toDataURL('image/png');
    }

    // ─── INIT ────────────────────────────────────────────────
    seedDemoData();

    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

    // State
    let currentFilter = 'all';
    let currentSort = 'newest';

    // Gallery state (for scrolling through an item's media)
    let galleryMediaList = [];
    let galleryIndex = 0;
    let galleryItemTitle = '';

    // ─── HELPERS ─────────────────────────────────────────────
    function getItems() {
        try { return JSON.parse(localStorage.getItem(STORAGE.ITEMS)) || []; }
        catch { return []; }
    }

    // Backward compat: convert old single-media items to mediaList
    function normalizeItem(item) {
        if (!item.mediaList && item.media) {
            item.mediaList = [{ type: item.type || 'image', data: item.media }];
        }
        if (!item.mediaList) item.mediaList = [];
        return item;
    }

    function escHtml(str) {
        const div = document.createElement('div');
        div.textContent = str || '';
        return div.innerHTML;
    }

    function formatTime(sec) {
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return `${m}:${s.toString().padStart(2, '0')}`;
    }

    // ─── APPLY SETTINGS ──────────────────────────────────────
    function applySettings() {
        try {
            const settings = JSON.parse(localStorage.getItem(STORAGE.SETTINGS) || '{}');
            const taglineEl = $('#heroTagline');
            const aboutEl = $('#heroAbout');

            if (settings.tagline) {
                taglineEl.textContent = settings.tagline;
            }
            if (settings.about) {
                aboutEl.textContent = settings.about;
                aboutEl.style.display = '';
            } else {
                aboutEl.style.display = 'none';
            }
        } catch (e) { /* ignore */ }
    }

    // ─── PORTFOLIO RENDERING ─────────────────────────────────
    function renderPortfolio() {
        const grid = $('#portfolioGrid');
        const empty = $('#emptyState');
        let items = getItems().map(normalizeItem);

        // Filter
        if (currentFilter === 'sale') items = items.filter(i => i.forSale);

        // Sort
        items.sort((a, b) => {
            switch (currentSort) {
                case 'newest': return new Date(b.date) - new Date(a.date);
                case 'oldest': return new Date(a.date) - new Date(b.date);
                case 'price-low': return (parseFloat(a.price) || 0) - (parseFloat(b.price) || 0);
                case 'price-high': return (parseFloat(b.price) || 0) - (parseFloat(a.price) || 0);
                default: return 0;
            }
        });

        if (items.length === 0) {
            grid.innerHTML = '';
            empty.style.display = 'block';
            return;
        }

        empty.style.display = 'none';

        grid.innerHTML = items.map((item, i) => {
            const priceTag = item.forSale && item.price
                ? `<div class="p-card__price">
                       ${item.currency === 'robux' ? '<span class="robux-icon"></span>' : '$'}
                       ${Number(item.price).toLocaleString()}${item.currency === 'robux' ? ' R$' : ' USD'}
                   </div>`
                : '';

            const buyBtn = item.forSale
                ? `<button class="p-card__buy-btn" onclick="window.renix.openContact('${item.id}','${escHtml(item.title)}')">Contact to Buy</button>`
                : '';

            // Show first media as thumbnail
            const firstMedia = item.mediaList[0];
            const mediaCount = item.mediaList.length;
            let mediaHtml = '';
            let hasVideo = item.mediaList.some(m => m.type === 'video');

            if (firstMedia) {
                if (firstMedia.type === 'video') {
                    mediaHtml = `<video src="${firstMedia.data}" muted preload="metadata"></video>`;
                } else {
                    mediaHtml = `<img src="${firstMedia.data}" alt="${escHtml(item.title)}" loading="lazy">`;
                }
            }

            // Badge showing media count
            let badge = '';
            if (mediaCount > 1) {
                badge = `<div class="p-card__play-badge">
                    <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
                    ${mediaCount} items
                </div>`;
            } else if (hasVideo) {
                badge = `<div class="p-card__play-badge">
                    <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><polygon points="5,3 19,12 5,21"/></svg>
                    Video
                </div>`;
            }

            const overlayIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>`;

            return `
                <div class="p-card" style="animation-delay:${i * 0.08}s" data-id="${item.id}">
                    <div class="p-card__media" onclick="window.renix.openGallery('${item.id}')">
                        ${mediaHtml}
                        ${badge}
                        <div class="p-card__media-overlay">${overlayIcon}</div>
                    </div>
                    <div class="p-card__body">
                        <h3 class="p-card__title">${escHtml(item.title)}</h3>
                        <p class="p-card__desc">${escHtml(item.description)}</p>
                        <div class="p-card__footer">
                            ${priceTag}
                            ${buyBtn}
                        </div>
                    </div>
                </div>`;
        }).join('');
    }

    // ─── FILTERS & SORT ──────────────────────────────────────
    $$('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            $$('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderPortfolio();
        });
    });

    $('#sortSelect').addEventListener('change', (e) => {
        currentSort = e.target.value;
        renderPortfolio();
    });

    // ─── UNIFIED GALLERY (Images + Videos) ───────────────────
    const gallery = $('#gallery');
    const galleryContent = $('#galleryContent');
    const galleryCaption = $('#galleryCaption');
    const galleryCounter = $('#galleryCounter');

    function openGallery(itemId) {
        const items = getItems().map(normalizeItem);
        const item = items.find(i => i.id === itemId);
        if (!item || !item.mediaList.length) return;

        galleryMediaList = item.mediaList;
        galleryItemTitle = item.title;
        galleryIndex = 0;

        renderGallerySlide();
        gallery.classList.add('active');
        gallery.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    }

    function renderGallerySlide() {
        const media = galleryMediaList[galleryIndex];
        if (!media) return;

        // Stop any playing video before switching
        const oldVideo = galleryContent.querySelector('video');
        if (oldVideo) { oldVideo.pause(); oldVideo.src = ''; }

        if (media.type === 'video') {
            galleryContent.innerHTML = `
                <video id="galleryVideo" class="gallery__video" controls autoplay>
                    <source src="${media.data}">
                </video>`;
        } else {
            galleryContent.innerHTML = `
                <img src="${media.data}" alt="${escHtml(galleryItemTitle)}" class="gallery__img">`;
        }

        galleryCaption.textContent = galleryItemTitle;
        galleryCounter.textContent = galleryMediaList.length > 1
            ? `${galleryIndex + 1} / ${galleryMediaList.length}`
            : '';

        // Show/hide prev/next based on media count
        const prevBtn = $('.gallery__prev');
        const nextBtn = $('.gallery__next');
        if (galleryMediaList.length <= 1) {
            prevBtn.style.display = 'none';
            nextBtn.style.display = 'none';
        } else {
            prevBtn.style.display = '';
            nextBtn.style.display = '';
        }
    }

    function closeGallery() {
        const oldVideo = galleryContent.querySelector('video');
        if (oldVideo) { oldVideo.pause(); oldVideo.src = ''; }

        gallery.classList.remove('active');
        gallery.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        galleryContent.innerHTML = '';
    }

    function galleryPrev() {
        galleryIndex = (galleryIndex - 1 + galleryMediaList.length) % galleryMediaList.length;
        renderGallerySlide();
    }

    function galleryNext() {
        galleryIndex = (galleryIndex + 1) % galleryMediaList.length;
        renderGallerySlide();
    }

    $('.gallery__close').addEventListener('click', closeGallery);
    $('.gallery__prev').addEventListener('click', galleryPrev);
    $('.gallery__next').addEventListener('click', galleryNext);
    gallery.addEventListener('click', (e) => {
        if (e.target === gallery) closeGallery();
    });

    // ─── CONTACT MODAL (for "Contact to Buy") ────────────────
    const contactModal = $('#contactModal');
    const contactForm = $('#contactForm');
    const contactSuccess = $('#contactSuccess');

    function openContact(itemId, itemTitle) {
        $('#contactItemId').value = itemId || '';
        $('#contactItemRef').textContent = itemTitle ? `Re: ${itemTitle}` : '';
        contactForm.style.display = '';
        contactSuccess.style.display = 'none';
        contactModal.classList.add('active');
        contactModal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    }

    function closeContact() {
        contactModal.classList.remove('active');
        contactModal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        contactForm.reset();
    }

    $('.contact-modal__close').addEventListener('click', closeContact);
    contactModal.addEventListener('click', (e) => {
        if (e.target === contactModal) closeContact();
    });

    contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(contactForm);
        const submission = {
            id: 'sub-' + Date.now(),
            itemId: fd.get('itemId'),
            name: fd.get('name'),
            contact: fd.get('contact'),
            message: fd.get('message'),
            date: new Date().toISOString(),
        };

        const items = getItems();
        const refItem = items.find(i => i.id === submission.itemId);
        submission.itemTitle = refItem ? refItem.title : 'General Inquiry';

        const subs = JSON.parse(localStorage.getItem(STORAGE.SUBMISSIONS) || '[]');
        subs.push(submission);
        localStorage.setItem(STORAGE.SUBMISSIONS, JSON.stringify(subs));

        contactForm.style.display = 'none';
        contactSuccess.style.display = 'block';

        setTimeout(closeContact, 2500);
        showToast('Inquiry sent successfully!');
    });

    // ─── SITE CONTACT FORM (inline section) ──────────────────
    const siteContactForm = $('#siteContactForm');
    const siteContactSuccess = $('#siteContactSuccess');

    siteContactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(siteContactForm);
        const submission = {
            id: 'sub-' + Date.now(),
            itemId: '',
            name: fd.get('name'),
            contact: fd.get('contact'),
            message: fd.get('message'),
            itemTitle: 'General Inquiry',
            date: new Date().toISOString(),
        };

        const subs = JSON.parse(localStorage.getItem(STORAGE.SUBMISSIONS) || '[]');
        subs.push(submission);
        localStorage.setItem(STORAGE.SUBMISSIONS, JSON.stringify(subs));

        siteContactForm.style.display = 'none';
        siteContactSuccess.style.display = 'block';

        setTimeout(() => {
            siteContactForm.style.display = '';
            siteContactSuccess.style.display = 'none';
            siteContactForm.reset();
        }, 3500);

        showToast('Message sent successfully!');
    });

    // ─── KEYBOARD NAV ────────────────────────────────────────
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (gallery.classList.contains('active')) closeGallery();
            if (contactModal.classList.contains('active')) closeContact();
        }
        if (gallery.classList.contains('active')) {
            if (e.key === 'ArrowLeft') galleryPrev();
            if (e.key === 'ArrowRight') galleryNext();
        }
    });

    // ─── TOAST ───────────────────────────────────────────────
    function showToast(msg) {
        const toast = $('#toast');
        toast.textContent = msg;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3000);
    }

    // ─── PUBLIC API ──────────────────────────────────────────
    window.renix = {
        openGallery,
        openContact,
    };

    // ─── INITIAL RENDER ──────────────────────────────────────
    applySettings();
    renderPortfolio();

    // Listen for storage changes from admin panel
    window.addEventListener('storage', () => {
        applySettings();
        renderPortfolio();
    });

})();
