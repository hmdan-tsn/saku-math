/* ============================================================================
   SAKU MATH — INTERACTIVE QUIZ & TRYOUT ENGINE (LAZY-LOADED)
   Upload ke GitHub: js/quiz.js
   ============================================================================ */

(function () {
  "use strict";

  var STUDENT_KEY = "sakumath_student_profile_v1";
  var STATS_KEY = "sakumath_quiz_stats_v1";

  function loadJson(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key) || "null") || fallback;
    } catch (e) {
      return fallback;
    }
  }
  function saveJson(key, obj) {
    try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) {}
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatTimer(sec) {
    var m = String(Math.floor(sec / 60)).padStart(2, "0");
    var s = String(sec % 60).padStart(2, "0");
    return m + ":" + s;
  }

  function fireConfetti() {
    var canvas = document.getElementById("confetti-canvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    var colors = ["#facc15", "#8b5cf6", "#14b8a6", "#f97316", "#38bdf8", "#f472b6"];
    var pieces = [];
    for (var i = 0; i < 110; i++) {
      pieces.push({
        x: canvas.width / 2 + (Math.random() - 0.5) * 80,
        y: canvas.height * 0.42,
        vx: (Math.random() - 0.5) * 14,
        vy: Math.random() * -14 - 4,
        size: Math.random() * 8 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * 360,
        vrot: (Math.random() - 0.5) * 12,
        alpha: 1
      });
    }
    var frames = 0;
    function tick() {
      frames++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      var alive = false;
      pieces.forEach(function (p) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.36;
        p.rot += p.vrot;
        p.alpha -= 0.0085;
        if (p.alpha > 0 && p.y < canvas.height + 20) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rot * Math.PI) / 180);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
          ctx.restore();
        }
      });
      if (alive && frames < 180) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(tick);
  }

  function makeVerifyCode(name, score) {
    var seed = (name || "SM") + "|" + score + "|" + new Date().toISOString().slice(0, 16);
    var hash = 0;
    for (var i = 0; i < seed.length; i++) {
      hash = (hash * 31 + seed.charCodeAt(i)) % 999983;
    }
    return "SM-" + String(Math.abs(hash)).padStart(6, "0");
  }

  function mountQuiz(scriptTag, quizIdx) {
    var data;
    try {
      data = JSON.parse(scriptTag.textContent.trim());
    } catch (e) {
      return;
    }
    if (!data || !Array.isArray(data.questions) || !data.questions.length) return;

    var host = document.createElement("div");
    host.className = "sm-quiz-box";
    scriptTag.parentNode.insertBefore(host, scriptTag.nextSibling);

    var quizKey = (window.location.pathname || "quiz") + "#" + quizIdx;
    var allStats = loadJson(STATS_KEY, {});
    var myStat = allStats[quizKey] || { best: null, attempts: 0 };
    var student = loadJson(STUDENT_KEY, {});

    var state = {
      phase: "start",
      mode: "exam",
      index: 0,
      answers: data.questions.map(function () { return null; }),
      seconds: (data.durationMinutes || 10) * 60,
      timer: null,
      name: student.name || "",
      kelas: student.kelas || "",
      finishedAt: "",
      verifyCode: ""
    };

    function stopTimer() {
      if (state.timer) {
        clearInterval(state.timer);
        state.timer = null;
      }
    }

    function finish() {
      stopTimer();
      state.phase = "result";
      var correctCount = 0;
      data.questions.forEach(function (q, i) {
        if (state.answers[i] === q.correct) correctCount++;
      });
      var score = Math.round((correctCount / data.questions.length) * 100);
      myStat.attempts += 1;
      if (myStat.best === null || score > myStat.best) myStat.best = score;
      allStats[quizKey] = myStat;
      saveJson(STATS_KEY, allStats);

      state.finishedAt = new Date().toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
      state.verifyCode = makeVerifyCode(state.name, score);
      render();
      if (score >= 60) {
        fireConfetti();
        if (typeof window.smShowToast === "function") {
          window.smShowToast(score >= 80 ? "Keren! Skor kamu " + score + " 🎉" : "Bagus! Skor kamu " + score + " ✓");
        }
      } else if (typeof window.smShowToast === "function") {
        window.smShowToast("Skor " + score + ". Yuk cek pembahasan & coba lagi!");
      }
    }

    function render() {
      if (state.phase === "start") {
        host.innerHTML =
          '<div class="sm-quiz-hero-card anim-slide-right">' +
          '<span class="sm-chip sm-chip-gold" style="margin-bottom:10px;">⚡ Simulasi Interaktif KaTeX · Bebas Iklan</span>' +
          '<h3 style="font-size:1.2rem;font-weight:800;margin:0 0 8px;">' + esc(data.title || "Latihan Soal Interaktif") + "</h3>" +
          '<p style="font-size:0.78rem;color:var(--text-sub);margin:0 0 16px;line-height:1.6;">Terdiri dari <strong>' +
          data.questions.length +
          " soal</strong> pilihan ganda lengkap dengan timer, skor otomatis, dan pembahasan langkah demi langkah.</p>" +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;">' +
          '<input id="sm-q-name" class="sm-input" type="text" placeholder="Nama Lengkap (opsional)" value="' + esc(state.name) + '"/>' +
          '<input id="sm-q-kelas" class="sm-input" type="text" placeholder="Kelas (mis: 7A)" value="' + esc(state.kelas) + '"/>' +
          "</div>" +
          '<div class="seg-tabs">' +
          '<button class="seg-btn ' + (state.mode === "exam" ? "is-active" : "") + '" data-qmode="exam" type="button">⏱ Mode Ujian (' + (data.durationMinutes || 10) + " mnt)</button>" +
          '<button class="seg-btn ' + (state.mode === "practice" ? "is-active" : "") + '" data-qmode="practice" type="button">💡 Mode Latihan</button>' +
          "</div>" +
          '<button id="sm-q-start" class="btn-zen btn-full" type="button">Mulai Kerjakan Sekarang 🚀</button>' +
          "</div>" +
          (myStat.best !== null
            ? '<div class="sm-card" style="margin-top:12px;text-align:center;font-size:0.78rem;color:var(--text-sub);">Skor tertinggimu: <strong style="color:var(--zen-gold);">' +
              myStat.best +
              "</strong> (" + myStat.attempts + "× percobaan)</div>"
            : "");

        if (typeof window.smRenderMath === "function") window.smRenderMath(host);

        host.querySelectorAll("[data-qmode]").forEach(function (b) {
          b.addEventListener("click", function () {
            state.mode = b.dataset.qmode;
            render();
          });
        });

        host.querySelector("#sm-q-start").addEventListener("click", function () {
          state.name = (host.querySelector("#sm-q-name").value || "").trim();
          state.kelas = (host.querySelector("#sm-q-kelas").value || "").trim();
          saveJson(STUDENT_KEY, { name: state.name, kelas: state.kelas });
          state.phase = "running";
          state.seconds = (data.durationMinutes || 10) * 60;
          if (state.mode === "exam") {
            state.timer = setInterval(function () {
              state.seconds--;
              var el = host.querySelector("#sm-q-timer");
              if (el) el.textContent = formatTimer(Math.max(0, state.seconds));
              if (state.seconds <= 0) finish();
            }, 1000);
          }
          render();
        });
        return;
      }

      if (state.phase === "running") {
        var idx = state.index;
        var item = data.questions[idx];
        var chosen = state.answers[idx];
        var showInstant = state.mode === "practice" && chosen !== null;
        var pct = Math.round(((idx + 1) / data.questions.length) * 100);

        host.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
          '<span style="font-size:0.78rem;font-weight:800;color:var(--zen-gold);">Soal ' + (idx + 1) + " dari " + data.questions.length + "</span>" +
          '<span style="font-size:0.78rem;font-weight:800;padding:4px 10px;border-radius:999px;background:var(--bg-card);border:1px solid var(--border);">' +
          (state.mode === "exam" ? '⏱ <span id="sm-q-timer">' + formatTimer(state.seconds) + "</span>" : "💡 Mode Latihan") +
          "</span>" +
          "</div>" +
          '<div style="width:100%;height:8px;border-radius:999px;background:var(--bg-card);overflow:hidden;margin-bottom:14px;">' +
          '<div style="height:100%;width:' + pct + '%;background:var(--zen-gold);border-radius:999px;transition:width 0.25s ease;"></div>' +
          "</div>" +
          '<div class="sm-card" style="margin-bottom:14px;"><div style="font-size:0.95rem;font-weight:700;line-height:1.6;">' + item.q + "</div></div>" +
          "<div>" +
          item.options
            .map(function (opt, oi) {
              var cls = "";
              if (showInstant) {
                if (oi === item.correct) cls = "is-correct";
                else if (oi === chosen) cls = "is-wrong";
              } else if (chosen === oi) {
                cls = "is-picked";
              }
              return (
                '<button class="sm-quiz-opt ' + cls + '" data-opt="' + oi + '" type="button">' +
                '<span class="sm-quiz-letter">' + String.fromCharCode(65 + oi) + "</span>" +
                "<span>" + opt + "</span>" +
                "</button>"
              );
            })
            .join("") +
          "</div>" +
          (showInstant && item.explain
            ? '<div class="sm-card" style="background:var(--zen-gold-soft);border-color:var(--zen-gold-border);margin:10px 0 14px;font-size:0.8rem;line-height:1.6;">' +
              '<div style="font-weight:800;color:var(--zen-gold);margin-bottom:4px;">' +
              (chosen === item.correct ? "✓ Tepat Sekali!" : "✕ Belum Tepat — Ini Pembahasannya:") +
              "</div>" +
              "<div>" + item.explain + "</div></div>"
            : "") +
          '<div style="display:flex;gap:10px;margin-top:14px;">' +
          '<button id="sm-q-prev" class="btn-outline-zen btn-sm" ' + (idx === 0 ? 'disabled="disabled" style="opacity:0.4;"' : "") + ' type="button">‹ Sebelumnya</button>' +
          (idx < data.questions.length - 1
            ? '<button id="sm-q-next" class="btn-zen btn-sm" style="flex:1;" type="button">Soal Berikutnya ›</button>'
            : '<button id="sm-q-done" class="btn-zen btn-sm" style="flex:1;" type="button">Selesai &amp; Lihat Skor ✓</button>') +
          "</div>";

        if (typeof window.smRenderMath === "function") window.smRenderMath(host);

        host.querySelectorAll("[data-opt]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            state.answers[idx] = parseInt(btn.dataset.opt, 10);
            render();
          });
        });
        host.querySelector("#sm-q-prev").addEventListener("click", function () {
          if (state.index > 0) { state.index--; render(); }
        });
        var bNext = host.querySelector("#sm-q-next");
        if (bNext) bNext.addEventListener("click", function () { state.index++; render(); });
        var bDone = host.querySelector("#sm-q-done");
        if (bDone) bDone.addEventListener("click", finish);
        return;
      }

      // RESULT PHASE + KARTU BUKTI SKOR
      var correctCount = 0;
      data.questions.forEach(function (q, i) {
        if (state.answers[i] === q.correct) correctCount++;
      });
      var score = Math.round((correctCount / data.questions.length) * 100);
      var waMsg =
        "Halo Pak/Bu, saya sudah mengerjakan *" + (data.title || document.title) + "*\n" +
        "Nama: " + (state.name || "-") + "\n" +
        "Kelas: " + (state.kelas || "-") + "\n" +
        "Skor: *" + score + "* (" + correctCount + "/" + data.questions.length + " benar)\n" +
        "Waktu: " + state.finishedAt + "\n" +
        "Kode Cek: " + state.verifyCode;
      var waLink = "https://wa.me/" + (data.waGuru || "") + "?text=" + encodeURIComponent(waMsg);

      host.innerHTML =
        '<div class="sm-quiz-result-card anim-slide-right">' +
        '<div style="font-size:0.75rem;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:var(--zen-gold);">Hasil Evaluasi</div>' +
        '<div style="font-size:3.2rem;font-weight:800;color:var(--zen-gold);line-height:1.1;margin:6px 0;">' + score + "</div>" +
        '<div style="font-size:0.8rem;color:var(--text-sub);margin-bottom:12px;">Benar <strong>' + correctCount + "</strong> dari <strong>" + data.questions.length + "</strong> soal</div>" +
        '<div class="sm-card" style="text-align:left;font-size:0.75rem;background:var(--bg-app);margin-bottom:14px;padding:12px 14px;">' +
        "<div><strong>Nama:</strong> " + esc(state.name || "Siswa Saku Math") + " &nbsp;|&nbsp; <strong>Kelas:</strong> " + esc(state.kelas || "-") + "</div>" +
        '<div style="margin-top:4px;"><strong>Selesai:</strong> ' + esc(state.finishedAt) + " &nbsp;|&nbsp; <strong>Kode:</strong> <code>" + esc(state.verifyCode) + "</code></div>" +
        "</div>" +
        '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">' +
        '<button id="sm-q-retry" class="btn-zen btn-sm" type="button">Ulangi Kuis</button>' +
        '<a class="btn-outline-zen btn-sm" href="' + esc(waLink) + '" target="_blank" rel="noopener">📤 Kirim Skor WA</a>' +
        "</div>" +
        "</div>" +
        '<div style="font-size:0.74rem;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:var(--text-muted);margin-bottom:10px;">Pembahasan Lengkap</div>' +
        data.questions
          .map(function (q, i) {
            var ok = state.answers[i] === q.correct;
            return (
              '<div class="sm-card" style="margin-bottom:10px;border-color:' + (ok ? "var(--accent-green)" : "var(--accent-red)") + ';">' +
              '<div style="display:flex;justify-content:space-between;font-size:0.76rem;font-weight:800;margin-bottom:6px;">' +
              "<span>Soal #" + (i + 1) + "</span>" +
              '<span style="color:' + (ok ? "var(--accent-green)" : "var(--accent-red)") + ';">' + (ok ? "✓ Benar" : "✕ Salah") + "</span></div>" +
              '<div style="font-size:0.84rem;font-weight:700;margin-bottom:6px;">' + q.q + "</div>" +
              '<div style="font-size:0.75rem;color:var(--text-muted);margin-bottom:6px;">Jawaban benar: <strong style="color:var(--accent-green);">' + q.options[q.correct] + "</strong></div>" +
              (q.explain
                ? '<div style="font-size:0.78rem;color:var(--text-sub);line-height:1.58;padding-top:8px;border-top:1px dashed var(--border);">' + q.explain + "</div>"
                : "") +
              "</div>"
            );
          })
          .join("");

      if (typeof window.smRenderMath === "function") window.smRenderMath(host);

      host.querySelector("#sm-q-retry").addEventListener("click", function () {
        state.phase = "start";
        state.index = 0;
        state.answers = data.questions.map(function () { return null; });
        render();
      });
    }

    render();
  }

  document.querySelectorAll("script.sm-quiz-data").forEach(function (tag, idx) {
    mountQuiz(tag, idx);
  });
})();
