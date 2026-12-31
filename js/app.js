/* ==========================================================================
   Soft Course App UI v2.0 - Zenius Clean Academy Engine (Vanilla JS)
   ========================================================================== */

(function () {
  "use strict";

  var KEYS = {
    THEME: "nalar_theme",
    BOOKMARKS: "nalar_bookmarks_v1",
    DONE: "nalar_done_v1",
    LAST_READ: "nalar_last_read_v2",
    QUIZ_STATS: "nalar_quiz_stats_v2"
  };

  /* --- Helpers ----------------------------------------------------------- */

  function qs(sel, ctx) {
    return (ctx || document).querySelector(sel);
  }

  function qsa(sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  }

  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {}
  }

  function normUrl(url) {
    try {
      var u = new URL(url, window.location.origin);
      return u.pathname.replace(/\/+$/, "") || "/";
    } catch (e) {
      return (url || "").split("?")[0].split("#")[0];
    }
  }

  /* --- Toast Notification (digunakan juga oleh quiz.js) ------------------ */

  var toastTimer = null;
  function showToast(msg) {
    var el = qs("#app-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "app-toast";
      el.className = "app-toast";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("is-show");
    }, 2400);
  }
  window.AppToast = showToast;

  /* --- Ikon SVG Otomatis berdasarkan Kategori ---------------------------- */

  function pickCategoryKey(label) {
    var t = (label || "").toLowerCase();
    if (t.indexOf("tka") !== -1 || t.indexOf("quiz") !== -1 || t.indexOf("kuis") !== -1 || t.indexOf("latihan") !== -1 || t.indexOf("soal") !== -1) {
      return "tka";
    }
    if (t.indexOf("materi") !== -1 || t.indexOf("bab") !== -1 || t.indexOf("modul") !== -1 || t.indexOf("konsep") !== -1 || t.indexOf("kelas") !== -1) {
      return "materi";
    }
    if (t.indexOf("rumus") !== -1 || t.indexOf("alat") !== -1 || t.indexOf("cheat") !== -1) {
      return "rumus";
    }
    if (t.indexOf("info") !== -1 || t.indexOf("tips") !== -1 || t.indexOf("berita") !== -1) {
      return "info";
    }
    return "default";
  }

  function getCategorySvg(catKey) {
    if (catKey === "materi") {
      return '<svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>';
    }
    if (catKey === "tka") {
      return '<svg viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>';
    }
    if (catKey === "rumus") {
      return '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2"></rect><path d="M8 7h8M8 11h2M14 11h2M8 15h2M14 15h2"></path></svg>';
    }
    if (catKey === "info") {
      return '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"></circle><path d="M12 16v-4M12 8h.01"></path></svg>';
    }
    return '<svg viewBox="0 0 24 24"><path d="M12 2 2 7l10 5 10-5-10-5z"></path><path d="M2 17l10 5 10-5"></path><path d="M2 12l10 5 10-5"></path></svg>';
  }

  function initVisualFallbacks() {
    qsa(".thumb-fallback[data-cat]").forEach(function (el) {
      var key = pickCategoryKey(el.getAttribute("data-cat"));
      if (key !== "default") {
        el.classList.add("is-" + key);
      }
      if (!qs("svg", el)) {
        el.innerHTML = getCategorySvg(key);
      }
    });
  }

  /* --- 1. Dark Mode Toggle ----------------------------------------------- */

  function initTheme() {
    var btn = qs("#btn-theme");
    if (!btn) return;

    function renderIcon(theme) {
      var isDark = theme === "dark";
      btn.setAttribute("aria-label", isDark ? "Ganti ke Mode Terang" : "Ganti ke Mode Gelap");
      btn.innerHTML = isDark
        ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path></svg>'
        : '<svg viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';
    }

    renderIcon(document.documentElement.getAttribute("data-theme") || "light");

    btn.addEventListener("click", function () {
      var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem(KEYS.THEME, next);
      } catch (e) {}
      renderIcon(next);
      showToast(next === "dark" ? "Mode Gelap aktif" : "Mode Terang aktif");
    });
  }

  /* --- 2. Back Button di Header Pelajaran -------------------------------- */

  function initBackButton() {
    var btn = qs("#btn-back-lesson");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var sameOrigin = false;
      try {
        sameOrigin = document.referrer && new URL(document.referrer).origin === window.location.origin;
      } catch (e) {}
      if (sameOrigin && window.history.length > 1) {
        window.history.back();
      } else {
        window.location.href = btn.getAttribute("data-home") || "/";
      }
    });
  }

  /* --- 3. Search Bar ----------------------------------------------------- */

  function initSearch() {
    var btn = qs("#btn-search");
    var panel = qs("#search-panel");
    if (!btn || !panel) return;
    var input = qs("input", panel);

    btn.addEventListener("click", function () {
      var open = panel.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", String(open));
      if (open && input) {
        setTimeout(function () {
          input.focus();
        }, 40);
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && panel.classList.contains("is-open")) {
        panel.classList.remove("is-open");
        btn.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* --- 4. Slide-Over Drawer ---------------------------------------------- */

  function initDrawer() {
    var drawer = qs("#app-drawer");
    var backdrop = qs("#drawer-backdrop");
    var closeBtn = qs("#btn-drawer-close");
    var tabs = qsa(".drawer-tab", drawer);
    var panes = qsa(".drawer-pane", drawer);
    if (!drawer || !backdrop) return;

    function switchTab(target) {
      tabs.forEach(function (t) {
        t.classList.toggle("is-active", t.getAttribute("data-tab") === target);
      });
      panes.forEach(function (p) {
        p.classList.toggle("is-active", p.getAttribute("data-pane") === target);
      });
    }

    function openDrawer(tab) {
      if (tab) switchTab(tab);
      renderSavedDrawer();
      drawer.classList.add("is-open");
      backdrop.classList.add("is-open");
      document.body.style.overflow = "hidden";
    }

    function closeDrawer() {
      drawer.classList.remove("is-open");
      backdrop.classList.remove("is-open");
      document.body.style.overflow = "";
    }

    qsa("[data-open-drawer]").forEach(function (b) {
      b.addEventListener("click", function () {
        openDrawer(b.getAttribute("data-open-drawer") || "menu");
      });
    });

    if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
    backdrop.addEventListener("click", closeDrawer);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && drawer.classList.contains("is-open")) closeDrawer();
    });

    tabs.forEach(function (t) {
      t.addEventListener("click", function () {
        switchTab(t.getAttribute("data-tab"));
      });
    });
  }

  /* --- 5. Student Progress Dashboard & Lanjutkan Belajar ----------------- */

  function getBookmarks() {
    return readJSON(KEYS.BOOKMARKS, []);
  }

  function getDoneList() {
    return readJSON(KEYS.DONE, []);
  }

  function getQuizStats() {
    var raw = readJSON(KEYS.QUIZ_STATS, { completed: {} });
    return raw && raw.completed ? raw : { completed: {} };
  }

  function initGreeting() {
    var el = qs("#dash-greeting");
    if (!el) return;
    var hr = new Date().getHours();
    var greet = hr < 11 ? "Selamat pagi" : hr < 15 ? "Selamat siang" : hr < 18 ? "Selamat sore" : "Selamat malam";
    el.textContent = greet + ", siap belajar?";
  }

  function updateDashboardStats() {
    var doneCount = getDoneList().length;
    var savedCount = getBookmarks().length;
    var quizCompleted = getQuizStats().completed || {};
    var quizKeys = Object.keys(quizCompleted);
    var quizCount = quizKeys.length;

    var elDone = qs("#stat-done");
    var elQuiz = qs("#stat-quiz");
    var elSaved = qs("#stat-saved");
    if (elDone) elDone.textContent = String(doneCount);
    if (elQuiz) elQuiz.textContent = String(quizCount);
    if (elSaved) elSaved.textContent = String(savedCount);

    var bar = qs("#dash-prog-bar");
    var label = qs("#dash-prog-text");
    var totalPts = doneCount + quizCount;
    var targetGoal = Math.max(10, Math.ceil((totalPts + 1) / 10) * 10);
    var pct = Math.min(100, Math.round((totalPts / targetGoal) * 100));
    if (bar) bar.style.width = pct + "%";
    if (label) {
      label.textContent = totalPts === 0
        ? "Mulai dari 1 materi pertama hari ini"
        : totalPts + " / " + targetGoal + " target belajar (" + pct + "%)";
    }

    /* Render Kartu Lanjutkan Belajar */
    var wrap = qs("#continue-card");
    var last = readJSON(KEYS.LAST_READ, null);
    if (wrap && last && last.url && last.title) {
      var thumbHtml = last.thumb
        ? '<img alt="' + (last.title || "").replace(/"/g, "&quot;") + '" src="' + last.thumb + '"/>'
        : getCategorySvg(pickCategoryKey(last.label || ""));
      wrap.innerHTML =
        '<a class="continue-inner" href="' + last.url + '">' +
          '<div class="continue-thumb">' + thumbHtml + "</div>" +
          '<div class="continue-text">' +
            '<span class="continue-kicker">Lanjutkan Terakhir Dibaca</span>' +
            '<span class="continue-title">' + last.title + "</span>" +
          "</div>" +
          '<span class="continue-arrow">&#8594;</span>' +
        "</a>";
      wrap.classList.add("is-visible");
    }
  }

  function initLastReadTracker() {
    var marker = qs("#post-tracker");
    if (!marker) return;
    writeJSON(KEYS.LAST_READ, {
      url: marker.getAttribute("data-url") || window.location.href,
      title: marker.getAttribute("data-title") || document.title,
      thumb: marker.getAttribute("data-thumb") || "",
      label: marker.getAttribute("data-label") || "",
      ts: Date.now()
    });
  }

  /* --- 6. Reading Progress Bar & Estimasi Waktu Baca --------------------- */

  function initReadingProgress() {
    var bar = qs("#read-progress-bar");
    var article = qs(".entry-card");
    if (!bar || !article) return;

    var ticking = false;
    function update() {
      var rect = article.getBoundingClientRect();
      var total = Math.max(1, article.offsetHeight - window.innerHeight * 0.6);
      var scrolled = Math.max(0, -rect.top);
      var pct = Math.min(100, Math.round((scrolled / total) * 100));
      bar.style.width = pct + "%";
      ticking = false;
    }

    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  }

  function initReadTime() {
    var badge = qs("#read-time-badge");
    var body = qs(".post-body");
    if (!badge || !body) return;

    if (qs(".tka-quiz", body)) {
      badge.textContent = "Kuis Interaktif";
      return;
    }
    var words = (body.textContent || "").trim().split(/\s+/).filter(Boolean).length;
    var mins = Math.max(1, Math.round(words / 185));
    badge.textContent = mins + " mnt baca";
  }

  /* --- 7. Bookmark & Status Sudah Paham ---------------------------------- */

  function updateHeaderCount() {
    var dot = qs("#saved-count-dot");
    if (!dot) return;
    var total = getBookmarks().length;
    dot.textContent = total > 99 ? "99+" : String(total);
    dot.classList.toggle("is-visible", total > 0);
  }

  function renderSavedDrawer() {
    var summary = qs("#saved-progress-summary");
    var listEl = qs("#saved-bookmark-list");
    var bookmarks = getBookmarks();
    var doneCount = getDoneList().length;
    var quizCount = Object.keys(getQuizStats().completed || {}).length;

    if (summary) {
      summary.textContent = doneCount + " materi selesai \u00B7 " + quizCount + " kuis tuntas";
    }
    if (!listEl) return;

    if (!bookmarks.length) {
      listEl.innerHTML = '<div class="empty-note">Belum ada materi atau rumus tersimpan. Tekan <strong>Simpan</strong> di halaman pelajaran untuk mem-bookmark.</div>';
      return;
    }

    listEl.innerHTML = "";
    bookmarks.forEach(function (item) {
      var row = document.createElement("div");
      row.className = "saved-item";

      var link = document.createElement("a");
      link.href = item.url;
      link.textContent = item.title;

      var del = document.createElement("button");
      del.type = "button";
      del.className = "saved-remove";
      del.setAttribute("aria-label", "Hapus simpanan");
      del.innerHTML = "&times;";
      del.addEventListener("click", function () {
        var next = getBookmarks().filter(function (b) {
          return normUrl(b.url) !== normUrl(item.url);
        });
        writeJSON(KEYS.BOOKMARKS, next);
        updateHeaderCount();
        syncSingleButtons();
        updateDashboardStats();
        renderSavedDrawer();
        showToast("Dihapus dari simpanan");
      });

      row.appendChild(link);
      row.appendChild(del);
      listEl.appendChild(row);
    });
  }

  function syncSingleButtons() {
    var btnSave = qs("#btn-bookmark");
    var btnDoneTop = qs("#btn-done");
    var btnDoneBot = qs("#btn-done-bottom");
    var path = normUrl(window.location.href);

    if (btnSave) {
      var saved = getBookmarks().some(function (b) {
        return normUrl(b.url) === path;
      });
      btnSave.classList.toggle("is-saved", saved);
      var lblSave = qs("span", btnSave);
      if (lblSave) lblSave.textContent = saved ? "Tersimpan" : "Simpan";
    }

    var isDone = getDoneList().indexOf(path) !== -1;
    if (btnDoneTop) {
      btnDoneTop.classList.toggle("is-done", isDone);
      var lblTop = qs("span", btnDoneTop);
      if (lblTop) lblTop.textContent = isDone ? "Sudah Paham" : "Tandai Paham";
    }
    if (btnDoneBot) {
      btnDoneBot.classList.toggle("is-done", isDone);
      btnDoneBot.textContent = isDone ? "Sudah Selesai Dipelajari" : "Tandai Selesai Belajar";
    }
  }

  function toggleDone(targetUrl) {
    var path = normUrl(targetUrl || window.location.href);
    var list = getDoneList();
    var idx = list.indexOf(path);

    if (idx !== -1) {
      list.splice(idx, 1);
      showToast("Status selesai dibatalkan");
    } else {
      list.push(path);
      showToast("Keren! Materi ditandai selesai");
    }
    writeJSON(KEYS.DONE, list);
    syncSingleButtons();
    updateDashboardStats();
  }

  function initStudyProgress() {
    updateHeaderCount();
    syncSingleButtons();

    var btnSave = qs("#btn-bookmark");
    if (btnSave) {
      btnSave.addEventListener("click", function () {
        var url = btnSave.getAttribute("data-url") || window.location.href;
        var title = btnSave.getAttribute("data-title") || document.title;
        var path = normUrl(url);
        var list = getBookmarks();
        var exists = list.some(function (b) {
          return normUrl(b.url) === path;
        });

        if (exists) {
          list = list.filter(function (b) {
            return normUrl(b.url) !== path;
          });
          showToast("Dihapus dari simpanan");
        } else {
          list.unshift({ url: url, title: title });
          showToast("Disimpan ke daftar Bookmark");
        }
        writeJSON(KEYS.BOOKMARKS, list);
        updateHeaderCount();
        syncSingleButtons();
        updateDashboardStats();
      });
    }

    var btnDoneTop = qs("#btn-done");
    if (btnDoneTop) {
      btnDoneTop.addEventListener("click", function () {
        toggleDone(btnDoneTop.getAttribute("data-url"));
      });
    }

    var btnDoneBot = qs("#btn-done-bottom");
    if (btnDoneBot) {
      btnDoneBot.addEventListener("click", function () {
        toggleDone(btnDoneBot.getAttribute("data-url"));
      });
    }

    /* Centang hijau otomatis di kartu katalog yang sudah selesai */
    var doneSet = getDoneList();
    if (doneSet.length) {
      qsa(".post-card[data-url]").forEach(function (card) {
        if (doneSet.indexOf(normUrl(card.getAttribute("data-url"))) !== -1) {
          var badgeBox = qs(".post-badges", card);
          if (badgeBox && !qs(".badge-done", badgeBox)) {
            var b = document.createElement("span");
            b.className = "badge badge-done";
            b.textContent = "Selesai";
            badgeBox.appendChild(b);
          }
        }
      });
    }
  }

  /* --- 8. Pewarnaan Otomatis Badge Kategori ------------------------------ */

  function initCategoryBadges() {
    qsa(".badge[data-label]").forEach(function (el) {
      var text = (el.getAttribute("data-label") || "").toLowerCase();
      if (text === "pr" || text.indexOf("tugas") !== -1) {
        el.classList.add("cat-pr");
      } else {
        var key = pickCategoryKey(text);
        if (key !== "default") el.classList.add("cat-" + key);
      }
    });
  }

  /* --- 9. Bottom Navigation Active Pill Dock ----------------------------- */

  function getNavIcon(labelText) {
    var t = (labelText || "").toLowerCase();
    if (t.indexOf("beranda") !== -1 || t.indexOf("home") !== -1) {
      return '<svg viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5"></path><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"></path></svg>';
    }
    if (t.indexOf("materi") !== -1 || t.indexOf("belajar") !== -1 || t.indexOf("modul") !== -1) {
      return '<svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>';
    }
    if (t.indexOf("tka") !== -1 || t.indexOf("ujian") !== -1 || t.indexOf("tryout") !== -1) {
      return '<svg viewBox="0 0 24 24"><path d="M12 2 2 7l10 5 10-5-10-5z"></path><path d="M2 17l10 5 10-5"></path><path d="M2 12l10 5 10-5"></path></svg>';
    }
    if (t.indexOf("kuis") !== -1 || t.indexOf("quiz") !== -1 || t.indexOf("latihan") !== -1 || t.indexOf("soal") !== -1) {
      return '<svg viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>';
    }
    if (t.indexOf("rumus") !== -1 || t.indexOf("alat") !== -1) {
      return '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2"></rect><path d="M8 7h8M8 11h2M14 11h2M8 15h2M14 15h2"></path></svg>';
    }
    if (t.indexOf("info") !== -1 || t.indexOf("tips") !== -1 || t.indexOf("artikel") !== -1) {
      return '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"></circle><path d="M12 16v-4M12 8h.01"></path></svg>';
    }
    return '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"></rect><rect x="14" y="3" width="7" height="7" rx="1.5"></rect><rect x="3" y="14" width="7" height="7" rx="1.5"></rect><rect x="14" y="14" width="7" height="7" rx="1.5"></rect></svg>';
  }

  function initBottomNav() {
    var currentPath = normUrl(window.location.href);
    qsa(".bnav-list a").forEach(function (link) {
      var label = link.textContent.trim();
      if (!qs(".bnav-icon-wrap", link)) {
        link.innerHTML =
          '<span class="bnav-icon-wrap">' + getNavIcon(label) + "</span>" +
          "<span>" + label + "</span>";
      }
      if (normUrl(link.getAttribute("href")) === currentPath) {
        link.classList.add("is-active");
      }
    });

    qsa(".chip-list a").forEach(function (chip) {
      if (normUrl(chip.getAttribute("href")) === currentPath) {
        chip.classList.add("is-active");
      }
    });
  }

  /* --- 10. Tabel Responsif Otomatis -------------------------------------- */

  function initResponsiveTables() {
    qsa(".post-body table").forEach(function (tbl) {
      if (tbl.classList.contains("tr-caption-container")) return;
      if (tbl.parentElement && tbl.parentElement.classList.contains("table-scroll")) return;
      var wrap = document.createElement("div");
      wrap.className = "table-scroll";
      tbl.parentNode.insertBefore(wrap, tbl);
      wrap.appendChild(tbl);
    });
  }

  /* --- Refresh Hook untuk quiz.js v2 ------------------------------------- */
  window.RefreshCourseDash = updateDashboardStats;

  /* --- Init All ---------------------------------------------------------- */

  document.addEventListener("DOMContentLoaded", function () {
    initTheme();
    initBackButton();
    initSearch();
    initDrawer();
    initGreeting();
    initLastReadTracker();
    initVisualFallbacks();
    initCategoryBadges();
    initBottomNav();
    initStudyProgress();
    initReadingProgress();
    initReadTime();
    updateDashboardStats();
    initResponsiveTables();
  });
})();
