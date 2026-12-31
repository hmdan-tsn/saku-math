/* ==========================================================================
   Soft Calm UI - Mesin Kuis TKA Interaktif (Vanilla JS + KaTeX Support)
   Mode: "exam" (Simulasi TKA + Timer) | "instant" (Latihan Cek Langsung)
   ========================================================================== */

(function () {
  "use strict";

  var LETTERS = ["A", "B", "C", "D", "E", "F"];

  /* --- Helpers ----------------------------------------------------------- */

  function qsa(sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  }

  function formatTime(sec) {
    var s = Math.max(0, Math.floor(sec));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r;
  }

  function shuffleArray(arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function notify(msg) {
    if (typeof window.AppToast === "function") {
      window.AppToast(msg);
    }
  }

  /* Render rumus KaTeX pada kontainer kuis yang baru diperbarui */
  function renderMath(el) {
    if (!el) return;
    if (typeof window.renderMathInElement === "function") {
      try {
        window.renderMathInElement(el, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "\\[", right: "\\]", display: true },
            { left: "$", right: "$", display: false },
            { left: "\\(", right: "\\)", display: false }
          ],
          throwOnError: false
        });
      } catch (e) {
        /* Abaikan error render jika ada typo LaTeX di soal */
      }
    }
  }

  /* --- Parser Blok HTML Soal dari Postingan Blogger ---------------------- */

  function parseQuestions(root) {
    var items = qsa(".q-item", root);
    var list = [];

    items.forEach(function (item) {
      var textEl = item.querySelector(".q-text");
      var optEls = qsa(".q-opt", item);
      var expEl = item.querySelector(".q-exp");

      if (!textEl || !optEls.length) return;

      var options = optEls.map(function (o) {
        var flag = (o.getAttribute("data-correct") || "").toLowerCase();
        var isCorrect =
          flag === "true" ||
          flag === "1" ||
          flag === "ya" ||
          o.hasAttribute("data-benar");
        return {
          html: o.innerHTML.trim(),
          correct: isCorrect
        };
      });

      list.push({
        questionHtml: textEl.innerHTML.trim(),
        options: options,
        explainHtml: expEl ? expEl.innerHTML.trim() : ""
      });
    });

    return list;
  }

  /* --- Kelas Utama Kuis per Kontainer ------------------------------------ */

  function mountQuiz(root) {
    var rawQuestions = parseQuestions(root);
    if (!rawQuestions.length) return;

    var config = {
      title: root.getAttribute("data-title") || "Latihan Soal & Kuis TKA",
      minutes: parseInt(root.getAttribute("data-time") || "0", 10) || 0,
      mode: (root.getAttribute("data-mode") || "exam").toLowerCase(),
      shuffle: (root.getAttribute("data-shuffle") || "false").toLowerCase() === "true"
    };

    var state = {
      phase: "start", // "start" | "playing" | "result"
      questions: [],
      index: 0,
      answers: [], // index opsi yang dipilih per nomor (null jika kosong)
      secondsLeft: config.minutes * 60,
      startedAt: 0,
      elapsedSec: 0,
      timerId: null,
      confirmEmpty: false
    };

    /* Hentikan timer aktif */
    function stopTimer() {
      if (state.timerId) {
        clearInterval(state.timerId);
        state.timerId = null;
      }
    }

    /* Mulai hitung mundur jika data-time lebih dari 0 */
    function startTimer() {
      stopTimer();
      state.startedAt = Date.now();
      if (config.minutes <= 0) return;

      state.secondsLeft = config.minutes * 60;
      state.timerId = setInterval(function () {
        state.secondsLeft -= 1;
        var timerEl = root.querySelector(".quiz-timer");
        if (timerEl) {
          timerEl.textContent = formatTime(state.secondsLeft);
          timerEl.classList.toggle("is-urgent", state.secondsLeft <= 60);
        }
        if (state.secondsLeft <= 0) {
          stopTimer();
          notify("Waktu habis! Jawaban otomatis dinilai.");
          finishQuiz();
        }
      }, 1000);
    }

    /* Mulai atau ulangi kuis */
    function startQuiz() {
      state.questions = config.shuffle ? shuffleArray(rawQuestions) : rawQuestions.slice();
      state.answers = state.questions.map(function () {
        return null;
      });
      state.index = 0;
      state.confirmEmpty = false;
      state.phase = "playing";
      startTimer();
      render();
    }

    /* Selesaikan kuis dan hitung skor */
    function finishQuiz() {
      stopTimer();
      state.elapsedSec = state.startedAt
        ? Math.max(1, Math.round((Date.now() - state.startedAt) / 1000))
        : 0;
      state.phase = "result";
      render();
      root.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    /* Hitung jumlah soal yang sudah dijawab */
    function countAnswered() {
      return state.answers.filter(function (a) {
        return a !== null;
      }).length;
    }

    /* --- Render Layar Pembuka -------------------------------------------- */
    function renderStart() {
      var modeLabel = config.mode === "instant" ? "Mode Latihan Langsung" : "Simulasi TKA";
      var timeLabel = config.minutes > 0 ? config.minutes + " Menit" : "Tanpa Batas Waktu";

      root.innerHTML =
        '<div class="quiz-result-box">' +
          '<div style="margin-bottom:10px;">' +
            '<span class="badge cat-tka">' + modeLabel + "</span>" +
          "</div>" +
          '<h3 style="margin:0 0 8px;font-size:1.18rem;line-height:1.35;">' + config.title + "</h3>" +
          '<p style="margin:0 0 18px;font-size:0.9rem;color:var(--text-muted);">' +
            rawQuestions.length + " Soal Pilihan Ganda &middot; " + timeLabel +
          "</p>" +
          '<button type="button" class="btn-primary" data-quiz-start>Mulai Kerjakan</button>' +
        "</div>";

      var btnStart = root.querySelector("[data-quiz-start]");
      if (btnStart) {
        btnStart.addEventListener("click", startQuiz);
      }
      renderMath(root);
    }

    /* --- Render Soal Aktif ----------------------------------------------- */
    function renderQuestion() {
      var q = state.questions[state.index];
      var total = state.questions.length;
      var chosen = state.answers[state.index];
      var isInstantLocked = config.mode === "instant" && chosen !== null;
      var progressPct = Math.round(((state.index + 1) / total) * 100);

      var timerHtml =
        config.minutes > 0
          ? '<span class="quiz-timer' +
            (state.secondsLeft <= 60 ? " is-urgent" : "") +
            '">' +
            formatTime(state.secondsLeft) +
            "</span>"
          : '<span class="badge cat-materi">Latihan Santai</span>';

      var optsHtml = q.options
        .map(function (opt, idx) {
          var cls = "quiz-opt";
          if (isInstantLocked) {
            if (opt.correct) {
              cls += " is-correct";
            } else if (chosen === idx && !opt.correct) {
              cls += " is-wrong";
            }
          } else if (chosen === idx) {
            cls += " is-selected";
          }

          return (
            '<button type="button" class="' +
            cls +
            '" data-opt-idx="' +
            idx +
            '"' +
            (isInstantLocked ? " disabled" : "") +
            ">" +
              '<span class="quiz-opt-key">' + (LETTERS[idx] || idx + 1) + "</span>" +
              '<span class="quiz-opt-text">' + opt.html + "</span>" +
            "</button>"
          );
        })
        .join("");

      var instantExplainHtml = "";
      if (isInstantLocked && q.explainHtml) {
        instantExplainHtml =
          '<div class="quiz-explain" style="margin-bottom:16px;">' +
            "<strong>Pembahasan:</strong><br/>" +
            q.explainHtml +
          "</div>";
      }

      var isFirst = state.index === 0;
      var isLast = state.index === total - 1;

      root.innerHTML =
        '<div class="quiz-top">' +
          '<span class="quiz-step-label">Soal ' +
            (state.index + 1) +
            " / " +
            total +
            " &middot; Terjawab " +
            countAnswered() +
          "</span>" +
          timerHtml +
        "</div>" +
        '<div class="quiz-progress-track">' +
          '<div class="quiz-progress-bar" style="width:' + progressPct + '%;"></div>' +
        "</div>" +
        '<div class="quiz-question">' + q.questionHtml + "</div>" +
        '<div class="quiz-options">' + optsHtml + "</div>" +
        instantExplainHtml +
        '<div class="quiz-nav">' +
          '<button type="button" class="btn-soft" data-quiz-prev' +
            (isFirst ? ' disabled style="opacity:0.45;cursor:not-allowed;"' : "") +
          ">Sebelumnya</button>" +
          (isLast
            ? '<button type="button" class="btn-primary" data-quiz-finish>Selesai &amp; Nilai</button>'
            : '<button type="button" class="btn-primary" data-quiz-next>Lanjut</button>') +
        "</div>";

      /* Event pilih jawaban */
      qsa(".quiz-opt", root).forEach(function (btn) {
        btn.addEventListener("click", function () {
          var picked = parseInt(btn.getAttribute("data-opt-idx"), 10);
          state.answers[state.index] = picked;
          state.confirmEmpty = false;
          renderQuestion();
        });
      });

      /* Event navigasi soal */
      var btnPrev = root.querySelector("[data-quiz-prev]");
      if (btnPrev && !isFirst) {
        btnPrev.addEventListener("click", function () {
          state.index -= 1;
          state.confirmEmpty = false;
          renderQuestion();
        });
      }

      var btnNext = root.querySelector("[data-quiz-next]");
      if (btnNext) {
        btnNext.addEventListener("click", function () {
          state.index += 1;
          state.confirmEmpty = false;
          renderQuestion();
        });
      }

      var btnFinish = root.querySelector("[data-quiz-finish]");
      if (btnFinish) {
        btnFinish.addEventListener("click", function () {
          var emptyCount = total - countAnswered();
          if (emptyCount > 0 && !state.confirmEmpty) {
            state.confirmEmpty = true;
            btnFinish.textContent = "Yakin Selesai? (" + emptyCount + " kosong)";
            notify("Masih ada " + emptyCount + " soal belum dijawab. Klik sekali lagi untuk menilai.");
            return;
          }
          finishQuiz();
        });
      }

      renderMath(root);
    }

    /* --- Render Hasil, Skor & Pembahasan Lengkap ------------------------- */
    function renderResult() {
      var total = state.questions.length;
      var correctCount = 0;

      var reviewHtml = state.questions
        .map(function (q, idx) {
          var picked = state.answers[idx];
          var correctIdx = -1;
          for (var k = 0; k < q.options.length; k++) {
            if (q.options[k].correct) {
              correctIdx = k;
              break;
            }
          }

          var isRight = picked !== null && picked === correctIdx;
          if (isRight) correctCount += 1;

          var statusBadge = isRight
            ? '<span class="badge badge-done">Benar</span>'
            : picked === null
            ? '<span class="badge cat-pr">Tidak Dijawab</span>'
            : '<span class="badge" style="background:var(--err-bg);color:var(--err-fg);">Belum Tepat</span>';

          var pickedText =
            picked !== null && q.options[picked]
              ? "<strong>" + (LETTERS[picked] || picked + 1) + ".</strong> " + q.options[picked].html
              : "<em>Kosong</em>";

          var keyText =
            correctIdx !== -1
              ? "<strong>" + (LETTERS[correctIdx] || correctIdx + 1) + ".</strong> " + q.options[correctIdx].html
              : "<em>Kunci belum diatur</em>";

          return (
            '<div class="quiz-review-item">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
                "<strong>Soal " + (idx + 1) + "</strong>" +
                statusBadge +
              "</div>" +
              '<div style="margin-bottom:10px;line-height:1.6;">' + q.questionHtml + "</div>" +
              '<div style="font-size:0.86rem;color:var(--text-secondary);margin-bottom:4px;">' +
                "Jawabanmu: " + pickedText +
              "</div>" +
              (!isRight
                ? '<div style="font-size:0.86rem;color:var(--ok-fg);margin-bottom:4px;">' +
                    "Kunci Jawaban: " + keyText +
                  "</div>"
                : "") +
              (q.explainHtml
                ? '<div class="quiz-explain"><strong>Pembahasan:</strong><br/>' + q.explainHtml + "</div>"
                : "") +
            "</div>"
          );
        })
        .join("");

      var score = Math.round((correctCount / total) * 100);
      var feedback =
        score >= 85
          ? "Luar biasa! Pemahamanmu sudah sangat mantap."
          : score >= 70
          ? "Bagus! Sedikit latihan lagi makin sempurna."
          : score >= 50
          ? "Cukup baik. Cek lagi pembahasan di bawah ya!"
          : "Terus semangat! Pelajari pembahasannya lalu coba lagi.";

      root.innerHTML =
        '<div class="quiz-result-box">' +
          '<div class="quiz-score-circle">' +
            "<span>" + score + "</span>" +
            '<span style="font-size:0.72rem;font-weight:700;opacity:0.85;">SKOR</span>' +
          "</div>" +
          '<h3 style="margin:0 0 6px;font-size:1.15rem;">Benar ' +
            correctCount +
            " dari " +
            total +
            " Soal" +
          "</h3>" +
          '<p style="margin:0 0 6px;font-size:0.9rem;color:var(--text-secondary);">' +
            feedback +
          "</p>" +
          '<p style="margin:0 0 16px;font-size:0.82rem;color:var(--text-muted);">' +
            "Durasi pengerjaan: " + formatTime(state.elapsedSec) +
          "</p>" +
          '<button type="button" class="btn-primary" data-quiz-retry>Ulangi Kuis</button>' +
        "</div>" +
        '<div style="margin-top:16px;">' +
          '<div style="font-size:0.88rem;font-weight:800;color:var(--text-secondary);margin-bottom:4px;">' +
            "Ulasan &amp; Pembahasan" +
          "</div>" +
          reviewHtml +
        "</div>";

      var btnRetry = root.querySelector("[data-quiz-retry]");
      if (btnRetry) {
        btnRetry.addEventListener("click", startQuiz);
      }

      renderMath(root);
    }

    function render() {
      if (state.phase === "start") renderStart();
      else if (state.phase === "playing") renderQuestion();
      else renderResult();
    }

    render();

    /* Pastikan rumus ikut ter-render jika KaTeX selesai muat sedikit lebih lambat */
    window.addEventListener("load", function () {
      renderMath(root);
    });
  }

  /* --- Inisialisasi Semua Kuis di Halaman -------------------------------- */

  document.addEventListener("DOMContentLoaded", function () {
    qsa(".tka-quiz").forEach(mountQuiz);
  });
})();
