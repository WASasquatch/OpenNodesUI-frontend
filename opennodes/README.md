# opennodes

Everything OpenNodes UI adds to the ComfyUI frontend lives in this folder. Upstream files outside it are changed only by the strip.

## strip

Removes sign-in, accounts, billing, telemetry, cloud, partner node and agent features from an upstream frontend tree, and puts the OpenNodes UI name and mark in place of ComfyUI's.

| File | What |
|---|---|
| `strip/manifest.json` | Paths to delete, dependency edits, pinned values, the pieces in order, and what the bundle check enforces |
| `strip/stubgen.mjs` | Writes `strip/overlay/` and `strip/seam.txt` from an unmodified upstream tree |
| `strip/overlay/` | Generated stand-ins for deleted modules that kept code still imports, and a `__mocks__` file beside each stand-in upstream mocks, handing tests the stand-in's values |
| `strip/overrides/` | Hand-written stand-ins. Copied over the overlay when present. The test sweep keeps every file from `overlay/` and `overrides/` |
| `readme/` | The README banner, in a dark and a light version |
| `logo/opennodes.svg` | The Open Nodes mark, greyscale: the letters O and N joined, the O's right side being the N's left stem. Two paths, the O a step darker than the N |
| `strip/brand/` | Logo, favicon, icons and the web manifest. The mark here is `logo/opennodes.svg` in one ink colour, `currentColor`, with the O at reduced opacity, so it follows a light or dark theme |
| `strip/docs/` | Files that replace ComfyUI's at the same path: the README, `NOTICE.md`, and the contributing and security notes |
| `strip/pieces/` | One patch per concern, for kept files |
| `strip/apply.mjs` | Deletes the paths, copies overlay, overrides, brand and docs, edits dependencies, renames, applies the pieces, then sweeps |
| `strip/sweep.mjs` | Removes tests, stories, mocks and dev scripts of removed features, and translation text of removed features |
| `strip/api-nodes.txt` | The partner and API node ids, whose translations are removed |
| `strip/test-baseline.txt` | Unit tests that fail because they check a removed feature |
| `strip/unit.mjs` | Runs the unit tests and fails only on a test not in `test-baseline.txt` |
| `strip/brand_piece.py`, `strip/pieces.py` | Write the pieces from upstream's files; each edit asserts it matches exactly once |
| `strip/splash.css`, `strip/splash.js` | The loading screen's animation, which `brand_piece.py` puts in `index.html` |
| `strip/api_nodes.py` | Writes `api-nodes.txt` from a ComfyUI checkout named by `BACKEND_DIR` |
| `strip/sync.sh` | Takes a new upstream commit: regenerates the stand-ins and pieces in a worktree, builds, checks and tests it, and with `commit` records it as one commit |

### Syncing with the ComfyUI frontend

`.github/workflows/opennodes-sync.yml` (from `strip/docs/`) runs daily at 02:17 UTC and on demand with an upstream ref. A scheduled run stops at once when `opennodes/strip/upstream.txt` already names upstream's newest `main`; otherwise it syncs to upstream's newest commit, so a missed or failed day is caught up by the next. It runs `strip/sync.sh commit`: upstream's install, `stubgen.mjs`, `api_nodes.py` against a fresh ComfyUI clone, the pieces rewritten by `brand_piece.py` and `pieces.py`, `apply.mjs`, the typecheck, the build, `check.mjs` and `unit.mjs`. The tree becomes one commit on top of `main`, pushed to `main`, with upstream's commit recorded in `opennodes/strip/upstream.txt`. When a step fails, nothing is pushed and the workflow opens an issue with the log, or comments on the one already open; the next sync that passes closes it. The backend repository's own sync runs three hours later and builds `main` into its `opennodes/web`.

The same script makes the first commit of a new repository: `BRANCH=main BACKEND_DIR=<ComfyUI checkout> bash opennodes/strip/sync.sh commit upstream/main`.
| `strip/check.mjs` | Verifies a stripped tree and its built bundle |
| `shims/` | Local packages that stand in for third-party SDKs kept code imports by name |

```
node opennodes/strip/apply.mjs
pnpm install --no-frozen-lockfile
pnpm build:dist
node opennodes/strip/check.mjs
```

`apply.mjs` is safe to run twice. It stops and names the piece when a patch no longer applies, and names the path when upstream has moved or removed something on the delete list.

### Stand-ins

Kept code imports the deleted modules in about 290 files. Each imported module gets a stand-in at the same path with the same export names and no behaviour, so kept files stay as upstream wrote them.

`stubgen.mjs` reads every import from kept code into a deleted path, asks the TypeScript checker for the type of each imported name in upstream's code, and writes a value of that type:

- a Vue component renders nothing, or passes its default slot through when upstream's template root is a slot
- a Pinia store keeps upstream's store id and initial state, with actions that do nothing
- a function returns the empty value of its return type; one that returns what a callback returns calls the callback
- constants, enums and symbols are copied
- a class keeps its name, and stays an `Error` when upstream's is one

Stand-ins are typed loosely enough for kept code to typecheck: a function takes optional parameters, typed as callbacks where upstream's are, and returns `any` unless it returns an object or an array; a function that returns what its callback returns is generic; a ref holding a boolean, number, string or literal union keeps that type; a store keeps its members' types; a type that upstream declares as an object becomes one with the same property names, all optional. Kept tests can import names from a stand-in that kept code does not, so a stand-in also exports those.

`keep` in the manifest names files inside a deleted folder that stay as upstream wrote them, because kept code needs their real behaviour. `src/platform/telemetry/redact.ts` is one: the error report runs its fields through it to strip secrets before a person copies the report, and an empty stand-in turned every field into `[object Object]`.

`values` in the manifest pins a name where the empty value is wrong. `"useAuthStore.isInitialized": "true"` is one: the app waits for sign-in to settle before it starts. A key that starts with `type ` pins a type.

`seam.txt` lists every stand-in, the names it exports and who imports it, followed by the names worth a second look.

Run `stubgen.mjs` on an unmodified upstream tree after `pnpm install --frozen-lockfile`. It takes types from upstream's code and dependencies, and refuses to run on a stripped tree.

### Dependencies

`dependencies` in the manifest maps a package name to `null`, which removes it from every `package.json`, or to a folder under `shims/`, which links that folder in its place. `shims/sentry-vue` and `shims/sentry-vite-plugin` stand in for Sentry, which kept files and the Vite config import by name.

### Pieces

| Piece | Removes or changes |
|---|---|
| `01-brand` | Splash mark and its loading animation, favicon link, page title, tab title suffix, app title |
| `02-settings` | The User and Credits panels; the settings for API node pricing, Comfy Cloud checks, version update notices, the agent, release tracking and partner node education |
| `03-templates` | Templates that need partner nodes, the Partner Nodes category, the Runs On filter |
| `04-help` | Feedback, Ask agent, Help and Support, Discord, GitHub and Update ComfyUI in the help menu |
| `05-registry` | The conflict check that called the Comfy registry at start-up |
| `06-links` | The repository, issue and support links, which go to the OpenNodes UI repository; the Discord link, which goes to the Open Nodes server; the forum command, the Contact Support menu entry and the Comfy Org badge on the About panel |
| `07-theme` | Registers the OpenNodes Dark and OpenNodes Light themes from `strip/brand/packages/theme-core/src/presets/` and makes them the defaults. `02-settings` makes OpenNodes Dark the default palette |
| `09-ignore` | Agent and editor folders in `.gitignore` |
| `08-names` | Text written into kept files rather than the translation files: the default workflow's save prefix, which is `OpenNodes` as on the server, the menu logo's description, the user select heading, the webcam notice, the manager's update and restart errors, the error report's title, and the repository the error dialog searches for similar issues. The ComfyUI version in the report and the About panel is the engine's, and stays |

The Help menu ends up with three links: OpenNodes UI (the repository), ComfyUI Docs (ComfyUI's documentation, which describes the nodes and the editor) and Open Nodes Discord.

Links to comfy.org are no longer tagged. Upstream adds `utm_source`, `utm_medium` and `utm_campaign` to them; `productLink` is on the delete list and its stand-in returns the address as given.

### Names

`names` in the manifest lists locale strings by file and key. A rule either swaps one word for another inside each locale's own translation, or sets the same text in every locale. `apply.mjs` makes the change in every locale and leaves the keys alone, so the code that looks them up is not edited. `check.mjs` fails if an English string on the list was not renamed, or if upstream has dropped the key.

One rule applies everywhere: the standalone word ComfyUI becomes OpenNodes UI in every string of every locale file, apart from the keys it lists under `keep`, which state facts about ComfyUI, such as the ComfyUI Docs link and the ComfyUI version a workflow needs. `ComfyUI-Manager`, paths and identifiers are untouched. `check.mjs` fails on any English string left outside `keep`.

### Sweep

After the pieces, `sweep.mjs` removes what only served removed features:

- Tests, stories, mocks and dev scripts that import a module that no longer exists or a removed dependency, a test whose subject is a deleted file, and story mocks built on deleted modules. It repeats until nothing else falls.
- Translation keys: a group in `main.json` that kept code never names and that speaks of a removed feature, a string of a removed feature that kept code never names, settings and commands that no longer exist, and the node translations of the ids in `api-nodes.txt`. A key that kept code builds from parts is kept whenever its last part appears in the code.

`api-nodes.txt` is written by `.claude/skills/frontend-port/tools/api_nodes.py` in the workspace from the backend: node ids that ComfyUI's `comfy_api_nodes` defines and its core nodes do not.

### Tests

`vue-tsc` passes on the stripped tree, test files included, so `pnpm build` works. Nine kept test files that drive removed features through their stand-ins are on the delete list.

The unit tests run with `vitest`. A test that checks a removed feature, such as a telemetry call, a sign-in prompt or an English string that now says OpenNodes UI, fails by design; `test-baseline.txt` lists those. `node opennodes/strip/unit.mjs` runs the suite and fails only on a test not on that list; `unit.mjs record` rewrites the list. A file with a new failure runs once more, and a test that passes the second time is reported as flaky rather than failing the run: upstream has timing tests that fail now and then under load.

Build with `pnpm build:dist`, not `pnpm exec vite build`: the page takes its version number from the package script's environment.

### Documents and the licence

ComfyUI's frontend is GPL-3.0-only, so this fork has to say that it is a modified version, when it was modified, and keep ComfyUI's licence and credit in place.

- `LICENSE` and `THIRD_PARTY_NOTICES.md` are ComfyUI's and are never touched.
- `strip/docs/NOTICE.md` names the ComfyUI frontend as the source, gives the date the changes began and lists what was changed. Update its list when a path, a piece or a dependency edit is added.
- `strip/docs/README.md`, `CONTRIBUTING.md` and `SECURITY.md` replace ComfyUI's.
- Upstream's agent and editor settings are deleted (`.claude`, `.agents`, `.amp`, `.mcp.json`, `.vscode`), as are the CodeRabbit settings and `.env_example`, which carries Comfy Org's search service key. Piece `09-ignore` adds those folders to `.gitignore`, so a contributor's own copies stay out of the repository.
- `tools/ci`, `tools/snapshot-updates`, `scripts/registry-census` and `scripts/release-sheriff` are deleted: they serve Comfy Org's workflows and releases, and their tests read those workflows.
- `.husky/pre-push` is deleted. It ran `knip` and `fallow` against upstream's whole tree and backport branches, and fails on every stripped tree. The pre-commit hook stays; CI is the gate.
- `CODEOWNERS` and the whole `.github` folder are deleted: issue templates, workflows, actions and bot settings, all Comfy Org's own, which publish its packages and call its services. `strip/docs/.github/workflows/opennodes-ci.yml` takes their place: on a push or pull request to `main` it runs `check.mjs`, the typecheck, the build, the bundle check and `unit.mjs`.

A new document for this fork goes in `strip/docs/` at the path it should have in the tree. `check.mjs` fails if a copy in the tree differs.

### Loading screen

`index.html` shows the mark before any script runs. It starts blurred and dim and comes into focus while the app loads, with a glow pulsing behind it. When the app is ready the mark turns fully sharp and the screen fades out.

The focus takes as long as the last load did: the page stores that time under `opennodes-splash-ms` in local storage, and uses 8 seconds the first time. Only `filter`, `opacity` and `transform` are animated, so the motion keeps running while scripts are loading. `prefers-reduced-motion` turns the animation off.

### Check

`check.mjs` fails when:
- a deleted path holds a file that is not a stand-in or a brand file
- a brand or docs file in the tree differs from its copy in `strip/`
- a removed dependency is back
- a piece is not applied
- the bundle names a telemetry, sign-in or payment host, has a Sentry or Firebase chunk, or says `mixpanel`, `posthog` or `datadog`

It also prints counts of commercial wording still in the bundle. Those come from locale files and from kept files that are no longer reachable.

### When a piece stops applying

1. Start from a clean upstream tree and run `OPENNODES_SKIP_PIECES=1 node opennodes/strip/apply.mjs`.
2. Make the piece's change by hand in the kept files.
3. Write it back: `git diff -- <files> > opennodes/strip/pieces/<piece>.patch`.
4. Run `apply.mjs`, build, and run `check.mjs`.

Two pieces never touch the same file.
