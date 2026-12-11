# AgentLint Contributor Instructions

- Runtime: Node.js 20+ ESM with **zero runtime dependencies**.
- Run the test suite with `npm run test` and self-lint with `npm run lint`.
- Every lint rule lives in its own file under `src/rules/<category>/<RULE_ID>-<slug>.mjs` and is registered in `src/rules/index.mjs`.
- Rules must stay browser-compatible (do not import `node:fs` or `node:path` inside rule files; use `ctx.fileExists`, `ctx.packageManager`, `ctx.npmScripts`, and `ctx.allFiles`).
- Every new rule requires positive, negative, and (if fixable) auto-fix tests in `test/agent-lint.test.mjs`.
