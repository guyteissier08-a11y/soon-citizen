(() => {
  'use strict';

  const DATA = window.SC_DATA;
  const SFX = window.SFX;

  // ==================== GLOBAL STATE ====================
  const state = {
    screen: 'title',
    selectedShip: DATA.ships[0],
    pledge: 0,
    deaths: 0,
    count30k: 0,
    delays: 0,
    startTime: 0,
    elapsedSec: 0,
    completedActs: new Set(),
    fpsBase: 22,
    fpsTarget: 22,
    fpsOverrideUntil: 0,
    funding: 924618402,
    jpgCount: 14892310,
    roadmapPct: 94,
    chatTimer: null,
    activeLoopCancel: null
  };

  // ==================== DOM HELPERS ====================
  const $ = (id) => document.getElementById(id);
  const appEl = $('app');
  const hudEl = $('hud');
  const chatEl = $('global-chat');
  const chatFeed = $('chat-feed');
  const toastLayer = $('toast-layer');

  function fmtNum(n) {
    return Math.round(n).toLocaleString('fr-FR');
  }

  function showToast(msg, variant = '', duration = 2600) {
    while (toastLayer.children.length >= 2) {
      toastLayer.firstChild.remove();
    }
    const t = document.createElement('div');
    t.className = `toast ${variant}`;
    t.textContent = msg;
    toastLayer.appendChild(t);
    setTimeout(() => {
      t.style.transition = 'opacity 0.28s, transform 0.28s';
      t.style.opacity = '0';
      t.style.transform = 'translateY(-8px)';
      setTimeout(() => t.remove(), 300);
    }, duration);
  }

  function shakeScreen(hard = false) {
    appEl.classList.remove('shake', 'shake-hard');
    void appEl.offsetWidth;
    appEl.classList.add(hard ? 'shake-hard' : 'shake');
    setTimeout(() => appEl.classList.remove('shake', 'shake-hard'), 480);
  }

  function addPledge(amount, reason = '') {
    state.pledge += amount;
    state.funding += amount;
    state.jpgCount += 1;
    $('hud-pledge-val').textContent = fmtNum(state.pledge);
    const pill = $('hud-pledge-pill');
    pill.classList.remove('bump');
    void pill.offsetWidth;
    pill.classList.add('bump');
    SFX.cash();
    if (reason) showToast(`+${fmtNum(amount)}$ — ${reason}`, 'gold', 2400);
    dropFpsBriefly(28, 900); // Buying Idris briefly improves morale/FPS joke
  }

  function dropFpsBriefly(val = 6, ms = 1200) {
    state.fpsTarget = val;
    state.fpsOverrideUntil = performance.now() + ms;
  }

  function pushChat(msgObj) {
    if (!chatFeed) return;
    const item = msgObj || DATA.chatLines[Math.floor(Math.random() * DATA.chatLines.length)];
    const line = document.createElement('div');
    line.className = 'chat-line';
    line.innerHTML = `<span class="nick ${item.type}">${item.nick}:</span> ${item.msg}`;
    chatFeed.appendChild(line);
    while (chatFeed.children.length > 4) {
      chatFeed.removeChild(chatFeed.firstChild);
    }
  }

  function startChatTicker() {
    if (state.chatTimer) clearInterval(state.chatTimer);
    pushChat({ type: 'wk', nick: 'System', msg: 'Connecté à Stanton-EU. Bonne chance o7' });
    state.chatTimer = setInterval(() => {
      if (state.screen !== 'title') pushChat();
    }, 5200);
  }

  function updateHud(actNum) {
    const isPlaying = actNum >= 1 && actNum <= 5;
    hudEl.classList.toggle('hidden', state.screen === 'title');
    chatEl.classList.toggle('hidden', !isPlaying);
    $('hud-act-label').textContent =
      actNum === 0 ? 'HANGAR' :
      actNum === 6 ? 'CONCIERGE' :
      `ACTE ${actNum} / 5`;

    document.querySelectorAll('#hud-dots .hud-dot').forEach((d) => {
      const n = Number(d.dataset.act);
      d.classList.toggle('active', n === actNum);
      d.classList.toggle('done', state.completedActs.has(n));
    });
  }

  function cleanupActiveLoop() {
    if (state.activeLoopCancel) {
      state.activeLoopCancel();
      state.activeLoopCancel = null;
    }
  }

  function flashHint(hintId) {
    const el = $(hintId);
    if (!el) return;
    el.classList.remove('faded');
    setTimeout(() => {
      el.classList.add('faded');
    }, 5500);
  }

  function goToScreen(name) {
    cleanupActiveLoop();
    state.screen = name;
    document.body.dataset.fullAct = (name === 'act1' || name === 'act3' || name === 'act5') ? 'true' : 'false';
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    const target = $(`screen-${name}`);
    if (target) target.classList.add('active');

    // Close popups safely
    $('modal-chapters').classList.add('hidden');
    $('chris-modal').classList.add('hidden');
    $('error30k-modal').classList.add('hidden');

    if (name === 'title') {
      updateHud(0);
      bgStarSpeed = 0.35;
    } else if (name === 'loading') {
      updateHud(0);
      bgStarSpeed = 0.7;
    } else if (name === 'act1') {
      updateHud(1);
      bgStarSpeed = 0.25;
      startAct1();
    } else if (name === 'act2') {
      updateHud(2);
      bgStarSpeed = 0.2;
      startAct2();
    } else if (name === 'act3') {
      updateHud(3);
      bgStarSpeed = 3.2;
      startAct3();
    } else if (name === 'act4') {
      updateHud(4);
      bgStarSpeed = 0.15;
      startAct4();
    } else if (name === 'act5') {
      updateHud(5);
      bgStarSpeed = 1.6;
      startAct5();
    } else if (name === 'finale') {
      updateHud(6);
      bgStarSpeed = 0.5;
      showFinale();
    }
  }

  // ==================== FAKE FPS / RAM TICKER ====================
  setInterval(() => {
    const now = performance.now();
    let fps;
    if (now < state.fpsOverrideUntil) {
      fps = state.fpsTarget + Math.floor(Math.random() * 3 - 1);
    } else {
      const base = state.screen === 'act3' ? 19 : state.screen === 'act5' ? 16 : 21;
      fps = base + Math.floor(Math.random() * 7 - 3);
    }
    fps = Math.max(3, fps);
    $('hud-fps-val').textContent = fps;
    const fpsPill = document.querySelector('.hud-fps');
    fpsPill.classList.toggle('bad', fps <= 10);
    fpsPill.classList.toggle('good', fps >= 26);

    const ram = (46 + Math.random() * 14).toFixed(1);
    $('hud-ram-val').textContent = ram;
  }, 650);

  // ==================== BACKGROUND STARFIELD CANVAS ====================
  const bgCanvas = $('bg-canvas');
  const bgCtx = bgCanvas.getContext('2d');
  let bgStarSpeed = 0.35;
  let bgStars = [];

  function resizeBg() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    bgCanvas.width = window.innerWidth * dpr;
    bgCanvas.height = window.innerHeight * dpr;
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (bgStars.length === 0) {
      for (let i = 0; i < 110; i++) {
        bgStars.push({
          x: Math.random() * window.innerWidth,
          y: Math.random() * window.innerHeight,
          r: Math.random() * 1.6 + 0.3,
          v: Math.random() * 0.9 + 0.35,
          a: Math.random() * 0.65 + 0.25,
          hue: Math.random() > 0.85 ? '#67e8f9' : Math.random() > 0.9 ? '#fcd34d' : '#e2f1ff'
        });
      }
    }
  }
  window.addEventListener('resize', resizeBg);
  resizeBg();

  function renderBg() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    bgCtx.fillStyle = '#040812';
    bgCtx.fillRect(0, 0, w, h);

    // Subtle nebulae
    const g1 = bgCtx.createRadialGradient(w * 0.2, h * 0.22, 10, w * 0.2, h * 0.22, Math.max(w, h) * 0.45);
    g1.addColorStop(0, 'rgba(14, 116, 144, 0.16)');
    g1.addColorStop(1, 'transparent');
    bgCtx.fillStyle = g1;
    bgCtx.fillRect(0, 0, w, h);

    const g2 = bgCtx.createRadialGradient(w * 0.82, h * 0.78, 10, w * 0.82, h * 0.78, Math.max(w, h) * 0.42);
    g2.addColorStop(0, 'rgba(180, 83, 9, 0.12)');
    g2.addColorStop(1, 'transparent');
    bgCtx.fillStyle = g2;
    bgCtx.fillRect(0, 0, w, h);

    bgStars.forEach((s) => {
      s.y += s.v * bgStarSpeed;
      if (s.y > h + 4) {
        s.y = -4;
        s.x = Math.random() * w;
      }
      bgCtx.globalAlpha = s.a;
      bgCtx.fillStyle = s.hue;
      if (bgStarSpeed > 2) {
        bgCtx.fillRect(s.x, s.y, s.r, s.r * 5.5);
      } else {
        bgCtx.beginPath();
        bgCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        bgCtx.fill();
      }
    });
    bgCtx.globalAlpha = 1;
    requestAnimationFrame(renderBg);
  }
  renderBg();

  // Helper: Draw player's chosen ship on any 2D Canvas
  function drawPlayerShip(ctx, x, y, scale = 1, glow = true) {
    const ship = state.selectedShip;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    if (glow) {
      // Thruster flame
      const flameH = 12 + Math.random() * 8;
      const grad = ctx.createLinearGradient(0, 14, 0, 14 + flameH);
      grad.addColorStop(0, '#67e8f9');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-6, 14);
      ctx.lineTo(0, 14 + flameH);
      ctx.lineTo(6, 14);
      ctx.closePath();
      ctx.fill();
    }

    if (ship.id === 'bmm') {
      // Literal floating JPG frame!
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 3]);
      ctx.fillRect(-20, -16, 40, 32);
      ctx.strokeRect(-20, -16, 40, 32);
      ctx.setLineDash([]);
      ctx.fillStyle = '#fcd34d';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BMM.JPG', 0, -2);
      ctx.font = '8px monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('SOON™', 0, 9);
    } else if (ship.id === 'cutlass') {
      // Twin-hull Cutlass silhouette
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(10, -8);
      ctx.lineTo(22, 4);
      ctx.lineTo(22, 16);
      ctx.lineTo(10, 14);
      ctx.lineTo(7, 18);
      ctx.lineTo(-7, 18);
      ctx.lineTo(-10, 14);
      ctx.lineTo(-22, 16);
      ctx.lineTo(-22, 4);
      ctx.lineTo(-10, -8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.ellipse(0, -6, 4.5, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Aurora MR "Space Brick"
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-9, -18, 18, 32);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(-19, -4, 10, 16);
      ctx.fillRect(9, -4, 10, 16);
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.moveTo(-7, -18);
      ctx.lineTo(0, -25);
      ctx.lineTo(7, -18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-7, 12, 14, 4);
    }

    ctx.restore();
  }

  // Helper: fit canvas cleanly to its container with DPR
  function fitCanvas(canvas) {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(280, Math.floor(rect.width));
    const h = Math.max(240, Math.floor(rect.height));
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  // ==================== ACT 0: TITLE SCREEN ====================
  function renderShipPicker() {
    const grid = $('ship-grid');
    grid.innerHTML = '';
    DATA.ships.forEach((ship) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `ship-card ${ship.isJpg ? 'jpg-card' : ''} ${state.selectedShip.id === ship.id ? 'selected' : ''}`;
      card.setAttribute('role', 'radio');
      card.setAttribute('aria-checked', state.selectedShip.id === ship.id);
      card.innerHTML = `
        <span class="ship-badge ${ship.badgeGold ? 'gold' : ''}">${ship.badge}</span>
        <div class="ship-icon">${ship.svg}</div>
        <div class="ship-card-body">
          <div class="ship-name">${ship.name}</div>
          <div class="ship-price">$${ship.price} (fictif)</div>
          <div class="ship-joke">${ship.joke}</div>
        </div>
      `;
      card.addEventListener('click', () => {
        SFX.select();
        state.selectedShip = ship;
        renderShipPicker();
        if (ship.isJpg) {
          showToast('Excellent choix : un beau fichier .JPG en 4K !', 'gold', 2000);
        }
      });
      grid.appendChild(card);
    });
  }
  renderShipPicker();

  // Ticking live funding counter + Roadmap bar reset gag
  setInterval(() => {
    state.funding += Math.floor(Math.random() * 145 + 35);
    if (Math.random() > 0.65) state.jpgCount += 1;
    $('funding-counter').textContent = `$${state.funding.toLocaleString('en-US')}`;
    $('jpg-counter').textContent = fmtNum(state.jpgCount);

    state.roadmapPct += Math.random() * 2.2;
    if (state.roadmapPct >= 99) {
      state.roadmapPct = 12;
      if (state.screen === 'title') {
        const fill = $('roadmap-fill');
        fill.style.background = 'linear-gradient(90deg, #991b1b, #ef4444)';
        setTimeout(() => { fill.style.background = ''; }, 500);
      }
    }
    $('roadmap-pct').textContent = `${Math.floor(state.roadmapPct)}%`;
    $('roadmap-fill').style.width = `${Math.floor(state.roadmapPct)}%`;
  }, 950);

  $('btn-buy-jpg').addEventListener('click', () => {
    addPledge(1900, 'Aegis Idris-P (Livraison: Soon™)');
    shakeScreen(false);
  });

  $('btn-play').addEventListener('click', () => {
    SFX.unlock();
    SFX.select();
    state.startTime = Date.now();
    state.deaths = 0;
    state.count30k = 0;
    state.delays = 0;
    state.completedActs.clear();
    // Base starter pack price added once
    state.pledge = Math.max(state.pledge, state.selectedShip.price);
    $('hud-pledge-val').textContent = fmtNum(state.pledge);
    startChatTicker();
    startLoading(() => goToScreen('act1'));
  });

  // ==================== LOADING SCREEN ====================
  function startLoading(onDone) {
    goToScreen('loading');
    const bar = $('loading-bar');
    const pctEl = $('loading-pct');
    const statusEl = $('loading-status');
    const tipEl = $('loading-tip');
    const skipBtn = $('btn-skip-loading');

    tipEl.textContent = DATA.loadingTips[Math.floor(Math.random() * DATA.loadingTips.length)];
    skipBtn.classList.add('hidden');
    let pct = 0;
    let finished = false;
    let idx = 0;

    const finish = () => {
      if (finished) return;
      finished = true;
      clearInterval(timer);
      onDone();
    };

    const timer = setInterval(() => {
      pct += Math.random() * 14 + 8;
      if (pct >= 30) skipBtn.classList.remove('hidden');
      if (pct >= 100) {
        pct = 100;
        bar.style.width = '100%';
        pctEl.textContent = '100%';
        statusEl.textContent = 'Prêt ! Que la physique soit avec toi…';
        clearInterval(timer);
        setTimeout(finish, 420);
        return;
      }
      bar.style.width = `${Math.floor(pct)}%`;
      pctEl.textContent = `${Math.floor(pct)}%`;
      if (Math.random() > 0.45) {
        statusEl.textContent = DATA.loadingStatuses[idx % DATA.loadingStatuses.length];
        idx++;
      }
    }, 260);

    skipBtn.onclick = () => {
      addPledge(15, 'Café virtuel Priority Queue');
      finish();
    };

    state.activeLoopCancel = () => {
      finished = true;
      clearInterval(timer);
    };
  }

  // ==================== ACT 1: HAB & T-POSE CONCOURSE ====================
  function startAct1() {
    const wakeupModal = $('act1-wakeup');
    wakeupModal.classList.remove('hidden');
    $('act1-dist').textContent = '100m';
    $('act1-hp').style.width = '100%';
    $('act1-hp-txt').textContent = '100%';

    // Pre-size canvas so corridor looks great behind modal
    const canvas = $('canvas-act1');
    let { ctx, w, h } = fitCanvas(canvas);
    ctx.fillStyle = '#071324';
    ctx.fillRect(0, 0, w, h);

    wakeupModal.querySelectorAll('[data-wake]').forEach((btn) => {
      btn.onclick = () => {
        const mode = btn.dataset.wake;
        SFX.click();
        wakeupModal.classList.add('hidden');
        if (mode === 'clip') {
          state.deaths += 1;
          shakeScreen(true);
          SFX.hit();
          dropFpsBriefly(7, 1100);
          showToast('Tu as clippé à travers le mur ! Respawn express.', 'red', 2400);
          pushChat({ type: 'noob', nick: 'HabSensor', msg: 'Un citoyen vient de mourir en sortant de son lit.' });
        } else if (mode === 'o7') {
          SFX.o7();
          showToast('Le plafond apprécie ton respect. o7', 'green', 2000);
        } else {
          showToast('Animation de sortie de lit : 0.8s (record du monde !)', '', 2000);
        }
        runAct1Game();
      };
    });
  }

  function runAct1Game() {
    const canvas = $('canvas-act1');
    let { ctx, w, h } = fitCanvas(canvas);
    const onResize = () => ({ ctx, w, h } = fitCanvas(canvas));
    window.addEventListener('resize', onResize);

    const player = { x: w / 2, y: h - 94, vx: 0, hp: 100, invuln: 0 };
    flashHint('act1-hint');
    const laneCount = 3;
    let dist = 100;
    let scroll = 0;
    let entities = [];
    let particles = [];
    let o7Waves = [];
    let spawnTimer = 0.45;
    let keys = { left: false, right: false };
    let pointerActive = false;
    let o7Cooldown = 0;
    let running = true;
    let lastTs = performance.now();

    const triggerO7 = () => {
      if (o7Cooldown > 0 || !running) return;
      o7Cooldown = 1.6;
      SFX.o7();
      o7Waves.push({ x: player.x, y: player.y, r: 10, maxR: 135 });
      showToast('Salve o7 !', 'gold', 800);
    };

    // Controls
    const onKeyDown = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
      if (e.key === ' ') { e.preventDefault(); triggerO7(); }
    };
    const onKeyUp = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const setPointerX = (clientX) => {
      const rect = canvas.getBoundingClientRect();
      player.x = Math.max(36, Math.min(w - 36, clientX - rect.left));
    };
    const onPointerDown = (e) => { pointerActive = true; setPointerX(e.clientX); };
    const onPointerMove = (e) => { if (pointerActive) setPointerX(e.clientX); };
    const onPointerUp = () => { pointerActive = false; };
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    // Touch buttons
    const bindHold = (id, side) => {
      const el = $(id);
      const down = (e) => { e.preventDefault(); keys[side] = true; el.classList.add('pressed'); };
      const up = () => { keys[side] = false; el.classList.remove('pressed'); };
      el.onpointerdown = down;
      el.onpointerup = up;
      el.onpointerleave = up;
      el.onpointercancel = up;
    };
    bindHold('act1-left', 'left');
    bindHold('act1-right', 'right');
    $('act1-o7').onclick = triggerO7;

    const cleanup = () => {
      running = false;
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
    state.activeLoopCancel = cleanup;

    function spawnEntity() {
      const pad = 54;
      const laneW = (w - pad * 2) / laneCount;
      const lane = Math.floor(Math.random() * laneCount);
      const x = pad + laneW * lane + laneW / 2;
      const roll = Math.random();
      if (roll < 0.44) {
        entities.push({ type: 'tpose', x, y: -42, w: 46, h: 48, label: 'T-POSE', speed: 195 + Math.random() * 45 });
      } else if (roll < 0.72) {
        entities.push({ type: 'ramp', x, y: -42, w: 62, h: 28, label: 'RAMPE', speed: 210 });
      } else if (roll < 0.86) {
        entities.push({ type: 'trolley', x, y: -42, w: 42, h: 36, label: 'CHARIOT', speed: 255 });
      } else {
        entities.push({ type: 'medpen', x, y: -36, w: 32, h: 32, label: 'MEDPEN', speed: 180 });
      }
    }

    function spawnParticles(x, y, color, count = 12) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 50 + Math.random() * 140;
        particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.45, color });
      }
    }

    function loop(ts) {
      if (!running) return;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      const corridorSpeed = 215;
      scroll = (scroll + corridorSpeed * dt) % 60;
      dist = Math.max(0, dist - dt * 4.4);
      $('act1-dist').textContent = `${Math.ceil(dist)}m`;
      if (player.invuln > 0) player.invuln -= dt;
      if (o7Cooldown > 0) o7Cooldown -= dt;

      // Move player
      const moveSp = 310;
      if (keys.left) player.x -= moveSp * dt;
      if (keys.right) player.x += moveSp * dt;
      player.x = Math.max(36, Math.min(w - 36, player.x));

      // Spawn
      spawnTimer -= dt;
      if (spawnTimer <= 0 && dist > 6) {
        spawnEntity();
        spawnTimer = 0.56 + Math.random() * 0.36;
      }

      // o7 waves clear nearby enemies!
      o7Waves.forEach((wave) => {
        wave.r += 380 * dt;
        entities.forEach((en) => {
          if (en.type !== 'medpen' && !en.dead) {
            const d = Math.hypot(en.x - wave.x, en.y - wave.y);
            if (d < wave.r) {
              en.dead = true;
              spawnParticles(en.x, en.y, '#fcd34d', 10);
            }
          }
        });
      });
      o7Waves = o7Waves.filter((wave) => wave.r < wave.maxR);

      // Update entities
      entities.forEach((en) => {
        en.y += en.speed * dt;
        if (en.dead) return;
        const dx = Math.abs(en.x - player.x);
        const dy = Math.abs(en.y - player.y);
        if (dx < en.w * 0.45 + 14 && dy < en.h * 0.45 + 16) {
          en.dead = true;
          if (en.type === 'medpen') {
            SFX.pickup();
            player.hp = Math.min(100, player.hp + 25);
            spawnParticles(en.x, en.y, '#4ade80', 10);
            showToast('+25% MedPen !', 'green', 900);
          } else if (player.invuln <= 0) {
            player.hp -= en.type === 'ramp' ? 35 : 25;
            player.invuln = 0.7;
            SFX.hit();
            shakeScreen(true);
            dropFpsBriefly(8, 700);
            spawnParticles(en.x, en.y, '#ef4444', 14);
            if (player.hp <= 0) {
              state.deaths += 1;
              player.hp = 100;
              showToast(`KILLED BY: ${en.type}_physics_04.obj (Respawn!)`, 'red', 2100);
              pushChat({ type: 'noob', nick: 'MedBed_02', msg: `Encore un mort de ${en.label} dans le couloir !` });
            } else {
              showToast(en.type === 'tpose' ? 'Bousculé par un PNJ en T-Pose !' : en.type === 'ramp' ? 'Aïe ! Physique de rampe !' : 'Percuté par un chariot fou !', 'red', 1000);
            }
          }
          $('act1-hp').style.width = `${Math.max(0, player.hp)}%`;
          $('act1-hp').style.background = player.hp > 50 ? '#4ade80' : player.hp > 25 ? '#f59e0b' : '#ef4444';
          $('act1-hp-txt').textContent = `${Math.max(0, Math.round(player.hp))}%`;
        }
      });
      entities = entities.filter((en) => !en.dead && en.y < h + 60);

      // Particles
      particles.forEach((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
      });
      particles = particles.filter((p) => p.life > 0);

      // ---- DRAW ----
      ctx.fillStyle = '#071426';
      ctx.fillRect(0, 0, w, h);

      // Metallic corridor floor
      ctx.fillStyle = '#0c1f36';
      ctx.fillRect(24, 0, w - 48, h);

      // Scrolling floor strips
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.14)';
      ctx.lineWidth = 2;
      for (let y = -60 + scroll; y < h + 60; y += 60) {
        ctx.beginPath();
        ctx.moveTo(24, y);
        ctx.lineTo(w - 24, y);
        ctx.stroke();
      }

      // Glowing side rails
      ctx.fillStyle = 'rgba(34, 211, 238, 0.35)';
      ctx.fillRect(22, 0, 4, h);
      ctx.fillRect(w - 26, 0, 4, h);

      // Finish elevator glow when close!
      if (dist < 14) {
        const ey = Math.min(82, (14 - dist) * 14);
        ctx.fillStyle = 'rgba(34, 211, 238, 0.25)';
        ctx.fillRect(w / 2 - 68, 0, 136, ey);
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 3;
        ctx.strokeRect(w / 2 - 68, 0, 136, ey);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('ASCENSEUR', w / 2, ey - 10);
      }

      // Draw entities
      entities.forEach((en) => {
        ctx.save();
        ctx.translate(en.x, en.y);
        if (en.type === 'tpose') {
          // Chair underneath
          ctx.fillStyle = '#78350f';
          ctx.fillRect(-13, 4, 26, 16);
          ctx.fillStyle = '#451a03';
          ctx.fillRect(-13, 18, 5, 8);
          ctx.fillRect(8, 18, 5, 8);
          // T-Posing NPC standing ON the chair!
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(-20, -10, 40, 6); // outstretched arms
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(-7, -12, 14, 18); // torso
          ctx.fillStyle = '#fde68a';
          ctx.beginPath();
          ctx.arc(0, -18, 7, 0, Math.PI * 2); // head
          ctx.fill();
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(-6, 5, 5, 9);
          ctx.fillRect(1, 5, 5, 9);
          // Label
          ctx.fillStyle = '#fcd34d';
          ctx.font = 'bold 9px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('T-POSE', 0, -28);
        } else if (en.type === 'ramp') {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2.5;
          ctx.fillRect(-30, -12, 60, 24);
          ctx.strokeRect(-30, -12, 60, 24);
          ctx.fillStyle = '#fca5a5';
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('⚠ RAMPE', 0, 0);
        } else if (en.type === 'trolley') {
          ctx.fillStyle = '#475569';
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2;
          ctx.fillRect(-19, -14, 38, 28);
          ctx.strokeRect(-19, -14, 38, 28);
          ctx.fillStyle = '#fcd34d';
          ctx.font = 'bold 9px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('CHARIOT', 0, 0);
        } else {
          // MedPen
          ctx.fillStyle = '#4ade80';
          ctx.beginPath();
          ctx.arc(0, 0, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#052e16';
          ctx.fillRect(-8, -2.5, 16, 5);
          ctx.fillRect(-2.5, -8, 5, 16);
        }
        ctx.restore();
      });

      // o7 waves
      o7Waves.forEach((wave) => {
        ctx.save();
        ctx.strokeStyle = `rgba(252, 211, 77, ${1 - wave.r / wave.maxR})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(wave.x, wave.y, wave.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = `rgba(252, 211, 77, ${1 - wave.r / wave.maxR})`;
        ctx.font = 'bold 16px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('o7', wave.x, wave.y - wave.r + 22);
        ctx.restore();
      });

      // Particles
      particles.forEach((p) => {
        ctx.globalAlpha = Math.max(0, p.life / 0.45);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
      });
      ctx.globalAlpha = 1;

      // Player avatar (top-down citizen in flightsuit)
      ctx.save();
      ctx.translate(player.x, player.y);
      if (player.invuln > 0 && Math.floor(ts / 80) % 2 === 0) ctx.globalAlpha = 0.4;
      // Glow
      ctx.fillStyle = 'rgba(34, 211, 238, 0.25)';
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      // Shoulders
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.ellipse(0, 2, 16, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Helmet
      ctx.fillStyle = '#e2f1ff';
      ctx.beginPath();
      ctx.arc(0, -2, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(-6, -8, 12, 5);
      ctx.restore();

      if (dist <= 0) {
        cleanup();
        state.completedActs.add(1);
        SFX.elevatorDing();
        showToast('Ascenseur atteint ! (Un miracle !)', 'green', 2000);
        setTimeout(() => goToScreen('act2'), 650);
        return;
      }

      requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
  }

  // ==================== ACT 2: ELEVATOR OF DOOM & RAMP ====================
  function startAct2() {
    const interior = $('elevator-interior');
    const behind = $('elevator-behind');
    const visual = $('behind-visual');
    const caption = $('behind-caption');
    const eleFloor = $('ele-floor');
    const eleAlt = $('ele-alt');
    const eleArrow = $('ele-arrow');
    const heading = $('act2-heading');
    const prompt = $('act2-prompt');
    const choices = $('act2-choices');
    const rampGame = $('ramp-game');
    const mashGame = $('mash-game');

    let roundTimer = null;
    let rafId = null;
    state.activeLoopCancel = () => {
      if (roundTimer) clearInterval(roundTimer);
      if (rafId) cancelAnimationFrame(rafId);
    };

    function resetVisual() {
      interior.className = 'elevator-interior';
      behind.className = 'elevator-behind';
      rampGame.classList.add('hidden');
      mashGame.classList.add('hidden');
      eleAlt.classList.remove('falling');
      choices.innerHTML = '';
    }

    // ROUND 1: Open onto Void
    function round1() {
      resetVisual();
      heading.textContent = 'Destination : Hangar 04';
      eleFloor.textContent = 'ÉT. 02';
      eleAlt.textContent = '128 m';
      eleArrow.textContent = '●';
      behind.classList.add('void');
      visual.textContent = '🌌';
      caption.textContent = 'SOL MANQUANT — VOID_ERROR';
      prompt.textContent = 'L\'ascenseur arrive… et s\'ouvre directement sur le vide spatial.';

      SFX.elevatorDing();
      setTimeout(() => {
        SFX.doorSlide();
        interior.classList.add('open');
      }, 280);

      const opts = [
        { label: 'Reculer lentement (Survivre)', cls: 'btn-primary', fn: () => {
          SFX.select();
          showToast('Sagesse légendaire. Tu fermes la porte !', 'green', 1800);
          interior.classList.remove('open');
          setTimeout(round2, 650);
        }},
        { label: 'Prendre un screenshot pour Reddit', cls: 'btn-gold', fn: () => {
          SFX.cash();
          showToast('« Literally unplayable » — +420 upvotes !', 'gold', 2000);
          interior.classList.remove('open');
          setTimeout(round2, 850);
        }},
        { label: 'Avancer quand même (« ça va charger »)', cls: 'btn-danger', fn: () => {
          state.deaths += 1;
          SFX.hit();
          shakeScreen(true);
          showToast('Tu tombes pendant 4 minutes dans le néant. Respawn !', 'red', 2300);
          interior.classList.remove('open');
          setTimeout(round2, 950);
        }}
      ];
      opts.forEach((o) => {
        const b = document.createElement('button');
        b.className = `btn ${o.cls}`;
        b.textContent = o.label;
        b.onclick = o.fn;
        choices.appendChild(b);
      });
    }

    // ROUND 2: Burrito stuck -> Freefall mash!
    function round2() {
      resetVisual();
      heading.textContent = 'Alerte physique !';
      eleFloor.textContent = 'NULL';
      eleArrow.textContent = '▼';
      eleAlt.classList.add('falling');
      behind.classList.add('burrito');
      visual.textContent = '🌯';
      caption.textContent = 'UN BURRITO BLOQUE LE CAPTEUR';
      prompt.textContent = 'L\'ascenseur traverse la planète ! Spam le bouton pour stabiliser la physique !';
      interior.classList.add('glitch');
      mashGame.classList.remove('hidden');
      SFX.siren();
      dropFpsBriefly(5, 1600);

      let alt = 128;
      let progress = 22;
      const bar = $('mash-bar');
      bar.style.width = `${progress}%`;

      roundTimer = setInterval(() => {
        alt -= Math.floor(Math.random() * 1800 + 900);
        eleAlt.textContent = `${fmtNum(alt)} m`;
        progress = Math.max(0, progress - 2.6);
        bar.style.width = `${progress}%`;
        if (progress <= 0) {
          progress = 18;
          state.deaths += 1;
          shakeScreen(true);
          showToast('Crash au noyau de Stanton ! On relance !', 'red', 1400);
        }
      }, 140);

      const mashBtn = $('btn-mash');
      const doMash = () => {
        SFX.click();
        progress = Math.min(100, progress + 13);
        bar.style.width = `${progress}%`;
        shakeScreen(false);
        if (progress >= 100) {
          clearInterval(roundTimer);
          roundTimer = null;
          SFX.elevatorDing();
          showToast('Burrito désintégré ! Arrivée au Hangar 04.', 'green', 1800);
          setTimeout(round3, 750);
        }
      };
      mashBtn.onclick = doMash;
      const onKey = (e) => {
        if ((e.key === 'f' || e.key === 'F' || e.key === ' ') && state.screen === 'act2' && !mashGame.classList.contains('hidden')) {
          e.preventDefault();
          doMash();
        }
      };
      window.addEventListener('keydown', onKey);
      const prevCancel = state.activeLoopCancel;
      state.activeLoopCancel = () => {
        window.removeEventListener('keydown', onKey);
        if (prevCancel) prevCancel();
      };
    }

    // ROUND 3: Ramp timing mini-game!
    function round3() {
      resetVisual();
      heading.textContent = `Hangar 04 — ${state.selectedShip.name}`;
      eleFloor.textContent = 'H-04';
      eleAlt.textContent = '0 m';
      eleArrow.textContent = '●';
      behind.classList.add('hangar');
      visual.textContent = state.selectedShip.isJpg ? '🖼️' : '🚀';
      caption.textContent = state.selectedShip.isJpg
        ? 'TON BMM.JPG T\'ATTEND (EN CARTON)'
        : 'LA RAMPE TREMBLE DANGEREUSEMENT…';
      prompt.textContent = 'Saute dans le vaisseau quand le curseur est dans la zone VERTE !';
      SFX.doorSlide();
      setTimeout(() => interior.classList.add('open'), 150);
      rampGame.classList.remove('hidden');

      const cursor = $('ramp-cursor');
      let pos = 0;
      let dir = 1;
      let active = true;
      let last = performance.now();

      function tick(ts) {
        if (!active) return;
        const dt = Math.min(0.05, (ts - last) / 1000);
        last = ts;
        pos += dir * 92 * dt;
        if (pos >= 98) { pos = 98; dir = -1; }
        if (pos <= 0) { pos = 0; dir = 1; }
        cursor.style.left = `${pos}%`;
        rafId = requestAnimationFrame(tick);
      }
      rafId = requestAnimationFrame(tick);

      $('btn-ramp-jump').onclick = () => {
        if (!active) return;
        if (pos >= 36 && pos <= 64) {
          active = false;
          state.completedActs.add(2);
          SFX.fanfare();
          showToast('Embarquement réussi ! Zéro jambe cassée ! o7', 'green', 2000);
          setTimeout(() => goToScreen('act3'), 800);
        } else {
          state.deaths += 1;
          SFX.hit();
          shakeScreen(true);
          showToast('KILLED BY: ramp_hinge_left.obj — Réessaie !', 'red', 1700);
          pos = 0;
          dir = 1;
        }
      };
    }

    round1();
  }

  // ==================== ACT 3: QUANTUM CARGO RUN + 30K ====================
  function startAct3() {
    const canvas = $('canvas-act3');
    let { ctx, w, h } = fitCanvas(canvas);
    const onResize = () => ({ ctx, w, h } = fitCanvas(canvas));
    window.addEventListener('resize', onResize);

    const player = { x: w / 2, y: h - 94, hp: 100, invuln: 0 };
    flashHint('act3-hint');
    let progress = 0; // 0 to 98 -> 30K!
    let auec = 0;
    let paused = false;
    let chrisShown = false;
    let triggered30k = false;
    let running = true;
    let objects = [];
    let bullets = [];
    let particles = [];
    let spawnTimer = 0.4;
    let fireTimer = 0.25;
    let keys = { left: false, right: false };
    let pointerActive = false;
    let lastTs = performance.now();

    $('act3-pct').textContent = '0%';
    $('act3-auec').textContent = '0';
    $('act3-hp').textContent = '100%';

    const onKeyDown = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
    };
    const onKeyUp = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const setPX = (clientX) => {
      const rect = canvas.getBoundingClientRect();
      player.x = Math.max(30, Math.min(w - 30, clientX - rect.left));
    };
    const onPD = (e) => { pointerActive = true; setPX(e.clientX); };
    const onPM = (e) => { if (pointerActive) setPX(e.clientX); };
    const onPU = () => { pointerActive = false; };
    canvas.addEventListener('pointerdown', onPD);
    window.addEventListener('pointermove', onPM);
    window.addEventListener('pointerup', onPU);

    const cleanup = () => {
      running = false;
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPD);
      window.removeEventListener('pointermove', onPM);
      window.removeEventListener('pointerup', onPU);
    };
    state.activeLoopCancel = cleanup;

    function spawnObj() {
      const x = 36 + Math.random() * (w - 72);
      const r = Math.random();
      if (r < 0.36) {
        objects.push({ type: 'invisible', x, y: -36, r: 22, sp: 195 + Math.random() * 65, hp: 2 });
      } else if (r < 0.62) {
        objects.push({ type: 'debris', x, y: -34, r: 20, sp: 175 + Math.random() * 50, hp: 1, label: 'BUG' });
      } else if (r < 0.88) {
        objects.push({ type: 'laranite', x, y: -28, r: 17, sp: 165, label: 'SCU' });
      } else {
        objects.push({ type: 'cruz', x, y: -28, r: 16, sp: 155, label: 'CRUZ' });
      }
    }

    function triggerChris() {
      paused = true;
      chrisShown = true;
      const q = DATA.chrisQuotes[Math.floor(Math.random() * DATA.chrisQuotes.length)];
      state.delays += q.delay;
      $('chris-title').textContent = q.title;
      $('chris-quote').textContent = q.quote;
      $('chris-modal').querySelector('.chris-delay').textContent = `+${q.delay} mois de développement ajoutés à la Roadmap`;
      $('chris-modal').classList.remove('hidden');
      dropFpsBriefly(9, 1200);
      SFX.elevatorDing();
      $('btn-chris-ok').onclick = () => {
        SFX.click();
        $('chris-modal').classList.add('hidden');
        paused = false;
        lastTs = performance.now();
        requestAnimationFrame(loop);
      };
    }

    function trigger30k() {
      triggered30k = true;
      running = false;
      state.count30k += 1;
      dropFpsBriefly(3, 2500);
      SFX.error30k();
      shakeScreen(true);
      const displayLost = Math.max(auec, 1200000);
      $('err-lost-auec').textContent = `${fmtNum(displayLost)} aUEC`;
      $('error30k-modal').classList.remove('hidden');
      pushChat({ type: 'ref', nick: 'Server_EU', msg: '30K !! TOUT LE MONDE A PERDU SON CARGO MDR' });
      $('btn-30k-continue').onclick = () => {
        SFX.siren();
        state.completedActs.add(3);
        $('error30k-modal').classList.add('hidden');
        goToScreen('act4');
      };
    }

    function burst(x, y, col, n = 10) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 60 + Math.random() * 140;
        particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.4, col });
      }
    }

    function loop(ts) {
      if (!running) return;
      if (paused) return;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      progress = Math.min(98, progress + dt * 3.8);
      $('act3-pct').textContent = `${Math.floor(progress)}%`;

      if (!chrisShown && progress >= 48) {
        triggerChris();
        return;
      }
      if (!triggered30k && progress >= 98) {
        trigger30k();
        return;
      }

      if (keys.left) player.x -= 330 * dt;
      if (keys.right) player.x += 330 * dt;
      player.x = Math.max(30, Math.min(w - 30, player.x));
      if (player.invuln > 0) player.invuln -= dt;

      // Auto fire subtle lasers
      fireTimer -= dt;
      if (fireTimer <= 0) {
        fireTimer = 0.28;
        bullets.push({ x: player.x, y: player.y - 24 });
        SFX.laser();
      }

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnObj();
        spawnTimer = 0.44 + Math.random() * 0.26;
      }

      bullets.forEach((b) => { b.y -= 520 * dt; });
      bullets = bullets.filter((b) => b.y > -20);

      objects.forEach((o) => {
        o.y += o.sp * dt;
        // Bullet hit
        if (o.type === 'debris' || o.type === 'invisible') {
          bullets.forEach((b) => {
            if (!b.dead && Math.hypot(b.x - o.x, b.y - o.y) < o.r + 8) {
              b.dead = true;
              o.hp -= 1;
              if (o.hp <= 0) {
                o.dead = true;
                auec += 25000;
                burst(o.x, o.y, '#67e8f9', 8);
              }
            }
          });
        }
        // Player hit
        if (!o.dead && Math.hypot(player.x - o.x, player.y - o.y) < o.r + 16) {
          o.dead = true;
          if (o.type === 'laranite') {
            SFX.pickup();
            auec += 180000;
            burst(o.x, o.y, '#fcd34d', 10);
            showToast('+180 000 aUEC de Laranite !', 'gold', 850);
          } else if (o.type === 'cruz') {
            SFX.pickup();
            player.hp = Math.min(100, player.hp + 20);
            burst(o.x, o.y, '#4ade80', 10);
            showToast('Cruz Lux bu ! Bouclier +20%', 'green', 900);
          } else if (player.invuln <= 0) {
            player.hp -= 20;
            player.invuln = 0.6;
            SFX.hit();
            shakeScreen(true);
            burst(o.x, o.y, '#ef4444', 12);
            showToast(o.type === 'invisible' ? 'Astéroïde invisible !' : 'Collision de serveur !', 'red', 900);
            if (player.hp <= 0) {
              state.deaths += 1;
              player.hp = 100;
              showToast('Vaisseau détruit — Assurance LTI activée !', 'gold', 1500);
            }
          }
          $('act3-auec').textContent = fmtNum(auec);
          $('act3-hp').textContent = `${Math.max(0, Math.round(player.hp))}%`;
        }
      });

      bullets = bullets.filter((b) => !b.dead);
      objects = objects.filter((o) => !o.dead && o.y < h + 50);
      particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; });
      particles = particles.filter((p) => p.life > 0);

      // ---- DRAW ----
      ctx.clearRect(0, 0, w, h);

      // Quantum tunnel speed lines
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.16)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const lx = (w / 6) * i + w / 12;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, h);
        ctx.stroke();
      }

      // Bullets
      ctx.fillStyle = '#67e8f9';
      bullets.forEach((b) => {
        ctx.fillRect(b.x - 2, b.y - 10, 4, 14);
      });

      // Objects
      objects.forEach((o) => {
        ctx.save();
        ctx.translate(o.x, o.y);
        if (o.type === 'invisible') {
          const proximity = Math.min(1, Math.max(0.22, (o.y + 40) / (h * 0.7)));
          ctx.strokeStyle = `rgba(248, 113, 113, ${proximity})`;
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, o.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = `rgba(248, 113, 113, ${proximity * 0.25})`;
          ctx.fill();
          ctx.fillStyle = `rgba(254, 202, 202, ${proximity})`;
          ctx.font = 'bold 8px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('INVIS.', 0, 0);
        } else if (o.type === 'debris') {
          ctx.fillStyle = '#334155';
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2;
          ctx.fillRect(-16, -14, 32, 28);
          ctx.strokeRect(-16, -14, 32, 28);
          ctx.fillStyle = '#fca5a5';
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('BUG', 0, 0);
        } else if (o.type === 'laranite') {
          ctx.fillStyle = '#f59e0b';
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2;
          ctx.fillRect(-13, -13, 26, 26);
          ctx.strokeRect(-13, -13, 26, 26);
          ctx.fillStyle = '#1c1002';
          ctx.font = 'bold 8px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('SCU', 0, 0);
        } else {
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.arc(0, 0, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#052e16';
          ctx.font = 'bold 7px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('CRUZ', 0, 0);
        }
        ctx.restore();
      });

      particles.forEach((p) => {
        ctx.globalAlpha = Math.max(0, p.life / 0.4);
        ctx.fillStyle = p.col;
        ctx.fillRect(p.x - 2.5, p.y - 2.5, 5, 5);
      });
      ctx.globalAlpha = 1;

      if (player.invuln <= 0 || Math.floor(ts / 70) % 2 === 0) {
        drawPlayerShip(ctx, player.x, player.y, 1.05, true);
      }

      requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
  }

  // ==================== ACT 4: KLESCHER PRISON MINING ====================
  function startAct4() {
    const rockWrap = $('rock-wrap');
    const rockName = $('rock-name');
    const rockNum = $('rock-num');
    const needle = $('gauge-needle');
    const chargeBar = $('mine-charge-bar');
    const chargeTxt = $('mine-charge-txt');
    const holdBtn = $('btn-mine-hold');
    const bribeBtn = $('btn-bribe-guard');
    const msgEl = $('prison-msg');

    let rockIdx = 0;
    let heat = 8; // 0-100
    let charge = 0; // 0-100
    let holding = false;
    let running = true;
    let overheatTimer = 0;
    let lastTs = performance.now();

    const updateRockUI = () => {
      rockName.textContent = DATA.rocks[rockIdx] || DATA.rocks[0];
      rockNum.textContent = Math.min(3, rockIdx + 1);
      chargeBar.style.width = `${Math.floor(charge)}%`;
      chargeTxt.textContent = `${Math.floor(charge)}%`;
    };
    updateRockUI();

    const startHold = (e) => {
      if (e && e.cancelable) e.preventDefault();
      holding = true;
      SFX.unlock();
    };
    const stopHold = () => { holding = false; };

    holdBtn.onpointerdown = startHold;
    window.addEventListener('pointerup', stopHold);
    window.addEventListener('pointercancel', stopHold);

    const onKD = (e) => {
      if (e.key === ' ') { e.preventDefault(); holding = true; }
    };
    const onKU = (e) => {
      if (e.key === ' ') holding = false;
    };
    window.addEventListener('keydown', onKD);
    window.addEventListener('keyup', onKU);

    bribeBtn.onclick = () => {
      if (!running) return;
      running = false;
      addPledge(250, 'Pot-de-vin au garde de Klescher');
      state.completedActs.add(4);
      showToast('Le garde adore ton JPG. Porte ouverte ! o7', 'gold', 2200);
      setTimeout(() => goToScreen('act5'), 800);
    };

    const cleanup = () => {
      running = false;
      window.removeEventListener('pointerup', stopHold);
      window.removeEventListener('pointercancel', stopHold);
      window.removeEventListener('keydown', onKD);
      window.removeEventListener('keyup', onKU);
    };
    state.activeLoopCancel = cleanup;

    function loop(ts) {
      if (!running) return;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (holding) {
        heat += (46 + rockIdx * 7) * dt;
      } else {
        heat -= 34 * dt;
      }
      heat = Math.max(0, Math.min(100, heat));
      needle.style.left = `calc(${heat}% - 3px)`;

      const inSweet = heat >= 44 && heat <= 72;
      const inDanger = heat >= 80;

      rockWrap.classList.toggle('mining', holding);
      rockWrap.classList.toggle('sweet', inSweet);
      rockWrap.classList.toggle('danger', inDanger);

      if (inSweet) {
        charge += 52 * dt;
        overheatTimer = Math.max(0, overheatTimer - dt);
        msgEl.textContent = 'Parfait ! Reste dans la zone verte !';
      } else if (inDanger) {
        overheatTimer += dt;
        msgEl.textContent = '⚠ SURCHAUFFE ! LÂCHE LE LASER !';
        if (overheatTimer >= 0.85) {
          overheatTimer = 0;
          charge = Math.max(0, charge - 35);
          heat = 10;
          state.deaths += 1;
          SFX.explosion();
          shakeScreen(true);
          showToast('BOOM ! Le caillou t\'a explosé au visage !', 'red', 1700);
        }
      } else {
        overheatTimer = Math.max(0, overheatTimer - dt);
        msgEl.textContent = heat < 44 ? 'Maintiens pour chauffer la roche !' : 'Relâche un peu pour refroidir !';
      }

      if (charge >= 100) {
        SFX.rockCrack();
        shakeScreen(false);
        rockIdx += 1;
        charge = 0;
        heat = 15;
        if (rockIdx >= 3) {
          running = false;
          state.completedActs.add(4);
          showToast('Peine purgée ! Liberté… direction CitizenCon !', 'green', 2200);
          setTimeout(() => goToScreen('act5'), 800);
          return;
        }
        showToast(`Caillou fracturé ! Plus que ${3 - rockIdx} !`, 'green', 1200);
      }

      updateRockUI();
      requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
  }

  // ==================== ACT 5: BOSS — LA ROADMAP DE 2016 ====================
  function startAct5() {
    const canvas = $('canvas-act5');
    let { ctx, w, h } = fitCanvas(canvas);
    const onResize = () => ({ ctx, w, h } = fitCanvas(canvas));
    window.addEventListener('resize', onResize);

    const player = { x: w / 2, y: h - 90, hp: 100, invuln: 0 };
    flashHint('act5-hint');
    const boss = {
      x: w / 2,
      y: 92,
      vx: 95,
      hp: 100,
      phase: 1,
      hitFlash: 0
    };
    let superCharge = 0;
    let superBeamTimer = 0;
    let bullets = [];
    let enemyShots = [];
    let particles = [];
    let fireTimer = 0.18;
    let attackTimer = 0.9;
    let sandwormTimer = 0;
    let keys = { left: false, right: false };
    let pointerActive = false;
    let running = true;
    let lastTs = performance.now();

    const superBtn = $('btn-super-idris');
    const superChargeEl = $('super-charge');
    $('boss-hp-bar').style.width = '100%';
    $('boss-hp-txt').textContent = '100%';
    $('act5-hp').textContent = '100%';
    $('boss-phase-tag').textContent = 'PHASE 1: SCOPE CREEP';
    superBtn.disabled = true;
    superBtn.classList.remove('ready');
    superChargeEl.textContent = '0%';

    const onKD = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
      if (e.key === ' ' && superCharge >= 100) { e.preventDefault(); fireSuper(); }
    };
    const onKU = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
    };
    window.addEventListener('keydown', onKD);
    window.addEventListener('keyup', onKU);

    const setPX = (cx) => {
      const rect = canvas.getBoundingClientRect();
      player.x = Math.max(30, Math.min(w - 30, cx - rect.left));
    };
    const onPD = (e) => { pointerActive = true; setPX(e.clientX); };
    const onPM = (e) => { if (pointerActive) setPX(e.clientX); };
    const onPU = () => { pointerActive = false; };
    canvas.addEventListener('pointerdown', onPD);
    window.addEventListener('pointermove', onPM);
    window.addEventListener('pointerup', onPU);

    function fireSuper() {
      if (superCharge < 100 || !running) return;
      superCharge = 0;
      superBeamTimer = 0.65;
      superBtn.disabled = true;
      superBtn.classList.remove('ready');
      superChargeEl.textContent = '0%';
      addPledge(1900, 'Frappe Orbitale d\'Idris !');
      SFX.superLaser();
      shakeScreen(true);
      dropFpsBriefly(4, 1000);
      boss.hp = Math.max(0, boss.hp - 24);
      boss.hitFlash = 0.5;
      enemyShots = [];
      burst(boss.x, boss.y, '#fcd34d', 26);
    }
    superBtn.onclick = fireSuper;

    const cleanup = () => {
      running = false;
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKD);
      window.removeEventListener('keyup', onKU);
      canvas.removeEventListener('pointerdown', onPD);
      window.removeEventListener('pointermove', onPM);
      window.removeEventListener('pointerup', onPU);
    };
    state.activeLoopCancel = cleanup;

    function burst(x, y, col, n = 10) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 60 + Math.random() * 190;
        particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.45, col });
      }
    }

    const phase1Labels = ['Barista AI', 'Bed Sheet', 'Toilets', 'Coffee'];
    const phase3Labels = ['Soon™', '2028', '2029', 'Delayed'];

    function spawnAttack() {
      if (boss.phase === 1) {
        const lbl = phase1Labels[Math.floor(Math.random() * phase1Labels.length)];
        enemyShots.push({ x: boss.x + (Math.random() * 60 - 30), y: boss.y + 34, vx: (Math.random() - 0.5) * 80, vy: 155, label: lbl, col: '#f59e0b' });
      } else if (boss.phase === 2) {
        for (let i = -1; i <= 1; i++) {
          enemyShots.push({ x: boss.x, y: boss.y + 34, vx: i * 90, vy: 185, label: 'MESH', col: '#a855f7' });
        }
        if (Math.random() > 0.55) sandwormTimer = 1.6;
      } else {
        for (let i = -2; i <= 2; i++) {
          const lbl = phase3Labels[Math.floor(Math.random() * phase3Labels.length)];
          enemyShots.push({ x: boss.x, y: boss.y + 34, vx: i * 68, vy: 205, label: lbl, col: '#ef4444' });
        }
      }
    }

    function loop(ts) {
      if (!running) return;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (keys.left) player.x -= 330 * dt;
      if (keys.right) player.x += 330 * dt;
      player.x = Math.max(30, Math.min(w - 30, player.x));
      if (player.invuln > 0) player.invuln -= dt;
      if (boss.hitFlash > 0) boss.hitFlash -= dt;
      if (superBeamTimer > 0) superBeamTimer -= dt;
      if (sandwormTimer > 0) sandwormTimer -= dt;

      // Update boss phase
      const newPhase = boss.hp > 66 ? 1 : boss.hp > 33 ? 2 : 3;
      if (newPhase !== boss.phase) {
        boss.phase = newPhase;
        shakeScreen(true);
        SFX.siren();
        const name = newPhase === 2 ? 'SERVER MESHING TIER 0' : 'ANSWER THE CALL 2028';
        $('boss-phase-tag').textContent = `PHASE ${newPhase}: ${name}`;
        showToast(`Phase ${newPhase} : ${name} !`, 'gold', 1900);
      }

      // Move boss
      const speedMult = boss.phase === 1 ? 1 : boss.phase === 2 ? 1.45 : 1.85;
      boss.x += boss.vx * speedMult * dt;
      if (boss.x < 78) { boss.x = 78; boss.vx = Math.abs(boss.vx); }
      if (boss.x > w - 78) { boss.x = w - 78; boss.vx = -Math.abs(boss.vx); }

      // Player auto-fire
      fireTimer -= dt;
      if (fireTimer <= 0) {
        fireTimer = 0.16;
        bullets.push({ x: player.x - 9, y: player.y - 22 });
        bullets.push({ x: player.x + 9, y: player.y - 22 });
        SFX.laser();
      }

      attackTimer -= dt;
      if (attackTimer <= 0) {
        spawnAttack();
        attackTimer = boss.phase === 1 ? 0.95 : boss.phase === 2 ? 1.05 : 0.9;
      }

      // Bullets
      bullets.forEach((b) => {
        b.y -= 540 * dt;
        if (Math.abs(b.x - boss.x) < 62 && Math.abs(b.y - boss.y) < 36) {
          b.dead = true;
          boss.hp = Math.max(0, boss.hp - 0.65);
          boss.hitFlash = 0.08;
          superCharge = Math.min(100, superCharge + 2.4);
          superChargeEl.textContent = `${Math.floor(superCharge)}%`;
          if (superCharge >= 100 && superBtn.disabled) {
            superBtn.disabled = false;
            superBtn.classList.add('ready');
            showToast('⚡ SUPER IDRIS PRÊT !', 'gold', 1500);
          }
          burst(b.x, b.y, '#67e8f9', 2);
        }
      });
      bullets = bullets.filter((b) => !b.dead && b.y > -20);

      // Enemy shots
      enemyShots.forEach((s) => {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (Math.hypot(s.x - player.x, s.y - player.y) < 24 && player.invuln <= 0) {
          s.dead = true;
          player.hp -= 16;
          player.invuln = 0.55;
          SFX.hit();
          shakeScreen(true);
          burst(player.x, player.y, '#ef4444', 10);
          if (player.hp <= 0) {
            state.deaths += 1;
            player.hp = 100;
            showToast('Respawn au MedBed de la CitizenCon !', 'gold', 1400);
          }
          $('act5-hp').textContent = `${Math.max(0, Math.round(player.hp))}%`;
        }
      });
      enemyShots = enemyShots.filter((s) => !s.dead && s.y < h + 40 && s.x > -40 && s.x < w + 40);

      particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; });
      particles = particles.filter((p) => p.life > 0);

      // Update boss bar
      $('boss-hp-bar').style.width = `${Math.max(0, boss.hp)}%`;
      $('boss-hp-txt').textContent = `${Math.ceil(boss.hp)}%`;

      // ---- DRAW ----
      ctx.clearRect(0, 0, w, h);

      // Sandworm cameo from CitizenCon 2016!
      if (sandwormTimer > 0) {
        ctx.save();
        ctx.fillStyle = 'rgba(245, 158, 11, 0.2)';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.fillRect(w - 132, h * 0.42, 122, 48);
        ctx.strokeRect(w - 132, h * 0.42, 122, 48);
        ctx.fillStyle = '#fcd34d';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('🐛 SANDWORM 2016', w - 71, h * 0.42 + 20);
        ctx.font = '9px monospace';
        ctx.fillText('(Juste un caméo)', w - 71, h * 0.42 + 35);
        ctx.restore();
      }

      // Super Idris golden beam
      if (superBeamTimer > 0) {
        ctx.save();
        const beamW = 48 * (superBeamTimer / 0.65) + 18;
        ctx.fillStyle = 'rgba(252, 211, 77, 0.45)';
        ctx.fillRect(boss.x - beamW, boss.y, beamW * 2, h);
        ctx.fillStyle = '#fffbeb';
        ctx.fillRect(boss.x - beamW * 0.35, boss.y, beamW * 0.7, h);
        ctx.restore();
      }

      // Boss shadow clones during Server Meshing phase
      if (boss.phase === 2) {
        [-75, 75].forEach((off) => {
          ctx.save();
          ctx.globalAlpha = 0.28;
          ctx.fillStyle = '#a855f7';
          ctx.fillRect(boss.x + off - 48, boss.y - 26, 96, 52);
          ctx.restore();
        });
      }

      // Draw Boss Core (giant holographic Roadmap card!)
      ctx.save();
      ctx.translate(boss.x, boss.y);
      ctx.fillStyle = boss.hitFlash > 0 ? '#7f1d1d' : '#0f172a';
      ctx.strokeStyle = boss.phase === 3 ? '#ef4444' : boss.phase === 2 ? '#a855f7' : '#f59e0b';
      ctx.lineWidth = 3;
      ctx.fillRect(-62, -32, 124, 64);
      ctx.strokeRect(-62, -32, 124, 64);
      // Mini progress bar inside boss
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-48, 8, 96, 10);
      ctx.fillStyle = boss.phase === 3 ? '#ef4444' : '#f59e0b';
      ctx.fillRect(-48, 8, 96 * (boss.hp / 100), 10);
      ctx.fillStyle = '#fcd34d';
      ctx.font = 'bold 11px Orbitron, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ROADMAP 2016', 0, -10);
      ctx.fillStyle = '#e2f1ff';
      ctx.font = '9px monospace';
      ctx.fillText('SOON™ • +2 ANS', 0, 2);
      ctx.restore();

      // Player bullets
      ctx.fillStyle = '#67e8f9';
      bullets.forEach((b) => ctx.fillRect(b.x - 2, b.y - 8, 4, 12));

      // Enemy shots
      enemyShots.forEach((s) => {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.strokeStyle = s.col;
        ctx.lineWidth = 2;
        ctx.fillRect(-26, -12, 52, 24);
        ctx.strokeRect(-26, -12, 52, 24);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 8.5px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(s.label, 0, 0);
        ctx.restore();
      });

      particles.forEach((p) => {
        ctx.globalAlpha = Math.max(0, p.life / 0.45);
        ctx.fillStyle = p.col;
        ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
      });
      ctx.globalAlpha = 1;

      if (player.invuln <= 0 || Math.floor(ts / 70) % 2 === 0) {
        drawPlayerShip(ctx, player.x, player.y, 1.05, true);
      }

      if (boss.hp <= 0) {
        cleanup();
        state.completedActs.add(5);
        SFX.explosion();
        SFX.fanfare();
        shakeScreen(true);
        state.elapsedSec = Math.max(10, Math.floor((Date.now() - (state.startTime || Date.now() - 180000)) / 1000));
        setTimeout(() => goToScreen('finale'), 550);
        return;
      }

      requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
  }

  // ==================== FINALE: CONCIERGE RECEIPT ====================
  function showFinale() {
    const mins = Math.floor(state.elapsedSec / 60);
    const secs = state.elapsedSec % 60;
    $('stat-time').textContent = `${mins}m ${String(secs).padStart(2, '0')}s`;
    $('stat-deaths').textContent = state.deaths;
    $('stat-30k').textContent = state.count30k;
    $('stat-ship').textContent = state.selectedShip.name;
    $('stat-delays').textContent = `+${state.delays || 6} mois`;
    $('stat-pledge').textContent = `$${fmtNum(state.pledge)}`;

    const rank = DATA.ranks.find((r) => state.pledge >= r.minPledge) || DATA.ranks[DATA.ranks.length - 1];
    $('finale-rank').textContent = rank.title;
    $('finale-rank-quote').textContent = rank.quote;

    // Confetti burst!
    const layer = $('confetti-layer');
    layer.innerHTML = '';
    const colors = ['#22d3ee', '#fcd34d', '#4ade80', '#f472b6', '#ffffff'];
    for (let i = 0; i < 42; i++) {
      const piece = document.createElement('div');
      piece.className = 'confetti-piece';
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.animationDuration = `${1.8 + Math.random() * 1.9}s`;
      piece.style.animationDelay = `${Math.random() * 0.6}s`;
      layer.appendChild(piece);
    }
  }

  function generatePromise() {
    const a = DATA.roadmapPartsA[Math.floor(Math.random() * DATA.roadmapPartsA.length)];
    const b = DATA.roadmapPartsB[Math.floor(Math.random() * DATA.roadmapPartsB.length)];
    const c = DATA.roadmapPartsC[Math.floor(Math.random() * DATA.roadmapPartsC.length)];
    return `${a} ${b} — ${c}`;
  }

  $('btn-gen-promise').addEventListener('click', () => {
    SFX.select();
    $('gen-output').textContent = generatePromise();
  });

  $('btn-share').addEventListener('click', async () => {
    const text =
      `🚀 J'ai fini SOON™ CITIZEN (parodie Star Citizen) !\n` +
      `Rang : ${$('finale-rank').textContent}\n` +
      `Vaisseau : ${state.selectedShip.name}\n` +
      `Pledge fictif : $${fmtNum(state.pledge)} | Morts : ${state.deaths} | 30K : ${state.count30k}\n` +
      `o7 — Sortie prévue : Two More Years™ !`;
    try {
      await navigator.clipboard.writeText(text);
      SFX.cash();
      showToast('Score copié dans le presse-papiers ! o7', 'green', 2200);
    } catch {
      showToast('Copie impossible ici, fais une capture d\'écran ! o7', 'gold', 2200);
    }
  });

  $('btn-replay').addEventListener('click', () => {
    SFX.select();
    state.pledge = 0;
    $('hud-pledge-val').textContent = '0';
    goToScreen('title');
  });

  // ==================== GLOBAL CONTROLS ====================
  $('btn-sound').addEventListener('click', () => {
    const muted = SFX.toggleMute();
    $('btn-sound').textContent = muted ? '🔇' : '🔊';
  });

  $('btn-chat-toggle').addEventListener('click', () => {
    chatEl.classList.toggle('collapsed');
    $('btn-chat-toggle').textContent = chatEl.classList.contains('collapsed') ? '+' : '–';
  });

  const openChapters = () => {
    SFX.click();
    $('modal-chapters').classList.remove('hidden');
  };
  $('btn-chapters').addEventListener('click', openChapters);
  $('btn-open-chapters-title').addEventListener('click', openChapters);
  $('btn-finale-chapters').addEventListener('click', openChapters);
  $('btn-close-chapters').addEventListener('click', () => {
    SFX.click();
    $('modal-chapters').classList.add('hidden');
  });
  $('modal-chapters').addEventListener('click', (e) => {
    if (e.target.id === 'modal-chapters') $('modal-chapters').classList.add('hidden');
  });

  document.querySelectorAll('.chapter-item').forEach((item) => {
    item.addEventListener('click', () => {
      SFX.select();
      const target = item.dataset.jump;
      if (target === 'title') {
        goToScreen('title');
      } else {
        if (!state.startTime) state.startTime = Date.now();
        startChatTicker();
        goToScreen(`act${target}`);
      }
    });
  });

  // Initialize HUD on Title
  updateHud(0);
})();
