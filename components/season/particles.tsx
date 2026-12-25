'use client';

import { useEffect, useRef } from 'react';
import { particleKind, SPRITE, type ParticleKind } from '@/components/season/particle-kinds';
import type { Season } from '@/lib/season';
import type { ParticleAmount } from '@/lib/settings';

const DENSITY: Record<ParticleAmount, number> = { light: 0.5, soft: 1, heavy: 2 };
const MAX_PARTICLES = 180;
const DRIFT_COLUMNS = 72;
const DRIFT_LIMIT = 20;
const POINTER_RADIUS = 110;

interface Particle {
  x: number;
  y: number;
  /** 0 is far away, 1 is close: close ones are larger and faster. */
  depth: number;
  size: number;
  phase: number;
  spin: number;
  /** Index of the picture. */
  look: number;
}

/** Every picture is drawn once; a frame only copies them. */
function makeSprites(kind: ParticleKind): HTMLCanvasElement[] {
  return kind.sprites.map(({ draw }) => {
    const canvas = document.createElement('canvas');
    // Twice as large as the drawing, so leaves stay sharp on dense screens
    canvas.width = canvas.height = SPRITE * 2;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(2, 2);
      ctx.translate(SPRITE / 2, SPRITE / 2);
      draw(ctx);
    }
    return canvas;
  });
}

/**
 * Snow, petals, dandelion seeds or leaves over the page. They give way to the pointer and
 * lag behind while the page scrolls. Snow also settles into a drift that can be swept.
 */
export function Particles({ season, amount }: { season: Season; amount: ParticleAmount }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let ground = 0;
    let particles: Particle[] = [];
    let theme = document.documentElement.dataset.theme;
    let kind = particleKind(season, theme === 'dark');
    let sprites = makeSprites(kind);
    let driftColor = '';
    let frame = 0;
    let last = performance.now();
    let scrollY = window.scrollY;
    let scrolled = 0;
    const drift = new Float32Array(DRIFT_COLUMNS + 1);
    const pointer = { x: -1e4, y: -1e4 };

    const spawn = (y: number): Particle => {
      const depth = Math.random() ** 1.6;
      let pick = Math.random();
      const look = Math.max(0, kind.sprites.findIndex(({ share }) => (pick -= share) <= 0));
      return {
        x: Math.random() * width,
        y,
        depth,
        size: kind.sprites[look].size(depth),
        phase: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.6,
        look,
      };
    };

    const resize = () => {
      // More than 1.5 pixels per point is hardly visible and only costs memory
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      // On phones the drift lies on top of the bottom navigation
      ground = height - (window.matchMedia('(max-width: 767.98px)').matches ? 68 : 0);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      const count = Math.min(MAX_PARTICLES, Math.round((width * height * DENSITY[amount]) / kind.area));
      particles = Array.from({ length: count }, () => spawn(Math.random() * height));
    };

    const applyTheme = () => {
      theme = document.documentElement.dataset.theme;
      const dark = theme === 'dark';
      kind = particleKind(season, dark);
      sprites = makeSprites(kind);
      driftColor = dark ? 'rgba(226,236,246,.8)' : 'rgba(255,255,255,.95)';
      resize(); // the light and the dark summer have different numbers of particles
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
      for (const particle of particles) {
        const { depth, size, look } = particle;
        const rises = kind.fall(depth) < 0;
        particle.phase += dt * (0.6 + depth * 0.5);
        particle.x += (wind * kind.wind * (0.4 + depth) + Math.sin(particle.phase) * kind.sway) * dt;
        particle.y += kind.fall(depth) * dt - scrolled * (0.05 + depth * 0.2);

        const [dx, dy] = [particle.x - pointer.x, particle.y - pointer.y];
        const distance = Math.hypot(dx, dy);
        if (distance < POINTER_RADIUS && distance > 1) {
          const push = ((1 - distance / POINTER_RADIUS) * 90 * dt) / distance;
          particle.x += dx * push;
          particle.y += dy * push;
        }

        const floor = kind.settles ? ground - 2 : height + size;
        if (particle.y > floor) {
          if (kind.settles) settle(particle.x, 0.35 + depth * 0.5);
          if (rises) particle.y = -size;
          else Object.assign(particle, spawn(-size));
        } else if (particle.y < -40) {
          particle.y = floor - 18; // rose or was scrolled out at the top
        }
        if (particle.x < -20) particle.x = width + 15;
        else if (particle.x > width + 20) particle.x = -15;

        ctx.globalAlpha = kind.alpha(depth) * (kind.pulses ? Math.max(0, Math.sin(particle.phase * 1.7)) : 1);
        if (kind.sprites[look].turns) {
          ctx.save();
          ctx.translate(particle.x, particle.y);
          ctx.rotate(kind.flips ? Math.sin(particle.phase) * 0.9 + particle.spin * 6 : particle.phase * particle.spin);
          if (kind.flips) ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(particle.phase * 0.8)));
          ctx.drawImage(sprites[look], -size / 2, -size / 2, size, size);
          ctx.restore();
        } else {
          ctx.drawImage(sprites[look], particle.x - size / 2, particle.y - size / 2, size, size);
        }
      }
      scrolled = 0;
      ctx.globalAlpha = 1;
      if (kind.settles) drawDrift();
    };

    const onPointerMove = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      if (!kind.settles || ground - event.clientY > 34 || event.clientY > ground) return;
      // Sweep the drift: the snow under the pointer flies up again
      const column = Math.round((event.clientX / width) * DRIFT_COLUMNS);
      for (let i = Math.max(0, column - 2); i <= Math.min(DRIFT_COLUMNS, column + 2); i += 1) {
        if (drift[i] < 3) continue;
        drift[i] *= 0.55;
        const flake = particles[Math.floor(Math.random() * particles.length)];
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
  }, [season, amount]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="no-print pointer-events-none fixed inset-0 z-[35] size-full"
    />
  );
}
