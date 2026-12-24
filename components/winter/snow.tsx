'use client';

import { useEffect, useRef } from 'react';
import type { SnowLevel } from '@/lib/settings';

/** Screen area per flake in px². A larger number means a quieter sky. */
const AREA_PER_FLAKE: Record<SnowLevel, number> = { light: 26000, soft: 14000, heavy: 7000 };
const MAX_FLAKES = 180;
const DRIFT_COLUMNS = 72;
const DRIFT_LIMIT = 20;
const POINTER_RADIUS = 110;
const SPRITE = 48;

interface Flake {
  x: number;
  y: number;
  /** 0 is far away, 1 is close: close flakes are larger, softer and faster. */
  depth: number;
  size: number;
  phase: number;
  spin: number;
  crystal: boolean;
}

/** Flakes are drawn once into small pictures; a frame only copies them. */
function makeSprites(rgb: string): { soft: HTMLCanvasElement; crystal: HTMLCanvasElement } {
  const sprite = (draw: (ctx: CanvasRenderingContext2D) => void) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SPRITE;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.translate(SPRITE / 2, SPRITE / 2);
      draw(ctx);
    }
    return canvas;
  };
  return {
    soft: sprite((ctx) => {
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, SPRITE / 2);
      glow.addColorStop(0, `rgba(${rgb},1)`);
      glow.addColorStop(0.45, `rgba(${rgb},.75)`);
      glow.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(-SPRITE / 2, -SPRITE / 2, SPRITE, SPRITE);
    }),
    crystal: sprite((ctx) => {
      ctx.strokeStyle = `rgba(${rgb},.95)`;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      for (let arm = 0; arm < 6; arm += 1) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -20);
        ctx.moveTo(-5.5, -17);
        ctx.lineTo(0, -11.5);
        ctx.lineTo(5.5, -17);
        ctx.stroke();
      }
    }),
  };
}

/**
 * Soft snowfall over the page. The flakes give way to the pointer, lag behind while the
 * page scrolls and slowly settle into a drift at the bottom that the pointer can sweep.
 */
export function Snow({ level }: { level: SnowLevel }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let ground = 0;
    let flakes: Flake[] = [];
    let theme = '';
    let sprites = makeSprites('255,255,255');
    let driftColor = '';
    let frame = 0;
    let last = performance.now();
    let scrollY = window.scrollY;
    let scrolled = 0;
    const drift = new Float32Array(DRIFT_COLUMNS + 1);
    const pointer = { x: -1e4, y: -1e4 };

    const spawn = (y: number): Flake => {
      const depth = Math.random() ** 1.6;
      const crystal = depth > 0.45 && Math.random() < 0.22;
      return {
        x: Math.random() * width,
        y,
        depth,
        size: crystal ? 9 + depth * 7 : 3 + depth * 8,
        phase: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.6,
        crystal,
      };
    };

    const resize = () => {
      // Snow is blurry anyway: more than 1.5 pixels per point only costs memory
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      // On phones the drift lies on top of the bottom navigation
      ground = height - (window.matchMedia('(max-width: 767.98px)').matches ? 68 : 0);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      const count = Math.min(MAX_FLAKES, Math.round((width * height) / AREA_PER_FLAKE[level]));
      flakes = Array.from({ length: count }, () => spawn(Math.random() * height));
    };

    const applyTheme = () => {
      theme = document.documentElement.dataset.theme ?? 'light';
      const dark = theme === 'dark';
      sprites = makeSprites(dark ? '255,255,255' : '132,163,196');
      driftColor = dark ? 'rgba(226,236,246,.8)' : 'rgba(255,255,255,.95)';
    };

    const settle = (x: number, amount: number) => {
      const column = Math.min(DRIFT_COLUMNS - 1, Math.max(1, Math.round((x / width) * DRIFT_COLUMNS)));
      for (const [offset, share] of [[-1, 0.5], [0, 1], [1, 0.5]] as const) {
        drift[column + offset] = Math.min(DRIFT_LIMIT, drift[column + offset] + amount * share);
      }
    };

    const drawDrift = () => {
      const step = width / DRIFT_COLUMNS;
      ctx.beginPath();
      ctx.moveTo(0, ground);
      for (let i = 0; i < DRIFT_COLUMNS; i += 1) {
        const [y, next] = [ground - drift[i], ground - drift[i + 1]];
        ctx.quadraticCurveTo(i * step, y, (i + 0.5) * step, (y + next) / 2);
      }
      ctx.lineTo(width, ground - drift[DRIFT_COLUMNS]);
      ctx.lineTo(width, ground);
      ctx.fillStyle = driftColor;
      ctx.fill();
      ctx.strokeStyle = 'rgba(132,163,196,.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(now - last, 50) / 1000;
      last = now;
      if (document.documentElement.dataset.theme !== theme) applyTheme();

      // Two slow waves make the wind change without ever repeating noticeably
      const wind = Math.sin(now / 9000) * 14 + Math.sin(now / 23000) * 10;

      ctx.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        const { depth } = flake;
        flake.phase += dt * (0.6 + depth * 0.5);
        flake.x += (wind * (0.4 + depth) + Math.sin(flake.phase) * 12) * dt;
        flake.y += (16 + depth * 34) * dt - scrolled * (0.05 + depth * 0.2);

        const [dx, dy] = [flake.x - pointer.x, flake.y - pointer.y];
        const distance = Math.hypot(dx, dy);
        if (distance < POINTER_RADIUS && distance > 1) {
          const push = ((1 - distance / POINTER_RADIUS) * 90 * dt) / distance;
          flake.x += dx * push;
          flake.y += dy * push;
        }

        if (flake.y > ground - 2) {
          settle(flake.x, 0.35 + depth * 0.5);
          Object.assign(flake, spawn(-12));
        } else if (flake.y < -40) {
          flake.y = ground - 20; // scrolled out at the top
        }
        if (flake.x < -20) flake.x = width + 15;
        else if (flake.x > width + 20) flake.x = -15;

        ctx.globalAlpha = 0.85 - depth * 0.35;
        if (flake.crystal) {
          ctx.save();
          ctx.translate(flake.x, flake.y);
          ctx.rotate(flake.phase * flake.spin);
          ctx.drawImage(sprites.crystal, -flake.size / 2, -flake.size / 2, flake.size, flake.size);
          ctx.restore();
        } else {
          ctx.drawImage(sprites.soft, flake.x - flake.size / 2, flake.y - flake.size / 2, flake.size, flake.size);
        }
      }
      scrolled = 0;
      ctx.globalAlpha = 1;
      drawDrift();
    };

    const onPointerMove = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      if (ground - event.clientY > 34 || event.clientY > ground) return;
      // Sweep the drift: the snow under the pointer flies up again
      const column = Math.round((event.clientX / width) * DRIFT_COLUMNS);
      for (let i = Math.max(0, column - 2); i <= Math.min(DRIFT_COLUMNS, column + 2); i += 1) {
        if (drift[i] < 3) continue;
        drift[i] *= 0.55;
        const flake = flakes[Math.floor(Math.random() * flakes.length)];
        if (!flake) continue;
        flake.x = (i / DRIFT_COLUMNS) * width;
        flake.y = ground - 30 - Math.random() * 30;
      }
    };
    // Reading the scroll position in every frame would force a layout, so it is read here
    const onScroll = () => {
      scrolled += window.scrollY - scrollY;
      scrollY = window.scrollY;
    };
    const onPointerLeave = () => {
      pointer.x = pointer.y = -1e4;
    };

    applyTheme();
    resize();
    frame = requestAnimationFrame(tick); // the browser stops it in a hidden tab
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [level]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="no-print pointer-events-none fixed inset-0 z-[35] size-full"
    />
  );
}
