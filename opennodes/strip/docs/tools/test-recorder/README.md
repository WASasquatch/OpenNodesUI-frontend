# @comfyorg/test-recorder

Interactive CLI for recording and transforming Playwright browser tests for ComfyUI.

## Quick Start

**Prerequisites:** Node.js version matching this repo's `engines` field in `package.json`, pnpm, a running ComfyUI backend. See the [Browser Tests README](../../browser_tests/README.md) for detailed environment setup including Playwright installation and backend configuration.

```bash
pnpm comfy-test check       # Verify your environment is ready
pnpm comfy-test record      # Record a new test interactively (alias: recorder; needs a real terminal)
pnpm comfy-test plan --description "<what to test>"  # Non-interactive: print a plan for an agent to hand to playwright-test-generator
pnpm comfy-test transform <file>  # Transform raw codegen to conventions
pnpm comfy-test pr <file>   # Open a PR for a generated test
pnpm comfy-test list        # List available workflows
```

## For QA Testers

See the [Browser Tests README](../../browser_tests/README.md) for full setup instructions.

A test plan can prefill every setup answer in one copy-pastable command:

```bash
pnpm comfy-test record --workflow default --tags @canvas,@widget --feature-flags node_library_essentials_enabled:true --use-case test-plan-step --description "seed stays fixed across runs" --name fixed-seed
```

Supplied answers are confirmed and their prompts are skipped. Invalid values
show a warning and return to the corresponding prompt.

`pnpm comfy-test recorder` is an alias of `pnpm comfy-test record`; both accept
the same flags.

Record flags:

- `--distribution local` selects the local backend. `local` is the only distribution this fork supports.
- `--backend <url>` connects to a custom backend and implies a custom distribution. Use it for any host without a named distribution, such as `--backend https://nightly.engcomfy.com`. For `record` it takes precedence when `--distribution` is also supplied; `check` rejects the combination instead. (`custom` is the internal id `--backend` produces — it is not a value you can pass to `--distribution`.)
- `--workflow <name>`, `--tags <a,b>`, and `--feature-flags <key:value,...>` configure the recording.
- `--use-case <reproduce-bug|verify-change|test-plan-step|contribute>`, `--description <text>`, and `--name <slug>` describe and name it.
- `--pr <number>` verifies the checkout revision before recording and offers to switch safely. It fails closed when the PR cannot be verified, never switches a checkout with uncommitted changes, and only continues on another checkout when you explicitly choose that fallback.
- `--force` replaces an existing spec with the same name without asking. Without it, `record` asks before overwriting and refuses when stdin is closed.

## For Agents

`record` requires an interactive terminal and a human clicking a real
browser — it refuses to run under non-TTY stdin. Use `plan` instead:
non-interactive, no browser, no backend/dev-server dependency (it only
reads the filesystem and prints text). It validates your tags/workflow
and prints a plan block ready to hand to the `playwright-test-generator`
agent, which writes a
convention-compliant spec directly — then `comfy-test pr <file>` opens
the PR. See [Browser Tests README § For agents](../../browser_tests/README.md#for-agents)
for the full chain.

## Development

```bash
cd tools/test-recorder
pnpm build     # Compile TypeScript
pnpm dev       # Watch mode
```

Run unit tests from the repo root:

```bash
pnpm test:unit -- tools/test-recorder
```
