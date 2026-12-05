# Agent guidance

This file is the entry point. It points at the rest of the agent-facing
documentation, which lives under [`.agents/`](./.agents/).

## Session start (required)

**Before creating any branch or pull request, read [`.agents/docs/BRANCH-NAMES.md`](./.agents/docs/BRANCH-NAMES.md) in full.** Every agent, bot, and human must use a gitflow name. Do not open a PR until the head branch matches an allowed pattern.

**Before making any commit, read the [evergreen rule](./.agents/docs/AGENT-WORKFLOW.md#Finish): never close an issue labeled `evergreen`.** That label marks an issue that must stay open across releases; raise the conflict to a human instead of closing it.

The git hooks in `scripts/git-hooks/` are enabled by `npm install` / `npm ci` (the `prepare` script runs `scripts/setup-git-hooks.mjs`). Do not configure them by hand. Running any `npm run dev|build|start|test*` script re-enables them too, so an install that skipped `prepare` (`npm ci --ignore-scripts`) repairs itself. If `npm run check:hooks` still reports that hooks would not run, run `npm run setup:hooks`.

- `pre-commit` lints the staged JS/TS files with ESLint (warnings fail too).
- `commit-msg` checks the branch name against [BRANCH-NAMES.md](./.agents/docs/BRANCH-NAMES.md).
- `pre-push` checks the branch name and runs the smoke tests (`npm run test:smoke`), never the long suites.

Do not bypass them with `--no-verify`. A failing hook is the signal to fix the change.

## Skills

Start with one of these entry skills; do not preload every skill in the repo:

- [`/ask-matt`](./.agents/skills/ask-matt/SKILL.md) routes engineering work:
  planning, grilling, implementation, diagnosis, architecture, and review. Its
  source package is vendored at
  [`.agents/skills/matt-pocock-skills/`](./.agents/skills/matt-pocock-skills/).
- [`/pipeline-guide`](./.agents/skills/pipeline-guide/SKILL.md) routes GitHub
  issue and pull-request workflow work. Its source package is vendored at
  [`.agents/skills/github-agent-workflow/`](./.agents/skills/github-agent-workflow/).

Other repository-specific skills remain directly available:

- [`component-template-authoring`](./.agents/skills/component-template-authoring/SKILL.md)
- [`livepage-code-review`](./.agents/skills/livepage-code-review/SKILL.md)
- [`page-template-authoring`](./.agents/skills/page-template-authoring/SKILL.md)
- [`page-template-design-review`](./.agents/skills/page-template-design-review/SKILL.md)
- [`typesafe-ai`](./.agents/skills/typesafe-ai/SKILL.md)
- [`zip-branch-import`](./.agents/skills/zip-branch-import/SKILL.md)

The skills CLI lockfile installs only the two entry skills. Restore them with
`npx skills@latest install`; do not install every skill from either package.
Both source packages are vendored at the commits recorded in [ADR 0012](./.agents/docs/adr/0012-agent-skills-via-npx-skills.md).
Refresh each package as a whole, and refresh only its corresponding entry skill
through the skills CLI. Never edit installed or vendored skills in this
repository; change them upstream and update the install or vendor snapshot.

## GitHub workflow

Use `/pipeline-guide` as the index for this package. Read the selected skill's
contract and process before using it. Do not copy its skill catalogue or
workflow details into this file.

### Settings

These are the key-value inputs the pipeline skills read. Override one per run
with a `key=value` pair on a line of its own; leaving it out keeps the default.

- `pr_base_branch`: develop
- `app_url`: https://livepagecrafter-dev.vercel.app
- `merge_method`: squash
- `human_reviewer`: glennfaison
- `build_cmd`: npm run build
- `git_hooks_path`: scripts/git-hooks
- `repo_guidance`: AGENTS.md
- `trusted_authors`: glennfaison, faihundred, claude, copilot, kilo, kilo-code-bot[bot]
- `max_depth`: 1

`trusted_authors` is a comma-separated list of exact logins, written as the API
shows them. The agent's GitHub App account is `kilo-code-bot[bot]`, with the
`[bot]` suffix. `*` is not a wildcard and matches nothing. A scheduler prompt
that passes its own `trusted_authors` replaces this value, so keep the two in
step.

The skills need an authenticated `gh` with write access, `jq` and Node.js.
`gh` 2.72 or newer also reads the issues GitHub links to a PR; an older `gh`
reads only the PR description.

## Repository guidance

These files hold this repository's contributor rules: how to scope and verify a
task, the branch-name rules, the PR format, and the code conventions.

- [`.agents/docs/AGENT-WORKFLOW.md`](./.agents/docs/AGENT-WORKFLOW.md) — scope,
  verify, and finish a task
- [`.agents/docs/CONVENTIONS.md`](./.agents/docs/CONVENTIONS.md) — how the code
  should look
- [`.agents/docs/BRANCH-NAMES.md`](./.agents/docs/BRANCH-NAMES.md) — **required reading before any branch or PR**; allowed names and enforcement
- [`.agents/docs/TESTING.md`](./.agents/docs/TESTING.md) — test categories, what
  belongs in smoke, and CI job order
- [`.agents/docs/PR-FORMAT.md`](./.agents/docs/PR-FORMAT.md) — how to close
  issues and target a branch in a PR body

## README.md is user-facing and hand-maintained

`README.md` is a hand-maintained project overview (features, setup, development
commands, layout, exports, templates, security). It is not a place for
agent-written process or guidance content.

**Agents must not add new sections, footnotes, or links to `README.md`** unless
the change is a genuine user-facing feature, setup step, or development command.

Agent guidance belongs in `AGENTS.md` or `.agents/docs/`. If a section has already
been added to `README.md` by an agent and is out of scope, remove it rather than
kept "for completeness".


## Observability

See [`.agents/docs/OBSERVABILITY.md`](./.agents/docs/OBSERVABILITY.md) for what is tracked, privacy choices (canvas content masked), and free-tier limits.
