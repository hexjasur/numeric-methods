#!/usr/bin/env bun
/**
 * Builds src-tauri/icons, the folder tauri.conf.json and the mobile projects
 * read from, for today's season.
 *
 * Every set in src-tauri/icon-sets/ is an overlay on `default`: the default
 * set is copied first, then the chosen set is copied over it. A season set
 * only needs the files that differ, and missing files fall back to default.
 *
 * Season rules live in SEASONAL_SETS below. Override with ICON_SET=<name>.
 */
import { cpSync, existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { seasonOf } from '../lib/season';

const ROOT = path.resolve(import.meta.dir, '..', 'src-tauri');
const SETS_DIR = path.join(ROOT, 'icon-sets');
const TARGET_DIR = path.join(ROOT, 'icons');
const DEFAULT_SET = 'default';

const SEASONAL_SETS: readonly { name: string; isActive: (now: Date) => boolean }[] = [
  { name: 'winter', isActive: (now) => seasonOf(now) === 'winter' },
];

function pickSet(): string {
  const forced = process.env.ICON_SET;
  if (forced) return forced;
  const now = new Date();
  return SEASONAL_SETS.find((set) => set.isActive(now))?.name ?? DEFAULT_SET;
}

function requireSet(name: string): string {
  const dir = path.join(SETS_DIR, name);
  if (!existsSync(dir)) {
    const available = readdirSync(SETS_DIR, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .join(', ');
    console.error(`Icon set "${name}" not found in ${SETS_DIR}. Available: ${available}`);
    process.exit(1);
  }
  return dir;
}

const chosen = pickSet();
const defaultDir = requireSet(DEFAULT_SET);
const chosenDir = chosen === DEFAULT_SET ? defaultDir : requireSet(chosen);

rmSync(TARGET_DIR, { recursive: true, force: true });
cpSync(defaultDir, TARGET_DIR, { recursive: true });
if (chosenDir !== defaultDir) {
  cpSync(chosenDir, TARGET_DIR, { recursive: true });
}

console.log(`Icons: "${chosen}" → src-tauri/icons`);
