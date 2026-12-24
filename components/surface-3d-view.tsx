'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { HEAT_PRESETS, solveHeat, type HeatResult } from '@/lib/heat-equation';
import { useI18n } from '@/components/i18n-provider';
import { PsHero, PsPanel, PsPanelHead, PsStrip } from '@/components/ui/print-stream';

const COLD = new THREE.Color('#0891b2');
const HOT = new THREE.Color('#e8480c');
const GRID_N = '24';
const GRID_M = '40';

interface Surface {
  xs: number[];
  ts: number[];
  // Values mapped to [-1, 1] so the surface always fits the view.
  values: number[][];
  min: number;
  max: number;
}

function toSurface(result: HeatResult): Surface {
  const rows = result.ts.length;
  const cols = result.xs.length;
  const raw: number[][] = [];
  let min = Infinity;
  let max = -Infinity;
  for (let j = 0; j < rows; j++) {
    const src = result.implicit[j] ?? [];
    const row: number[] = [];
    for (let i = 0; i < cols; i++) {
      const v = Number.isFinite(src[i]) ? src[i] : 0;
      row.push(v);
      min = Math.min(min, v);
      max = Math.max(max, v);
    }
    raw.push(row);
  }
  // Map the observed range onto [-1, 1] so the shape always fills the view.
  const span = max - min || 1;
  return {
    xs: result.xs,
    ts: result.ts,
    values: raw.map((row) => row.map((v) => -1 + (2 * (v - min)) / span)),
    min,
    max,
  };
}

function buildGeometry(surface: Surface): THREE.BufferGeometry {
  const rows = surface.ts.length;
  const cols = surface.xs.length;
  const positions = new Float32Array(rows * cols * 3);
  const colors = new Float32Array(rows * cols * 3);
  const color = new THREE.Color();
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const idx = (j * cols + i) * 3;
      const y = surface.values[j][i];
      positions[idx] = -1 + (2 * i) / (cols - 1);
      positions[idx + 1] = y;
      positions[idx + 2] = -1 + (2 * j) / (rows - 1);
      color.copy(COLD).lerp(HOT, (y + 1) / 2);
      colors[idx] = color.r;
      colors[idx + 1] = color.g;
      colors[idx + 2] = color.b;
    }
  }
  const indices: number[] = [];
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const a = j * cols + i;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function writeSlice(geometry: THREE.BufferGeometry, surface: Surface, tIndex: number): void {
  const rows = surface.ts.length;
  const cols = surface.xs.length;
  const attr = geometry.getAttribute('position') as THREE.BufferAttribute;
  const z = -1 + (2 * tIndex) / (rows - 1);
  for (let i = 0; i < cols; i++) {
    attr.setXYZ(i, -1 + (2 * i) / (cols - 1), surface.values[tIndex][i] + 0.03, z);
  }
  attr.needsUpdate = true;
}

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

const noopSubscribe = () => () => {};

export function Surface3DView() {
  const { t } = useI18n();
  const [presetId, setPresetId] = useState(HEAT_PRESETS[0].id);
  const [tIndex, setTIndex] = useState(0);
  const [autoRotate, setAutoRotate] = useState(false);
  // Server and first client render assume WebGL is available; the real check runs after hydration.
  const webglOk = useSyncExternalStore(noopSubscribe, hasWebGL, () => true);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const sliceRef = useRef<THREE.BufferGeometry | null>(null);

  const preset = HEAT_PRESETS.find((p) => p.id === presetId) ?? HEAT_PRESETS[0];

  const solved = useMemo(() => {
    try {
      const result = solveHeat({ ...preset.input, n: GRID_N, m: GRID_M });
      return { surface: toSurface(result), error: false };
    } catch {
      return { surface: null, error: true };
    }
  }, [preset]);

  const surface = solved.surface;
  const lastIndex = surface ? surface.ts.length - 1 : 0;
  const safeIndex = Math.min(tIndex, lastIndex);

  // Scene: built once per surface, disposed on change or unmount.
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || !surface) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(2.7, 2.1, 2.9);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 1.2;
    controlsRef.current = controls;

    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const light = new THREE.DirectionalLight(0xffffff, 1.1);
    light.position.set(2, 4, 3);
    scene.add(light);

    const geometry = buildGeometry(surface);
    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.6,
      metalness: 0.05,
    });
    scene.add(new THREE.Mesh(geometry, material));

    const floor = new THREE.GridHelper(2.4, 12, 0x9aa3ad, 0xd5d9de);
    floor.position.y = -1.08;
    scene.add(floor);

    const sliceGeometry = new THREE.BufferGeometry();
    sliceGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(surface.xs.length * 3), 3),
    );
    const sliceMaterial = new THREE.LineBasicMaterial({ color: 0x111827 });
    scene.add(new THREE.Line(sliceGeometry, sliceMaterial));
    sliceRef.current = sliceGeometry;

    const resize = () => {
      const width = mount.clientWidth || 1;
      const height = mount.clientHeight || 1;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(mount);

    let frame = 0;
    const tick = () => {
      controls.update();
      renderer.render(scene, camera);
      frame = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      controlsRef.current = null;
      sliceRef.current = null;
      geometry.dispose();
      material.dispose();
      sliceGeometry.dispose();
      sliceMaterial.dispose();
      floor.geometry.dispose();
      (floor.material as THREE.Material).dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
    // autoRotate is applied by its own effect below, so the scene is not rebuilt on toggle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surface]);

  useEffect(() => {
    if (controlsRef.current) controlsRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  // Time slice: move the highlighted line without rebuilding the scene.
  useEffect(() => {
    if (!surface || !sliceRef.current) return;
    writeSlice(sliceRef.current, surface, safeIndex);
  }, [surface, safeIndex]);

  const sliceTime = surface ? surface.ts[safeIndex] : 0;

  return (
    <>
      <PsStrip eyebrow="3D-001" id="SURFACE" name={t('surface3d.eyebrow')} />

      <PsHero
        eyebrow={t('surface3d.eyebrow')}
        title={<>{t('surface3d.title')}</>}
        titleHighlight={t('surface3d.titleHighlight')}
        lead={t('surface3d.lead')}
      />

      <PsPanel className="mb-[18px]">
        <PsPanelHead eyebrow={t('surface3d.panel_eyebrow')} title={t('surface3d.panel_title')} idx="01" />

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="mr-1 font-mono text-[11px] font-semibold uppercase tracking-[.08em] text-muted">
            {t('surface3d.presets')}
          </span>
          {HEAT_PRESETS.map((p) => {
            const active = p.id === presetId;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setPresetId(p.id);
                  setTIndex(0);
                }}
                className={`rounded-md border px-3 py-1.5 font-mono text-xs font-semibold transition-colors cursor-pointer ${
                  active ? 'border-ink bg-ink text-brand-ink' : 'border-line bg-bg-2 text-muted hover:text-ink'
                }`}
              >
                {t(`heat.preset_${p.id}`)}
              </button>
            );
          })}
        </div>

        {solved.error || !surface ? (
          <p className="rounded-lg border border-line bg-bg-2 p-6 text-center text-sm text-muted">
            {t('surface3d.error')}
          </p>
        ) : (
          <>
            <div
              ref={mountRef}
              className="relative h-[380px] w-full overflow-hidden rounded-lg border border-line bg-bg-2 sm:h-[460px]"
            >
              {!webglOk && (
                <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted">
                  {t('surface3d.webgl')}
                </p>
              )}
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
              <label className="flex min-w-0 flex-col gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[.08em] text-muted">
                  {t('surface3d.time')} · t = {sliceTime.toFixed(3)}
                </span>
                <input
                  type="range"
                  min={0}
                  max={lastIndex}
                  step={1}
                  value={safeIndex}
                  onChange={(e) => setTIndex(Number(e.target.value))}
                  className="w-full accent-[var(--brand)] cursor-pointer"
                />
              </label>

              <label className="flex items-center gap-2 text-sm text-ink-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoRotate}
                  onChange={(e) => setAutoRotate(e.target.checked)}
                  className="size-4 accent-[var(--brand)]"
                />
                {t('surface3d.rotate')}
              </label>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-muted">
              {t('surface3d.hint')} {t('surface3d.axes')}
            </p>
          </>
        )}
      </PsPanel>
    </>
  );
}
