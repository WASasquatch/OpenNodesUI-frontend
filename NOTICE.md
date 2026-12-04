# Notice

The OpenNodes UI frontend is a modified version of the ComfyUI frontend. This file says where the code comes from, what was changed and under which licences it is distributed.

## ComfyUI frontend

| | |
|---|---|
| Source | https://github.com/Comfy-Org/ComfyUI_frontend |
| Authors | Comfy Org and the ComfyUI frontend contributors |
| Licence | GNU General Public License v3.0 only, in [LICENSE](LICENSE) |

This repository is the ComfyUI frontend with changes made by the OpenNodes UI project, starting on 2 December 2026. The whole work is distributed under the GNU General Public License v3.0 only.

What was changed:

- Removed: sign-in and accounts, billing and subscriptions, telemetry and error reporting, cloud and workspace features, sharing and deploy, surveys, secrets, the agent, partner node pricing and education, and release notices
- Removed from the dependencies: Firebase, Mixpanel, PostHog, Datadog, Stripe and Customer.io. Sentry and its Vite plugin are replaced by local packages of empty functions
- Replaced: the logo, favicon, icons, splash screen, page title and web manifest
- Changed: the issue, documentation, forum and support links, which go to this project, and the strings that name the product, which say OpenNodes UI except where they state a fact about ComfyUI
- Added: the OpenNodes Dark and OpenNodes Light themes; OpenNodes Dark is the default
- Removed: the text of removed features from the translation files, and the tests, stories and mocks of removed features
- Removed: upstream's agent and editor settings and its example environment file
- Replaced: Comfy Org's GitHub workflows, actions, issue templates and bot settings, and the CI and release tools behind them (`tools/ci`, `tools/snapshot-updates`, `scripts/registry-census`, `scripts/release-sheriff`), by this project's own CI and upstream sync
- Replaced: this file, the README, and the contributing and security notes
- Added: the `opennodes/` folder

The exact record is in `opennodes/strip/`: `manifest.json` lists every deleted path and every dependency edit, `overlay/` holds the generated stand-ins for deleted modules, `pieces/` holds every edit to a kept file, and `brand/` and `docs/` hold every replaced file. A file outside `opennodes/` that none of those name is ComfyUI's, unmodified.

OpenNodes UI is not affiliated with, endorsed by or supported by Comfy Org or the ComfyUI authors. The name ComfyUI is used here only to say where the code comes from and what it is compatible with. Problems with OpenNodes UI are not ComfyUI's to answer: report them to this project.

## Third-party code

[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) is ComfyUI's list of the third-party code its frontend includes, and it applies here unchanged.

The OpenNodes mark in `opennodes/logo/` is this project's own work, under the same licence as the rest of the repository.
