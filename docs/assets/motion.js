// Behind the page: clicks landing here and there, each a left click that comes out as a middle one.
(() => {
  const canvas = document.getElementById('motion');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0, h = 0, clicks = [], running = false, nextClick = 0;

  const rand = (a, b) => a + Math.random() * (b - a);
  const GRID = 28;

  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // On the grid, so that the dot under a click lights up with it.
  function click(now) {
    clicks.push({ x: Math.round(rand(0, w) / GRID) * GRID, y: Math.round(rand(0, h) / GRID) * GRID, at: now });
  }

  // 0 → 1 over [from, to] of a click's time, eased out.
  const phase = (t, from, to) => {
    const p = Math.min(1, Math.max(0, (t - from) / (to - from)));
    return 1 - (1 - p) ** 3;
  };

  function draw(now) {
    ctx.clearRect(0, 0, w, h);
    clicks = clicks.filter(c => now - c.at < 2200);

    // The grid, a little stronger around each click.
    for (let y = GRID / 2; y < h; y += GRID) {
      for (let x = GRID / 2; x < w; x += GRID) {
        let glow = 0;
        for (const c of clicks) {
          const d = Math.hypot(x - c.x, y - c.y);
          const t = now - c.at;
          glow = Math.max(glow, Math.max(0, 1 - d / 120) * Math.max(0, 1 - t / 1800));
        }
        ctx.fillStyle = glow > 0 ? `rgba(232, 87, 47, ${0.14 + 0.6 * glow})` : 'rgba(43, 52, 70, 0.13)';
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
    }

    for (const c of clicks) {
      const t = now - c.at;
      // The left click: a small grey ring, quickly gone.
      const l = phase(t, 0, 600);
      if (t < 600) {
        ctx.beginPath();
        ctx.arc(c.x, c.y, 4 + 14 * l, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(43, 52, 70, ${0.5 * (1 - l)})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      // Then the middle click it turns into: orange, wider, slower.
      if (t > 250) {
        for (const lag of [0, 260]) {
          const m = phase(t, 250 + lag, 1900 + lag);
          if (m <= 0 || m >= 1) continue;
          ctx.beginPath();
          ctx.arc(c.x, c.y, 6 + 96 * m, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(232, 87, 47, ${0.65 * (1 - m)})`;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        const dot = 1 - phase(t, 250, 1200);
        if (dot > 0) {
          ctx.beginPath();
          ctx.arc(c.x, c.y, 3.5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(232, 87, 47, ${0.85 * dot})`;
          ctx.fill();
        }
      }
    }
  }

  function frame(now) {
    if (!running) return;
    if (now > nextClick) { click(now); nextClick = now + rand(500, 1100); }
    draw(now);
    requestAnimationFrame(frame);
  }

  function update() {
    const go = !still && !document.hidden;
    if (go && !running) { running = true; requestAnimationFrame(frame); }
    if (!go) running = false;
  }

  size();
  draw(performance.now());
  addEventListener('resize', () => { size(); if (!running) draw(performance.now()); });
  document.addEventListener('visibilitychange', update);
  update();
})();
