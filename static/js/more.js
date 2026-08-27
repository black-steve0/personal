// ---------------- data ----------------
// add more entries here directly, or use the "+ new" flag in the UI
// and copy the generated snippet back into this array.
// type: "app" (single page app) -> "-", "site" (multi-page / has its own "branches") -> "d",
//       "link" (plain redirect/shortlink) -> "l". archived: true removes execute for everyone.
const ITEMS = [
    {
        title: "Pastebin",
        url: "https://paste.steve0.dev",
        desc: "Pasting stuff between devices so i dont have to send myself stuff on discord",
        tag: "tools",
        type: "app", 
        archived: false
    }
];

let items = ITEMS.slice();
let activeTag = null;
let query = "";
let sortMode = "default";
let role = "guest"; // "guest" | "admin" — guest gets read+execute only, admin gets read+write+execute

// ---------------- terminal typing effect ----------------
const typedEl = document.getElementById('typed');
const cmdText = "ls -la ./more --sort=name";
let ci = 0;
function typeChar() {
    if (ci <= cmdText.length) {
        typedEl.textContent = cmdText.slice(0, ci);
        ci++;
        setTimeout(typeChar, 26 + Math.random() * 32);
    }
}
typeChar();

// ---------------- rendering ----------------
const fileList = document.getElementById('fileList');
const listCount = document.getElementById('listCount');
const tagRow = document.getElementById('tagRow');

const TYPE_CHAR = { site: 'd', link: 'l', app: '-' };

function permHtml(item) {
    // 4-char permission bit: [type][read][write][execute]
    // read: everyone gets it. write: admin only. execute: role-permitted AND not archived.
    const t = TYPE_CHAR[item.type] || '-';
    const canExec = (role === 'admin' || role === 'guest') && !item.archived;
    const w = role === 'admin';
    const parts = [
        `<span class="p-type">${t}</span>`,
        `<span class="p-r">r</span>`,
        w ? `<span class="p-w">w</span>` : `<span class="p-off">-</span>`,
        canExec ? `<span class="p-x">x</span>` : `<span class="p-off">-</span>`
    ];
    return parts.join('');
}

function urlParts(url) {
    try {
        const u = new URL(url);
        const hostParts = u.hostname.split('.');
        let sub = '';
        let domain = u.hostname;
        if (hostParts.length > 2) {
            sub = hostParts.slice(0, -2).join('.') + '.';
            domain = hostParts.slice(-2).join('.');
        }
        const rest = (u.pathname !== '/' ? u.pathname : '') + u.search + u.hash;
        return { proto: u.protocol + '//', sub, domain, rest };
    } catch (e) {
        return { proto: '', sub: '', domain: url, rest: '' };
    }
}

function targetHtml(url) {
    const p = urlParts(url);
    return `<span class="url-proto">${p.proto}</span><span class="url-sub">${p.sub}</span><span class="url-domain">${p.domain}</span><span class="url-rest">${p.rest}</span>`;
}

function renderTags() {
    const tags = [...new Set(items.map(i => i.tag).filter(Boolean))];
    tagRow.innerHTML = "";
    tags.forEach(tag => {
        const el = document.createElement('button');
        el.className = 'flag' + (activeTag === tag ? ' active' : '');
        el.textContent = '--tag=' + tag;
        el.onclick = () => { activeTag = activeTag === tag ? null : tag; render(); };
        tagRow.appendChild(el);
    });
    if (role === 'admin') {
        const addEl = document.createElement('button');
        addEl.className = 'flag flag-add';
        addEl.id = 'addToggle';
        addEl.textContent = '+ new';
        addEl.onclick = () => openAddPanel();
        tagRow.appendChild(addEl);
    }
}

function filteredSorted() {
    let out = items.filter(i => {
        const matchesTag = !activeTag || i.tag === activeTag;
        const q = query.toLowerCase();
        const matchesQuery = !q || i.title.toLowerCase().includes(q) || i.desc.toLowerCase().includes(q);
        return matchesTag && matchesQuery;
    });
    if (sortMode === 'az') out = out.sort((a, b) => a.title.localeCompare(b.title));
    if (sortMode === 'za') out = out.sort((a, b) => b.title.localeCompare(a.title));
    return out;
}

function slug(title) {
    return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

let pendingDeleteId = null;

function render() {
    if (role !== 'admin') {
        addPanel.classList.remove('open');
        pendingDeleteId = null;
    }
    renderTags();
    const list = filteredSorted();
    listCount.textContent = `total ${list.length}` + (items.length !== list.length ? ` (of ${items.length})` : '');
    fileList.innerHTML = "";

    if (list.length === 0) {
        const li = document.createElement('li');
        li.className = 'empty-state';
        li.innerHTML = `<span class="err">ls:</span> cannot access <span style="color:var(--text)">'${query || activeTag || ''}'</span>: No such entry`;
        fileList.appendChild(li);
        return;
    }

    list.forEach((item, idx) => {
        const id = slug(item.title);
        const size = String(item.desc.length).padStart(3, ' ');
        const li = document.createElement('li');

        const adminButtons = role === 'admin' ? `
              <button class="action-btn admin-btn" data-action="edit" data-id="${id}" title="Edit entry" aria-label="Edit entry" onclick="event.preventDefault()">✎</button>
              <button class="action-btn danger-btn" data-action="delete" data-id="${id}" title="Delete entry" aria-label="Delete entry" onclick="event.preventDefault()">rm</button>` : '';

        const commentHtml = pendingDeleteId === id
            ? `<div class="ls-comment confirm-row"><span class="hash">#</span> rm: remove '${item.title}'?
             <button class="mini-btn yes" data-action="confirm-delete" data-id="${id}" onclick="event.preventDefault()">y</button>
             <button class="mini-btn no" data-action="cancel-delete" data-id="${id}" onclick="event.preventDefault()">n</button>
           </div>`
            : `<div class="ls-comment"><span class="hash">#</span> ${item.desc}${item.tag ? ` <span style="color:var(--text-faint)">[${item.tag}]</span>` : ''}${item.archived ? ' <span class="archived-tag">[archived]</span>' : ''}</div>`;

        li.innerHTML = `
        <a class="ls-item" id="${id}" href="${item.url}" target="_blank" rel="noopener noreferrer" style="animation-delay:${idx * 0.04}s">
          <div class="ls-row">
            <span class="ls-perm">${permHtml(item)}</span>
            <span class="ls-owner">steve0</span>
            <span class="ls-group">staff</span>
            <span class="ls-size">${size}</span>
            <span class="ls-name">${item.title}</span>
            <span class="ls-arrow">-&gt;</span>
            <span class="ls-target">${targetHtml(item.url)}</span>
            <span class="ls-actions">
              <button class="action-btn" data-action="copy" data-url="${item.url}" title="Copy link" aria-label="Copy link" onclick="event.preventDefault()">⧉</button>
              <button class="action-btn" data-action="permalink" data-id="${id}" title="Copy permalink" aria-label="Copy permalink" onclick="event.preventDefault()">#</button>${adminButtons}
            </span>
          </div>
          ${commentHtml}
        </a>
      `;
        fileList.appendChild(li);
    });
}

// ---------------- toast ----------------
const toast = document.getElementById('toast');
let toastTimer;
function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
}

// ---------------- events: search / sort / actions ----------------
const searchInput = document.getElementById('searchInput');
searchInput.addEventListener('input', e => { query = e.target.value; render(); });
document.getElementById('sortSelect').addEventListener('change', e => { sortMode = e.target.value; render(); });

fileList.addEventListener('click', async (e) => {
    const btn = e.target.closest('.action-btn, .mini-btn');
    if (!btn) return;
    const action = btn.dataset.action;

    if (action === 'copy') {
        await navigator.clipboard.writeText(btn.dataset.url);
        showToast('link copied');
    }
    if (action === 'permalink') {
        const base = location.href.split('#')[0];
        await navigator.clipboard.writeText(base + '#' + btn.dataset.id);
        showToast('permalink copied');
    }
    if (action === 'edit') {
        const item = items.find(i => slug(i.title) === btn.dataset.id);
        if (item) openAddPanel(item);
    }
    if (action === 'delete') {
        pendingDeleteId = btn.dataset.id;
        render();
    }
    if (action === 'cancel-delete') {
        pendingDeleteId = null;
        render();
    }
    if (action === 'confirm-delete') {
        const item = items.find(i => slug(i.title) === btn.dataset.id);
        items = items.filter(i => slug(i.title) !== btn.dataset.id);
        pendingDeleteId = null;
        render();
        showToast(item ? `rm: removed '${item.title}'` : 'removed');
    }
});

// ---------------- role (permission bits) ----------------
// const roleToggle = document.getElementById('roleToggle');
// roleToggle.addEventListener('click', () => {
//     role = role === 'guest' ? 'admin' : 'guest';
//     roleToggle.textContent = 'whoami: ' + role;
//     showToast(role === 'admin' ? 'sudo -i — now admin' : 'exit — back to guest');
//     render();
// });

// ---------------- theme ----------------
const themeToggle = document.getElementById('themeToggle');
themeToggle.addEventListener('click', () => {
    const current = document.body.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.body.setAttribute('data-theme', next);
    themeToggle.textContent = next === 'dark' ? '◐' : '◑';
});

// ---------------- export ----------------
document.getElementById('exportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'stuff.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('exported stuff.json');
});

// ---------------- add / edit panel (admin only — guests have no write bit) ----------------
const addPanel = document.getElementById('addPanel');
const snippetBox = document.getElementById('snippetBox');
const heredocLine = document.getElementById('heredocLine');
const fSubmit = document.getElementById('f-submit');
let editingId = null;

function fillForm(item) {
    document.getElementById('f-title').value = item ? item.title : '';
    document.getElementById('f-url').value = item ? item.url : '';
    document.getElementById('f-desc').value = item ? item.desc : '';
    document.getElementById('f-tag').value = item ? item.tag || '' : '';
    document.getElementById('f-type').value = item ? (item.type || 'app') : 'app';
    document.getElementById('f-archived').value = item && item.archived ? 'yes' : 'no';
}

function openAddPanel(item) {
    if (role !== 'admin') { showToast('permission denied: guest has no write bit'); return; }
    editingId = item ? slug(item.title) : null;
    fillForm(item);
    const fname = item ? slug(item.title) + '.txt' : 'new-entry.txt';
    heredocLine.innerHTML = item
        ? `<span class="p1">steve0</span>@<span class="p2">more</span>:<span class="path">~</span>$ cat &gt; <span class="p2">${fname}</span> &lt;&lt;'EOF'`
        : `<span class="p1">steve0</span>@<span class="p2">more</span>:<span class="path">~</span>$ cat &gt;&gt; <span class="p2">${fname}</span> &lt;&lt;'EOF'`;
    fSubmit.textContent = item ? 'update entry' : 'write entry';
    addPanel.classList.add('open');
    snippetBox.classList.remove('show');
    document.getElementById('f-title').focus();
}

function toggleAddPanel(open) {
    if (open) openAddPanel(null);
    else addPanel.classList.remove('open');
}

document.getElementById('f-cancel').addEventListener('click', () => { editingId = null; toggleAddPanel(false); });

fSubmit.addEventListener('click', () => {
    const title = document.getElementById('f-title').value.trim();
    const url = document.getElementById('f-url').value.trim();
    const desc = document.getElementById('f-desc').value.trim();
    const tag = document.getElementById('f-tag').value.trim() || 'misc';
    const type = document.getElementById('f-type').value;
    const archived = document.getElementById('f-archived').value === 'yes';

    if (!title || !url) { showToast('name + url required'); return; }

    const record = { title, url, desc: desc || 'no description yet.', tag, type, archived };

    if (editingId) {
        const idx = items.findIndex(i => slug(i.title) === editingId);
        if (idx > -1) items[idx] = record;
        showToast('updated — for now, in this session only');
    } else {
        items.push(record);
        showToast('added — for now, in this session only');
    }
    render();

    const snippet = `{\n  title: "${title.replace(/"/g, '\\"')}",\n  url: "${url.replace(/"/g, '\\"')}",\n  desc: "${(desc || 'no description yet.').replace(/"/g, '\\"')}",\n  tag: "${tag.replace(/"/g, '\\"')}",\n  type: "${type}",\n  archived: ${archived}\n},`;
    document.getElementById('snippetText').textContent = snippet;
    snippetBox.classList.add('show');

    editingId = null;
    fillForm(null);
});

document.getElementById('copySnippet').addEventListener('click', async () => {
    await navigator.clipboard.writeText(document.getElementById('snippetText').textContent);
    showToast('snippet copied');
});

// ---------------- keyboard shortcuts ----------------
document.addEventListener('keydown', (e) => {
    const tagName = (e.target.tagName || '').toLowerCase();
    const typing = tagName === 'input' || tagName === 'textarea';

    if (e.key === '/' && !typing) { e.preventDefault(); searchInput.focus(); }
    if (e.key === 'n' && !typing) { e.preventDefault(); toggleAddPanel(true); }
    if (e.key === 'Escape') {
        if (typing && document.activeElement === searchInput) {
            searchInput.value = ''; query = ''; render(); searchInput.blur();
        } else if (addPanel.classList.contains('open')) {
            editingId = null; toggleAddPanel(false);
        } else if (pendingDeleteId) {
            pendingDeleteId = null; render();
        }
    }
});

// ---------------- footer stamp ----------------
document.getElementById('buildStamp').textContent =
    'rendered ' + new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

// ---------------- init ----------------
render();