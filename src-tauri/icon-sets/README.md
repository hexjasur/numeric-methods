# App icon sets

`src-tauri/icons/` is generated. Do not edit it. Each build copies the right set
into it via `bun run icons:sync` (run automatically by `beforeDevCommand` and
`beforeBuildCommand`, and by `tauri:android:init` / `tauri:ios:init`).

## Layout

- `default/`: the full, normal icon set. Every file must exist here.
- `<season>/`: an overlay. Only the files that differ from `default/` are needed.
  Missing files fall back to `default/`.

## Adding a seasonal set

1. Create `src-tauri/icon-sets/<name>/` and put the changed files in it, keeping the
   same paths as `default/` (`icon.png`, `icon.ico`, `icon.icns`, `android/...`, `ios/...`).
2. Add a rule to `SEASONAL_SETS` in `scripts/sync-icons.ts`. Use
   `seasonOf` from `lib/season.ts`, so the icon changes together with the site.
3. Test with `ICON_SET=<name> bun run icons:sync`.

To generate sizes from one 1024px PNG, use `bun run tauri icon <file.png> -o <tmp dir>`
and copy the output into the set. Only copy the files that changed.

Note: the desktop and mobile icon changes only reach users in a new build.
The website reads its logo at runtime and changes without a new release.
