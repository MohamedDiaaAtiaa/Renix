/* ═══════════════════════════════════════════════════════════
   RENIX — ADMIN PANEL
   ═══════════════════════════════════════════════════════════ */

(function () {
    'use strict';

    const PASSWORD = 'QwErAsDzX@2026';

    const STORAGE = {
        ITEMS: 'renix_portfolio_items',
        SUBMISSIONS: 'renix_submissions',
        SETTINGS: 'renix_settings',
    };

    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => [...document.querySelectorAll(sel)];

    // ─── PASSWORD GATE ───────────────────────────────────────
    window.adminLogin = function () {
        const input = $('#adminPassword');
        const error = $('#adminError');
        if (input.value === PASSWORD) {
            $('#adminGate').style.display = 'none';
            $('#adminPanel').classList.add('active');
            loadItems();
            loadSubmissions();
            loadSettings();
        } else {
            error.style.display = 'block';
            input.value = '';
            input.focus();
        }
    };

    $('#adminPassword').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') window.adminLogin();
    });

    // ─── TABS ────────────────────────────────────────────────
    $$('.admin-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            $$('.admin-tab').forEach(t => t.classList.remove('active'));
            $$('.admin-section').forEach(s => s.classList.remove('active'));
            tab.classList.add('active');
            $(`#tab-${tab.dataset.tab}`).classList.add('active');
        });
    });

    // ─── STATE ───────────────────────────────────────────────
    // Pending media list: array of { type: 'image'|'video', data: base64 }
    let pendingMediaList = [];

    function getItems() {
        try { return JSON.parse(localStorage.getItem(STORAGE.ITEMS)) || []; }
        catch { return []; }
    }

    // Backward compat
    function normalizeItem(item) {
        if (!item.mediaList && item.media) {
            item.mediaList = [{ type: item.type || 'image', data: item.media }];
        }
        if (!item.mediaList) item.mediaList = [];
        return item;
    }

    // ─── FILE UPLOAD (multiple) ──────────────────────────────
    const fileInput = $('#itemFile');
    const fileName = $('#fileName');

    fileInput.addEventListener('change', (e) => {
        const files = [...e.target.files];
        if (!files.length) return;

        let processed = 0;
        const total = files.length;

        files.forEach(file => {
            if (file.size > 5 * 1024 * 1024) {
                showToast(`"${file.name}" is too large (max 5MB). Skipped.`);
                processed++;
                return;
            }

            const reader = new FileReader();
            reader.onload = () => {
                const type = file.type.startsWith('video') ? 'video' : 'image';
                pendingMediaList.push({ type, data: reader.result });
                processed++;
                if (processed === total) {
                    fileName.textContent = `${pendingMediaList.length} file(s) ready`;
                    renderMediaPreviews();
                }
            };
            reader.readAsDataURL(file);
        });
    });

    function renderMediaPreviews() {
        const container = $('#mediaPreviewList');
        container.innerHTML = pendingMediaList.map((m, i) => {
            const mediaEl = m.type === 'video'
                ? `<video src="${m.data}" muted></video>`
                : `<img src="${m.data}" alt="">`;
            return `<div class="media-preview-item">
                ${mediaEl}
                <button class="remove-media" onclick="window.removeMedia(${i})">×</button>
            </div>`;
        }).join('');
    }

    window.removeMedia = function (index) {
        pendingMediaList.splice(index, 1);
        fileName.textContent = pendingMediaList.length ? `${pendingMediaList.length} file(s) ready` : '';
        renderMediaPreviews();
    };

    // ─── SAVE ITEM ───────────────────────────────────────────
    window.saveItem = function () {
        const title = $('#itemTitle').value.trim();
        const desc = $('#itemDesc').value.trim();
        const price = $('#itemPrice').value.trim();
        const currency = $('#itemCurrency').value;
        const forSale = $('#itemForSale').checked;
        const editId = $('#editItemId').value;

        if (!title) { showToast('Please enter a title.'); return; }

        let items = getItems().map(normalizeItem);

        if (editId) {
            const idx = items.findIndex(i => i.id === editId);
            if (idx !== -1) {
                items[idx].title = title;
                items[idx].description = desc;
                items[idx].price = price;
                items[idx].currency = currency;
                items[idx].forSale = forSale;
                // If new media was added, replace the entire list
                if (pendingMediaList.length > 0) {
                    items[idx].mediaList = pendingMediaList;
                }
                // Clean old single-media field
                delete items[idx].media;
                delete items[idx].type;
            }
        } else {
            if (pendingMediaList.length === 0) { showToast('Please upload at least one media file.'); return; }
            items.push({
                id: 'item-' + Date.now(),
                title,
                description: desc,
                mediaList: [...pendingMediaList],
                price,
                currency,
                forSale,
                date: new Date().toISOString().split('T')[0],
            });
        }

        try {
            localStorage.setItem(STORAGE.ITEMS, JSON.stringify(items));
        } catch (e) {
            showToast('Storage full! Try smaller files or delete old items.');
            return;
        }

        showToast(editId ? 'Item updated!' : 'Item added!');
        window.resetForm();
        loadItems();
    };

    // ─── EDIT ITEM ───────────────────────────────────────────
    window.editItem = function (id) {
        const items = getItems().map(normalizeItem);
        const item = items.find(i => i.id === id);
        if (!item) return;

        $('#editItemId').value = item.id;
        $('#formTitle').textContent = 'Edit Item';
        $('#itemTitle').value = item.title;
        $('#itemDesc').value = item.description;
        $('#itemPrice').value = item.price || '';
        $('#itemCurrency').value = item.currency || 'robux';
        $('#itemForSale').checked = item.forSale;

        // Load existing media into preview
        pendingMediaList = [...item.mediaList];
        fileName.textContent = `${pendingMediaList.length} file(s)`;
        renderMediaPreviews();

        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // ─── DELETE ITEM ─────────────────────────────────────────
    window.deleteItem = function (id) {
        if (!confirm('Delete this item?')) return;
        let items = getItems();
        items = items.filter(i => i.id !== id);
        localStorage.setItem(STORAGE.ITEMS, JSON.stringify(items));
        showToast('Item deleted.');
        loadItems();
    };

    // ─── TOGGLE SALE ─────────────────────────────────────────
    window.toggleSale = function (id) {
        let items = getItems();
        const item = items.find(i => i.id === id);
        if (item) {
            item.forSale = !item.forSale;
            localStorage.setItem(STORAGE.ITEMS, JSON.stringify(items));
            showToast(item.forSale ? 'Marked for sale' : 'Removed from sale');
            loadItems();
        }
    };

    // ─── RESET FORM ──────────────────────────────────────────
    window.resetForm = function () {
        $('#editItemId').value = '';
        $('#formTitle').textContent = 'Add New Item';
        $('#itemTitle').value = '';
        $('#itemDesc').value = '';
        $('#itemPrice').value = '';
        $('#itemCurrency').value = 'robux';
        $('#itemForSale').checked = false;
        $('#itemFile').value = '';
        $('#fileName').textContent = '';
        pendingMediaList = [];
        renderMediaPreviews();
    };

    // ─── LOAD ITEMS LIST ─────────────────────────────────────
    function loadItems() {
        const container = $('#adminItemsList');
        const items = getItems().map(normalizeItem);

        if (items.length === 0) {
            container.innerHTML = '<div class="admin-items-empty">No portfolio items yet. Add one above.</div>';
            return;
        }

        let html = `
            <div style="overflow-x:auto;">
            <table class="admin-table">
                <thead>
                    <tr>
                        <th>Preview</th>
                        <th>Title</th>
                        <th>Media</th>
                        <th>Price</th>
                        <th>Sale</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>`;

        items.forEach(item => {
            const firstMedia = item.mediaList[0];
            const thumb = firstMedia
                ? (firstMedia.type === 'image'
                    ? `<img src="${firstMedia.data}" class="thumb" alt="">`
                    : `<div class="thumb" style="background:var(--bg-elevated);display:flex;align-items:center;justify-content:center;font-size:0.6rem;color:var(--text-muted);">🎬</div>`)
                : `<div class="thumb" style="background:var(--bg-elevated);"></div>`;

            const mediaCount = item.mediaList.length;
            const mediaStr = `${mediaCount} file${mediaCount !== 1 ? 's' : ''}`;

            const priceStr = item.price
                ? `${item.currency === 'robux' ? 'R$' : '$'}${Number(item.price).toLocaleString()}`
                : '—';

            const saleStr = item.forSale
                ? '<span style="color:var(--accent-green)">● On Sale</span>'
                : '<span style="color:var(--text-muted)">Off</span>';

            html += `
                <tr>
                    <td>${thumb}</td>
                    <td>${escHtml(item.title)}</td>
                    <td>${mediaStr}</td>
                    <td>${priceStr}</td>
                    <td>${saleStr}</td>
                    <td>
                        <div class="actions">
                            <button class="admin-btn admin-btn--sm" onclick="window.editItem('${item.id}')">Edit</button>
                            <button class="admin-btn admin-btn--sm" onclick="window.toggleSale('${item.id}')">${item.forSale ? 'Remove Sale' : 'Set Sale'}</button>
                            <button class="admin-btn admin-btn--sm admin-btn--danger" onclick="window.deleteItem('${item.id}')">Delete</button>
                        </div>
                    </td>
                </tr>`;
        });

        html += '</tbody></table></div>';
        container.innerHTML = html;
    }

    // ─── LOAD SUBMISSIONS ────────────────────────────────────
    function loadSubmissions() {
        const container = $('#submissionsList');
        const subs = JSON.parse(localStorage.getItem(STORAGE.SUBMISSIONS) || '[]');

        if (subs.length === 0) {
            container.innerHTML = '<div class="admin-items-empty">No submissions yet.</div>';
            return;
        }

        const sorted = [...subs].reverse();

        container.innerHTML = sorted.map(sub => `
            <div class="submission-card">
                <div class="submission-card__header">
                    <span class="submission-card__name">${escHtml(sub.name)}</span>
                    <span class="submission-card__date">${new Date(sub.date).toLocaleString()}</span>
                </div>
                <div class="submission-card__contact">📧 ${escHtml(sub.contact)}</div>
                <div class="submission-card__item">📦 ${escHtml(sub.itemTitle || 'N/A')}</div>
                <div class="submission-card__message">${escHtml(sub.message)}</div>
                <button class="admin-btn admin-btn--sm admin-btn--danger" onclick="window.deleteSubmission('${sub.id}')">Delete</button>
            </div>
        `).join('');
    }

    window.deleteSubmission = function (id) {
        let subs = JSON.parse(localStorage.getItem(STORAGE.SUBMISSIONS) || '[]');
        subs = subs.filter(s => s.id !== id);
        localStorage.setItem(STORAGE.SUBMISSIONS, JSON.stringify(subs));
        showToast('Submission deleted.');
        loadSubmissions();
    };

    // ─── SETTINGS ────────────────────────────────────────────
    function loadSettings() {
        const settings = JSON.parse(localStorage.getItem(STORAGE.SETTINGS) || '{}');
        $('#settingTagline').value = settings.tagline || '';
        $('#settingAbout').value = settings.about || '';
    }

    window.saveSettings = function () {
        const settings = {
            tagline: $('#settingTagline').value.trim(),
            about: $('#settingAbout').value.trim(),
        };
        localStorage.setItem(STORAGE.SETTINGS, JSON.stringify(settings));
        showToast('Settings saved! Changes will appear on the main site.');
    };

    // ─── HELPERS ─────────────────────────────────────────────
    function escHtml(str) {
        const div = document.createElement('div');
        div.textContent = str || '';
        return div.innerHTML;
    }

    function showToast(msg) {
        const toast = $('#toast');
        toast.textContent = msg;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3000);
    }

})();
