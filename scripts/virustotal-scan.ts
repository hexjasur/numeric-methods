// Scans release binaries with the VirusTotal v3 API and writes security.json.
// Usage: bun run scripts/virustotal-scan.ts <tag> <file> [<file> ...]
// Requires VIRUSTOTAL_API_KEY. A failed file is recorded with status "error"
// instead of failing the whole release.
import { createHash } from 'node:crypto';
import { basename } from 'node:path';

const API = 'https://www.virustotal.com/api/v3';
const REPORT_BASE = 'https://www.virustotal.com/gui/file';
const OUTPUT = 'security.json';
const POLL_MS = 30_000;
const POLL_ATTEMPTS = 40;
// /files refuses anything larger, and /files/upload_url gives an address that takes up to 650 MB
const DIRECT_UPLOAD_LIMIT = 32_000_000;

type Stats = Record<string, number>;

interface ScanEntry {
  name: string;
  sha256: string;
  detected: number;
  total: number;
  status: 'ok' | 'error';
  reportUrl: string;
  scannedAt: string;
}

const apiKey = process.env.VIRUSTOTAL_API_KEY;
if (!apiKey) {
  console.error('VIRUSTOTAL_API_KEY is not set.');
  process.exit(1);
}

const [tag, ...files] = process.argv.slice(2);
if (!tag || files.length === 0) {
  console.error('Usage: virustotal-scan.ts <tag> <file> [<file> ...]');
  process.exit(1);
}

const COUNTED = ['malicious', 'suspicious', 'undetected', 'harmless'];
const counted = (stats: Stats) => COUNTED.reduce((sum, key) => sum + (stats[key] ?? 0), 0);

function vt(path: string): Promise<Response> {
  return fetch(`${API}${path}`, { headers: { 'x-apikey': apiKey as string } });
}

async function existingStats(sha: string): Promise<Stats | null> {
  const response = await vt(`/files/${sha}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`files/${sha} returned ${response.status}`);
  const body = (await response.json()) as { data: { attributes: { last_analysis_stats: Stats } } };
  const stats = body.data.attributes.last_analysis_stats;
  // A file whose first scan is still running is known already, but without any results
  return counted(stats) > 0 ? stats : null;
}

async function largeUploadUrl(): Promise<string> {
  const response = await vt('/files/upload_url');
  if (!response.ok) throw new Error(`files/upload_url returned ${response.status}`);
  return ((await response.json()) as { data: string }).data;
}

async function upload(path: string): Promise<string> {
  const file = Bun.file(path);
  const url = file.size > DIRECT_UPLOAD_LIMIT ? await largeUploadUrl() : `${API}/files`;
  const form = new FormData();
  form.append('file', file);
  const response = await fetch(url, { method: 'POST', body: form, headers: { 'x-apikey': apiKey as string } });
  if (!response.ok) throw new Error(`upload returned ${response.status}`);
  const body = (await response.json()) as { data: { id: string } };
  return body.data.id;
}

async function waitForAnalysis(id: string): Promise<Stats> {
  for (let attempt = 0; attempt < POLL_ATTEMPTS; attempt++) {
    const response = await vt(`/analyses/${id}`);
    if (!response.ok) throw new Error(`analyses/${id} returned ${response.status}`);
    const body = (await response.json()) as { data: { attributes: { status: string; stats: Stats } } };
    if (body.data.attributes.status === 'completed') return body.data.attributes.stats;
    await Bun.sleep(POLL_MS);
  }
  throw new Error('analysis did not complete in time');
}

const entries: ScanEntry[] = [];
for (const file of files) {
  const name = basename(file);
  const sha256 = createHash('sha256').update(await Bun.file(file).bytes()).digest('hex');
  const reportUrl = `${REPORT_BASE}/${sha256}`;
  const scannedAt = new Date().toISOString();
  try {
    const stats = (await existingStats(sha256)) ?? (await waitForAnalysis(await upload(file)));
    const total = counted(stats);
    const detected = (stats.malicious ?? 0) + (stats.suspicious ?? 0);
    entries.push({ name, sha256, detected, total, status: 'ok', reportUrl, scannedAt });
    console.log(`${name}: ${detected}/${total} flagged`);
  } catch (error) {
    console.error(`::warning::VirusTotal failed for ${name}: ${(error as Error).message}`);
    entries.push({ name, sha256, detected: 0, total: 0, status: 'error', reportUrl, scannedAt });
  }
}

await Bun.write(OUTPUT, JSON.stringify({ version: tag, generatedAt: new Date().toISOString(), files: entries }, null, 2) + '\n');
console.log(`Wrote ${OUTPUT}`);
