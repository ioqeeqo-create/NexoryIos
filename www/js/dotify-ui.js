(() => {
  const K = {
    theme: 'nexory:dotify:theme',
    font: 'nexory:dotify:font',
    scale: 'nexory:dotify:scale',
    blur: 'nexory:dotify:blur',
    alpha: 'nexory:dotify:alpha',
    fpMode: 'nexory:dotify:fpMode',
    fpBg: 'nexory:dotify:fpBg',
    miniStyle: 'nexory:dotify:miniStyle',
    seekStyle: 'nexory:dotify:seekStyle',
    waveChar: 'nexory:dotify:waveChar',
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
    document.body.classList.toggle('theme-light', id === 'light');
    localStorage.setItem(K.theme, id);
    document.querySelectorAll('[data-dotify-theme-pick]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.dotifyThemePick === id);
    });
    if (typeof Theme !== 'undefined' && typeof Theme.apply === 'function') {
      const mapped = id === 'track' ? 'dark' : id;
      try {
        Theme.apply(mapped);
      } catch {
        // Ignore if Theme.apply fails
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

  function applyMiniStyle(style) {
    const mp = document.getElementById('mini-player');
    if (mp) mp.dataset.miniStyle = style;
    localStorage.setItem(K.miniStyle, style);
    document.querySelectorAll('[data-mini-style-pick]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.miniStylePick === style);
    });
  }

  function applySeekStyle(style) {
    document.body.dataset.seekStyle = style;
    localStorage.setItem(K.seekStyle, style);
    document.querySelectorAll('[data-seek-style-pick]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.seekStylePick === style);
    });
    if (typeof Player !== 'undefined' && typeof Player.drawWaveform === 'function') {
      const audio = document.getElementById('audio');
      const d = audio?.duration || 0;
      const ratio = d > 0 ? (audio?.currentTime || 0) / d : 0.35;
      Player.drawWaveform(ratio);
    }
  }

  function applyWaveChar(ch) {
    localStorage.setItem(K.waveChar, ch);
    document.querySelectorAll('[data-wave-char]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.waveChar === ch);
    });
    try {
      if (typeof Store !== 'undefined' && typeof Store.patch === 'function') {
        Store.patch({ waveCharacter: ch });
      }
    } catch {
      // Ignore if Store does not support waveCharacter
    }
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
    let holdFired = false;
    let holdTimer = null;
    const audio = document.getElementById('audio');

    const triggerRipple = (clientX, clientY, strong = false) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        rippleX = (clientX - rect.left) / rect.width;
        rippleY = (clientY - rect.top) / rect.height;
      }
      rippleStrength = strong ? 1.35 : 0.85;
      if (strong && wrap) {
        wrap.classList.add('is-bouncing');
        setTimeout(() => wrap.classList.remove('is-bouncing'), 180);
      }
    };

    const clearHold = () => {
      if (holdTimer) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
    };

    canvas.addEventListener('pointerdown', (e) => {
      moved = false;
      holdFired = false;
      triggerRipple(e.clientX, e.clientY, true);
      haptic('LIGHT');
      clearHold();
      holdTimer = setTimeout(() => {
        holdFired = true;
        haptic('MEDIUM');
        document.getElementById('wave-mood-trigger')?.click();
      }, 420);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (e.buttons > 0) {
        moved = true;
        clearHold();
        triggerRipple(e.clientX, e.clientY, false);
      }
    });

    canvas.addEventListener('pointerup', clearHold);
    canvas.addEventListener('pointercancel', clearHold);

    canvas.addEventListener('click', () => {
      if (!moved && !holdFired) {
        document.getElementById('btn-wave-play')?.click();
      }
    });

    const smooth = (a, b, x) => {
      const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return u * u * (3 - 2 * u);
    };

    let side = 0;
    let step = 0;
    let pts = [];
    let tAcc = 0;
    let lastNow = performance.now();

    const layoutGrid = () => {
      const rect = canvas.getBoundingClientRect();
      side = Math.min(rect.width || 255, rect.height || 255);
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round((rect.width || side) * dpr);
      canvas.height = Math.round((rect.height || side) * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cw = rect.width || side;
      const ch = rect.height || side;
      step = side / 51;
      pts = [];
      for (let j = -25; j <= 25; j++) {
        for (let i = -25; i <= 25; i++) {
          pts.push([i * step + cw / 2, j * step + ch / 2, i / 25, j / 25]);
        }
      }
    };

    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(layoutGrid).observe(canvas);
    }
    layoutGrid();

    function frame(now) {
      const dt = Math.min(0.05, (now - lastNow) * 0.001);
      lastNow = now;
      const playing = audio && !audio.paused;
      tAcc += dt * (playing ? 1.85 : 1.0);
      const t = tAcc;
      rippleStrength *= 0.91;

      const rect = canvas.getBoundingClientRect();
      const cw = rect.width || side;
      const ch = rect.height || side;
      ctx.clearRect(0, 0, cw, ch);

      const balls = [];
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + t * 0.42;
        const orbit =
          0.3 +
          0.12 * Math.sin(t * 0.83 + i * 2.1) +
          0.07 * Math.cos(t * 0.51 - i);
        balls.push([
          orbit * Math.cos(a) + 0.11 * Math.sin(t * 0.66 + i * 1.7),
          orbit * Math.sin(a) + 0.08 * Math.cos(t * 0.73 + i * 2),
          0.255 + 0.045 * Math.sin(t * 0.91 + i * 2.4) + (playing ? 0.025 : 0),
          0.5 + 0.5 * Math.sin(t * 0.7 + i * 2.1),
        ]);
      }

      for (let k = 0; k < pts.length; k++) {
        const [px, py, x, y] = pts[k];
        let field = 0;
        let depth = 0;
        for (let i = 0; i < 3; i++) {
          const [bx, by, r, z] = balls[i];
          const d = ((x - bx) ** 2 + (y - by) ** 2) / (r * r);
          const f = Math.exp(-d * 1.15);
          field += f;
          depth += f * z;
        }
        if (rippleStrength > 0.02) {
          const rx = rippleX * 2 - 1;
          const ry = rippleY * 2 - 1;
          const rd = Math.sqrt((x - rx) ** 2 + (y - ry) ** 2);
          field += Math.exp(-rd * rd * 10) * rippleStrength * 0.28;
        }
        const scale = smooth(0.23, 0.48, field);
        if (scale < 0.015) continue;
        const gray = Math.round(255 - 34 * (depth / field) ** 2);
        ctx.fillStyle = `rgb(${gray},${gray},${gray})`;
        ctx.beginPath();
        ctx.arc(px, py, step * 0.42 * scale, 0, Math.PI * 2);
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
    applyMiniStyle(localStorage.getItem(K.miniStyle) || 'capsule');
    applySeekStyle(localStorage.getItem(K.seekStyle) || 'classic');
    applyWaveChar(localStorage.getItem(K.waveChar) || 'familiar');

    document.getElementById('btn-wave-title')?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      haptic('LIGHT');
      document.getElementById('wave-mood-trigger')?.click();
    });

    document.querySelectorAll('[data-wave-char]').forEach((b) => {
      b.addEventListener('click', () => {
        haptic('SELECTION');
        applyWaveChar(b.dataset.waveChar);
      });
    });

    document.querySelectorAll('[data-mini-style-pick]').forEach((b) => {
      b.addEventListener('click', () => {
        haptic('SELECTION');
        applyMiniStyle(b.dataset.miniStylePick);
      });
    });

    document.querySelectorAll('[data-seek-style-pick]').forEach((b) => {
      b.addEventListener('click', () => {
        haptic('SELECTION');
        applySeekStyle(b.dataset.seekStylePick);
      });
    });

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
      const activeTab =
        tabId ||
        document.querySelector('[data-lib-filter].is-active')?.dataset.libFilter ||
        'all';
      const isImport = activeTab === 'import';
      if (importPanel) importPanel.hidden = !isImport;
      if (isImport) {
        emptyDuck.hidden = true;
        emptyDuck.style.display = 'none';
        return;
      }
      const realCards = Array.from(libGrid.children).filter(
        (el) => !el.classList.contains('empty-hint') && !el.classList.contains('empty-state'),
      );
      const likesNum = parseInt(document.getElementById('likes-count')?.textContent || '0', 10) || 0;
      const hasContent = realCards.length > 0 || (activeTab === 'all' && likesNum > 0);
      emptyDuck.hidden = hasContent;
      emptyDuck.style.display = hasContent ? 'none' : 'flex';
    };

    if (libGrid) {
      const obs = new MutationObserver(() => syncLibraryEmpty());
      obs.observe(libGrid, { childList: true, subtree: true });
      const likesEl = document.getElementById('likes-count');
      if (likesEl) obs.observe(likesEl, { childList: true, characterData: true, subtree: true });
      obs.observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });
      syncLibraryEmpty();
    }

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

    // Live / shimmer waveform animation loop when FullPlayer is open
    const tickWaveform = () => {
      const fp = document.getElementById('full-player');
      const st = document.body.dataset.seekStyle;
      const audio = document.getElementById('audio');
      if (
        fp &&
        !fp.hidden &&
        (st === 'live' || st === 'shimmer') &&
        audio &&
        !audio.paused &&
        typeof Player?.drawWaveform === 'function'
      ) {
        const d = audio.duration || 0;
        Player.drawWaveform(d > 0 ? (audio.currentTime || 0) / d : 0);
      }
      requestAnimationFrame(tickWaveform);
    };
    requestAnimationFrame(tickWaveform);

    bindHaptics();
    startWaveCanvas();
    bindAudioProgressAndNext();
  });
})();
