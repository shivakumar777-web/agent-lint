# Contributing to AgentLint

Adding a new rule to `agent-lint` takes **5 minutes** because every rule is **one self-contained, zero-dependency file**.

Looking for a place to start? Browse open [`good first issue`](https://github.com/shivakumar777-web/agent-lint/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) and [`help wanted`](https://github.com/shivakumar777-web/agent-lint/issues?q=is%3Aissue+is%3Aopen+label%3A%22help+wanted%22) issues and leave a quick comment before opening a PR.

## Add a New Rule in 4 Steps

1. **Create your rule file** in `src/rules/<category>/<RULE_ID>-<slug>.mjs` (`security`, `schema`, `drift`, or `budget`):

```js
export default {
  id: "SEC009",
  name: "my-rule-name",
  category: "security",
  severity: "warning", // "error" | "warning"
  fixable: false,
  platforms: ["all"],  // or ["claude-code", "cursor", "codex", "copilot", "gemini", "mcp"]
  summary: "One-line summary shown in CLI and docs.",
  docs: "Detailed rationale and remediation guidance.",
  check(file, ctx) {
    // Return array of { ruleId, severity, line, column, message, help, fixable }
    return [];
  },
  // Optional: fix(file, ctx) { return updatedContent; }
};
```

2. **Register it** in `src/rules/index.mjs` (import + add to `RULES`).
3. **Update docs & playground count** in `README.md` (rules table + total count), `docs/index.html`, and `docs/app.mjs`.
4. **Add positive & negative unit tests** in `test/agent-lint.test.mjs` and verify locally:

```bash
npm run test
npm run lint
node bin/agent-lint.mjs rules
```

> **Rule of thumb:** Keep rule files 100% browser-compatible (no `node:fs` or other `node:` imports inside `src/rules/`) so your rule automatically works in the CLI, GitHub Action, MCP Server, AND the live Web Playground!

## AI-Assisted Contributions

AI-assisted PRs (Claude Code, Codex, Cursor, Copilot, etc.) are welcome as long as:
- You disclose AI assistance in the PR description.
- You personally review the diff and run `npm run test` and `npm run lint` locally before submitting.
- The PR stays tightly scoped to the issue (no unrelated refactors or formatting churn).
