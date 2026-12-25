import type { Season } from '@/lib/season';

/** What flies in the air in one season. All speeds are in pixels per second. */
export interface ParticleKind {
  /** Screen area per particle in px² at the middle amount. A larger number is quieter. */
  area: number;
  sprites: Array<{
    draw: (ctx: CanvasRenderingContext2D) => void;
    /** Size on the screen for depth 0 (far) … 1 (near). */
    size: (depth: number) => number;
    /** Part of all particles that use this picture. */
    share: number;
    /** Turns while it falls; round ones do not need it. */
    turns?: boolean;
  }>;
  /** Fall for depth 0 … 1. Negative rises. */
  fall: (depth: number) => number;
  /** How far it swings from side to side. */
  sway: number;
  wind: number;
  /** Turns over like a leaf, not only around its middle. */
  flips?: boolean;
  /** Glows and goes out, like a firefly. */
  pulses?: boolean;
  /** Piles up at the bottom of the window. */
  settles?: boolean;
  alpha: (depth: number) => number;
}

/** Pictures are drawn once in a square of this size with the origin in the middle. */
export const SPRITE = 48;

const glow = (rgb: string, core = 0.45) => (ctx: CanvasRenderingContext2D) => {
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, SPRITE / 2);
  gradient.addColorStop(0, `rgba(${rgb},1)`);
  gradient.addColorStop(core, `rgba(${rgb},.75)`);
  gradient.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(-SPRITE / 2, -SPRITE / 2, SPRITE, SPRITE);
};

const crystal = (rgb: string) => (ctx: CanvasRenderingContext2D) => {
  ctx.strokeStyle = `rgba(${rgb},.95)`;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  const arm = new Path2D('M0 0V-20M-5.5-17 0-11.5 5.5-17');
  for (let k = 0; k < 6; k += 1) {
    ctx.rotate(Math.PI / 3);
    ctx.stroke(arm);
  }
};

const petal = (color: string, shade: string) => (ctx: CanvasRenderingContext2D) => {
  ctx.fillStyle = color;
  ctx.fill(new Path2D('M0 20C-13 12-16-6-7-19-4-17-2-15 0-12 2-15 4-17 7-19 16-6 13 12 0 20Z'));
  ctx.strokeStyle = shade;
  ctx.lineWidth = 1.6;
  ctx.stroke(new Path2D('M0 16V-6M0 10C-5 4-6-2-6-8M0 10C5 4 6-2 6-8'));
};

const LEAVES = {
  maple:
    'M0-22 5-12 12-17 11-6 21-8 17 0 21 4 10 10 11 15 1.500 13.500 1.500 22H-1.500V13.500L-11 15-10 10-21 4-17 0-21-8-11-6-12-17-5-12Z',
  poplar: 'M0-21C10-12 17-3 15 6 13 13 5 14 1.300 13V22H-1.300V13C-5 14-13 13-15 6-17-3-10-12 0-21Z',
};
const leaf = (shape: keyof typeof LEAVES, color: string, vein: string) => (ctx: CanvasRenderingContext2D) => {
  ctx.fillStyle = color;
  ctx.fill(new Path2D(LEAVES[shape]));
  ctx.strokeStyle = vein;
  ctx.lineWidth = 1.5;
  ctx.stroke(new Path2D('M0-14V18M0 6 10-3M0 6-10-3M0-3 5-9M0-3-5-9'));
};

/** Seed of a dandelion: a parasol of threads over a small seed. */
const dandelion = (ctx: CanvasRenderingContext2D) => {
  ctx.strokeStyle = 'rgba(122,134,120,.95)';
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.3;
  for (let k = -4; k <= 4; k += 1) {
    const angle = (k * Math.PI) / 11;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.sin(angle) * 19, -Math.cos(angle) * 19);
    ctx.stroke();
  }
  ctx.stroke(new Path2D('M0 0V15'));
  ctx.fillStyle = '#9a7434';
  ctx.fill(new Path2D('M0 12C2.500 14 2.500 19 0 22-2.500 19-2.500 14 0 12Z'));
};

export function particleKind(season: Season, dark: boolean): ParticleKind {
  switch (season) {
    case 'winter': {
      const rgb = dark ? '255,255,255' : '132,163,196';
      return {
        area: 14000,
        sprites: [
          { draw: glow(rgb), size: (depth) => 3 + depth * 8, share: 0.88 },
          { draw: crystal(rgb), size: (depth) => 9 + depth * 7, share: 0.12, turns: true },
        ],
        fall: (depth) => 16 + depth * 34,
        sway: 12,
        wind: 1,
        settles: true,
        alpha: (depth) => 0.85 - depth * 0.35,
      };
    }
    case 'spring':
      return {
        area: 48000,
        sprites: [
          { draw: petal('#ffc2d4', '#f58fae'), size: (depth) => 9 + depth * 7, share: 0.65, turns: true },
          { draw: petal('#ffdfe8', '#f7a9c0'), size: (depth) => 8 + depth * 6, share: 0.35, turns: true },
        ],
        fall: (depth) => 15 + depth * 16,
        sway: 22,
        wind: 1.3,
        flips: true,
        alpha: (depth) => 0.65 + depth * 0.3,
      };
    case 'summer':
      return dark
        ? {
            area: 60000,
            sprites: [{ draw: glow('214,240,110', 0.16), size: (depth) => 9 + depth * 11, share: 1 }],
            fall: (depth) => -3 - depth * 5,
            sway: 26,
            wind: 0.4,
            pulses: true,
            alpha: () => 0.95,
          }
        : {
            area: 80000,
            sprites: [{ draw: dandelion, size: (depth) => 15 + depth * 11, share: 1 }],
            fall: (depth) => 5 + depth * 6,
            sway: 14,
            wind: 1.8,
            alpha: (depth) => 0.55 + depth * 0.35,
          };
    case 'autumn':
      return {
        area: 62000,
        sprites: [
          { draw: leaf('maple', '#e8740c', '#a84a06'), size: (depth) => 13 + depth * 10, share: 0.35, turns: true },
          { draw: leaf('maple', '#cf4a22', '#8c2410'), size: (depth) => 12 + depth * 9, share: 0.2, turns: true },
          { draw: leaf('poplar', '#f2b01e', '#b87c08'), size: (depth) => 11 + depth * 8, share: 0.45, turns: true },
        ],
        fall: (depth) => 18 + depth * 22,
        sway: 30,
        wind: 1.4,
        flips: true,
        alpha: (depth) => 0.65 + depth * 0.3,
      };
  }
}
