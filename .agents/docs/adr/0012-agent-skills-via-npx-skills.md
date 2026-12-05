# Curated agent skill entries and vendored source packages

**Status:** Accepted. Supersedes [ADR 0011](./0011-agent-skills-as-submodules.md).

## Context

The repository uses third-party skill collections, but exposing every skill as a
top-level entry makes the agent-facing skill directory noisy. Agents should
start from the task routers and load only the specific skill needed.

## Decision

- Install only `ask-matt` and `pipeline-guide` as third-party skills with the
  skills CLI. Their installs are recorded in `skills-lock.json`; restore them
  with `npx skills@latest install`.
- Vendor the full
  [`mattpocock/skills`](https://github.com/mattpocock/skills) source package in
  `.agents/skills/matt-pocock-skills/` at commit
  `d81f3a183412e71a5b1e84ca21bc1a35eea03a60`, and the full
  [`glennfaison/github-agent-workflow`](https://github.com/glennfaison/github-agent-workflow)
  source package in `.agents/skills/github-agent-workflow/` at commit
  `29b0a8d38011ef12d554af276fa35a621c365f99`. Keep only `ask-matt` and
  `pipeline-guide` installed at the top level. Do not run the workflow
  package's link script or install all skills from either package into the
  top-level skills directory.
- Keep repository-specific skills directly in `.agents/skills/`:
  `component-template-authoring`, `livepage-code-review`,
  `page-template-authoring`, `page-template-design-review`, `typesafe-ai`, and
  `zip-branch-import`.
- The vendored packages are tracked snapshots, not submodules. The Matt
  Pocock snapshot preserves its upstream `AGENTS.md` to `CLAUDE.md` symlink.
  The skills CLI may also create relative links under `.claude/skills` and
  `.continue/skills` for supported agents.
- `.grok/`, which the skills CLI may write, is not committed.

## Consequences

- The top-level directory exposes two entry skills and the explicitly listed
  repository-specific skills. The packages' other skills remain available in
  the vendored source without being installed as separate top-level entries.
- To update a package, review and vendor a chosen upstream commit, update its
  pinned commit above, and refresh only its entry skill in the skills lock.
- Changes to third-party skills are made upstream, then brought in by updating
  the relevant install or vendor snapshot.
