'use client';

import { useEffect, useRef } from 'react';

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  drift: number;
  phase: number;
  alpha: number;
}

const MAX_FLAKES = 140;
const FLAKE_SPACING_PX = 9;

interface SnowfallProps {
  className?: string;
}

export function Snowfall({
  className = 'pointer-events-none fixed inset-0 z-[35]',
}: SnowfallProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    let frame = 0;
    let last = 0;

    const spawn = (anywhere: boolean): Flake => ({
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : -10,
      r: 0.8 + Math.random() * 2.2,
      vy: 0.25 + Math.random() * 0.6,
      drift: 0.2 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.35 + Math.random() * 0.5,
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(MAX_FLAKES, Math.floor(width / FLAKE_SPACING_PX));
      flakes = Array.from({ length: count }, () => spawn(true));
    };

    const tick = (now: number) => {
      // Clamp the step so a backgrounded tab does not jump the flakes on return.
      const dt = Math.min(now - last, 50) / 16.67;
      last = now;

      const rgb = document.documentElement.dataset.theme === 'dark' ? '255,255,255' : '110,140,160';

      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        f.y += f.vy * dt;
        f.phase += 0.01 * dt;
        f.x += Math.sin(f.phase) * f.drift * dt;

        if (f.y > height + 5) {
          Object.assign(f, spawn(false));
        }
        if (f.x < -5) f.x = width + 5;
        else if (f.x > width + 5) f.x = -5;

        ctx.beginPath();
        ctx.fillStyle = `rgba(${rgb},${f.alpha})`;
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      frame = requestAnimationFrame(tick);
    };

    resize();
    last = performance.now();
    frame = requestAnimationFrame(tick);
    window.addEventListener('resize', resize);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
    />
  );
}
