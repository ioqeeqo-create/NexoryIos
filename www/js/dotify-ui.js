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
      t += playing ? 0.042 : 0.016;
      rippleStrength *= 0.91;

      // 3D perspective halftone dot-matrix blob (main cloud + right accent cluster)
      const cx = w * 0.45;
      const cy = h * 0.48;
      const baseR = Math.min(w, h) * 0.42;
      const pts = [];

      const latSteps = 18;
      const lonSteps = 26;
      for (let i = 1; i < latSteps; i++) {
        const phi = (i / latSteps) * Math.PI;
        const sinP = Math.sin(phi);
        const cosP = Math.cos(phi);
        for (let j = 0; j < lonSteps; j++) {
          const theta = (j / lonSteps) * Math.PI * 2 + t * 0.35;
          const x0 = sinP * Math.cos(theta);
          const y0 = cosP;
          const z0 = sinP * Math.sin(theta);

          // Organic multi-lobe displacement (like Dotify 3D wave)
          const lobe =
            0.22 * Math.sin(x0 * 3.1 + t * 1.4) * Math.cos(y0 * 2.4 - t * 0.9) +
            0.14 * Math.sin(z0 * 3.6 - t * 1.1) +
            (playing ? 0.1 * Math.sin((x0 + y0) * 5 + t * 3.2) : 0);

          const r = baseR * (1 + lobe);
          const x3 = x0 * r * 1.18;
          const y3 = y0 * r * 0.88;
          const z3 = z0 * r;

          const persp = 280 / (280 - z3);
          const sx = cx + x3 * persp;
          const sy = cy + y3 * persp;

          const u = sx / w;
          const v = sy / h;
          const dx = u - rippleX;
          const dy = v - rippleY;
          const rDist = Math.sqrt(dx * dx + dy * dy);
          const shock =
            rippleStrength > 0.02
              ? Math.sin(rDist * 20 - (1.4 - rippleStrength) * 9) * rippleStrength * 0.55
              : 0;

          const depth = (z0 + 1) * 0.5;
          if (depth > 0.12) {
            pts.push({
              x: sx + shock * 5,
              y: sy + shock * 5,
              z: z3,
              r: Math.max(0.9, (1.1 + depth * 2.65) * (1 + shock * 0.4)),
              a: Math.max(0.12, Math.min(0.96, 0.18 + depth * 0.78)),
            });
          }
        }
      }

      // Secondary small halftone cluster on the bottom-right (as in Dotify)
      const scx = w * 0.88;
      const scy = h * 0.78;
      const sr = baseR * 0.32;
      for (let i = 1; i < 8; i++) {
        const phi = (i / 8) * Math.PI;
        for (let j = 0; j < 12; j++) {
          const theta = (j / 12) * Math.PI * 2 - t * 0.45;
          const z0 = Math.sin(phi) * Math.sin(theta);
          if (z0 > -0.2) {
            const x3 = Math.sin(phi) * Math.cos(theta) * sr;
            const y3 = Math.cos(phi) * sr;
            const depth = (z0 + 1) * 0.5;
            pts.push({
              x: scx + x3,
              y: scy + y3,
              z: z0 * sr,
              r: Math.max(0.8, 0.9 + depth * 2.0),
              a: Math.max(0.12, Math.min(0.85, 0.15 + depth * 0.65)),
            });
          }
        }
      }

      pts.sort((a, b) => a.z - b.z);
      for (let k = 0; k < pts.length; k++) {
        const p = pts[k];
        ctx.fillStyle = `rgba(255, 255, 255, ${p.a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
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
      const fp = document.getElementById('full-player');
      audio.addEventListener('play', () => fp?.classList.add('is-playing'));
      audio.addEventListener('pause', () => fp?.classList.remove('is-playing'));
      audio.addEventListener('ended', () => fp?.classList.remove('is-playing'));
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
    document.getElementById('dotify-mini-add')?.addEventListener('click', (e) => {
      e.stopPropagation();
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

    const importPanel = document.getElementById('dotify-lib-import-panel');
    const emptyDuck = document.getElementById('dotify-lib-empty-duck');
    const libGrid = document.getElementById('library-playlists');

    const syncLibraryEmpty = (tabId) => {
      if (!emptyDuck || !libGrid) return;
      const isImport = tabId === 'import';
      if (importPanel) importPanel.hidden = !isImport;
      if (isImport) {
        emptyDuck.hidden = true;
        return;
      }
      const hasItems = libGrid.children.length > 0;
      emptyDuck.hidden = hasItems && tabId !== 'albums';
    };

    document.querySelectorAll('[data-lib-filter]').forEach((b) => {
      b.addEventListener('click', () => {
        haptic('SELECTION');
        document.querySelectorAll('[data-lib-filter]').forEach((x) => x.classList.remove('is-active'));
        b.classList.add('is-active');
        syncLibraryEmpty(b.dataset.libFilter);
      });
    });

    document.querySelectorAll('[data-orbit-import], #dotify-lib-import-start').forEach((el) => {
      el.addEventListener('click', () => {
        haptic('MEDIUM');
        document.getElementById('btn-import-open')?.click();
      });
    });

    const filterBtn = document.getElementById('dotify-lib-filter-btn');
    filterBtn?.addEventListener('click', () => {
      haptic('SELECTION');
      const modes = ['all', 'yandex', 'vk', 'sc'];
      const labels = { all: 'Все', yandex: 'Яндекс', vk: 'VK', sc: 'SC' };
      const cur = filterBtn.dataset.filter || 'all';
      const next = modes[(modes.indexOf(cur) + 1) % modes.length];
      filterBtn.dataset.filter = next;
      filterBtn.textContent = `Фильтр: ${labels[next]}`;
    });

    const sortBtn = document.getElementById('dotify-lib-sort');
    sortBtn?.addEventListener('click', () => {
      haptic('SELECTION');
      const next = sortBtn.dataset.sort === 'recent' ? 'alpha' : 'recent';
      sortBtn.dataset.sort = next;
      sortBtn.textContent = next === 'recent' ? 'Сортировка: Новые' : 'Сортировка: А–Я';
      if (libGrid && libGrid.children.length > 1) {
        const items = Array.from(libGrid.children);
        items.reverse().forEach((el) => libGrid.appendChild(el));
      }
    });

    // Offline Lottie duck.json metadata + animated canvas duck for empty states
    const duckCanvas = document.getElementById('dotify-duck-canvas');
    if (duckCanvas) {
      fetch('assets/dotify/duck.json')
        .then((r) => r.json())
        .catch(() => null)
        .finally(() => {
          const ctx = duckCanvas.getContext('2d');
          if (!ctx) return;
          let dt = 0;
          const drawDuck = () => {
            dt += 0.06;
            const w = duckCanvas.width;
            const h = duckCanvas.height;
            ctx.clearRect(0, 0, w, h);
            const bob = Math.sin(dt) * 4;
            ctx.save();
            ctx.translate(w / 2, h / 2 + bob);
            // Body
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.ellipse(0, 14, 30, 22, 0, 0, Math.PI * 2);
            ctx.fill();
            // Head
            ctx.beginPath();
            ctx.arc(-6, -14, 18, 0, Math.PI * 2);
            ctx.fill();
            // Beak
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.ellipse(-25, -12, 10, 5, 0, 0, Math.PI * 2);
            ctx.fill();
            // Eye
            ctx.fillStyle = '#09090b';
            ctx.beginPath();
            ctx.arc(-11, -18, 3, 0, Math.PI * 2);
            ctx.fill();
            // Wing wave
            ctx.fillStyle = '#eab308';
            ctx.save();
            ctx.translate(6, 12);
            ctx.rotate(Math.sin(dt * 1.5) * 0.25);
            ctx.beginPath();
            ctx.ellipse(0, 0, 14, 9, -0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            ctx.restore();
            requestAnimationFrame(drawDuck);
          };
          requestAnimationFrame(drawDuck);
        });
    }

    bindHaptics();
    startWaveCanvas();
    bindAudioProgressAndNext();
  });
})();
