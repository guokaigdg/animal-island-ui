# Build and Release

`npm run build` produces the published artifact: `vite build` emits JavaScript, CSS, and assets into `dist/`, then
`tsc --project tsconfig.build.json --emitDeclarationOnly` emits declarations into `dist/types/`. The rationale behind
the choices below is recorded in [../adr/](../adr/); this page is the contract itself.

## Build Contract

`vite.config.ts` registers four plugins on top of `@vitejs/plugin-react` to make per-component imports work. Changing
build logic without preserving the following breaks consumer tree-shaking:

- **Dual output** — ES into `dist/es/` and CJS into `dist/cjs/`, both with `preserveModules: true` and
  `preserveModulesRoot: 'src'`, so consumers tree-shake per component and the fonts or images of unused components never
  reach their bundle. Do not turn `preserveModules` off.
- **Externals** — Vite keeps both peer dependencies (`react`, `react-dom`) and runtime dependencies
  (`classnames`, `dayjs`, `naive-icons`) external, including all subpaths such as `react/jsx-runtime`.
- **`cssCodeSplit: true`, one stylesheet** — component CSS is split per module and aggregated by
  `emitGlobalStyleEntryPlugin` into `dist/index.css`, but the component JavaScript carries **no CSS import**. A
  published `import "./x.css"` is a file-style import: Node refuses to parse it, so the package fails to load in
  plain Node (`ERR_UNKNOWN_FILE_EXTENSION`) and in any SSR bundler that follows the import graph. Styles are
  delivered through the single `animal-island-ui/style` entry instead. Do not turn `cssCodeSplit` off, and do not
  reintroduce per-component CSS imports.
- **Assets stay external** — `@laynezh/vite-plugin-lib-assets` (`outputPath: 'files'`, `limit: 0`) writes fonts and
  images to `dist/files/` instead of letting library mode inline them.
- **Global stylesheet entry** — `emitGlobalStyleEntryPlugin` aggregates every css chunk under `dist/es/` (module and
  plain, e.g. `Cursor/cursor.css`) into `dist/index.css` (what `animal-island-ui/style` resolves to), then deletes the
  consumed chunks — no JavaScript references them anymore, keeping them in the package would be dead weight. It also
  prunes orphaned files from `dist/files/`. After changing a component's CSS, confirm those styles still appear in
  `dist/index.css`.
- **Illustrations are strings, not modules** — the scene SVGs are referenced with
  `new URL('./x.svg', import.meta.url).href`, never with `import`. An `import` would emit
  `import x from "../../files/x.svg"` into the published JavaScript, which Node cannot resolve either. Vite's
  library mode inlines such assets as data URIs (`shouldInline` returns `true` for `build.lib`), which is the only
  form that survives the consumer's bundler. The four illustrations (~315 KB of SVG) therefore live inside the
  JavaScript, roughly 20% larger as percent-encoded data URIs.
- **No file-style imports in the output** — `npm run check:bundle` scans `dist/es` and `dist/cjs` for `import` /
  `require` of `.css`, `.less`, `.svg`, `.png` and friends, and fails the build on any hit. The published JavaScript
  must stay loadable by plain Node and by SSR bundlers.
- **ESM-compatible declarations** — `scripts/fix-dts-extensions.mjs` rewrites the relative specifiers in
  `dist/types/` to their ESM form (`./Button` → `./Button.js`, `./components/Button` →
  `./components/Button/index.js`) and drops the style side-effect imports. The package is ESM
  (`"type": "module"`), so a consumer on `moduleResolution: "node16"` / `"nodenext"` cannot resolve the
  extensionless, directory-style specifiers `tsc` copies verbatim from the source — the whole module graph
  fails to resolve and **every export degrades to `any`**, silently disabling the consumer's type checking
  (issue #79). `npm run check:types` fails the build if any relative specifier in `dist/types/` still lacks an
  explicit extension or points at a missing `.d.ts`. This is the same discipline as `rewriteCssAssetUrls` above:
  the published artifact is normalised to the package's own export contract, not the other way round.
- **woff2 only** — `stripWoffFallbackPlugin` removes the woff fallbacks emitted alongside the woff2 fonts, cutting
  roughly 40% of font weight.
- `pruneEmptyDirsPlugin('dist')` cleans up directories left empty by the steps above.

## Package Contract

`package.json` is already wired for per-component consumption; keep it that way:

- `exports` maps `.` to the ES/CJS/types triple, `./style` to `dist/index.css`, and `./es/*` to the preserved ES
  modules with a `types` condition pointing at `dist/types/*`, so a deep import keeps its types under every
  `moduleResolution`.
- `sideEffects: false` lets bundlers drop unused modules.
- `files` lists the build output, README, and CHANGELOG.
- `dependencies` contains exactly three runtime dependencies. The package manager installs `classnames` (class name
  composition), `naive-icons` (icons), and `dayjs` (dates, per [ADR 0005](../adr/0005-dayjs-as-the-date-layer.md)).
  Do not add further runtime dependencies.

`prepublishOnly` runs `npm run build && npm run check:types`, so a publish always ships a fresh artifact and never
ships declarations the ESM module graph cannot resolve.

## Publishing to npm

Pushing a `v*` tag triggers `.github/workflows/publish.yml`. For a manual run, enter an existing tag name
(e.g. `v4.1.2`) or run from that tag with the input blank. Before installing dependencies, the workflow checks
that the selected tag exactly matches `v` followed by the version in `package.json`. It runs
`npm publish --provenance` only after `npm run ci` passes.

**Trusted Publishing (OIDC).** The workflow holds `id-token: write` and **no npm token at all** — npm exchanges the
GitHub Actions OIDC identity for a short-lived credential, and the publish carries a provenance attestation. The
package therefore needs a **Trusted Publisher** registered on npmjs.com (package → Settings → Trusted Publisher →
GitHub Actions): organization/user `guokaigdg`, repository `animal-island-ui`, workflow `publish.yml`, and the
**environment name left empty** — the workflow declares no environment, so a name there would never match the OIDC
claim. Without that registration the workflow fails with `EOTP` — explicitly, not silently.

Long-lived publish tokens are no longer a durable option: npm is deprecating 2FA-bypass granular tokens and will
disable direct publishing for them around January 2027 (see the
[July 2026 npm install-time security and GAT bypass2fa deprecation](https://blog.github.com/changelog/2026-07-08-npm-install-time-security-and-gat-bypass2fa-deprecation/)).
Trusted Publishing is the replacement, and it removes the expired-token / missing-2FA / security-key failure modes
that a manually held token runs into.

**Release flow.** Bump `version` in `package.json` and `package-lock.json`, write the `CHANGELOG.md` section, commit,
push `main`, then tag and push the tag. The tag drives both the npm publish and the demo deploy; create the GitHub
Release afterwards.

```bash
npm version 4.1.2 --no-git-tag-version   # bump package.json + lock
# …write CHANGELOG.md, commit, push main…
git tag -a v4.1.2 -m "v4.1.2"
git push origin main v4.1.2              # the tag triggers npm publish + demo deploy
```

**npm 12 install scripts.** npm 12 stops running dependency `preinstall` / `install` / `postinstall` scripts unless
they are allow-listed, so `package.json` carries an `allowScripts` block for the two dependencies that declare
install scripts: `esbuild` (links the platform binary) and `fsevents` (native file watching on macOS). npm owns
that field — it rewrites the block itself, so the entries are allow-listed **by package name** and a dependency
bump does not re-prompt. `npm approve-scripts --allow-scripts-pending` lists whatever a newer npm would ask
about. Do not hand-write the `pkg@version` form: npm 11 appends a second `allowScripts` block instead of merging
it, which leaves the file with a duplicate key.

## Badges

`npm run badges` (`scripts/generate-coverage-badges.mjs`) reads `coverage/coverage-summary.json` and
`coverage/vitest-results.json`, writes `coverage/badges/coverage.json`, counts components by scanning
`src/components/` for directories containing a matching `<Name>.tsx`, and rewrites the hardcoded `tests-NN` and
`components-NN` shields in both `README.md` and `docs/README.zh-CN.md`. Run `npm run test:cov` first — the script exits
with an error if the coverage summary is missing.

## Demo Site

`npm run build:demo` builds the demo into `demo-dist/` using `vite.config.demo.ts`; the hero version badge reads
`version` from `package.json` at build time, so a release bump reaches the site without editing the demo.

`.github/workflows/deploy-demo.yml` publishes the demo: every `v*` tag builds `demo-dist/` and deploys it with
`actions/deploy-pages`, and the same workflow can be run manually (Actions → Deploy demo → Run workflow) to republish
the current `main`. The repository's Pages source must stay on **GitHub Actions** (Settings → Pages → Source); nothing
is pushed to a branch, so publishing does not depend on a commit landing in `gh-pages` — pushing there does not update
the site.

The `github-pages` environment protects the site with deployment rules (Settings → Environments → github-pages →
Deployment branches and tags). Those rules gate _who_ may deploy, and the default set only allows the `main` branch —
a tag-triggered run is then rejected with `Tag "vX" is not allowed to deploy to github-pages due to environment
protection rules`. Add a **tag** rule (`v*`) there, otherwise the tag path never deploys.

The demo is never part of the npm artifact.
