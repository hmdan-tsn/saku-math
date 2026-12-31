/* ============================================================================
   SAKU MATH — CORE APPLICATION SCRIPT FOR BLOGGER v3
   Upload ke GitHub: js/app.js
   ============================================================================ */

(function () {
  "use strict";

  var CFG = window.SAKUMATH_CONFIG || {};
  var BLOG_URL = (CFG.blogUrl || window.location.origin).replace(/\/+$/, "");
  var QUIZ_SCRIPT_URL = CFG.quizUrl || "";
  var STORE_KEY = "sakumath_blogger_state_v2";

  /* ------------------------------------------------------------------------
     1. SHARED SVG ASSETS & DEFAULT DATA
     ------------------------------------------------------------------------ */
  var FOLDER_SVG =
    '<svg width="42" height="34" viewBox="0 0 44 36" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<path d="M2 7C2 4.79 3.79 3 6 3H15.17C16.23 3 17.25 3.42 18 4.17L20.83 7H38C40.21 7 42 8.79 42 11V14H2V7Z" fill="#eab308"/>' +
    '<rect x="2" y="9" width="40" height="24" rx="5" fill="#facc15"/>' +
    '<path d="M2 14C2 11.79 3.79 10 6 10H38C40.21 10 42 11.79 42 14V15H2V14Z" fill="#fde047" opacity="0.55"/>' +
    "</svg>";

  var CHEVRON_SVG =
    '<svg class="folder-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>';

  var JOURNEY_STEPS = [
    { num: 1, label: "Pilih Jenjang", title: "Pilih jenjang & kelasmu", desc: "Mulai dari SD, SMP, SMA, hingga persiapan TKA. Semua tersusun rapi seperti folder di aplikasi." },
    { num: 2, label: "Buka Folder", title: "Masuk ke bab yang mau dipelajari", desc: "Struktur folder kuning minimalis bikin fokus — tanpa tumpukan artikel yang membingungkan." },
    { num: 3, label: "Pahami Konsep", title: "Pelajari akar konsepnya", desc: "Penjelasan santai, rumus KaTeX tajam, dan pembahasan buka-tutup agar otak aktif berpikir dulu." },
    { num: 4, label: "Cek PR & Bahas", title: "Kerjakan PR & pelajari pembahasannya", desc: "Semua PR aktif terpisah rapi per kelas, dan setelah dibahas guru otomatis pindah ke arsip Bahas." },
    { num: 5, label: "Simulasi TKA", title: "Latihan ber-timer sebelum ujian!", desc: "Rasakan tekanan waktu asli, cek pembahasan lengkap langkah demi langkah, dan ulangi sampai paham." }
  ];

  var FORMULA_SHEETS = [
    { jenjang: "SMP", title: "Teorema Pythagoras & Tripel", formula: "a^2 + b^2 = c^2", note: "Tripel cepat: (3,4,5), (5,12,13), (7,24,25), (8,15,17)." },
    { jenjang: "SMP", title: "Rumus ABC Persamaan Kuadrat", formula: "x_{1,2} = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}", note: "Diskriminan $D = b^2 - 4ac$ menentukan jumlah akar real." },
    { jenjang: "SMA", title: "Barisan & Deret Aritmatika", formula: "U_n = a + (n-1)b, \\quad S_n = \\frac{n}{2}(a + U_n)", note: "$a$ = suku pertama, $b$ = beda tetap antar suku." },
    { jenjang: "SMA", title: "Sifat Dasar Logaritma", formula: "{}^{a}\\log(b\\cdot c) = {}^{a}\\log b + {}^{a}\\log c", note: "Ingat syarat basis $a > 0, a \\neq 1$ dan numerus $b, c > 0$." },
    { jenjang: "SD", title: "Hubungan KPK & FPB", formula: "\\text{KPK}(a,b) \\times \\text{FPB}(a,b) = a \\times b", note: "Sangat cepat untuk mengecek jawaban soal cerita jadwal & pembagian." }
  ];

  var DEFAULT_JENJANG = [
    { id: "sd", name: "SD", desc: "Kelas 1 – 6 · Konsep dasar berhitung & logika", match: "sd" },
    { id: "smp", name: "SMP", desc: "Kelas 7 – 9 · Aljabar, Pythagoras & Persamaan Kuadrat", match: "smp" },
    { id: "sma", name: "SMA", desc: "Kelas 10 – 12 · Eksponen, Logaritma, Fungsi & Peluang", match: "sma" },
    { id: "tka", name: "Persiapan TKA", desc: "Penalaran Matematika, Strategi 90 Detik & Simulasi Timer", match: "tka" }
  ];

  /* ------------------------------------------------------------------------
     2. STATE MANAGEMENT (LOCALSTORAGE)
     ------------------------------------------------------------------------ */
  var defaultState = {
    theme: "dark",
    shellMode: "mobile",
    hideDiscussedPr: true,
    myClass: "Semua",
    bookmarks: [],
    doneIds: [],
    donePrIds: []
  };

  function loadState() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === "object"
        ? Object.assign({}, defaultState, parsed)
        : Object.assign({}, defaultState);
    } catch (e) {
      return Object.assign({}, defaultState);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  var state = loadState();
  var feedCache = {};

  /* ------------------------------------------------------------------------
     3. UI UTILITIES (TOAST, SHEET, THEME, WIDTH SWITCHER, WORDMARK)
     ------------------------------------------------------------------------ */
  var toastEl = document.getElementById("toast");
  var toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove("is-show");
    }, 2300);
  }
  window.smShowToast = showToast;

  function escHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function slugify(str) {
    return String(str || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  var sheetBackdrop = document.getElementById("sheet-backdrop");
  var bottomSheet = document.getElementById("bottom-sheet");
  var sheetTitle = document.getElementById("sheet-title");
  var sheetBody = document.getElementById("sheet-body");

  function openSheet(title, html) {
    if (!bottomSheet) return;
    sheetTitle.textContent = title;
    sheetBody.innerHTML = html;
    sheetBackdrop.classList.add("is-open");
    bottomSheet.classList.add("is-open");
  }

  function closeSheet() {
    if (!bottomSheet) return;
    sheetBackdrop.classList.remove("is-open");
    bottomSheet.classList.remove("is-open");
  }

  var btnSheetClose = document.getElementById("btn-sheet-close");
  if (btnSheetClose) btnSheetClose.addEventListener("click", closeSheet);
  if (sheetBackdrop) sheetBackdrop.addEventListener("click", closeSheet);

  function applyTheme(t) {
    state.theme = t;
    document.documentElement.setAttribute("data-theme", t);
    var btn = document.getElementById("btn-theme-toggle");
    if (btn) {
      btn.innerHTML =
        t === "dark"
          ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>'
          : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    }
    saveState();
  }

  var btnTheme = document.getElementById("btn-theme-toggle");
  if (btnTheme) {
    btnTheme.addEventListener("click", function () {
      applyTheme(state.theme === "dark" ? "light" : "dark");
      showToast(state.theme === "dark" ? "Mode Gelap Zenius aktif" : "Mode Terang Soft aktif");
    });
  }

  /* Desktop Viewport Switcher (HP 480px vs Tab 780px) */
  function applyShellMode(mode) {
    state.shellMode = mode === "tablet" ? "tablet" : "mobile";
    document.documentElement.classList.toggle("mode-tablet", state.shellMode === "tablet");
    var swM = document.getElementById("sw-mobile");
    var swT = document.getElementById("sw-tablet");
    if (swM) swM.classList.toggle("is-active", state.shellMode === "mobile");
    if (swT) swT.classList.toggle("is-active", state.shellMode === "tablet");
    saveState();
  }

  var swMobile = document.getElementById("sw-mobile");
  var swTablet = document.getElementById("sw-tablet");
  if (swMobile) swMobile.addEventListener("click", function () { applyShellMode("mobile"); });
  if (swTablet) swTablet.addEventListener("click", function () { applyShellMode("tablet"); });

  /* Highlight second word of Brand Wordmark in Zenius Gold ("saku<span>math</span>") */
  function formatBrandWordmarks() {
    document.querySelectorAll(".brand-wordmark, .sm-footer-brand").forEach(function (el) {
      var raw = (el.textContent || "").trim();
      if (!raw || el.querySelector("span")) return;
      var parts = raw.split(/\s+/);
      if (parts.length >= 2) {
        el.innerHTML = escHtml(parts[0]) + "<span>" + escHtml(parts.slice(1).join("")) + "</span>";
      } else if (raw.toLowerCase().indexOf("math") > 0) {
        var idx = raw.toLowerCase().indexOf("math");
        el.innerHTML = escHtml(raw.slice(0, idx)) + "<span>" + escHtml(raw.slice(idx)) + "</span>";
      }
    });
  }

  function updateBadges(activePrCount, solCount) {
    var bmBadge = document.getElementById("hdr-bm-badge");
    if (bmBadge) {
      var bmLen = state.bookmarks.length;
      bmBadge.textContent = bmLen > 9 ? "9+" : String(bmLen);
      bmBadge.classList.toggle("is-show", bmLen > 0);
    }
    if (typeof activePrCount === "number") {
      var prBadge = document.getElementById("nav-pr-badge");
      if (prBadge) {
        prBadge.textContent = activePrCount > 9 ? "9+" : String(activePrCount);
        prBadge.classList.toggle("is-show", activePrCount > 0);
      }
      var scPr = document.getElementById("sm-sc-pr-badge");
      if (scPr) scPr.textContent = activePrCount + " AKTIF";
    }
    if (typeof solCount === "number") {
      var solBadge = document.getElementById("nav-sol-badge");
      if (solBadge) {
        solBadge.textContent = solCount > 9 ? "9+" : String(solCount);
        solBadge.classList.toggle("is-show", solCount > 0);
      }
      var scSol = document.getElementById("sm-sc-sol-badge");
      if (scSol) scSol.textContent = solCount + " RILIS";
    }
  }

  /* ------------------------------------------------------------------------
     4. LAZY-LOAD KATEX
     ------------------------------------------------------------------------ */
  var katexLoaded = false;
  var katexCallbacks = [];

  function ensureKaTeX(targetEl) {
    var el = targetEl || document.body;
    if (!el) return;
    if (typeof window.renderMathInElement === "function") {
      try {
        window.renderMathInElement(el, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false }
          ],
          throwOnError: false
        });
      } catch (e) {}
      return;
    }

    var text = el.textContent || "";
    if (text.indexOf("$") === -1) return;

    katexCallbacks.push(el);
    if (katexLoaded) return;
    katexLoaded = true;

    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css";
    document.head.appendChild(link);

    var s1 = document.createElement("script");
    s1.src = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js";
    s1.onload = function () {
      var s2 = document.createElement("script");
      s2.src = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js";
      s2.onload = function () {
        katexCallbacks.forEach(function (node) { ensureKaTeX(node); });
        katexCallbacks = [];
      };
      document.head.appendChild(s2);
    };
    document.head.appendChild(s1);
  }
  window.smRenderMath = ensureKaTeX;

  /* ------------------------------------------------------------------------
     5. BLOGGER JSON FEED LOADER
     ------------------------------------------------------------------------ */
  function parseBloggerEntry(entry) {
    var link = "#";
    if (entry.link && entry.link.length) {
      for (var i = 0; i < entry.link.length; i++) {
        if (entry.link[i].rel === "alternate") {
          link = entry.link[i].href;
          break;
        }
      }
    }
    var labels = [];
    if (entry.category && entry.category.length) {
      labels = entry.category.map(function (c) { return c.term; });
    }
    var rawText = (entry.summary && entry.summary.$t) || (entry.content && entry.content.$t) || "";
    var cleanSnippet = rawText.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 145);
    var dateStr = "";
    try {
      var d = new Date(entry.published.$t);
      dateStr = d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
    } catch (e) {}

    var kelasLabel = "Umum";
    for (var j = 0; j < labels.length; j++) {
      if (/^PR-Kelas-/i.test(labels[j])) {
        kelasLabel = labels[j].replace(/^PR-/i, "").replace(/-/g, " ");
        break;
      }
    }
    var isDiscussed = labels.some(function (l) {
      return l.toLowerCase() === "pr-dibahas";
    });
    var isQuiz = labels.some(function (l) {
      return /^(kuis|tryout|quiz)$/i.test(l);
    });

    return {
      id: (entry.id && entry.id.$t) || link,
      title: (entry.title && entry.title.$t) || "Tanpa Judul",
      url: link,
      labels: labels,
      kelas: kelasLabel,
      isDiscussed: isDiscussed,
      isQuiz: isQuiz,
      snippet: cleanSnippet ? cleanSnippet + (cleanSnippet.length >= 145 ? "…" : "") : "",
      date: dateStr,
      thumb: entry.media$thumbnail ? entry.media$thumbnail.url.replace(/\/s\d+(-c)?\//, "/w640-h360-p-k-no-nu/") : ""
    };
  }

  function fetchFeed(label, maxResults) {
    var key = (label || "_ALL_") + "_" + (maxResults || 30);
    if (feedCache[key]) return Promise.resolve(feedCache[key]);

    var path = label
      ? "/feeds/posts/summary/-/" + encodeURIComponent(label)
      : "/feeds/posts/summary";
    var url = BLOG_URL + path + "?alt=json&max-results=" + (maxResults || 30);

    return fetch(url)
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        var entries = (data.feed && data.feed.entry) || [];
        var parsed = entries.map(parseBloggerEntry);
        feedCache[key] = parsed;
        return parsed;
      })
      .catch(function () {
        return [];
      });
  }

  /* ------------------------------------------------------------------------
     6. SPA OVERLAY VIEWS (PR, MATERI DRILL-DOWN, BAHAS, BOOKMARK)
     ------------------------------------------------------------------------ */
  var ssrRoot = document.getElementById("sm-ssr-root");
  var appView = document.getElementById("sm-app-view");
  var btnHeaderBack = document.getElementById("btn-header-back");
  var activeOverlay = null;
  var activeSolSubTab = "pr";

  /* Folder Explorer Drill-Down State */
  var folderTree = null;
  var folderPath = [];
  var folderAnimDir = "anim-slide-right";

  function setActiveNav(tab) {
    document.querySelectorAll(".bnav-btn").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.dataset.nav === tab);
    });
  }

  function showSSR() {
    activeOverlay = null;
    if (appView) {
      appView.innerHTML = "";
      appView.classList.add("sm-hidden");
    }
    if (ssrRoot) ssrRoot.classList.remove("sm-hidden");
    if (btnHeaderBack && CFG.isHomepage) btnHeaderBack.classList.add("sm-hidden");
    setActiveNav(CFG.initialTab || "home");
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function showAppView(tabName, html) {
    activeOverlay = tabName;
    if (ssrRoot) ssrRoot.classList.add("sm-hidden");
    if (appView) {
      appView.innerHTML = html;
      appView.classList.remove("sm-hidden");
    }
    if (btnHeaderBack) btnHeaderBack.classList.remove("sm-hidden");
    setActiveNav(tabName);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  /* --- 6A. TAB PR MULTI-KELAS (AUTO FILTER & HIDE PR-DIBAHAS) --- */
  function getConfiguredClasses(posts) {
    var list = ["Semua"];
    var cfgLinks = document.querySelectorAll("#sm-pr-classes-data a");
    cfgLinks.forEach(function (a) {
      var name = (a.textContent || "").trim();
      if (name && list.indexOf(name) === -1) list.push(name);
    });
    posts.forEach(function (p) {
      if (p.kelas && p.kelas !== "Umum" && list.indexOf(p.kelas) === -1) {
        list.push(p.kelas);
      }
    });
    return list;
  }

  function renderPRView() {
    showAppView(
      "pr",
      '<div class="sm-sec" style="padding-bottom:24px;"><div class="sm-card" style="text-align:center;color:var(--text-muted);font-size:0.84rem;">Memuat daftar PR kelas…</div></div>'
    );

    fetchFeed("PR", 50).then(function (posts) {
      var classes = getConfiguredClasses(posts);
      if (classes.indexOf(state.myClass) === -1) state.myClass = "Semua";

      var byClass =
        state.myClass === "Semua"
          ? posts
          : posts.filter(function (p) {
              return p.kelas.toLowerCase() === state.myClass.toLowerCase();
            });

      var hiddenCount = byClass.filter(function (p) { return p.isDiscussed; }).length;
      var visible = state.hideDiscussedPr
        ? byClass.filter(function (p) { return !p.isDiscussed; })
        : byClass;
      var activeCount = byClass.filter(function (p) { return !p.isDiscussed; }).length;

      var allActiveUndone = posts.filter(function (p) {
        return !p.isDiscussed && state.donePrIds.indexOf(p.url) === -1;
      }).length;
      var allSol = posts.filter(function (p) { return p.isDiscussed; }).length;
      updateBadges(allActiveUndone, allSol);

      var pillsHtml = classes
        .map(function (cls) {
          return (
            '<button class="crumb-pill ' +
            (state.myClass === cls ? "is-active" : "") +
            '" data-pr-cls="' +
            escHtml(cls) +
            '" type="button">' +
            escHtml(cls) +
            "</button>"
          );
        })
        .join("");

      var cardsHtml = "";
      if (visible.length === 0) {
        cardsHtml =
          '<div class="sm-card" style="text-align:center;padding:28px 18px;margin-bottom:14px;">' +
          '<div style="font-size:1.8rem;margin-bottom:8px;">🎉</div>' +
          '<div style="font-weight:800;font-size:0.94rem;margin-bottom:4px;">Tidak ada PR aktif untuk ' +
          escHtml(state.myClass) +
          "!</div>" +
          '<p style="font-size:0.78rem;color:var(--text-muted);margin:0 0 14px;">Semua PR untuk kelas ini sudah selesai dibahas guru. Kamu bisa melihat pembahasannya di tab Bahas.</p>' +
          '<button class="btn-zen btn-sm" id="sm-pr-empty-sol" type="button">Buka Pembahasan PR ›</button>' +
          "</div>";
      } else {
        cardsHtml = visible
          .map(function (pr, idx) {
            var isDone = state.donePrIds.indexOf(pr.url) !== -1;
            var cardCls = pr.isDiscussed ? "is-discussed" : (!isDone ? "is-active-pr" : "");
            return (
              '<article class="sm-pr-card anim-stagger ' +
              cardCls +
              '" style="animation-delay:' +
              idx * 50 +
              'ms;">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">' +
              '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
              '<span class="sm-chip sm-chip-purple">' + escHtml(pr.kelas) + "</span>" +
              '<span class="sm-chip ' + (pr.isQuiz ? "sm-chip-orange" : "sm-chip-sky") + '">' +
              (pr.isQuiz ? "Kuis Interaktif" : "Tugas &amp; Bahas") +
              "</span>" +
              "</div>" +
              '<span class="sm-chip ' +
              (pr.isDiscussed ? "sm-chip-green" : isDone ? "sm-chip-teal" : "sm-chip-gold") +
              '">' +
              (pr.isDiscussed ? "✓ Sudah Dibahas" : isDone ? "✓ Dikerjakan" : "Aktif") +
              "</span>" +
              "</div>" +
              '<h2 style="font-size:0.95rem;font-weight:800;margin:0 0 6px;line-height:1.35;"><a href="' +
              escHtml(pr.url) +
              '">' +
              escHtml(pr.title) +
              "</a></h2>" +
              '<p style="font-size:0.78rem;color:var(--text-sub);margin:0;line-height:1.58;">' +
              escHtml(pr.snippet) +
              "</p>" +
              '<div class="sm-pr-foot">' +
              '<span style="font-size:11px;color:' + (pr.isDiscussed ? "var(--accent-green)" : "var(--text-muted)") + ';font-weight:700;">' +
              (pr.isDiscussed ? "📖 " : "📅 ") + escHtml(pr.date) +
              "</span>" +
              '<a class="' +
              (pr.isDiscussed ? "btn-outline-zen" : "btn-zen") +
              ' btn-sm" href="' +
              escHtml(pr.url + (pr.isDiscussed ? "#pembahasan" : "")) +
              '">' +
              (pr.isDiscussed ? "Lihat Pembahasan ›" : (pr.isQuiz ? "Kerjakan ›" : "Buka Soal ›")) +
              "</a>" +
              "</div>" +
              "</article>"
            );
          })
          .join("");
      }

      var hiddenBanner =
        state.hideDiscussedPr && hiddenCount > 0
          ? '<div class="sm-card" style="background:var(--accent-green-soft);border-color:rgba(34,197,94,0.35);display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px;">' +
            '<span style="font-size:0.78rem;font-weight:700;"><strong>' +
            hiddenCount +
            " PR</strong> sudah dibahas &amp; disembunyikan.</span>" +
            '<button id="sm-pr-go-sol" class="sm-link-gold" style="color:var(--accent-green);" type="button">Buka di Bahas ›</button>' +
            "</div>"
          : "";

      var tryoutBanner =
        '<div class="sm-card" style="margin-top:14px;background:linear-gradient(135deg, var(--accent-purple-soft), var(--bg-card));display:flex;align-items:center;justify-content:space-between;gap:12px;">' +
        '<div><div style="font-size:0.78rem;font-weight:800;">Mau latihan mandiri ber-timer?</div><div style="font-size:11px;color:var(--text-muted);">Coba latihan &amp; tryout TKA lengkap pembahasan</div></div>' +
        '<a href="' + BLOG_URL + '/search/label/TKA" class="btn-outline-zen btn-sm" style="flex-shrink:0;">Tryout ›</a>' +
        "</div>";

      showAppView(
        "pr",
        '<div class="zen-pill-bar">' +
          pillsHtml +
          "</div>" +
          '<div class="sm-sec anim-stagger" style="padding-bottom:24px;">' +
          '<div class="sm-card" style="margin-bottom:14px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:12px;">' +
          "<div>" +
          '<h1 style="font-size:1.12rem;font-weight:800;margin:0 0 2px;">Daftar PR ' +
          escHtml(state.myClass === "Semua" ? "Semua Kelas" : state.myClass) +
          "</h1>" +
          '<p style="font-size:0.75rem;color:var(--text-muted);margin:0;">' +
          activeCount +
          " PR aktif · " +
          hiddenCount +
          " sudah dibahas guru</p>" +
          "</div>" +
          '<span class="sm-chip sm-chip-gold">Label PR</span>' +
          "</div>" +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding-top:12px;border-top:1px dashed var(--border);">' +
          '<div><div style="font-size:0.78rem;font-weight:800;">Sembunyikan PR yang sudah dibahas</div><div style="font-size:11px;color:var(--text-muted);">PR lama otomatis pindah ke tab <strong>Bahas</strong></div></div>' +
          '<button id="sm-toggle-hide-pr" class="zen-switch ' +
          (state.hideDiscussedPr ? "is-on" : "") +
          '" type="button" aria-label="Sembunyikan PR yang sudah dibahas"></button>' +
          "</div>" +
          "</div>" +
          cardsHtml +
          hiddenBanner +
          tryoutBanner +
          "</div>"
      );

      appView.querySelectorAll("[data-pr-cls]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.myClass = btn.dataset.prCls;
          saveState();
          renderPRView();
        });
      });

      var tog = document.getElementById("sm-toggle-hide-pr");
      if (tog) {
        tog.addEventListener("click", function () {
          state.hideDiscussedPr = !state.hideDiscussedPr;
          saveState();
          renderPRView();
          showToast(state.hideDiscussedPr ? "PR yang sudah dibahas disembunyikan" : "Menampilkan seluruh PR");
        });
      }

      var b1 = document.getElementById("sm-pr-empty-sol");
      var b2 = document.getElementById("sm-pr-go-sol");
      if (b1) b1.addEventListener("click", renderPembahasanView);
      if (b2) b2.addEventListener("click", renderPembahasanView);
    });
  }

  /* --- 6B. TAB MATERI (ZENIUS DRILL-DOWN FOLDER EXPLORER) --- */
  function buildFolderTreeFromPosts(posts) {
    // 1. Ambil root folders dari LinkList1 (jika diisi) atau default SD/SMP/SMA/TKA
    var roots = [];
    var cfgLinks = document.querySelectorAll("#sm-folder-links-source a");
    if (cfgLinks.length) {
      cfgLinks.forEach(function (a) {
        var raw = (a.textContent || "").trim();
        var parts = raw.split("|");
        var name = (parts[0] || "").trim();
        var desc = (parts[1] || "").trim();
        var href = a.getAttribute("href") || "";
        var lblMatch = href.match(/\/search\/label\/([^/?#]+)/i);
        var matchKey = lblMatch ? decodeURIComponent(lblMatch[1]).toLowerCase() : slugify(name);
        roots.push({
          id: slugify(name) || matchKey,
          name: name,
          desc: desc || "Ketuk untuk membuka folder materi",
          match: matchKey,
          fallbackUrl: href,
          children: [],
          lessons: []
        });
      });
    } else {
      roots = DEFAULT_JENJANG.map(function (j) {
        return {
          id: j.id,
          name: j.name,
          desc: j.desc,
          match: j.match,
          fallbackUrl: BLOG_URL + "/search/label/" + encodeURIComponent(j.match.toUpperCase()),
          children: [],
          lessons: []
        };
      });
    }

    var systemLabels = ["materi", "blog", "pr", "pr-dibahas", "kuis", "tryout", "quiz", "konsep", "latihan"];

    // 2. Distribusikan postingan ke dalam struktur Jenjang -> Kelas -> Bab -> Modul
    posts.forEach(function (post) {
      var lowLabels = post.labels.map(function (l) { return l.toLowerCase(); });
      if (lowLabels.indexOf("pr") !== -1 && lowLabels.indexOf("materi") === -1) return;

      var rootNode = null;
      for (var i = 0; i < roots.length; i++) {
        if (
          lowLabels.indexOf(roots[i].match) !== -1 ||
          lowLabels.indexOf(roots[i].name.toLowerCase()) !== -1
        ) {
          rootNode = roots[i];
          break;
        }
      }
      if (!rootNode) return;

      // Cari label Kelas (misal: "Kelas-4", "Kelas 7", "Kelas-10")
      var kelasName = "";
      var babName = "";
      for (var j = 0; j < post.labels.length; j++) {
        var lbl = post.labels[j];
        var low = lbl.toLowerCase();
        if (low === rootNode.match || low === rootNode.name.toLowerCase() || systemLabels.indexOf(low) !== -1) {
          continue;
        }
        if (/^kelas[\s-]?\d+/i.test(lbl)) {
          kelasName = lbl.replace(/-/g, " ");
        } else if (!babName) {
          babName = lbl.replace(/-/g, " ");
        }
      }

      var lessonItem = {
        id: post.url,
        title: post.title,
        url: post.url,
        type: post.isQuiz ? "Kuis" : (lowLabels.indexOf("latihan") !== -1 ? "Latihan" : "Konsep"),
        date: post.date
      };

      if (kelasName) {
        var kId = rootNode.id + "-" + slugify(kelasName);
        var kNode = rootNode.children.find(function (c) { return c.id === kId; });
        if (!kNode) {
          kNode = { id: kId, name: kelasName, children: [], lessons: [] };
          rootNode.children.push(kNode);
        }
        if (babName) {
          var bId = kId + "-" + slugify(babName);
          var bNode = kNode.children.find(function (c) { return c.id === bId; });
          if (!bNode) {
            bNode = { id: bId, name: babName, lessons: [] };
            kNode.children.push(bNode);
          }
          bNode.lessons.push(lessonItem);
        } else {
          kNode.lessons.push(lessonItem);
        }
      } else if (babName) {
        var bId2 = rootNode.id + "-" + slugify(babName);
        var bNode2 = rootNode.children.find(function (c) { return c.id === bId2; });
        if (!bNode2) {
          bNode2 = { id: bId2, name: babName, lessons: [] };
          rootNode.children.push(bNode2);
        }
        bNode2.lessons.push(lessonItem);
      } else {
        rootNode.lessons.push(lessonItem);
      }
    });

    // Urutkan folder kelas secara numerik (Kelas 4, Kelas 5, dst.)
    roots.forEach(function (r) {
      r.children.sort(function (a, b) {
        return a.name.localeCompare(b.name, "id", { numeric: true });
      });
    });

    return roots;
  }

  function findFolderNodeByPath(tree, pathArr) {
    var level = tree || [];
    var trail = [];
    for (var i = 0; i < pathArr.length; i++) {
      var found = level.find(function (n) { return n.id === pathArr[i]; });
      if (!found) break;
      trail.push(found);
      level = found.children || [];
    }
    return { trail: trail, items: level };
  }

  function openFolderExplorer(initialPath) {
    if (Array.isArray(initialPath)) {
      folderPath = initialPath.slice();
      folderAnimDir = "anim-slide-right";
    }

    if (folderTree) {
      renderFolderExplorerUI();
      return;
    }

    showAppView(
      "folders",
      '<div class="zen-pill-bar"><span class="crumb-pill is-active">Memuat Folder…</span></div>' +
        '<div class="sm-sec"><div class="sm-card" style="text-align:center;color:var(--text-muted);font-size:0.84rem;">Menyusun struktur folder materi…</div></div>'
    );

    fetchFeed("", 150).then(function (allPosts) {
      folderTree = buildFolderTreeFromPosts(allPosts);
      renderFolderExplorerUI();
    });
  }

  function renderFolderExplorerUI() {
    var res = findFolderNodeByPath(folderTree, folderPath);
    var trail = res.trail;
    var items = res.items;
    var currentNode = trail[trail.length - 1] || null;
    var hasChildren = items && items.length > 0;
    var hasLessons = currentNode && currentNode.lessons && currentNode.lessons.length > 0;

    // Build Sticky Pill Bar (matching demo)
    var pillsHtml = "";
    if (trail.length === 0) {
      pillsHtml = '<span class="crumb-pill is-active">Semua Jenjang</span>';
    } else {
      trail.forEach(function (node, idx) {
        var isLast = idx === trail.length - 1;
        var siblings = idx === 0 ? folderTree : (trail[idx - 1].children || []);
        var showCaret = siblings.length > 1 && (!isLast || hasChildren);
        pillsHtml +=
          '<button class="crumb-pill ' +
          (isLast && !hasChildren ? "is-active" : "") +
          '" data-crumb-idx="' +
          idx +
          '" type="button">' +
          "<span>" + escHtml(node.name) + "</span>" +
          (showCaret ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="m6 9 6 6 6-6"/></svg>' : "") +
          "</button>";
      });
      if (hasChildren) {
        pillsHtml += '<span class="crumb-pill is-active">Matematika</span>';
      }
    }

    var bodyHtml = "";

    // Sub-folders list
    if (hasChildren) {
      bodyHtml +=
        '<div class="folder-list ' + folderAnimDir + '">' +
        items
          .map(function (item, idx) {
            var subInfo = item.desc || "";
            if (!subInfo && item.children && item.children.length) subInfo = item.children.length + " sub-folder";
            if (!subInfo && item.lessons && item.lessons.length) subInfo = item.lessons.length + " modul pembahasan";
            return (
              '<button class="folder-row anim-stagger" style="animation-delay:' +
              idx * 45 +
              'ms;" data-folder-id="' +
              escHtml(item.id) +
              '" type="button">' +
              '<span class="folder-icon-wrap">' + FOLDER_SVG + "</span>" +
              '<span class="folder-meta">' +
              '<span class="folder-name">' + escHtml(item.name) + "</span>" +
              (subInfo ? '<span class="folder-desc">' + escHtml(subInfo) + "</span>" : "") +
              "</span>" +
              CHEVRON_SVG +
              "</button>"
            );
          })
          .join("") +
        "</div>";
    }

    // Numbered Lesson Playlist (01, 02...)
    if (hasLessons) {
      var lessons = currentNode.lessons;
      var doneCount = lessons.filter(function (l) { return state.doneIds.indexOf(l.id) !== -1; }).length;
      var pct = Math.round((doneCount / lessons.length) * 100);

      bodyHtml +=
        '<div class="sm-sec ' + (!hasChildren ? folderAnimDir : "") + '" style="padding-bottom:24px;">' +
        '<div class="sm-card" style="margin-bottom:14px;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
        '<span class="sm-chip sm-chip-gold">Bab · ' + lessons.length + " Modul</span>" +
        '<span style="font-size:0.75rem;font-weight:700;color:var(--accent-green);">' + doneCount + "/" + lessons.length + " Selesai</span>" +
        "</div>" +
        '<h2 style="font-size:1.12rem;font-weight:800;margin:0 0 10px;">' + escHtml(currentNode.name) + "</h2>" +
        '<div style="width:100%;height:8px;border-radius:999px;background:var(--bg-app);overflow:hidden;">' +
        '<div style="height:100%;width:' + pct + '%;background:var(--zen-gold);border-radius:999px;transition:width 0.35s ease;"></div>' +
        "</div>" +
        "</div>" +
        '<div style="font-size:0.72rem;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:var(--text-muted);margin-bottom:10px;">Daftar Pembahasan</div>' +
        '<div style="display:flex;flex-direction:column;gap:10px;">' +
        lessons
          .map(function (ep, idx) {
            var isDone = state.doneIds.indexOf(ep.id) !== -1;
            var numStr = String(idx + 1).padStart(2, "0");
            return (
              '<a class="lesson-ep-row anim-stagger" style="animation-delay:' +
              idx * 55 +
              'ms;" href="' +
              escHtml(ep.url) +
              '">' +
              '<span class="ep-num">' + numStr + "</span>" +
              '<span style="flex:1;min-width:0;">' +
              '<span style="display:block;font-size:0.875rem;font-weight:800;line-height:1.35;margin-bottom:3px;">' + escHtml(ep.title) + "</span>" +
              '<span style="display:inline-flex;align-items:center;gap:6px;font-size:11px;color:var(--text-muted);">' +
              '<span style="color:' + (ep.type === "Kuis" ? "var(--accent-orange)" : "var(--zen-gold)") + ';font-weight:700;">' + escHtml(ep.type) + "</span>" +
              "<span>· " + escHtml(ep.date) + "</span>" +
              "</span>" +
              "</span>" +
              '<span class="ep-play-btn ' + (isDone ? "is-done" : "") + '">' +
              (isDone
                ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M20 6 9 17l-5-5"/></svg>'
                : '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>') +
              "</span>" +
              "</a>"
            );
          })
          .join("") +
        "</div>" +
        "</div>";
    }

    // Empty state if folder has no labeled posts yet
    if (!hasChildren && !hasLessons && currentNode) {
      bodyHtml +=
        '<div class="sm-sec ' + folderAnimDir + '" style="padding-bottom:24px;">' +
        '<div class="sm-card" style="text-align:center;padding:28px 18px;">' +
        '<div style="font-size:1.8rem;margin-bottom:8px;">📂</div>' +
        '<div style="font-weight:800;font-size:0.95rem;margin-bottom:6px;">Folder ' + escHtml(currentNode.name) + " belum berisi modul</div>" +
        '<p style="font-size:0.78rem;color:var(--text-muted);margin:0 0 14px;line-height:1.55;">Buat postingan di Blogger lalu beri label <code>Materi, ' +
        escHtml(currentNode.match.toUpperCase()) +
        ", Kelas-4, Pecahan</code> agar otomatis tersusun jadi folder bertingkat di sini.</p>" +
        (currentNode.fallbackUrl
          ? '<a class="btn-outline-zen btn-sm" href="' + escHtml(currentNode.fallbackUrl) + '">Buka Arsip Label ' + escHtml(currentNode.name) + " ›</a>"
          : "") +
        "</div></div>";
    } else if (hasChildren) {
      bodyHtml +=
        '<div style="padding:20px 16px 24px;text-align:center;">' +
        '<div style="display:inline-flex;align-items:center;gap:6px;font-size:0.75rem;font-weight:600;padding:7px 14px;border-radius:999px;background:var(--bg-card);border:1px solid var(--border);color:var(--text-muted);">' +
        "Ketuk <strong>pill di atas</strong> untuk lompat cepat antar Jenjang / Kelas" +
        "</div></div>";
    }

    showAppView("folders", '<div class="zen-pill-bar no-scrollbar">' + pillsHtml + "</div>" + bodyHtml);

    // Wire folder clicks
    appView.querySelectorAll("[data-folder-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        folderAnimDir = "anim-slide-right";
        folderPath = folderPath.concat(btn.dataset.folderId);
        renderFolderExplorerUI();
      });
    });

    // Wire sticky pill quick-jump bottom sheet
    appView.querySelectorAll("[data-crumb-idx]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = parseInt(btn.dataset.crumbIdx, 10);
        var siblings = idx === 0 ? folderTree : (trail[idx - 1].children || []);
        var curId = trail[idx].id;
        var listHtml =
          '<div style="display:flex;flex-direction:column;gap:8px;">' +
          '<button class="folder-row" style="border:1px solid var(--border-soft);border-radius:14px;" data-jump-root="1" type="button">' +
          '<span class="folder-icon-wrap">' + FOLDER_SVG + "</span>" +
          '<span class="folder-meta"><span class="folder-name">Lihat Semua Jenjang</span></span>' +
          CHEVRON_SVG +
          "</button>" +
          siblings
            .map(function (s) {
              var active = s.id === curId;
              return (
                '<button data-pick-sib="' + escHtml(s.id) + '" type="button" style="width:100%;display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-radius:14px;text-align:left;cursor:pointer;font-family:inherit;background:' +
                (active ? "var(--zen-gold-soft)" : "var(--bg-card)") +
                ";border:1px solid " +
                (active ? "var(--zen-gold)" : "var(--border)") +
                ';color:var(--text-main);">' +
                '<span style="font-size:0.875rem;font-weight:700;">' + escHtml(s.name) + "</span>" +
                (active ? '<span style="font-size:0.75rem;font-weight:800;color:var(--zen-gold);">Aktif</span>' : "") +
                "</button>"
              );
            })
            .join("") +
          "</div>";

        openSheet(idx === 0 ? "Pilih Jenjang" : "Pilih Kelas / Topik", listHtml);

        sheetBody.querySelectorAll("[data-jump-root]").forEach(function (b) {
          b.addEventListener("click", function () {
            closeSheet();
            folderAnimDir = "anim-slide-left";
            folderPath = [];
            renderFolderExplorerUI();
          });
        });
        sheetBody.querySelectorAll("[data-pick-sib]").forEach(function (b) {
          b.addEventListener("click", function () {
            closeSheet();
            folderAnimDir = "anim-slide-right";
            folderPath = folderPath.slice(0, idx).concat(b.dataset.pickSib);
            renderFolderExplorerUI();
          });
        });
      });
    });
  }

  /* --- 6C. TAB BAHAS (ARSIP PEMBAHASAN PR GURU + RUMUS SAKU) --- */
  function renderPembahasanView() {
    showAppView(
      "pembahasan",
      '<div class="sm-sec"><div class="sm-card" style="text-align:center;color:var(--text-muted);font-size:0.84rem;">Memuat pembahasan PR guru…</div></div>'
    );

    fetchFeed("PR-Dibahas", 40).then(function (posts) {
      var classes = getConfiguredClasses(posts);
      if (classes.indexOf(state.myClass) === -1) state.myClass = "Semua";

      var filtered =
        state.myClass === "Semua"
          ? posts
          : posts.filter(function (p) {
              return p.kelas.toLowerCase() === state.myClass.toLowerCase();
            });

      var contentHtml = "";
      if (activeSolSubTab === "pr") {
        var pills =
          '<div class="no-scrollbar" style="display:flex;gap:8px;overflow-x:auto;padding-bottom:12px;">' +
          classes
            .map(function (cls) {
              return (
                '<button class="crumb-pill ' +
                (state.myClass === cls ? "is-active" : "") +
                '" data-sol-cls="' +
                escHtml(cls) +
                '" type="button">' +
                escHtml(cls) +
                "</button>"
              );
            })
            .join("") +
          "</div>";

        if (!filtered.length) {
          contentHtml =
            pills +
            '<div class="sm-card" style="text-align:center;padding:26px 16px;">' +
            '<div style="font-size:1.7rem;margin-bottom:6px;">📚</div>' +
            '<div style="font-weight:800;font-size:0.9rem;margin-bottom:4px;">Belum ada pembahasan untuk ' + escHtml(state.myClass) + "</div>" +
            '<p style="font-size:0.76rem;color:var(--text-muted);margin:0;">Tambahkan label <code>PR-Dibahas</code> pada postingan PR di Blogger agar pembahasannya otomatis muncul di sini.</p>' +
            "</div>";
        } else {
          contentHtml =
            pills +
            filtered
              .map(function (pr, idx) {
                return (
                  '<article class="sm-pr-card is-discussed anim-stagger" style="animation-delay:' +
                  idx * 50 +
                  'ms;">' +
                  '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">' +
                  '<span class="sm-chip sm-chip-purple">' + escHtml(pr.kelas) + "</span>" +
                  '<span style="font-size:11px;font-weight:700;color:var(--accent-green);">✓ Dibahas · ' + escHtml(pr.date) + "</span>" +
                  "</div>" +
                  '<h2 style="font-size:0.95rem;font-weight:800;margin:0 0 6px;line-height:1.35;"><a href="' +
                  escHtml(pr.url) +
                  '#pembahasan">' +
                  escHtml(pr.title) +
                  "</a></h2>" +
                  '<p style="font-size:0.78rem;color:var(--text-sub);margin:0;line-height:1.55;">' +
                  escHtml(pr.snippet) +
                  "</p>" +
                  '<div class="sm-pr-foot">' +
                  '<span style="font-size:11px;color:var(--text-muted);">Lengkap langkah + catatan guru</span>' +
                  '<a class="btn-zen btn-sm" href="' + escHtml(pr.url) + '#pembahasan">Buka Pembahasan ›</a>' +
                  "</div>" +
                  "</article>"
                );
              })
              .join("");
        }
      } else {
        contentHtml = FORMULA_SHEETS.map(function (f, idx) {
          return (
            '<div class="sm-card anim-stagger" style="margin-bottom:12px;animation-delay:' +
            idx * 50 +
            'ms;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
            '<span class="sm-chip sm-chip-gold">' + escHtml(f.jenjang) + "</span>" +
            '<strong style="font-size:0.8rem;">' + escHtml(f.title) + "</strong>" +
            "</div>" +
            '<div style="background:var(--bg-app);border:1px solid var(--border-soft);border-radius:12px;padding:10px;text-align:center;margin-bottom:8px;">$$' +
            f.formula +
            "$$</div>" +
            '<p style="font-size:0.76rem;color:var(--text-sub);margin:0;">' + f.note + "</p>" +
            "</div>"
          );
        }).join("");
      }

      showAppView(
        "pembahasan",
        '<div class="sm-sec anim-stagger" style="padding-bottom:24px;">' +
          '<span class="sm-chip sm-chip-green" style="margin-bottom:6px;">Arsip Pembahasan Resmi Guru</span>' +
          '<h1 style="font-size:1.25rem;font-weight:800;margin:0 0 4px;">Pembahasan PR &amp; Rumus</h1>' +
          '<p style="font-size:0.75rem;color:var(--text-muted);margin:0 0 14px;">Semua PR yang sudah selesai dibahas di kelas tersimpan rapi di sini agar mudah dipelajari ulang jelang ujian.</p>' +
          '<div class="seg-tabs">' +
          '<button class="seg-btn ' + (activeSolSubTab === "pr" ? "is-active" : "") + '" data-sol-tab="pr" type="button">📖 Pembahasan PR (' + posts.length + ")</button>" +
          '<button class="seg-btn ' + (activeSolSubTab === "rumus" ? "is-active" : "") + '" data-sol-tab="rumus" type="button">📐 Rumus Saku</button>' +
          "</div>" +
          contentHtml +
          "</div>"
      );

      ensureKaTeX(appView);

      appView.querySelectorAll("[data-sol-tab]").forEach(function (b) {
        b.addEventListener("click", function () {
          activeSolSubTab = b.dataset.solTab;
          renderPembahasanView();
        });
      });
      appView.querySelectorAll("[data-sol-cls]").forEach(function (b) {
        b.addEventListener("click", function () {
          state.myClass = b.dataset.solCls;
          saveState();
          renderPembahasanView();
        });
      });
    });
  }

  /* --- 6D. BOOKMARK VIEW --- */
  function renderBookmarkView() {
    var html = "";
    if (!state.bookmarks.length) {
      html =
        '<div class="sm-card" style="text-align:center;padding:28px 16px;">' +
        '<div style="font-size:1.8rem;margin-bottom:8px;">🔖</div>' +
        '<div style="font-weight:800;font-size:0.92rem;margin-bottom:4px;">Belum ada item tersimpan</div>' +
        '<p style="font-size:0.76rem;color:var(--text-muted);margin:0;">Ketuk tombol <strong>☆ Simpan</strong> di dalam materi, PR, atau artikel Blog agar gampang dibuka lagi jelang ujian.</p>' +
        "</div>";
    } else {
      html = state.bookmarks
        .map(function (bm) {
          return (
            '<div class="sm-card" style="margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;gap:12px;">' +
            '<a href="' + escHtml(bm.url) + '" style="flex:1;min-width:0;">' +
            '<div style="font-size:10px;font-weight:800;color:var(--zen-gold);margin-bottom:2px;">' + escHtml(bm.cat || "Tersimpan") + "</div>" +
            '<div style="font-size:0.875rem;font-weight:800;line-height:1.35;">' + escHtml(bm.title) + "</div>" +
            "</a>" +
            '<button class="icon-btn" data-del-bm="' + escHtml(bm.url) + '" style="color:var(--accent-red);" type="button" aria-label="Hapus bookmark">' +
            '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
            "</button>" +
            "</div>"
          );
        })
        .join("");
    }

    showAppView(
      "bookmark",
      '<div class="sm-sec anim-stagger" style="padding-bottom:24px;">' +
        '<h1 style="font-size:1.25rem;font-weight:800;margin:0 0 4px;">Bookmark Tersimpan</h1>' +
        '<p style="font-size:0.75rem;color:var(--text-muted);margin:0 0 14px;">Materi, pembahasan PR, dan artikel favoritmu tersimpan otomatis di perangkat ini.</p>' +
        html +
        "</div>"
    );

    appView.querySelectorAll("[data-del-bm]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var u = btn.dataset.delBm;
        state.bookmarks = state.bookmarks.filter(function (b) { return b.url !== u; });
        saveState();
        updateBadges();
        renderBookmarkView();
        showToast("Dihapus dari Bookmark");
      });
    });
  }

  /* ------------------------------------------------------------------------
     7. SEARCH SHEET & GURU QUICK SHEET
     ------------------------------------------------------------------------ */
  function openSearchSheet(initialQ) {
    openSheet(
      "Cari Materi, PR & Artikel",
      '<form action="' + BLOG_URL + '/search" method="get" style="margin-bottom:12px;">' +
        '<input id="sm-search-input" class="sm-input" name="q" type="search" value="' +
        escHtml(initialQ || "") +
        '" placeholder="Ketik: pecahan, kelas 7, pythagoras, tka, tips..." autocomplete="off"/>' +
        "</form>" +
        '<div id="sm-search-live" style="display:flex;flex-direction:column;gap:8px;">' +
        '<div style="text-align:center;font-size:0.76rem;color:var(--text-muted);padding:12px 0;">Memuat indeks postingan…</div>' +
        "</div>"
    );

    var inp = document.getElementById("sm-search-input");
    var box = document.getElementById("sm-search-live");
    setTimeout(function () { if (inp) inp.focus(); }, 70);

    fetchFeed("", 60).then(function (allPosts) {
      function draw() {
        var q = ((inp && inp.value) || "").trim().toLowerCase();
        var hit = q
          ? allPosts.filter(function (p) {
              return (
                p.title.toLowerCase().indexOf(q) !== -1 ||
                p.labels.join(" ").toLowerCase().indexOf(q) !== -1
              );
            })
          : allPosts.slice(0, 8);

        if (!hit.length) {
          box.innerHTML =
            '<div style="text-align:center;font-size:0.78rem;color:var(--text-muted);padding:16px 0;">Tidak ada hasil instan. Tekan <strong>Enter</strong> untuk pencarian penuh Blogger.</div>';
          return;
        }
        box.innerHTML = hit
          .slice(0, 12)
          .map(function (p) {
            var lblStr = p.labels.slice(0, 3).join(" · ") || "Artikel";
            var isPr = p.labels.some(function (l) { return l.toLowerCase() === "pr"; });
            var isBlog = p.labels.some(function (l) { return l.toLowerCase() === "blog"; });
            var col = isPr ? "var(--accent-orange)" : (isBlog ? "var(--accent-teal)" : "var(--zen-gold)");
            return (
              '<a href="' + escHtml(p.url) + '" class="sm-card" style="padding:11px 13px;display:block;">' +
              '<div style="font-size:10px;font-weight:700;color:' + col + ';margin-bottom:2px;">' + escHtml(lblStr) + "</div>" +
              '<div style="font-size:0.875rem;font-weight:700;line-height:1.35;">' + escHtml(p.title) + "</div>" +
              "</a>"
            );
          })
          .join("");
      }
      draw();
      if (inp) inp.addEventListener("input", draw);
    });
  }

  function openGuruSheet() {
    openSheet(
      "Papan PR & Pembahasan Cepat",
      '<div class="sm-pinned-pr" style="flex-direction:column;align-items:stretch;margin-bottom:12px;">' +
        '<div><div style="font-size:10px;font-weight:800;text-transform:uppercase;color:var(--zen-gold);margin-bottom:4px;">PR Multi-Kelas</div>' +
        '<div class="sm-pinned-title">Cek PR yang Belum Dibahas</div>' +
        '<div class="sm-pinned-sub" style="margin-bottom:10px;">PR yang sudah selesai dibahas otomatis disembunyikan ke tab Bahas agar daftar tugas tetap rapi.</div></div>' +
        '<button id="sm-fab-go-pr" class="btn-zen btn-sm btn-full" type="button">Buka Daftar PR Aktif ›</button>' +
        "</div>" +
        '<div style="display:flex;flex-direction:column;gap:8px;">' +
        '<button id="sm-fab-go-sol" class="btn-outline-zen btn-full" style="justify-content:flex-start;padding:12px 14px;" type="button">📖 Lihat Pembahasan PR Guru &amp; Rumus</button>' +
        '<button id="sm-fab-go-folder" class="btn-outline-zen btn-full" style="justify-content:flex-start;padding:12px 14px;" type="button">📁 Jelajahi Folder Materi SD–SMA–TKA</button>' +
        '<a href="' + BLOG_URL + '/search/label/TKA" class="btn-outline-zen btn-full" style="justify-content:flex-start;padding:12px 14px;">⚡ Latihan Tryout TKA Ber-Timer</a>' +
        '<a href="' + BLOG_URL + '/search/label/Blog" class="btn-outline-zen btn-full" style="justify-content:flex-start;padding:12px 14px;">📰 Baca Blog &amp; Info Terbaru</a>' +
        "</div>"
    );

    var bPr = document.getElementById("sm-fab-go-pr");
    var bSol = document.getElementById("sm-fab-go-sol");
    var bFol = document.getElementById("sm-fab-go-folder");
    if (bPr) bPr.addEventListener("click", function () { closeSheet(); renderPRView(); });
    if (bSol) bSol.addEventListener("click", function () { closeSheet(); renderPembahasanView(); });
    if (bFol) bFol.addEventListener("click", function () { closeSheet(); openFolderExplorer([]); });
  }

  /* ------------------------------------------------------------------------
     8. LANDING PAGE & BLOG LIST ENHANCEMENTS
     ------------------------------------------------------------------------ */
  function initHomepageAnimations() {
    var wordEl = document.getElementById("hero-word");
    if (wordEl) {
      var words = ["mikir", "bernalar", "jago TKA", "paham konsep"];
      var wi = 0;
      setInterval(function () {
        wi = (wi + 1) % words.length;
        wordEl.style.animation = "none";
        void wordEl.offsetWidth;
        wordEl.textContent = words[wi];
        wordEl.style.animation = "wordFlip 0.4s cubic-bezier(0.22, 1, 0.36, 1) both";
      }, 2500);
    }

    var stepBtns = document.querySelectorAll("[data-step]");
    var stepPanel = document.getElementById("journey-panel");
    if (stepBtns.length && stepPanel) {
      stepBtns.forEach(function (btn) {
        btn.addEventListener("click", function () {
          var idx = parseInt(btn.dataset.step, 10) || 0;
          var s = JOURNEY_STEPS[idx];
          stepBtns.forEach(function (b, i) { b.classList.toggle("is-active", i === idx); });
          stepPanel.style.animation = "none";
          void stepPanel.offsetWidth;
          stepPanel.innerHTML =
            '<span class="sm-chip sm-chip-gold">Step ' + s.num + " · " + s.label + "</span>" +
            '<h3 style="font-size:1rem;font-weight:800;margin:10px 0 4px;">' + s.title + "</h3>" +
            '<p style="font-size:0.78rem;color:var(--text-sub);margin:0;line-height:1.6;">' + s.desc + "</p>";
          stepPanel.style.animation = "fadeSlideUp 0.25s ease both";
        });
      });
    }

    document.querySelectorAll("[data-quick-search]").forEach(function (pill) {
      pill.addEventListener("click", function () {
        openSearchSheet(pill.dataset.quickSearch);
      });
    });

    var reveals = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window && reveals.length) {
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (en) {
            if (!en.isIntersecting) return;
            en.target.classList.add("is-in");
            en.target.querySelectorAll("[data-count]").forEach(function (numEl) {
              if (numEl.dataset.counted) return;
              numEl.dataset.counted = "1";
              var target = parseInt(numEl.dataset.count, 10) || 0;
              var suffix = numEl.dataset.suffix || "";
              var cur = 0;
              var step = Math.max(1, Math.ceil(target / 34));
              var iv = setInterval(function () {
                cur += step;
                if (cur >= target) { cur = target; clearInterval(iv); }
                numEl.textContent = cur + suffix;
              }, 26);
            });
            io.unobserve(en.target);
          });
        },
        { threshold: 0.05 }
      );
      reveals.forEach(function (el) { io.observe(el); });
    } else {
      reveals.forEach(function (el) { el.classList.add("is-in"); });
    }

    // Format "Nama | Deskripsi" & aktifkan klik drill-down pada folder homepage
    document.querySelectorAll("#sm-home-folders .folder-row").forEach(function (row) {
      var nameEl = row.querySelector(".folder-name");
      var descEl = row.querySelector(".folder-desc");
      if (nameEl && nameEl.textContent.indexOf("|") !== -1) {
        var parts = nameEl.textContent.split("|");
        nameEl.textContent = parts[0].trim();
        if (descEl) descEl.textContent = parts[1].trim();
      }
      row.addEventListener("click", function (e) {
        var cleanName = nameEl ? nameEl.textContent.trim() : "";
        var folderId = slugify(cleanName);
        if (folderId) {
          e.preventDefault();
          openFolderExplorer([folderId]);
        }
      });
    });
  }

  /* Blog Category Pill Filter & In-Feed Ad Relocation on Multi-Item Pages */
  function initBlogListFeatures() {
    var blogList = document.querySelector(".blog-list");
    if (!blogList) return;

    // 1. Pindahkan Slot AdSense In-Feed (#ad-blog-feed / HTML13) tepat setelah kartu pertama
    var adFeed = document.getElementById("ad-blog-feed");
    var cards = blogList.querySelectorAll(".blog-card");
    if (adFeed && adFeed.querySelector(".ad-slot-inner") && cards.length > 1) {
      cards[0].insertAdjacentElement("afterend", adFeed);
    }

    // 2. Pill filter kategori otomatis pada halaman label / Blog (bukan homepage)
    var catBar = document.getElementById("sm-blog-cat-bar");
    if (catBar && cards.length > 0) {
      var cats = ["Semua"];
      cards.forEach(function (c) {
        var badge = c.querySelector(".blog-thumb-badge");
        var cat = badge ? badge.textContent.trim() : "";
        if (cat && cats.indexOf(cat) === -1) cats.push(cat);
      });
      if (cats.length > 2) {
        catBar.classList.remove("sm-hidden");
        catBar.innerHTML = cats
          .map(function (c, i) {
            return '<button class="crumb-pill ' + (i === 0 ? "is-active" : "") + '" data-bcat="' + escHtml(c) + '" type="button">' + escHtml(c) + "</button>";
          })
          .join("");
        catBar.querySelectorAll("[data-bcat]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var picked = btn.dataset.bcat;
            catBar.querySelectorAll("[data-bcat]").forEach(function (b) {
              b.classList.toggle("is-active", b === btn);
            });
            cards.forEach(function (c) {
              var badge = c.querySelector(".blog-thumb-badge");
              var cat = badge ? badge.textContent.trim() : "";
              c.classList.toggle("sm-hidden", picked !== "Semua" && cat !== picked);
            });
          });
        });
      }
    }
  }

  /* ------------------------------------------------------------------------
     9. SINGLE POST ENHANCEMENTS
     ------------------------------------------------------------------------ */
  function initSinglePostFeatures() {
    var postBody = document.getElementById("sm-post-body");
    if (!postBody) return;

    var pUrl = window.location.href.split("#")[0];
    var hasQuiz = !!postBody.querySelector(".sm-quiz-data");

    // A. Penempatan Slot AdSense #2 (HTML11) tepat sebelum isi artikel + Zona Bebas Iklan Kuis
    var adTop = document.getElementById("ad-post-top");
    var adBottom = document.getElementById("ad-post-bottom");
    var adTopAnchor = document.getElementById("sm-ad-top-anchor");

    if (hasQuiz) {
      if (adTop) adTop.classList.add("sm-hidden");
      if (adBottom) adBottom.classList.add("sm-hidden");
    } else if (adTop && adTopAnchor && adTop.querySelector(".ad-slot-inner")) {
      adTopAnchor.appendChild(adTop);
    }

    // B. Bookmark button
    var btnBm = document.getElementById("sm-btn-bm");
    if (btnBm) {
      var pTitle = btnBm.dataset.title || document.title;
      var pCat = btnBm.dataset.cat || "Saku Math";

      function refreshBmBtn() {
        var saved = state.bookmarks.some(function (b) { return b.url === pUrl; });
        btnBm.classList.toggle("is-saved", saved);
        btnBm.textContent = saved ? "★ Tersimpan" : "☆ Simpan";
      }
      refreshBmBtn();

      btnBm.addEventListener("click", function () {
        var exists = state.bookmarks.some(function (b) { return b.url === pUrl; });
        if (exists) {
          state.bookmarks = state.bookmarks.filter(function (b) { return b.url !== pUrl; });
          showToast("Dihapus dari Bookmark");
        } else {
          state.bookmarks.unshift({ url: pUrl, title: pTitle, cat: pCat });
          showToast("Disimpan ke Bookmark!");
        }
        saveState();
        updateBadges();
        refreshBmBtn();
      });
    }

    // C. Copy link & Print button
    var btnCopy = document.getElementById("sm-btn-copy");
    if (btnCopy) {
      btnCopy.addEventListener("click", function () {
        var url = window.location.href;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () { showToast("Tautan disalin!"); });
        } else {
          var ta = document.createElement("textarea");
          ta.value = url;
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand("copy"); showToast("Tautan disalin!"); } catch (e) {}
          document.body.removeChild(ta);
        }
      });
    }

    var btnPrint = document.getElementById("sm-btn-print");
    if (btnPrint) {
      btnPrint.addEventListener("click", function () { window.print(); });
    }

    // D. PR 2-in-1 (Soal vs Pembahasan Guru)
    var soalBox = postBody.querySelector(".sm-pr-soal");
    var bahasBox = postBody.querySelector(".sm-pr-bahas");
    var prTabHost = document.getElementById("sm-pr-tabs-host");

    if (soalBox && bahasBox && prTabHost) {
      var isDiscussed = prTabHost.dataset.discussed === "true";
      prTabHost.innerHTML =
        '<div class="seg-tabs">' +
        '<button class="seg-btn is-active" data-prtab="soal" type="button">📝 Soal &amp; Instruksi</button>' +
        '<button class="seg-btn" data-prtab="bahas" type="button">' +
        (isDiscussed ? "📖 Pembahasan Guru" : "🔒 Pembahasan") +
        "</button>" +
        "</div>";

      var lockBox = document.createElement("div");
      lockBox.className = "sm-card sm-hidden";
      lockBox.style.textAlign = "center";
      lockBox.style.padding = "26px 16px";
      lockBox.innerHTML =
        '<div style="font-size:2rem;margin-bottom:8px;">🔒</div>' +
        '<div style="font-weight:800;font-size:0.96rem;margin-bottom:4px;">Pembahasan Belum Dibuka Guru</div>' +
        '<p style="font-size:0.78rem;color:var(--text-sub);margin:0;">Pembahasan lengkap PR ini akan otomatis terbuka setelah selesai dikumpulkan dan dibahas di kelas.</p>';
      bahasBox.parentNode.insertBefore(lockBox, bahasBox.nextSibling);

      function switchPrTab(which) {
        prTabHost.querySelectorAll(".seg-btn").forEach(function (b) {
          b.classList.toggle("is-active", b.dataset.prtab === which);
        });
        if (which === "soal") {
          soalBox.classList.remove("sm-hidden");
          bahasBox.classList.add("sm-hidden");
          lockBox.classList.add("sm-hidden");
        } else {
          soalBox.classList.add("sm-hidden");
          if (isDiscussed) {
            bahasBox.classList.remove("sm-hidden");
            lockBox.classList.add("sm-hidden");
            ensureKaTeX(bahasBox);
          } else {
            bahasBox.classList.add("sm-hidden");
            lockBox.classList.remove("sm-hidden");
          }
        }
      }

      prTabHost.querySelectorAll(".seg-btn").forEach(function (b) {
        b.addEventListener("click", function () { switchPrTab(b.dataset.prtab); });
      });

      if (window.location.hash === "#pembahasan" && isDiscussed) switchPrTab("bahas");
      else switchPrTab("soal");
    }

    // E. Tombol "Tandai Selesai Dipelajari" (Materi) atau "Tandai PR Sudah Dikerjakan" (PR)
    var doneHost = document.getElementById("sm-lesson-done-host");
    if (doneHost) {
      var isPrPost = doneHost.dataset.isPr === "true";
      var isMateriPost = doneHost.dataset.isMateri === "true";
      if (isPrPost || isMateriPost) {
        function renderDoneBtn() {
          var arr = isPrPost ? state.donePrIds : state.doneIds;
          var isDone = arr.indexOf(pUrl) !== -1;
          var label = isPrPost
            ? (isDone ? "✓ PR Sudah Ditandai Dikerjakan" : "Tandai PR Sudah Dikerjakan ✓")
            : (isDone ? "✓ Modul Sudah Selesai Dipelajari" : "Tandai Selesai Dipelajari ✓");
          doneHost.innerHTML =
            '<button id="sm-btn-mark-done" class="' +
            (isDone ? "btn-outline-zen" : "btn-zen") +
            ' btn-full" style="margin-bottom:14px;" type="button">' +
            label +
            "</button>";
          document.getElementById("sm-btn-mark-done").addEventListener("click", function () {
            var list = isPrPost ? state.donePrIds : state.doneIds;
            var pos = list.indexOf(pUrl);
            if (pos === -1) {
              list.push(pUrl);
              showToast(isPrPost ? "Sip! PR ditandai sudah dikerjakan ✓" : "Mantap! Modul ditandai selesai ✓");
            } else {
              list.splice(pos, 1);
              showToast("Tanda selesai dibatalkan");
            }
            saveState();
            renderDoneBtn();
          });
        }
        renderDoneBtn();
      }
    }

    // F. Auto-TOC untuk Artikel (>= 3 H2)
    var tocHost = document.getElementById("sm-auto-toc");
    if (tocHost) {
      var headings = postBody.querySelectorAll("h2");
      if (headings.length >= 3) {
        var items = [];
        headings.forEach(function (h, i) {
          if (!h.id) h.id = "bagian-" + (i + 1);
          items.push('<li><a href="#' + h.id + '">' + escHtml(h.textContent) + "</a></li>");
        });
        tocHost.innerHTML =
          '<details class="sm-toc"><summary>📑 Daftar Isi Artikel (' +
          headings.length +
          " Bagian)</summary><ol>" +
          items.join("") +
          "</ol></details>";
      }
    }

    // G. Reading Progress Bar
    var bar = document.getElementById("lesson-progress-fill");
    if (bar) {
      window.addEventListener(
        "scroll",
        function () {
          var doc = document.documentElement;
          var max = Math.max(1, doc.scrollHeight - window.innerHeight);
          bar.style.width = Math.min(100, Math.round((window.scrollY / max) * 100)) + "%";
        },
        { passive: true }
      );
    }

    // H. Lazy-Load KaTeX & Quiz Engine
    ensureKaTeX(postBody);
    if (hasQuiz && QUIZ_SCRIPT_URL) {
      var qs = document.createElement("script");
      qs.src = QUIZ_SCRIPT_URL;
      qs.defer = true;
      document.body.appendChild(qs);
    }
  }

  /* ------------------------------------------------------------------------
     10. GLOBAL WIRE-UP & BOOTSTRAP
     ------------------------------------------------------------------------ */
  applyTheme(state.theme || "dark");
  applyShellMode(state.shellMode || "mobile");
  formatBrandWordmarks();
  updateBadges();

  // Sinkronisasi angka PR Aktif & Pembahasan di latar belakang
  fetchFeed("PR", 50).then(function (posts) {
    if (!posts.length) return;
    var activePrs = posts.filter(function (p) { return !p.isDiscussed; });
    var activeUndone = activePrs.filter(function (p) { return state.donePrIds.indexOf(p.url) === -1; });
    var solPrs = posts.filter(function (p) { return p.isDiscussed; });
    updateBadges(activeUndone.length, solPrs.length);

    var countEl = document.getElementById("sm-pr-active-count");
    if (countEl) countEl.textContent = String(activePrs.length);

    var pinStatus = document.getElementById("sm-pinned-status");
    if (pinStatus) pinStatus.textContent = "PR Aktif · " + activePrs.length + " Belum Dibahas";

    var pinTitle = document.getElementById("sm-pinned-title");
    if (pinTitle && pinTitle.dataset.auto === "1") {
      var uniqKelas = [];
      activePrs.forEach(function (p) {
        if (p.kelas && uniqKelas.indexOf(p.kelas) === -1) uniqKelas.push(p.kelas);
      });
      pinTitle.textContent = uniqKelas.length ? uniqKelas.join(" & ") : "Semua PR sudah dibahas!";
    }

    var pinSub = document.getElementById("sm-pinned-sub");
    if (pinSub && pinSub.dataset.auto === "1") {
      pinSub.textContent = solPrs.length + " pembahasan PR lama tersedia di tab Bahas";
    }
  });

  // Bottom Navigation clicks
  document.querySelectorAll(".bnav-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var nav = btn.dataset.nav;
      if (nav === "home") {
        if (CFG.isHomepage) showSSR();
        else window.location.href = BLOG_URL + "/";
      } else if (nav === "pr") {
        renderPRView();
      } else if (nav === "folders") {
        openFolderExplorer([]);
      } else if (nav === "pembahasan") {
        renderPembahasanView();
      } else if (nav === "blog") {
        window.location.href = BLOG_URL + "/search/label/Blog";
      }
    });
  });

  // Homepage shortcut buttons
  document.querySelectorAll("[data-open-view]").forEach(function (el) {
    el.addEventListener("click", function () {
      var v = el.dataset.openView;
      if (v === "pr") renderPRView();
      else if (v === "folders") openFolderExplorer([]);
      else if (v === "pembahasan") renderPembahasanView();
    });
  });

  var btnSearch = document.getElementById("btn-open-search");
  if (btnSearch) btnSearch.addEventListener("click", function () { openSearchSheet(""); });

  var btnBmHdr = document.getElementById("btn-open-bookmark");
  if (btnBmHdr) btnBmHdr.addEventListener("click", renderBookmarkView);

  var fabGuru = document.getElementById("fab-guru");
  if (fabGuru) fabGuru.addEventListener("click", openGuruSheet);

  if (btnHeaderBack) {
    btnHeaderBack.addEventListener("click", function () {
      if (activeOverlay === "folders" && folderPath.length > 0) {
        folderAnimDir = "anim-slide-left";
        folderPath = folderPath.slice(0, -1);
        renderFolderExplorerUI();
      } else if (activeOverlay) {
        showSSR();
      } else if (window.history.length > 1) {
        window.history.back();
      } else {
        window.location.href = BLOG_URL + "/";
      }
    });
  }

  initHomepageAnimations();
  initBlogListFeatures();
  initSinglePostFeatures();
})();
