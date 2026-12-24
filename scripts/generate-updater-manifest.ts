import fs from "node:fs";
import path from "node:path";

type ManifestPlatform = {
  signature: string;
  url: string;
};

type TauriUpdaterManifest = {
  version: string;
  notes: string;
  pub_date: string;
  platforms: Record<string, ManifestPlatform>;
};

// The updater looks up `{os}-{arch}-{bundle type}` first and then `{os}-{arch}`,
// so every install format gets its own entry. All of them are required.
const TARGETS: { suffix: string; keys: string[] }[] = [
  { suffix: "-setup.exe", keys: ["windows-x86_64", "windows-x86_64-nsis"] },
  { suffix: ".msi", keys: ["windows-x86_64-msi"] },
  { suffix: ".AppImage", keys: ["linux-x86_64", "linux-x86_64-appimage"] },
  { suffix: ".deb", keys: ["linux-x86_64-deb"] },
  { suffix: ".rpm", keys: ["linux-x86_64-rpm"] },
];

const [version, repository, tag, signaturesDir, outputPath] =
  process.argv.slice(2);
if (!version || !repository || !tag || !signaturesDir || !outputPath) {
  throw new Error(
    "Usage: bun run scripts/generate-updater-manifest.ts <version> <repository> <tag> <signatures-dir> <output>",
  );
}
if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) {
  throw new Error(`Invalid updater version: ${version}`);
}
if (
  !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository) ||
  tag !== `v${version}`
) {
  throw new Error("Repository or release tag is invalid.");
}

const signatureFiles = fs
  .readdirSync(signaturesDir)
  .filter((name) => name.endsWith(".sig"));
const platforms: Record<string, ManifestPlatform> = {};

for (const { suffix, keys } of TARGETS) {
  const matches = signatureFiles.filter((name) => name.endsWith(`${suffix}.sig`));
  if (matches.length !== 1) {
    throw new Error(
      `Expected exactly one ${suffix}.sig file, found ${matches.length}.`,
    );
  }
  const signature = fs
    .readFileSync(path.join(signaturesDir, matches[0]), "utf8")
    .trim();
  if (!signature) throw new Error(`Signature ${matches[0]} is empty.`);

  // Built from the tag: a draft release reports temporary `untagged-*` URLs.
  const assetName = matches[0].slice(0, -".sig".length);
  const url = `https://github.com/${repository}/releases/download/${tag}/${encodeURIComponent(assetName)}`;
  for (const key of keys) platforms[key] = { signature, url };
}

const manifest: TauriUpdaterManifest = {
  version,
  notes: process.env.RELEASE_NOTES ?? "",
  pub_date: new Date().toISOString(),
  platforms,
};

fs.writeFileSync(outputPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
console.log(`Generated Tauri updater manifest for ${tag}: ${outputPath}`);
