import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import { renderPullRequestBody } from "./prepare-pr-body.mjs"

const template = readFileSync(new URL("../.github/pull_request_template.md", import.meta.url), "utf8")

test("renders summary and exact check results into the repository template", () => {
  const body = renderPullRequestBody(template, {
    summary: "Move editor framing into PageViewport.",
    checks: [
      { command: "npm run lint", status: "passed", exitCode: 0 },
      {
        command: "npm test -- --runInBand __tests__/integration/page-viewport.test.tsx",
        status: "failed",
        exitCode: 1,
      },
      { command: "npm test -- `selector`", status: "passed", exitCode: 0 },
    ],
  })

  assert.match(body, /## Summary/)
  assert.match(body, /Move editor framing into PageViewport\./)
  assert.match(body, /## Testing/)
  assert.match(body, /`npm run lint` — passed\./)
  assert.match(body, /`npm test -- --runInBand __tests__\/integration\/page-viewport\.test\.tsx` — failed \(exit code 1\)\./)
  assert.match(body, /`` npm test -- `selector` `` — passed\./)
  assert.match(body, /## Checklist/)
  assert.match(body, /- \[ \] `npm run lint` and the relevant `npm test` selectors pass/)
  assert.ok(body.indexOf("## Summary") < body.indexOf("## Testing"))
  assert.ok(body.indexOf("## Testing") < body.indexOf("## Checklist"))
})

test("records baseline notes without marking review checklists automatically", () => {
  const body = renderPullRequestBody(template, {
    summary: "A focused change.",
    checks: [{ command: "npm run lint", status: "passed", exitCode: 0 }],
    baselineNotes: ["`npx tsc --noEmit` reports existing test typing errors on develop."],
  })

  assert.match(body, /Baseline note: `npx tsc --noEmit` reports existing test typing errors on develop\./)
  assert.match(body, /- \[ \] Known baseline failures are recorded separately/)
})

test("does not use a later section's comment when the current section's comment is missing", () => {
  const templateWithoutSummaryComment = template.replace(/<!--[\s\S]*?-->/, "")

  assert.throws(
    () =>
      renderPullRequestBody(templateWithoutSummaryComment, {
        summary: "A focused change.",
        checks: [{ command: "npm run lint", status: "passed", exitCode: 0 }],
      }),
    /missing its guidance comment under "## Summary"/,
  )
})
