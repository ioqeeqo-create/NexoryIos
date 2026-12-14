(() => {
  const K = {
    theme: 'nexory:dotify:theme',
    font: 'nexory:dotify:font',
    scale: 'nexory:dotify:scale',
    blur: 'nexory:dotify:blur',
    alpha: 'nexory:dotify:alpha',
    fpMode: 'nexory:dotify:fpMode',
    fpBg: 'nexory:dotify:fpBg',
  };

  const FONTS = {
    'medeo-sans': "'Medeo Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    'medeo-mono': "'Medeo Mono', monospace",
    'medeo-pixel': "'Medeo Pixel', 'Medeo Mono', monospace",
    system: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif",
  };

  function haptic(style = 'LIGHT') {
    try {
      const H = typeof Capacitor !== 'undefined' ? Capacitor?.Plugins?.Haptics : null;
      if (!H) return;
      if (style === 'SELECTION' && typeof H.selectionChanged === 'function') {
        H.selectionChanged();
      } else if (typeof H.impact === 'function') {
        H.impact({ style });
      }
    } catch {
      // Ignore on web preview
    }
  }

  function applyTheme(id) {
    document.body.dataset.dotifyTheme = id;
    localStorage.setItem(K.theme, id);
    document.querySelectorAll('[data-dotify-theme-pick]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.dotifyThemePick === id);
    });
    if (typeof Theme !== 'undefined' && typeof Theme.setTheme === 'function') {
      const mapped = id === 'track' ? 'dark' : id;
      try {
        Theme.setTheme(mapped);
      } catch {
        // Ignore if Theme uses a different setter name
      }
    }
  }

  function applyFont(id) {
    const fam = FONTS[id] || FONTS['medeo-sans'];
    document.documentElement.style.setProperty('--dotify-font', fam);
    localStorage.setItem(K.font, id);
    document.querySelectorAll('[data-dotify-font]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.dotifyFont === id);
    });
  }

  function applyScale(val) {
    const s = Math.max(0.85, Math.min(1.25, Number(val) || 1));
    document.documentElement.style.setProperty('--dotify-font-scale', String(s));
    localStorage.setItem(K.scale, String(s));
    document.querySelectorAll('[data-dotify-scale]').forEach((b) => {
      b.classList.toggle('is-active', Math.abs(Number(b.dataset.dotifyScale) - s) < 0.02);
    });
  }

  function applyGlass(blurPx, alphaPct) {
    const b = Math.max(0, Math.min(48, Number(blurPx)));
    const a = Math.max(20, Math.min(95, Number(alphaPct)));
    document.documentElement.style.setProperty('--dotify-glass-blur', `${b}px`);
    document.documentElement.style.setProperty('--dotify-glass-alpha', String((a / 100).toFixed(2)));
    localStorage.setItem(K.blur, String(b));
    localStorage.setItem(K.alpha, String(a));
    const bv = document.getElementById('dotify-blur-val');
    const av = document.getElementById('dotify-alpha-val');
    const br = document.getElementById('dotify-blur-range');
    const ar = document.getElementById('dotify-alpha-range');
    if (bv) bv.textContent = `${b}px`;
    if (av) av.textContent = `${a}%`;
    if (br) br.value = String(b);
    if (ar) ar.value = String(a);
  }

  function applyPlayerMode(mode) {
    const fp = document.getElementById('full-player');
    if (fp) fp.dataset.fpMode = mode;
    localStorage.setItem(K.fpMode, mode);
    document.querySelectorAll('[data-fp-mode-pick]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.fpModePick === mode);
    });
  }

  function applyPlayerBg(bg) {
    const fp = document.getElementById('full-player');
    if (fp) fp.dataset.fpBg = bg;
    localStorage.setItem(K.fpBg, bg);
    document.querySelectorAll('[data-fp-bg-pick]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.fpBgPick === bg);
    });
  }

  function startWaveCanvas() {
    const canvas = document.getElementById('dotify-wave-canvas');
    if (!canvas) return;
    const wrap = canvas.parentElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let t = 0;
    let rippleStrength = 0;
    let rippleX = 0.5;
    let rippleY = 0.5;
    let moved = false;
    const audio = document.getElementById('audio');

    const triggerRipple = (clientX, clientY, strong = false) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        rippleX = (clientX - rect.left) / rect.width;
        rippleY = (clientY - rect.top) / rect.height;
      }
      rippleStrength = strong ? 1.4 : 0.9;
      if (strong && wrap) {
        wrap.classList.add('is-bouncing');
        setTimeout(() => wrap.classList.remove('is-bouncing'), 180);
      }
    };

    canvas.addEventListener('pointerdown', (e) => {
      moved = false;
      triggerRipple(e.clientX, e.clientY, true);
      haptic('MEDIUM');
    });

    canvas.addEventListener('pointermove', (e) => {
      if (e.buttons > 0) {
        moved = true;
        triggerRipple(e.clientX, e.clientY, false);
      }
    });

    canvas.addEventListener('click', () => {
      if (!moved) {
        document.getElementById('btn-wave-play')?.click();
      }
    });

    function frame() {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const playing = audio && !audio.paused;
      t += playing ? 0.055 : 0.018;
      rippleStrength *= 0.92;

      const cols = 34;
      const rows = 21;
      const cellW = w / cols;
      const cellH = h / rows;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const u = (c + 0.5) / cols;
          const v = (r + 0.5) / rows;
          const nx = (u - 0.5) * 2.55;
          const ny = (0.46 - v) * 2.35;
          const warp =
            Math.sin(nx * 2.4 + t) * (playing ? 0.12 : 0.07) +
            Math.cos(ny * 2.1 - t * 0.85) * (playing ? 0.09 : 0.05);
          const heart = Math.pow(nx * nx + ny * ny - 1 + warp, 3) - nx * nx * Math.pow(ny, 3);
          if (heart <= 0.16) {
            const dist = Math.sqrt(nx * nx + ny * ny);
            const dx = u - rippleX;
            const dy = v - rippleY;
            const rDist = Math.sqrt(dx * dx + dy * dy);
            const shock =
              rippleStrength > 0.02
                ? Math.sin(rDist * 18 - (1.4 - rippleStrength) * 8) * rippleStrength * 0.45
                : 0;
            const pulse = 1 + 0.16 * Math.sin(t * 2.2 - dist * 2.6) + shock;
            const radius = Math.max(0.85, (3.45 - dist * 1.12) * pulse);
            const alpha = Math.max(0.18, Math.min(0.98, 1.05 - dist * 0.4 + shock * 0.3));
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(u * w, v * h, radius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function bindAudioProgressAndNext() {
    const audio = document.getElementById('audio');
    const fill = document.getElementById('dotify-mini-progress');
    const nextText = document.getElementById('dotify-fp-next-text');

    if (audio && fill) {
      audio.addEventListener('timeupdate', () => {
        const d = audio.duration || 0;
        const pct = d > 0 ? Math.min(100, Math.max(0, (audio.currentTime / d) * 100)) : 0;
        fill.style.width = `${pct.toFixed(1)}%`;
      });
    }

    const updateNext = () => {
      if (!nextText) return;
      if (typeof Player !== 'undefined' && Array.isArray(Player.queue) && Player.queue.length > 1) {
        const idx = typeof Player.index === 'number' ? Player.index : 0;
        const next = Player.queue[(idx + 1) % Player.queue.length];
        if (next && next.title) {
          nextText.textContent = `${next.title} — ${next.artist || ''}`;
          return;
        }
      }
      const mood = document.getElementById('wave-mood-trigger-value')?.textContent || 'Моя волна';
      nextText.textContent = `Волна · ${mood}`;
    };

    audio?.addEventListener('play', updateNext);
    setInterval(updateNext, 2500);
  }

  function bindHaptics() {
    document.querySelectorAll('#tab-bar .tab').forEach((t) => {
      t.addEventListener('click', () => haptic('SELECTION'));
    });
    ['btn-wave-play', 'mini-play', 'full-play'].forEach((id) => {
      document.getElementById(id)?.addEventListener('click', () => haptic('MEDIUM'));
    });
    [
      'wave-mood-trigger',
      'btn-search-open',
      'mini-open-full',
      'full-close',
      'full-like',
      'full-add',
      'btn-import-open',
      'btn-create-playlist',
    ].forEach((id) => {
      document.getElementById(id)?.addEventListener('click', () => haptic('LIGHT'));
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (typeof Icons !== 'undefined' && typeof Icons.mount === 'function') {
      Icons.mount();
    }

    applyTheme(localStorage.getItem(K.theme) || 'amoled');
    applyFont(localStorage.getItem(K.font) || 'medeo-sans');
    applyScale(localStorage.getItem(K.scale) || '1');
    applyGlass(localStorage.getItem(K.blur) || '28', localStorage.getItem(K.alpha) || '72');
    applyPlayerMode(localStorage.getItem(K.fpMode) || 'large');
    applyPlayerBg(localStorage.getItem(K.fpBg) || 'blob');

    document.querySelectorAll('[data-dotify-theme-pick]').forEach((b) => {
      b.addEventListener('click', () => {
        haptic('SELECTION');
        applyTheme(b.dataset.dotifyThemePick);
      });
    });
    document.querySelectorAll('[data-dotify-font]').forEach((b) => {
      b.addEventListener('click', () => {
        haptic('SELECTION');
        applyFont(b.dataset.dotifyFont);
      });
    });
    document.querySelectorAll('[data-dotify-scale]').forEach((b) => {
      b.addEventListener('click', () => {
        haptic('SELECTION');
        applyScale(b.dataset.dotifyScale);
      });
    });

    const br = document.getElementById('dotify-blur-range');
    const ar = document.getElementById('dotify-alpha-range');
    br?.addEventListener('input', () => applyGlass(br.value, ar?.value || 72));
    ar?.addEventListener('input', () => applyGlass(br?.value || 28, ar.value));

    document.querySelectorAll('[data-fp-mode-pick]').forEach((b) => {
      b.addEventListener('click', () => {
        haptic('SELECTION');
        applyPlayerMode(b.dataset.fpModePick);
      });
    });
    document.querySelectorAll('[data-fp-bg-pick]').forEach((b) => {
      b.addEventListener('click', () => {
        haptic('SELECTION');
        applyPlayerBg(b.dataset.fpBgPick);
      });
    });

    document.getElementById('dotify-pill-add')?.addEventListener('click', () => {
      haptic('LIGHT');
      document.getElementById('full-add')?.click();
    });
    document.getElementById('dotify-pill-like')?.addEventListener('click', () => {
      haptic('MEDIUM');
      document.getElementById('full-like')?.click();
    });
    document.getElementById('dotify-pill-lyrics')?.addEventListener('click', () => {
      haptic('LIGHT');
      document.getElementById('full-lyrics-btn')?.click();
    });
    document.getElementById('dotify-pill-opts')?.addEventListener('click', () => {
      haptic('LIGHT');
      const drawer = document.getElementById('dotify-fp-drawer');
      if (drawer) drawer.hidden = !drawer.hidden;
    });
    document.getElementById('dotify-pill-download')?.addEventListener('click', () => {
      haptic('LIGHT');
      const audio = document.getElementById('audio');
      if (audio?.src) {
        UI?.toast?.('Трек кешируется локально во время воспроизведения');
      } else {
        UI?.toast?.('Сначала запустите трек');
      }
    });

    document.querySelectorAll('[data-lib-filter]').forEach((b) => {
      b.addEventListener('click', () => {
        haptic('SELECTION');
        document.querySelectorAll('[data-lib-filter]').forEach((x) => x.classList.remove('is-active'));
        b.classList.add('is-active');
      });
    });

    const sortBtn = document.getElementById('dotify-lib-sort');
    sortBtn?.addEventListener('click', () => {
      haptic('SELECTION');
      const next = sortBtn.dataset.sort === 'recent' ? 'alpha' : 'recent';
      sortBtn.dataset.sort = next;
      sortBtn.textContent = next === 'recent' ? 'Сорт: Новые' : 'Сорт: А–Я';
      const grid = document.getElementById('library-playlists');
      if (grid && grid.children.length > 1) {
        const items = Array.from(grid.children);
        items.reverse().forEach((el) => grid.appendChild(el));
      }
    });

    bindHaptics();
    startWaveCanvas();
    bindAudioProgressAndNext();
  });
})();
