/* ============================================
   PERINGKAT TAJWEED QUIZ - Application Logic
   ============================================ */

(function () {
  'use strict';

  // ---- CONFIGURATION ----
  const QUIZZES = [
    {
      id: "quiz-3",
      title: "Quiz #3 (Terbaru)",
      desc: "Hukum Nun & Mim Sukun", // Silakan ganti sesuai nama materi
      csvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRsqa2-4ENEKRyBlagTYgpO3sDUa8p1c9xE_I5uckDAq4ubWKleqEZzs6ik-tKQ1JZf61ESYkoJIrIE/pub?gid=1169297517&single=true&output=csv", // Wajib diganti dengan link CSV Quiz 3
      formUrl: "https://s.id/tajweedquiz-3"
    },
    {
      id: "quiz-2",
      title: "Quiz #2",
      desc: "Hukum Nun Mati dan Tanwin",
      csvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRsqa2-4ENEKRyBlagTYgpO3sDUa8p1c9xE_I5uckDAq4ubWKleqEZzs6ik-tKQ1JZf61ESYkoJIrIE/pub?gid=1337153437&single=true&output=csv",
      formUrl: "https://forms.gle/nxu1V37WyP3DAV946"
    }
  ];

  let currentQuizId = QUIZZES[0].id;
  // ---- DOM References ----
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const elements = {
    rankingBody: $('#rankingBody'),
    emptyState: $('#emptyState'),
    podiumSection: $('#podiumSection'),
    podiumContainer: $('#podiumContainer'),
    // Stats
    totalParticipants: $('#totalParticipants'),
    avgScore: $('#avgScore'),
    perfectScores: $('#perfectScores'),
    // Toast
    toastContainer: $('#toastContainer'),
    // Theme & Quiz
    quizSelector: $('#quizSelector'),
    quizDesc: $('#quizDesc'),
    btnQuiz: $('#btnQuiz'),
    themeToggle: $('#themeToggle'),
    iconSun: $('.icon-sun'),
    iconMoon: $('.icon-moon'),
    // Particles
    particles: $('#particles'),
  };

  // ---- Data ----
  let participants = [];

  // ---- Helpers ----
  function generateId(index) {
    return `participant-${index}-${Date.now()}`;
  }

  function calcScore(correct, total) {
    if (isNaN(correct)) return 0;
    return correct;
  }

  /**
   * Sort by:
   * 1. Score (%) descending
   * 2. Timestamp (date) ascending (earlier = better)
   */
  function sortParticipants(list) {
    return [...list].sort((a, b) => {
      const scoreA = calcScore(a.correct, a.total);
      const scoreB = calcScore(b.correct, b.total);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return a.timestamp - b.timestamp;
    });
  }

  function getScoreClass(correct, total) {
    const pct = total > 0 ? (correct / total) * 100 : 0;
    if (pct >= 90) return 'score-excellent';
    if (pct >= 70) return 'score-good';
    if (pct >= 50) return 'score-average';
    return 'score-low';
  }

  function getRankClass(rank) {
    if (rank === 1) return 'rank-1';
    if (rank === 2) return 'rank-2';
    if (rank === 3) return 'rank-3';
    return 'rank-default';
  }

  // ---- Toast Notifications ----
  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    const iconSvg = type === 'success'
      ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'
      : type === 'info'
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
        : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';

    toast.innerHTML = `<span class="toast-icon">${iconSvg}</span><span>${message}</span>`;
    elements.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'toastOut 0.3s ease-out forwards';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // ---- Stats ----
  function updateStats() {
    const sorted = sortParticipants(participants);
    const count = sorted.length;

    elements.totalParticipants.textContent = count;

    if (count === 0) {
      elements.avgScore.textContent = '0';
      elements.perfectScores.textContent = '0';
      return;
    }

    const totalScore = sorted.reduce((sum, p) => sum + calcScore(p.correct, p.total), 0);
    elements.avgScore.textContent = Math.round(totalScore / count);

    const perfect = sorted.filter((p) => p.correct === p.total && p.total > 0).length;
    elements.perfectScores.textContent = perfect;
  }

  // ---- Podium ----
  function renderPodium(sorted) {
    if (sorted.length < 3) {
      elements.podiumSection.style.display = 'none';
      return;
    }

    elements.podiumSection.style.display = 'block';
    const top3 = sorted.slice(0, 3);

    const podiumClasses = ['podium-gold', 'podium-silver', 'podium-bronze'];

    elements.podiumContainer.innerHTML = top3
      .map((p, i) => {
        const score = calcScore(p.correct, p.total);
        return `
          <div class="podium-card ${podiumClasses[i]}">
            ${i === 0 ? '<span class="podium-crown">👑</span>' : ''}
            <div class="podium-medal">${i + 1}</div>
            <p class="podium-name" title="${escapeHtml(p.name)}">${escapeHtml(p.name)}</p>
            <p class="podium-score">${score}</p>
            <p class="podium-time">${escapeHtml(p.time)}</p>
          </div>
        `;
      })
      .join('');
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ---- Ranking Table ----
  function renderTable() {
    let sorted = sortParticipants(participants);

    renderPodium(sortParticipants(participants));

    if (sorted.length === 0) {
      elements.rankingBody.innerHTML = '';
      elements.emptyState.classList.remove('hidden');
      elements.emptyState.querySelector('.empty-title').textContent = 'Belum ada data';
      elements.emptyState.querySelector('.empty-desc').textContent = 'Belum ada peserta yang mengisi form atau Google Sheets belum terhubung.';
      return;
    }

    elements.emptyState.classList.add('hidden');

    // Get original rank from full sorted list
    const fullSorted = sortParticipants(participants);
    const rankMap = new Map();
    fullSorted.forEach((p, i) => rankMap.set(p.id, i + 1));

    elements.rankingBody.innerHTML = sorted
      .map((p, idx) => {
        const rank = rankMap.get(p.id) || idx + 1;
        const score = calcScore(p.correct, p.total);
        const scoreClass = getScoreClass(p.correct, p.total);
        const rankClass = getRankClass(rank);
        const delay = Math.min(idx * 0.05, 0.5);
        
        // Menghitung jumlah jawaban benar (1 soal = 20 poin)
        const correctAnswers = Math.round(p.correct / 20);

        return `
          <tr data-id="${p.id}" style="animation-delay: ${delay}s">
            <td class="cell-rank">
              <span class="rank-badge ${rankClass}">${rank}</span>
            </td>
            <td class="cell-name">${escapeHtml(p.name)}</td>
            <td class="cell-score" style="text-align: center; color: var(--accent-emerald); font-weight: 700;">${correctAnswers}/5</td>
            <td class="cell-score ${scoreClass}">${score}</td>
            <td class="cell-time">${escapeHtml(p.time)}</td>
          </tr>
        `;
      })
      .join('');
  }

  function refreshUI() {
    renderTable();
    updateStats();
  }

  // ---- CSV Parsing ----
  function parseCSV(csvText) {
    const rows = csvText.split('\n').filter(row => row.trim() !== '');
    if (rows.length < 2) return []; // Only header or empty
    // Parse headers to find dynamic column indexes
    const headers = rows[0].split(',').map(h => h.trim().replace(/^"|"$/g, '').toLowerCase());

    let timestampIdx = headers.findIndex(h => h.includes('timestamp') || h.includes('waktu'));
    let scoreIdx = headers.findIndex(h => h.includes('score') || h.includes('skor'));
    let nameIdx = headers.findIndex(h => h.includes('nama') || h.includes('name') || h.includes('peserta'));
    let timeIdx = headers.findIndex(h => h.includes('timer') || h.includes('duration') || h.includes('time'));

    // Fallbacks if not found (Default Google Form behavior)
    if (timestampIdx === -1) timestampIdx = 0;
    if (scoreIdx === -1) scoreIdx = 1;
    if (nameIdx === -1) nameIdx = 2;
    if (timeIdx === -1) timeIdx = 3;

    const dataRows = rows.slice(1);

    const parsedData = dataRows.map((row, index) => {
      // Pemisah koma (jika ada koma di dalam teks, parsing akan rusak)
      // Gunakan regex untuk menangani koma dalam string (standar CSV format)
      const cols = row.split(',').map(c => c.trim().replace(/^"|"$/g, ''));

      const timestampRaw = cols[timestampIdx] || '';
      const scoreRaw = cols[scoreIdx] || '';
      const nameRaw = cols[nameIdx] || 'Anonim';

      let correct = 0;
      let total = 0;

      // Parse Score (Format: "45 / 50")
      if (scoreRaw.includes('/')) {
        const parts = scoreRaw.split('/');
        correct = parseInt(parts[0].trim(), 10) || 0;
        total = parseInt(parts[1].trim(), 10) || 1;
      } else {
        // Fallback jika berupa angka saja
        correct = parseInt(scoreRaw, 10) || 0;
        total = 100; // Asumsi total 100 jika tidak ada format /
      }

      const timestamp = new Date(timestampRaw).getTime() || Date.now();

      let timeStr = cols[timeIdx] ? cols[timeIdx].trim() : '-';

      // Parse format "In time (46s)" or "46s"
      const match = timeStr.match(/(\d+)s/i);
      if (match) {
        timeStr = match[1] + 's';
      } else if (!/^[\d:\.]+$/.test(timeStr)) {
        timeStr = '-';
      } else if (!timeStr.toLowerCase().includes('s') && timeStr !== '-') {
        timeStr += 's';
      }

      return {
        id: generateId(index),
        name: nameRaw,
        correct: correct,
        total: total,
        timestamp: timestamp,
        time: timeStr !== '-' ? timeStr : '- s'
      };
    });

    return parsedData;
  }

  // ---- Fetch Data ----
  async function loadData() {
    const currentQuiz = QUIZZES.find(q => q.id === currentQuizId);
    if (!currentQuiz) return;
    try {
      const response = await fetch(currentQuiz.csvUrl + '&_=' + new Date().getTime(), {
        cache: 'no-store'
      });

      if (!response.ok) throw new Error('Gagal memuat data');

      const csvText = await response.text();
      participants = parseCSV(csvText);

      refreshUI();
      // Optionally show toast, but since it auto refreshes, maybe better not to spam.
      // showToast('Data berhasil diperbarui', 'success');

    } catch (error) {
      console.error(error);
      showToast('Gagal terhubung ke Google Sheets', 'error');
    }
  }


  // ---- Particles ----
  function initParticles() {
    const colors = [
      'rgba(56, 189, 248, 0.3)',
      'rgba(129, 140, 248, 0.3)',
      'rgba(192, 132, 252, 0.2)',
      'rgba(251, 191, 36, 0.2)',
      'rgba(52, 211, 153, 0.2)',
    ];

    for (let i = 0; i < 30; i++) {
      const particle = document.createElement('div');
      particle.className = 'particle';
      const size = Math.random() * 4 + 2;
      particle.style.width = size + 'px';
      particle.style.height = size + 'px';
      particle.style.left = Math.random() * 100 + '%';
      particle.style.background = colors[Math.floor(Math.random() * colors.length)];
      particle.style.animationDuration = Math.random() * 20 + 15 + 's';
      particle.style.animationDelay = Math.random() * 15 + 's';
      elements.particles.appendChild(particle);
    }
  }

  // ---- Init ----
  function updateThemeIcon(theme) {
    if (theme === 'light') {
      elements.iconSun.style.display = 'none';
      elements.iconMoon.style.display = 'block';
    } else {
      elements.iconSun.style.display = 'block';
      elements.iconMoon.style.display = 'none';
    }
  }

  function init() {
    initParticles();

    // Init Quiz Selector
    elements.quizSelector.innerHTML = QUIZZES.map(q => `<option value="${q.id}">${q.title}</option>`).join('');
    elements.quizSelector.addEventListener('change', (e) => {
      currentQuizId = e.target.value;
      const currentQuiz = QUIZZES.find(q => q.id === currentQuizId);
      if (currentQuiz) {
        elements.quizDesc.textContent = currentQuiz.desc;
        elements.btnQuiz.href = currentQuiz.formUrl;
        loadData();
      }
    });

    // Set initial values
    const currentQuiz = QUIZZES.find(q => q.id === currentQuizId);
    if (currentQuiz) {
      elements.quizDesc.textContent = currentQuiz.desc;
      elements.btnQuiz.href = currentQuiz.formUrl;
    }

    // Theme logic
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);

    elements.themeToggle.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('theme', next);
      updateThemeIcon(next);
    });

    // Auto load data on init
    loadData();

    // Auto refresh every 5 minutes
    setInterval(loadData, 5 * 60 * 1000);
  }

  window.addEventListener('DOMContentLoaded', init);
})();
