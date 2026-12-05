#!/usr/bin/env node
import { spawnSync } from "node:child_process"
import { readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const templatePath = path.join(root, ".github", "pull_request_template.md")

function usage() {
  return `Usage:
  node scripts/prepare-pr-body.mjs --summary "<change and reason>" [checks] [options]

Checks (choose only those relevant to this PR):
  --lint                    Run npm run lint
  --types                   Run npx tsc --noEmit
  --categories              Run npm run check:test-categories
  --build                   Run npm run build
  --jest <selector>         Add a Jest path or selector; may be repeated
  --playwright <selector>   Add a Playwright path or selector; may be repeated
  --node-test <selector>    Add a Node.js test file; may be repeated

Options:
  --baseline-note <note>    Record a known baseline failure; may be repeated
  --output <path>           Write the rendered PR body to a file instead of stdout
  --help                    Show this help

Example:
  node scripts/prepare-pr-body.mjs --summary "Move editor framing into PageViewport." \\
    --jest __tests__/integration/page-viewport.test.tsx \\
    --playwright __tests__/browser/page-viewport.spec.ts --lint --output /tmp/pr-body.md
`
}

function parseArgs(args) {
  const parsed = {
    summary: "",
    lint: false,
    types: false,
    categories: false,
    build: false,
    jest: [],
    playwright: [],
    nodeTests: [],
    baselineNotes: [],
    output: "",
    help: false,
  }

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index]
    if (arg === "--help" || arg === "-h") {
      parsed.help = true
      continue
    }
    if (arg === "--lint" || arg === "--types" || arg === "--categories" || arg === "--build") {
      parsed[arg.slice(2)] = true
      continue
    }

    const value = args[index + 1]
    if (!value || value.startsWith("--")) {
      throw new Error(`Missing value for ${arg}.`)
    }
    index += 1

    if (arg === "--summary") parsed.summary = value
    else if (arg === "--jest") parsed.jest.push(value)
    else if (arg === "--playwright") parsed.playwright.push(value)
    else if (arg === "--node-test") parsed.nodeTests.push(value)
    else if (arg === "--baseline-note") parsed.baselineNotes.push(value)
    else if (arg === "--output") parsed.output = value
    else throw new Error(`Unknown option: ${arg}`)
  }

  if (parsed.help) return parsed
  if (!parsed.summary.trim()) throw new Error("Provide a concise change summary with --summary.")
  if (
    !parsed.lint &&
    !parsed.types &&
    !parsed.categories &&
    !parsed.build &&
    parsed.jest.length === 0 &&
    parsed.playwright.length === 0 &&
    parsed.nodeTests.length === 0
  ) {
    throw new Error("Select at least one relevant check.")
  }
  return parsed
}

function markdownInlineCode(value) {
  const backtickRuns = value.match(/`+/g) ?? []
  const delimiter = "`".repeat(Math.max(1, ...backtickRuns.map((run) => run.length + 1)))
  const padding = value.startsWith("`") || value.endsWith("`") ? " " : ""
  return `${delimiter}${padding}${value}${padding}${delimiter}`
}

export function renderPullRequestBody(template, { summary, checks, baselineNotes = [] }) {
  const testing = [
    ...checks.map(({ command, status, exitCode }) => {
      const result = status === "passed" ? "passed" : `failed (exit code ${exitCode ?? "unavailable"})`
      return `- ${markdownInlineCode(command)} — ${result}.`
    }),
    ...baselineNotes.map((note) => `- Baseline note: ${note}`),
  ].join("\n")

  const injectAfterComment = (source, heading, content) => {
    const headingIndex = source.indexOf(`## ${heading}`)
    if (headingIndex === -1) throw new Error(`PR template is missing the "## ${heading}" heading.`)
    const nextHeadingIndex = source.indexOf("\n## ", headingIndex + 3)
    const commentStart = source.indexOf("<!--", headingIndex)
    const commentEnd = source.indexOf("-->", commentStart)
    if (
      commentStart === -1 ||
      commentEnd === -1 ||
      (nextHeadingIndex !== -1 && (commentStart > nextHeadingIndex || commentEnd > nextHeadingIndex))
    ) {
      throw new Error(`PR template is missing its guidance comment under "## ${heading}".`)
    }
    const insertionIndex = commentEnd + 3
    return `${source.slice(0, insertionIndex)}\n\n${content}${source.slice(insertionIndex)}`
  }

  const withSummary = injectAfterComment(template, "Summary", summary.trim())
  return injectAfterComment(
    withSummary,
    "Testing",
    testing || "No validation checks were selected.",
  )
}

function runCheck(command, args) {
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: "utf8",
    stdio: ["inherit", process.stderr.fd, process.stderr.fd],
  })
  const status = result.status === 0 ? "passed" : "failed"
  const exitCode = result.status
  if (result.error) {
    console.error(`${command} could not start: ${result.error.message}`)
  }
  return { command: [command, ...args].join(" "), status, exitCode }
}

function collectChecks(options) {
  const checks = []
  if (options.lint) checks.push(runCheck("npm", ["run", "lint"]))
  if (options.types) checks.push(runCheck("npx", ["tsc", "--noEmit"]))
  if (options.categories) checks.push(runCheck("npm", ["run", "check:test-categories"]))
  if (options.build) checks.push(runCheck("npm", ["run", "build"]))
  if (options.jest.length > 0) {
    checks.push(runCheck("npm", ["test", "--", "--runInBand", ...options.jest]))
  }
  if (options.playwright.length > 0) {
    checks.push(runCheck("npx", ["playwright", "test", ...options.playwright]))
  }
  if (options.nodeTests.length > 0) {
    checks.push(runCheck("node", ["--test", ...options.nodeTests]))
  }
  return checks
}

function main() {
  const options = parseArgs(process.argv.slice(2))
  if (options.help) {
    console.log(usage())
    return
  }

  const branchCheck = runCheck("node", ["scripts/check-branch-name.mjs"])
  const checks = [branchCheck, ...collectChecks(options)]
  const template = readFileSync(templatePath, "utf8")
  const body = renderPullRequestBody(template, {
    summary: options.summary,
    checks,
    baselineNotes: options.baselineNotes,
  })

  if (options.output) {
    const outputPath = path.resolve(options.output)
    writeFileSync(outputPath, body)
    console.error(`PR body written to ${outputPath}`)
  } else {
    console.log(body)
  }

  if (checks.some(({ status }) => status !== "passed")) process.exitCode = 1
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isDirectRun) {
  try {
    main()
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}
