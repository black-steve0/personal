function consoleWrite(text) {
    let command = document.getElementById("command");
    if (command) command.textContent = text;
}

/* ---------- theme toggle ---------- */
(function initTheme() {
    const toggle = document.getElementById("themeToggle");
    if (!toggle) return;
    const stored = localStorage.getItem("steve0_theme");
    if (stored) document.body.setAttribute("data-theme", stored);

    const sync = () => {
        const isDark = document.body.getAttribute("data-theme") !== "light";
        toggle.textContent = isDark ? "◐" : "◑";
        toggle.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
    };
    sync();

    toggle.addEventListener("click", () => {
        const next = document.body.getAttribute("data-theme") === "light" ? "dark" : "light";
        document.body.setAttribute("data-theme", next);
        localStorage.setItem("steve0_theme", next);
        sync();
    });
})();

/* ---------- live uptime + clock (status panel) ---------- */
(function initStatus() {
    const uptimeEl = document.getElementById("nf-uptime");
    const clockEl = document.getElementById("st-clock");
    const dateEl = document.getElementById("st-date");
    const sessionEl = document.getElementById("st-session");

    const LAUNCH = new Date("2021-03-14T00:00:00Z").getTime();

    function pad(n) {
        return String(n).padStart(2, "0");
    }

    function tick() {
        const now = new Date();

        if (uptimeEl) {
            let diff = Math.max(0, now.getTime() - LAUNCH);
            const day = 1000 * 60 * 60 * 24;
            const years = Math.floor(diff / (day * 365.25));
            diff -= years * day * 365.25;
            const days = Math.floor(diff / day);
            diff -= days * day;
            const h = Math.floor(diff / 3600000);
            diff -= h * 3600000;
            const m = Math.floor(diff / 60000);
            diff -= m * 60000;
            const s = Math.floor(diff / 1000);
            uptimeEl.textContent = `${years}y ${days}d ${pad(h)}:${pad(m)}:${pad(s)}`;
        }

        if (clockEl) {
            clockEl.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
        }

        if (dateEl) {
            dateEl.textContent = now.toLocaleDateString(undefined, {
                weekday: "short",
                year: "numeric",
                month: "short",
                day: "numeric",
            });
        }
    }

    tick();
    setInterval(tick, 1000);

    if (sessionEl) {
        const hex = Array.from({ length: 6 }, () =>
            Math.floor(Math.random() * 16).toString(16)
        ).join("");
        sessionEl.textContent = `sess_${hex}`;
    }
})();

/* ---------- visitor counter (per-browser, localStorage) ---------- */
(function initVisitCount() {
    const el = document.getElementById("st-visits");
    if (!el) return;
    const count = (parseInt(localStorage.getItem("steve0_visits") || "0", 10) || 0) + 1;
    localStorage.setItem("steve0_visits", String(count));
    el.textContent = count;
})();

/* ---------- guestbook ---------- */
(function initGuestbook() {
    const log = document.getElementById("guestbookLog");
    const form = document.getElementById("guestbookForm");
    if (!log || !form) return;

    const STORAGE_KEY = "steve0_guestbook_entries";

    const seed = [
        { ts: "2026-08-03 14:02", user: "anon_411", msg: "found this via a forum post, nice site" },
        { ts: "2026-07-19 09:41", user: "pixelrat", msg: "the games section slaps" },
        { ts: "2026-06-30 22:15", user: "k_dev", msg: "your css is clean, sharing the repo link?" },
        { ts: "2026-05-11 11:03", user: "ghost", msg: "👋" },
    ];

    function loadEntries() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            return raw ? JSON.parse(raw) : [];
        } catch {
            return [];
        }
    }

    function saveEntries(entries) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
        } catch {
            /* storage unavailable, ignore */
        }
    }

    function escapeHtml(str) {
        const div = document.createElement("div");
        div.textContent = str;
        return div.innerHTML;
    }

    function render() {
        const entries = [...loadEntries(), ...seed.slice().reverse()].slice(0, 12);
        log.innerHTML = entries
            .map(
                (e) => `<div class="guestbook-entry">
                    <span class="ge-ts">[${escapeHtml(e.ts)}]</span>
                    <span class="ge-user">${escapeHtml(e.user)}:</span>
                    <span class="ge-msg">${escapeHtml(e.msg)}</span>
                </div>`
            )
            .join("");
        log.scrollTop = 0;
    }

    render();

    form.addEventListener("submit", (evt) => {
        evt.preventDefault();
        const nameInput = document.getElementById("gfName");
        const msgInput = document.getElementById("gfMsg");
        const status = document.getElementById("gfStatus");

        const name = (nameInput.value || "guest").trim().slice(0, 24) || "guest";
        const msg = (msgInput.value || "").trim().slice(0, 200);

        if (!msg) {
            if (status) status.textContent = "-bash: empty message, nothing to write";
            return;
        }

        const now = new Date();
        const pad = (n) => String(n).padStart(2, "0");
        const ts = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
            now.getHours()
        )}:${pad(now.getMinutes())}`;

        const entries = loadEntries();
        entries.unshift({ ts, user: name, msg });
        saveEntries(entries.slice(0, 50));

        msgInput.value = "";
        if (status) status.textContent = `written to guestbook.log ✓`;
        render();
    });
})();