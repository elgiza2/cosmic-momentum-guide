/** Original torn-paper sky hero: a printed sky sheet torn open to reveal the
 *  Ceyo fur character; pointer movement rips small ragged holes that heal.
 *  Canvas 2D, DPR-capped, pauses off-screen, static under reduced motion. */
import { useEffect, useRef } from "react";

type Tear = { x: number; y: number; r: number; born: number; life: number };

/** Deterministic ragged outline points around a centre. */
function ragged(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number, squash = 1) {
  const steps = 26;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const n =
      Math.sin(a * 3 + seed) * 0.16 +
      Math.sin(a * 7 + seed * 1.7) * 0.09 +
      Math.sin(a * 13 + seed * 2.3) * 0.045;
    const rr = r * (1 + n);
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr * squash;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export default function TornSky() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const img = new Image();
    img.src = "/brand/sky-hero.webp";
    let W = 0, H = 0, raf = 0, visible = true, destroyed = false;
    let tears: Tear[] = [];
    let lastX = -999, lastY = -999;
    const start = performance.now();

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = Math.max(1, Math.round(rect.width));
      H = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(performance.now());
    };

    const draw = (now: number) => {
      if (!W || !img.complete || !img.naturalWidth) return;
      // Cover-fit the sky photo.
      const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight) * 1.04;
      const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);

      const holes: Array<{ x: number; y: number; r: number; seed: number; squash: number }> = [];
      // Base tear opens shortly after load (instant under reduced motion).
      const t = reduced ? 1 : Math.min(1, Math.max(0, (now - start - 300) / 1300));
      const open = 1 - Math.pow(1 - t, 3);
      const baseR = Math.min(W, H) * 0.34 * open;
      if (baseR > 2) holes.push({ x: W * 0.5, y: H * 0.52, r: baseR, seed: 4.2, squash: 0.88 });

      tears = tears.filter((tear) => now - tear.born < tear.life);
      for (const tear of tears) {
        const age = (now - tear.born) / tear.life;
        const grow = Math.min(1, age / 0.07);
        const heal = age < 0.55 ? 1 : 1 - (age - 0.55) / 0.45;
        const r = tear.r * grow * Math.max(0, heal);
        if (r > 1) holes.push({ x: tear.x, y: tear.y, r, seed: tear.born * 0.001, squash: 0.92 });
      }

      for (const hole of holes) {
        // Punch the hole, then stroke a pale paper core along the ragged edge.
        ctx.globalCompositeOperation = "destination-out";
        ragged(ctx, hole.x, hole.y, hole.r, hole.seed, hole.squash);
        ctx.fill();
        ctx.globalCompositeOperation = "source-over";
        ragged(ctx, hole.x, hole.y, hole.r + 1.5, hole.seed, hole.squash);
        ctx.strokeStyle = "rgba(252,250,243,0.95)";
        ctx.lineWidth = 3;
        ctx.shadowColor = "rgba(20,40,80,0.35)";
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 2;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
      }
    };

    const loop = (now: number) => {
      if (destroyed) return;
      draw(now);
      const opening = !reduced && now - start < 1900;
      if (visible && (opening || tears.length > 0)) raf = requestAnimationFrame(loop);
      else raf = 0;
    };
    const kick = () => { if (!raf && visible && !destroyed) raf = requestAnimationFrame(loop); };

    const onMove = (e: PointerEvent) => {
      if (reduced) return;
      const rect = wrap.getBoundingClientRect();
      const x = e.clientX - rect.left, y = e.clientY - rect.top;
      if (Math.hypot(x - lastX, y - lastY) < 42) return;
      lastX = x; lastY = y;
      tears.push({ x, y, r: 26 + Math.random() * 20, born: performance.now(), life: 2800 });
      if (tears.length > 22) tears = tears.slice(-22);
      wrap.classList.add("cp-sky-touched");
      kick();
    };
    const onDown = (e: PointerEvent) => {
      if (reduced) return;
      const rect = wrap.getBoundingClientRect();
      tears.push({ x: e.clientX - rect.left, y: e.clientY - rect.top, r: 74, born: performance.now(), life: 4200 });
      kick();
    };

    img.onload = () => { resize(); kick(); };
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) { draw(performance.now()); kick(); } });
    io.observe(wrap);
    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerdown", onDown);
    resize();
    return () => {
      destroyed = true;
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return (
    <div className="cp-sky" ref={wrapRef} aria-hidden="true">
      <div className="cp-sky-under">
        <img className="cp-sky-fur" src="/brand/ceyo-ghost-light-512.png" alt="" width={512} height={512} />
      </div>
      <canvas ref={canvasRef} className="cp-sky-canvas" />
      <p className="cp-sky-hint">Move across the sky</p>
    </div>
  );
}
