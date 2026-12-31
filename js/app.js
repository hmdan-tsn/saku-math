/* ==========================================================================
   Soft Calm UI - Core App Logic (Vanilla JS, Zero Dependencies)
   ========================================================================== */

(function () {
  "use strict";

  var KEYS = {
    THEME: "nalar_theme",
    BOOKMARKS: "nalar_bookmarks_v1",
    DONE: "nalar_done_v1"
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
    } catch (e) {
      /* Storage full or private mode */
    }
  }

  function normUrl(url) {
    try {
      var u = new URL(url, window.location.origin);
      return u.pathname.replace(/\/+$/, "") || "/";
    } catch (e) {
      return (url || "").split("?")[0].split("#")[0];
    }
  }

  /* --- Toast Notification (juga bisa dipakai quiz.js) -------------------- */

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

  /* --- 1. Dark Mode Toggle ----------------------------------------------- */

  function initTheme() {
    var btn = qs("#btn-theme");
    if (!btn) return;

    function renderThemeIcon(theme) {
      var isDark = theme === "dark";
      btn.setAttribute("aria-label", isDark ? "Ganti ke Mode Terang" : "Ganti ke Mode Gelap");
      btn.innerHTML = isDark
        ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path></svg>'
        : '<svg viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';
    }

    var current = document.documentElement.getAttribute("data-theme") || "light";
    renderThemeIcon(current);

    btn.addEventListener("click", function () {
      var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem(KEYS.THEME, next);
      } catch (e) {}
      renderThemeIcon(next);
      showToast(next === "dark" ? "Mode Gelap aktif" : "Mode Terang aktif");
    });
  }

  /* --- 2. Search Bar Toggle ---------------------------------------------- */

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

  /* --- 3. Slide-Over Drawer (Menu & Catatan Tersimpan) ------------------- */

  function initDrawer() {
    var drawer = qs("#app-drawer");
    var backdrop = qs("#drawer-backdrop");
    var closeBtn = qs("#btn-drawer-close");
    var openMenuBtns = qsa("[data-open-drawer]");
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

    function openDrawer(tabName) {
      if (tabName) switchTab(tabName);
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

    openMenuBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        openDrawer(b.getAttribute("data-open-drawer") || "menu");
      });
    });

    if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
    backdrop.addEventListener("click", closeDrawer);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && drawer.classList.contains("is-open")) {
        closeDrawer();
      }
    });

    tabs.forEach(function (t) {
      t.addEventListener("click", function () {
        switchTab(t.getAttribute("data-tab"));
      });
    });
  }

  /* --- 4. Bookmark & Status "Sudah Paham" (localStorage) ----------------- */

  function getBookmarks() {
    return readJSON(KEYS.BOOKMARKS, []);
  }

  function getDoneList() {
    return readJSON(KEYS.DONE, []);
  }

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
    var doneList = getDoneList();

    if (summary) {
      summary.textContent = "Progres belajar: " + doneList.length + " materi ditandai Sudah Paham";
    }
    if (!listEl) return;

    if (!bookmarks.length) {
      listEl.innerHTML = '<div class="empty-note">Belum ada materi atau rumus yang disimpan. Klik tombol <strong>Simpan</strong> di dalam artikel untuk mem-bookmark.</div>';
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
    var btnDone = qs("#btn-done");
    var path = normUrl(window.location.href);

    if (btnSave) {
      var saved = getBookmarks().some(function (b) {
        return normUrl(b.url) === path;
      });
      btnSave.classList.toggle("is-saved", saved);
      var lblSave = qs("span", btnSave);
      if (lblSave) lblSave.textContent = saved ? "Tersimpan" : "Simpan";
    }

    if (btnDone) {
      var isDone = getDoneList().indexOf(path) !== -1;
      btnDone.classList.toggle("is-done", isDone);
      var lblDone = qs("span", btnDone);
      if (lblDone) lblDone.textContent = isDone ? "Sudah Paham" : "Tandai Paham";
    }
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
      });
    }

    var btnDone = qs("#btn-done");
    if (btnDone) {
      btnDone.addEventListener("click", function () {
        var path = normUrl(btnDone.getAttribute("data-url") || window.location.href);
        var list = getDoneList();
        var idx = list.indexOf(path);

        if (idx !== -1) {
          list.splice(idx, 1);
          showToast("Tanda Sudah Paham dibatalkan");
        } else {
          list.push(path);
          showToast("Mantap! Ditandai Sudah Paham");
        }
        writeJSON(KEYS.DONE, list);
        syncSingleButtons();
      });
    }

    /* Tampilkan lencana "Sudah Paham" otomatis di kartu Beranda */
    var doneSet = getDoneList();
    if (doneSet.length) {
      qsa(".post-card[data-url]").forEach(function (card) {
        var cardPath = normUrl(card.getAttribute("data-url"));
        if (doneSet.indexOf(cardPath) !== -1) {
          var badgeBox = qs(".post-badges", card);
          if (badgeBox && !qs(".badge-done", badgeBox)) {
            var b = document.createElement("span");
            b.className = "badge badge-done";
            b.textContent = "Sudah Paham";
            badgeBox.appendChild(b);
          }
        }
      });
    }
  }

  /* --- 5. Pewarnaan Otomatis Badge Kategori ------------------------------ */

  function initCategoryBadges() {
    qsa(".badge[data-label]").forEach(function (el) {
      var text = (el.getAttribute("data-label") || "").toLowerCase();
      if (text.indexOf("materi") !== -1 || text.indexOf("bab") !== -1 || text.indexOf("kelas") !== -1) {
        el.classList.add("cat-materi");
      } else if (text.indexOf("tka") !== -1 || text.indexOf("quiz") !== -1 || text.indexOf("kuis") !== -1 || text.indexOf("latihan") !== -1 || text.indexOf("soal") !== -1) {
        el.classList.add("cat-tka");
      } else if (text.indexOf("rumus") !== -1 || text.indexOf("alat") !== -1 || text.indexOf("cheatsheet") !== -1) {
        el.classList.add("cat-rumus");
      } else if (text === "pr" || text.indexOf("tugas") !== -1 || text.indexOf("pekerjaan rumah") !== -1) {
        el.classList.add("cat-pr");
      } else if (text.indexOf("info") !== -1 || text.indexOf("tips") !== -1 || text.indexOf("berita") !== -1) {
        el.classList.add("cat-info");
      }
    });
  }

  /* --- 6. Auto-Icon & Active State pada Bottom Nav (LinkList Widget) ----- */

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
      return '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"></circle><path d="M9.5 9.5a2.5 2.5 0 1 1 3.7 2.2c-.8.4-1.2 1-1.2 1.8"></path><circle cx="12" cy="17" r="0.6" fill="currentColor"></circle></svg>';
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
      if (!qs("svg", link)) {
        link.innerHTML = getNavIcon(label) + "<span>" + label + "</span>";
      }
      var linkPath = normUrl(link.getAttribute("href"));
      if (linkPath === currentPath) {
        link.classList.add("is-active");
      }
    });

    /* Highlight Chip Filter yang sedang dibuka */
    qsa(".chip-list a").forEach(function (chip) {
      if (normUrl(chip.getAttribute("href")) === currentPath) {
        chip.classList.add("is-active");
      }
    });
  }

  /* --- 7. Bungkus Tabel Editor agar Responsif di HP ---------------------- */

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

  /* --- Init All ---------------------------------------------------------- */

  document.addEventListener("DOMContentLoaded", function () {
    initTheme();
    initSearch();
    initDrawer();
    initStudyProgress();
    initCategoryBadges();
    initBottomNav();
    initResponsiveTables();
  });
})();
