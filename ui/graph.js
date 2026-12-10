// Grafo de la bóveda (estilo Obsidian) en canvas: simulación de fuerzas, zoom, arrastre y foco por vecindad.
export function mountGraph(canvas, { nodes, edges }, { colores, onOpen, filtro }) {
  const ctx = canvas.getContext('2d');
  const N = nodes.map((n, i) => ({ ...n, x: Math.cos(i * 2.4) * (80 + i * 6), y: Math.sin(i * 2.4) * (80 + i * 6), vx: 0, vy: 0, r: 5 + Math.sqrt(n.grado) * 2.6 }));
  const byId = new Map(N.map((n) => [n.id, n]));
  const E = edges.map((e) => ({ a: byId.get(e.from), b: byId.get(e.to) })).filter((e) => e.a && e.b);
  const vecinos = new Map(N.map((n) => [n.id, new Set()]));
  for (const e of E) {
    vecinos.get(e.a.id).add(e.b.id);
    vecinos.get(e.b.id).add(e.a.id);
  }
  let view = { x: 0, y: 0, k: 1 };
  let hover = null;
  let drag = null;
  let pan = null;
  let alpha = 1;
  let raf = 0;
  let W = 0;
  let H = 0;
  const dpr = () => window.devicePixelRatio || 1;

  function resize() {
    const r = canvas.getBoundingClientRect();
    W = r.width;
    H = r.height;
    canvas.width = W * dpr();
    canvas.height = H * dpr();
    alpha = Math.max(alpha, 0.3);
    loop();
  }

  function step() {
    const visibles = N.filter((n) => !filtro || filtro(n));
    for (let i = 0; i < visibles.length; i++) {
      const a = visibles[i];
      for (let j = i + 1; j < visibles.length; j++) {
        const b = visibles[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d2 = dx * dx + dy * dy || 0.01;
        const f = (Math.min(9000 / d2, 40)) * alpha;
        const d = Math.sqrt(d2);
        dx /= d;
        dy /= d;
        a.vx -= dx * f;
        a.vy -= dy * f;
        b.vx += dx * f;
        b.vy += dy * f;
      }
    }
    for (const e of E) {
      const dx = e.b.x - e.a.x;
      const dy = e.b.y - e.a.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const f = (d - 140) * 0.03 * alpha;
      e.a.vx += (dx / d) * f;
      e.a.vy += (dy / d) * f;
      e.b.vx -= (dx / d) * f;
      e.b.vy -= (dy / d) * f;
    }
    for (const n of N) {
      n.vx -= n.x * 0.0025 * alpha;
      n.vy -= n.y * 0.0025 * alpha;
      if (n !== drag) {
        n.x += n.vx;
        n.y += n.vy;
      }
      n.vx *= 0.6;
      n.vy *= 0.6;
    }
    alpha *= 0.99;
  }

  const toScreen = (n) => [(n.x + view.x) * view.k + W / 2, (n.y + view.y) * view.k + H / 2];
  const toWorld = (sx, sy) => [(sx - W / 2) / view.k - view.x, (sy - H / 2) / view.k - view.y];

  function draw() {
    const css = getComputedStyle(canvas);
    ctx.setTransform(dpr(), 0, 0, dpr(), 0, 0);
    ctx.clearRect(0, 0, W, H);
    const foco = hover ? vecinos.get(hover.id) : null;
    const vis = (n) => !filtro || filtro(n);
    ctx.lineWidth = 1;
    for (const e of E) {
      if (!vis(e.a) || !vis(e.b)) continue;
      const on = hover && (e.a === hover || e.b === hover);
      ctx.strokeStyle = on ? css.getPropertyValue('--g-edge-on') : css.getPropertyValue('--g-edge');
      ctx.globalAlpha = hover && !on ? 0.25 : 1;
      const [x1, y1] = toScreen(e.a);
      const [x2, y2] = toScreen(e.b);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    for (const n of N) {
      if (!vis(n)) continue;
      const [x, y] = toScreen(n);
      const activo = !hover || n === hover || foco?.has(n.id);
      ctx.globalAlpha = activo ? 1 : 0.18;
      ctx.fillStyle = colores[n.tipo] ?? '#888';
      ctx.beginPath();
      ctx.arc(x, y, n.r * Math.min(1.6, Math.max(0.7, view.k)), 0, Math.PI * 2);
      ctx.fill();
      if (n === hover) {
        ctx.strokeStyle = css.getPropertyValue('--text');
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.lineWidth = 1;
      }
      if (activo && (view.k > 0.8 || n === hover || n.grado > 3)) {
        ctx.fillStyle = css.getPropertyValue('--text');
        ctx.font = `${n === hover ? 600 : 500} 12px ${css.fontFamily}`;
        ctx.textAlign = 'center';
        ctx.fillText(n.titulo, x, y + n.r + 14);
      }
    }
    ctx.globalAlpha = 1;
  }

  function loop() {
    cancelAnimationFrame(raf);
    const tick = () => {
      if (alpha > 0.02 || drag) step();
      draw();
      if (alpha > 0.02 || drag) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  function pick(ev) {
    const r = canvas.getBoundingClientRect();
    const [wx, wy] = toWorld(ev.clientX - r.left, ev.clientY - r.top);
    let best = null;
    let bd = Infinity;
    for (const n of N) {
      if (filtro && !filtro(n)) continue;
      const d = Math.hypot(n.x - wx, n.y - wy);
      if (d < n.r + 6 / view.k && d < bd) {
        bd = d;
        best = n;
      }
    }
    return { n: best, wx, wy };
  }

  let moved = false;
  canvas.addEventListener('pointerdown', (ev) => {
    canvas.setPointerCapture(ev.pointerId);
    moved = false;
    const { n } = pick(ev);
    if (n) {
      drag = n;
      alpha = Math.max(alpha, 0.4);
      loop();
    } else pan = { x: ev.clientX, y: ev.clientY, vx: view.x, vy: view.y };
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (drag) {
      const { wx, wy } = pick(ev);
      drag.x = wx;
      drag.y = wy;
      moved = true;
      return;
    }
    if (pan) {
      view.x = pan.vx + (ev.clientX - pan.x) / view.k;
      view.y = pan.vy + (ev.clientY - pan.y) / view.k;
      moved = true;
      draw();
      return;
    }
    const { n } = pick(ev);
    if (n !== hover) {
      hover = n;
      canvas.style.cursor = n ? 'pointer' : 'grab';
      draw();
    }
  });
  canvas.addEventListener('pointerup', () => {
    if (drag && !moved) onOpen?.(drag.id);
    drag = null;
    pan = null;
  });
  canvas.addEventListener('pointerleave', () => {
    hover = null;
    draw();
  });
  canvas.addEventListener(
    'wheel',
    (ev) => {
      ev.preventDefault();
      view.k = Math.min(3, Math.max(0.3, view.k * (ev.deltaY < 0 ? 1.1 : 0.9)));
      draw();
    },
    { passive: false },
  );

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();
  return {
    refresh() {
      alpha = 0.5;
      loop();
    },
    destroy() {
      ro.disconnect();
      cancelAnimationFrame(raf);
    },
  };
}
