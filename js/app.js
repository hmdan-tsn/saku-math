```javascript
/* ============================================================================
   SAKU MATH — CORE APPLICATION SCRIPT FOR BLOGGER v3
   Upload file ini ke repo GitHub (misal: sakumath-theme/app.js)
   Menangani:
   1. Dark/Light Theme + Bookmark LocalStorage
   2. Animasi Landing Page (Rotating Word, 5-Step Journey, Scroll Reveal & Counter)
   3. Feed Loader Blogger Otomatis: Tab PR Multi-Kelas (Sembunyikan PR-Dibahas),
      Tab Materi (Folder Kuning Zenius), Tab Bahas (Arsip Pembahasan + Rumus Saku),
      dan Pencarian Instan.
   4. Post Enhancement: PR 2-in-1 (Soal vs Pembahasan Guru), Auto-TOC Blog,
      Cetak/PDF, Salin Tautan, Reading Progress Bar.
   5. Lazy-Load KaTeX & quiz.js hanya pada halaman yang membutuhkannya (SEO Speed!).
   ============================================================================ */

(function () {
  "use strict";

  var CFG = window.SAKUMATH_CONFIG || {};
  var BLOG_URL = (CFG.blogUrl || window.location.origin).replace(/\/+$/, "");
  var QUIZ_SCRIPT_URL = CFG.quizUrl || "";
  var STORE_KEY = "sakumath_blogger_state_v1";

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
    { num: 4, label: "Cek PR & Bahas", title: "Kerjakan PR & pelajari pembahasannya", desc: "Semua PR aktif terpisah rapi per kelas, dan setelah dibahas guru otomatis pindah ke tab Bahas." },
    { num: 5, label: "Simulasi TKA", title: "Latihan ber-timer sebelum ujian!", desc: "Rasakan tekanan waktu asli, cek pembahasan langkah demi langkah, dan ulangi sampai paham." }
  ];

  var FORMULA_SHEETS = [
    { jenjang: "SMP", title: "Teorema Pythagoras & Tripel", formula: "a^2 + b^2 = c^2", note: "Tripel cepat: (3,4,5), (5,12,13), (7,24,25), (8,15,17)." },
    { jenjang: "SMP", title: "Rumus ABC Persamaan Kuadrat", formula: "x_{1,2} = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}", note: "Diskriminan $D = b^2 - 4ac$ menentukan jumlah akar real." },
    { jenjang: "SMA", title: "Barisan & Deret Aritmatika", formula: "U_n = a + (n-1)b, \\quad S_n = \\frac{n}{2}(a + U_n)", note: "$a$ = suku pertama, $b$ = beda tetap antar suku." },
    { jenjang: "SMA", title: "Sifat Dasar Logaritma", formula: "{}^{a}\\log(b\\cdot c) = {}^{a}\\log b + {}^{a}\\log c", note: "Ingat syarat basis $a > 0, a \\neq 1$ dan numerus $b, c > 0$." },
    { jenjang: "SD", title: "Hubungan KPK & FPB", formula: "\\text{KPK}(a,b) \\times \\text{FPB}(a,b) = a \\times b", note: "Cepat untuk mengecek jawaban soal cerita jadwal & pembagian." }
  ];

  /* ------------------------------------------------------------------------
     2. STATE MANAGEMENT (LOCALSTORAGE)
     ------------------------------------------------------------------------ */
  var defaultState = {
    theme: "dark",
    hideDiscussedPr: true,
    myClass: "Semua",
    bookmarks: [],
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
     3. UI UTILITIES (TOAST, SHEET, THEME, ESCAPE HTML)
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
    }, 2400);
  }
  window.smShowToast = showToast;

  function escHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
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
    }
    if (typeof solCount === "number") {
      var solBadge = document.getElementById("nav-sol-badge");
      if (solBadge) {
        solBadge.textContent = solCount > 9 ? "9+" : String(solCount);
        solBadge.classList.toggle("is-show", solCount > 0);
      }
    }
  }

  /* ------------------------------------------------------------------------
     4. LAZY-LOAD KATEX (HANYA JIKA HALAMAN MENGANDUNG RUMUS)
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
        katexCallbacks.forEach(function (node) {
          ensureKaTeX(node);
        });
        katexCallbacks = [];
      };
      document.head.appendChild(s2);
    };
    document.head.appendChild(s1);
  }
  window.smRenderMath = ensureKaTeX;

  /* ------------------------------------------------------------------------
     5. BLOGGER JSON FEED LOADER (JSONP / FETCH HYBRID FOR PR, BAHAS, MATERI)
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
      labels = entry.category.map(function (c) {
        return c.term;
      });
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

    return {
      id: (entry.id && entry.id.$t) || link,
      title: (entry.title && entry.title.$t) || "Tanpa Judul",
      url: link,
      labels: labels,
      kelas: kelasLabel,
      isDiscussed: isDiscussed,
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
     6. SPA OVERLAY VIEWS (PR, MATERI FOLDER, BAHAS, BOOKMARK)
     ------------------------------------------------------------------------ */
  var ssrRoot = document.getElementById("sm-ssr-root");
  var appView = document.getElementById("sm-app-view");
  var btnHeaderBack = document.getElementById("btn-header-back");
  var activeOverlay = null;
  var activeSolSubTab = "pr";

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

      var hiddenCount = byClass.filter(function (p) {
        return p.isDiscussed;
      }).length;
      var visible = state.hideDiscussedPr
        ? byClass.filter(function (p) {
            return !p.isDiscussed;
          })
        : byClass;
      var activeCount = byClass.filter(function (p) {
        return !p.isDiscussed;
      }).length;

      var allActive = posts.filter(function (p) {
        return !p.isDiscussed;
      }).length;
      var allSol = posts.filter(function (p) {
        return p.isDiscussed;
      }).length;
      updateBadges(allActive, allSol);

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
          '<div class="sm-card" style="text-align:center;padding:28px 18px;">' +
          '<div style="font-size:1.8rem;margin-bottom:8px;">🎉</div>' +
          '<div style="font-weight:800;font-size:0.94rem;margin-bottom:4px;">Tidak ada PR aktif untuk ' +
          escHtml(state.myClass) +
          "</div>" +
          '<p style="font-size:0.78rem;color:var(--text-muted);margin:0 0 14px;">PR yang sudah selesai dibahas guru otomatis dipindahkan ke tab <strong>Bahas</strong>.</p>' +
          '<button class="btn-zen btn-sm" id="sm-pr-empty-sol" type="button">Buka Pembahasan PR ›</button>' +
          "</div>";
      } else {
        cardsHtml = visible
          .map(function (pr, idx) {
            var isDone = state.donePrIds.indexOf(pr.url) !== -1;
            return (
              '<article class="sm-pr-card anim-stagger ' +
              (pr.isDiscussed ? "is-discussed" : "") +
              '" style="animation-delay:' +
              idx * 45 +
              'ms;">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">' +
              '<span class="sm-chip sm-chip-purple">' +
              escHtml(pr.kelas) +
              "</span>" +
              '<span class="sm-chip ' +
              (pr.isDiscussed ? "sm-chip-green" : isDone ? "sm-chip-teal" : "sm-chip-gold") +
              '">' +
              (pr.isDiscussed ? "✓ Sudah Dibahas" : isDone ? "✓ Dikerjakan" : "PR Aktif") +
              "</span>" +
              "</div>" +
              '<h2 style="font-size:0.96rem;font-weight:800;margin:0 0 6px;line-height:1.35;"><a href="' +
              escHtml(pr.url) +
              '">' +
              escHtml(pr.title) +
              "</a></h2>" +
              '<p style="font-size:0.78rem;color:var(--text-sub);margin:0;line-height:1.55;">' +
              escHtml(pr.snippet) +
              "</p>" +
              '<div class="sm-pr-foot">' +
              '<span style="font-size:0.72rem;color:var(--text-muted);font-weight:700;">📅 ' +
              escHtml(pr.date) +
              "</span>" +
              '<a class="' +
              (pr.isDiscussed ? "btn-outline-zen" : "btn-zen") +
              ' btn-sm" href="' +
              escHtml(pr.url) +
              '">' +
              (pr.isDiscussed ? "Lihat Pembahasan ›" : "Buka PR ›") +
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
          '<div><div style="font-size:0.78rem;font-weight:800;">Sembunyikan PR yang sudah dibahas</div><div style="font-size:0.7rem;color:var(--text-muted);">Otomatis pindah ke tab Bahas saat diberi label PR-Dibahas</div></div>' +
          '<button id="sm-toggle-hide-pr" class="zen-switch ' +
          (state.hideDiscussedPr ? "is-on" : "") +
          '" type="button" aria-label="Sembunyikan PR yang sudah dibahas"></button>' +
          "</div>" +
          "</div>" +
          cardsHtml +
          hiddenBanner +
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

  /* --- 6B. TAB MATERI (ZENIUS YELLOW FOLDER EXPLORER) --- */
  function renderFolderExplorer() {
    var folderLinks = [];
    document.querySelectorAll("#sm-folder-links-source a").forEach(function (a) {
      folderLinks.push({ name: (a.textContent || "").trim(), url: a.getAttribute("href") });
    });

    var rowsHtml = "";
    if (folderLinks.length) {
      rowsHtml = folderLinks
        .map(function (item, idx) {
          var parts = item.name.split("|");
          var title = (parts[0] || "").trim();
          var desc = (parts[1] || "Ketuk untuk membuka folder materi").trim();
          return (
            '<a class="folder-row anim-stagger" style="animation-delay:' +
            idx * 45 +
            'ms;" href="' +
            escHtml(item.url) +
            '">' +
            '<span class="folder-icon-wrap">' +
            FOLDER_SVG +
            "</span>" +
            '<span class="folder-meta">' +
            '<span class="folder-name">' +
            escHtml(title) +
            "</span>" +
            '<span class="folder-desc">' +
            escHtml(desc) +
            "</span>" +
            "</span>" +
            CHEVRON_SVG +
            "</a>"
          );
        })
        .join("");
    } else {
      rowsHtml =
        '<div class="sm-sec"><div class="sm-card" style="text-align:center;font-size:0.82rem;color:var(--text-muted);">Atur daftar folder materi lewat <strong>Blogger → Tata Letak → Widget LinkList1 (Folder Materi)</strong>.</div></div>';
    }

    showAppView(
      "folders",
      '<div class="zen-pill-bar"><span class="crumb-pill is-active">Semua Folder Materi</span><a class="crumb-pill" href="' +
        BLOG_URL +
        '/search/label/Materi">Semua Modul</a></div>' +
        '<div class="folder-list anim-slide-right">' +
        rowsHtml +
        "</div>" +
        '<div id="sm-latest-materi-slot" class="sm-sec" style="padding-bottom:24px;"></div>'
    );

    fetchFeed("Materi", 12).then(function (posts) {
      var slot = document.getElementById("sm-latest-materi-slot");
      if (!slot || !posts.length) return;
      slot.innerHTML =
        '<div class="sm-sec-head"><h2 class="sm-sec-title">Modul Materi Terbaru</h2></div>' +
        '<div class="folder-list" style="border-radius:16px;overflow:hidden;border:1px solid var(--border);">' +
        posts
          .map(function (p) {
            return (
              '<a class="folder-row" href="' +
              escHtml(p.url) +
              '">' +
              '<span class="folder-icon-wrap">' +
              FOLDER_SVG +
              "</span>" +
              '<span class="folder-meta"><span class="folder-name">' +
              escHtml(p.title) +
              '</span><span class="folder-desc">' +
              escHtml(p.labels.join(" · ")) +
              "</span></span>" +
              CHEVRON_SVG +
              "</a>"
            );
          })
          .join("") +
        "</div>";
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
          '<div style="display:flex;gap:8px;overflow-x:auto;padding-bottom:12px;">' +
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
            '<div class="sm-card" style="text-align:center;padding:24px 16px;">' +
            '<div style="font-size:1.7rem;margin-bottom:6px;">📖</div>' +
            '<div style="font-weight:800;font-size:0.9rem;margin-bottom:4px;">Belum ada pembahasan PR dirilis</div>' +
            '<p style="font-size:0.76rem;color:var(--text-muted);margin:0;">Tambahkan label <code>PR-Dibahas</code> pada postingan PR di Blogger agar pembahasannya otomatis muncul di sini.</p>' +
            "</div>";
        } else {
          contentHtml =
            pills +
            filtered
              .map(function (pr, idx) {
                return (
                  '<article class="sm-pr-card is-discussed anim-stagger" style="animation-delay:' +
                  idx * 45 +
                  'ms;">' +
                  '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">' +
                  '<span class="sm-chip sm-chip-purple">' +
                  escHtml(pr.kelas) +
                  "</span>" +
                  '<span class="sm-chip sm-chip-green">✓ Pembahasan Terbuka</span>' +
                  "</div>" +
                  '<h2 style="font-size:0.96rem;font-weight:800;margin:0 0 6px;"><a href="' +
                  escHtml(pr.url) +
                  '#pembahasan">' +
                  escHtml(pr.title) +
                  "</a></h2>" +
                  '<p style="font-size:0.78rem;color:var(--text-sub);margin:0;">' +
                  escHtml(pr.snippet) +
                  "</p>" +
                  '<div class="sm-pr-foot">' +
                  '<span style="font-size:0.72rem;color:var(--text-muted);">' +
                  escHtml(pr.date) +
                  "</span>" +
                  '<a class="btn-zen btn-sm" href="' +
                  escHtml(pr.url) +
                  '#pembahasan">Buka Pembahasan ›</a>' +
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
            idx * 45 +
            'ms;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
            '<span class="sm-chip sm-chip-gold">' +
            escHtml(f.jenjang) +
            "</span>" +
            '<strong style="font-size:0.82rem;">' +
            escHtml(f.title) +
            "</strong>" +
            "</div>" +
            '<div style="background:var(--bg-app);border:1px solid var(--border-soft);border-radius:12px;padding:10px;text-align:center;margin-bottom:8px;">$$' +
            f.formula +
            "$$</div>" +
            '<p style="font-size:0.76rem;color:var(--text-sub);margin:0;">' +
            f.note +
            "</p>" +
            "</div>"
          );
        }).join("");
      }

      showAppView(
        "pembahasan",
        '<div class="sm-sec anim-stagger" style="padding-bottom:24px;">' +
          '<span class="sm-chip sm-chip-green" style="margin-bottom:8px;">Arsip Resmi Guru</span>' +
          '<h1 style="font-size:1.25rem;font-weight:800;margin:0 0 4px;">Pembahasan PR &amp; Rumus</h1>' +
          '<p style="font-size:0.76rem;color:var(--text-muted);margin:0 0 14px;">Semua PR yang sudah dibahas di kelas tersimpan rapi di sini agar mudah dipelajari ulang jelang ujian.</p>' +
          '<div class="seg-tabs">' +
          '<button class="seg-btn ' +
          (activeSolSubTab === "pr" ? "is-active" : "") +
          '" data-sol-tab="pr" type="button">📖 Pembahasan PR (' +
          posts.length +
          ")</button>" +
          '<button class="seg-btn ' +
          (activeSolSubTab === "rumus" ? "is-active" : "") +
          '" data-sol-tab="rumus" type="button">📐 Rumus Saku</button>' +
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
        '<p style="font-size:0.76rem;color:var(--text-muted);margin:0;">Ketuk tombol <strong>☆ Simpan</strong> di dalam artikel, materi, atau pembahasan PR agar gampang ditemukan lagi.</p>' +
        "</div>";
    } else {
      html = state.bookmarks
        .map(function (bm) {
          return (
            '<div class="sm-card" style="margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;gap:12px;">' +
            '<a href="' +
            escHtml(bm.url) +
            '" style="flex:1;min-width:0;">' +
            '<div style="font-size:0.68rem;font-weight:800;color:var(--zen-gold);margin-bottom:2px;">' +
            escHtml(bm.cat || "Tersimpan") +
            "</div>" +
            '<div style="font-size:0.88rem;font-weight:800;line-height:1.35;">' +
            escHtml(bm.title) +
            "</div>" +
            "</a>" +
            '<button class="icon-btn" data-del-bm="' +
            escHtml(bm.url) +
            '" style="color:var(--accent-red);" type="button" aria-label="Hapus bookmark">' +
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
        '<p style="font-size:0.76rem;color:var(--text-muted);margin:0 0 14px;">Disimpan otomatis di perangkat ini tanpa perlu login.</p>' +
        html +
        "</div>"
    );

    appView.querySelectorAll("[data-del-bm]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var u = btn.dataset.delBm;
        state.bookmarks = state.bookmarks.filter(function (b) {
          return b.url !== u;
        });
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
      "Cari Materi, PR & Blog",
      '<form action="' +
        BLOG_URL +
        '/search" method="get" style="margin-bottom:12px;">' +
        '<input id="sm-search-input" class="sm-input" name="q" type="search" value="' +
        escHtml(initialQ || "") +
        '" placeholder="Ketik: pecahan, kelas 7, pythagoras, tka..." autocomplete="off"/>' +
        "</form>" +
        '<div id="sm-search-live" style="display:flex;flex-direction:column;gap:8px;">' +
        '<div style="text-align:center;font-size:0.76rem;color:var(--text-muted);padding:12px 0;">Memuat indeks postingan…</div>' +
        "</div>"
    );

    var inp = document.getElementById("sm-search-input");
    var box = document.getElementById("sm-search-live");
    setTimeout(function () {
      if (inp) inp.focus();
    }, 80);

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
            return (
              '<a href="' +
              escHtml(p.url) +
              '" class="sm-card" style="padding:11px 13px;display:block;">' +
              '<div style="font-size:0.66rem;font-weight:800;color:var(--zen-gold);margin-bottom:2px;">' +
              escHtml(p.labels.slice(0, 3).join(" · ") || "Artikel") +
              "</div>" +
              '<div style="font-size:0.84rem;font-weight:700;line-height:1.35;">' +
              escHtml(p.title) +
              "</div>" +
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
      "Papan PR & Akses Cepat",
      '<div class="sm-pinned-pr" style="flex-direction:column;align-items:stretch;margin-bottom:12px;">' +
        '<div><span class="sm-chip sm-chip-gold" style="margin-bottom:6px;">PR Multi-Kelas</span>' +
        '<div class="sm-pinned-title">Cek PR Kelasmu Sekarang</div>' +
        '<div class="sm-pinned-sub">PR yang sudah dibahas otomatis berpindah ke tab Bahas agar daftar tugas tetap bersih.</div></div>' +
        '<button id="sm-fab-go-pr" class="btn-zen btn-full" type="button">Buka Daftar PR Aktif ›</button>' +
        "</div>" +
        '<div style="display:flex;flex-direction:column;gap:8px;">' +
        '<button id="sm-fab-go-sol" class="btn-outline-zen btn-full" style="justify-content:flex-start;" type="button">📖 Arsip Pembahasan PR Guru &amp; Rumus</button>' +
        '<button id="sm-fab-go-folder" class="btn-outline-zen btn-full" style="justify-content:flex-start;" type="button">📁 Jelajahi Folder Materi SD–SMA–TKA</button>' +
        '<a href="' +
        BLOG_URL +
        '/search/label/Blog" class="btn-outline-zen btn-full" style="justify-content:flex-start;">📰 Baca Blog, Info &amp; Tips Terbaru</a>' +
        "</div>"
    );

    var bPr = document.getElementById("sm-fab-go-pr");
    var bSol = document.getElementById("sm-fab-go-sol");
    var bFol = document.getElementById("sm-fab-go-folder");
    if (bPr) bPr.addEventListener("click", function () { closeSheet(); renderPRView(); });
    if (bSol) bSol.addEventListener("click", function () { closeSheet(); renderPembahasanView(); });
    if (bFol) bFol.addEventListener("click", function () { closeSheet(); renderFolderExplorer(); });
  }

  /* ------------------------------------------------------------------------
     8. LANDING PAGE ENHANCEMENTS (ROTATING WORDS, 5 STEPS, REVEALS, PR SUMMARY)
     ------------------------------------------------------------------------ */
  function initHomepageAnimations() {
    // Rotating hero word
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
      }, 2600);
    }

    // Interactive 5 steps
    var stepBtns = document.querySelectorAll("[data-step]");
    var stepPanel = document.getElementById("journey-panel");
    if (stepBtns.length && stepPanel) {
      stepBtns.forEach(function (btn) {
        btn.addEventListener("click", function () {
          var idx = parseInt(btn.dataset.step, 10) || 0;
          var s = JOURNEY_STEPS[idx];
          stepBtns.forEach(function (b, i) {
            b.classList.toggle("is-active", i === idx);
          });
          stepPanel.innerHTML =
            '<span class="sm-chip sm-chip-gold">Step ' +
            s.num +
            " · " +
            s.label +
            "</span>" +
            '<h3 style="font-size:0.98rem;font-weight:800;margin:10px 0 4px;">' +
            s.title +
            "</h3>" +
            '<p style="font-size:0.8rem;color:var(--text-sub);margin:0;line-height:1.6;">' +
            s.desc +
            "</p>";
        });
      });
    }

    // Marquee quick-search pills
    document.querySelectorAll("[data-quick-search]").forEach(function (pill) {
      pill.addEventListener("click", function () {
        openSearchSheet(pill.dataset.quickSearch);
      });
    });

    // Scroll reveal & number count-up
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
              var step = Math.max(1, Math.ceil(target / 32));
              var iv = setInterval(function () {
                cur += step;
                if (cur >= target) {
                  cur = target;
                  clearInterval(iv);
                }
                numEl.textContent = cur + suffix;
              }, 26);
            });
            io.unobserve(en.target);
          });
        },
        { threshold: 0.05 }
      );
      reveals.forEach(function (el) {
        io.observe(el);
      });
    } else {
      reveals.forEach(function (el) {
        el.classList.add("is-in");
      });
    }

    // Convert LinkList1 folder rows descriptions (format "Nama | Deskripsi")
    document.querySelectorAll("#sm-home-folders .folder-row").forEach(function (row) {
      var nameEl = row.querySelector(".folder-name");
      var descEl = row.querySelector(".folder-desc");
      if (nameEl && nameEl.textContent.indexOf("|") !== -1) {
        var parts = nameEl.textContent.split("|");
        nameEl.textContent = parts[0].trim();
        if (descEl) descEl.textContent = parts[1].trim();
      }
    });
  }

  /* ------------------------------------------------------------------------
     9. SINGLE POST ENHANCEMENTS (PR 2-IN-1, AUTO-TOC, BOOKMARK, PRINT, QUIZ)
     ------------------------------------------------------------------------ */
  function initSinglePostFeatures() {
    var postBody = document.getElementById("sm-post-body");
    if (!postBody) return;

    // A. Bookmark button
    var btnBm = document.getElementById("sm-btn-bm");
    if (btnBm) {
      var pUrl = window.location.href.split("#")[0];
      var pTitle = btnBm.dataset.title || document.title;
      var pCat = btnBm.dataset.cat || "Saku Math";

      function refreshBmBtn() {
        var saved = state.bookmarks.some(function (b) {
          return b.url === pUrl;
        });
        btnBm.classList.toggle("is-saved", saved);
        btnBm.textContent = saved ? "★ Tersimpan" : "☆ Simpan";
      }
      refreshBmBtn();

      btnBm.addEventListener("click", function () {
        var exists = state.bookmarks.some(function (b) {
          return b.url === pUrl;
        });
        if (exists) {
          state.bookmarks = state.bookmarks.filter(function (b) {
            return b.url !== pUrl;
          });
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

    // B. Copy link button
    var btnCopy = document.getElementById("sm-btn-copy");
    if (btnCopy) {
      btnCopy.addEventListener("click", function () {
        var url = window.location.href;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () {
            showToast("Tautan disalin!");
          });
        } else {
          var ta = document.createElement("textarea");
          ta.value = url;
          document.body.appendChild(ta);
          ta.select();
          try {
            document.execCommand("copy");
            showToast("Tautan disalin!");
          } catch (e) {}
          document.body.removeChild(ta);
        }
      });
    }

    // C. Print / Save PDF button
    var btnPrint = document.getElementById("sm-btn-print");
    if (btnPrint) {
      btnPrint.addEventListener("click", function () {
        window.print();
      });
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
        b.addEventListener("click", function () {
          switchPrTab(b.dataset.prtab);
        });
      });

      if (window.location.hash === "#pembahasan" && isDiscussed) {
        switchPrTab("bahas");
      } else {
        switchPrTab("soal");
      }
    }

    // E. Auto-TOC untuk Artikel Blog (>= 3 H2)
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

    // F. Reading Progress Bar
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

    // G. Lazy-Load KaTeX & Quiz Engine
    ensureKaTeX(postBody);

    if (postBody.querySelector(".sm-quiz-data") && QUIZ_SCRIPT_URL) {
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
  updateBadges();

  // Fetch PR badge count silently in background
  fetchFeed("PR", 40).then(function (posts) {
    if (!posts.length) return;
    var active = posts.filter(function (p) { return !p.isDiscussed; }).length;
    var sol = posts.filter(function (p) { return p.isDiscussed; }).length;
    updateBadges(active, sol);
    var countEl = document.getElementById("sm-pr-active-count");
    if (countEl) countEl.textContent = String(active);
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
        renderFolderExplorer();
      } else if (nav === "pembahasan") {
        renderPembahasanView();
      } else if (nav === "blog") {
        window.location.href = BLOG_URL + "/search/label/Blog";
      }
    });
  });

  // Wire homepage shortcut buttons
  document.querySelectorAll("[data-open-view]").forEach(function (el) {
    el.addEventListener("click", function () {
      var v = el.dataset.openView;
      if (v === "pr") renderPRView();
      else if (v === "folders") renderFolderExplorer();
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
      if (activeOverlay) {
        showSSR();
      } else if (window.history.length > 1) {
        window.history.back();
      } else {
        window.location.href = BLOG_URL + "/";
      }
    });
  }

  initHomepageAnimations();
  initSinglePostFeatures();
})();
```