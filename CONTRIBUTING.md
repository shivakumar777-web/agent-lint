# Contributing to AgentLint

Adding a new rule to `agent-lint` takes **5 minutes** because every rule is **one self-contained, zero-dependency file**.

## Add a New Rule in 3 Steps

1. **Create your rule file** in `src/rules/<category>/<RULE_ID>-<slug>.mjs` (`security`, `schema`, `drift`, or `budget`):

```js
export default {
  id: "SEC007",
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
3. **Add unit tests** in `test/agent-lint.test.mjs` and run:

```bash
npm run test
npm run lint
```

> **Rule of thumb:** Keep rule files 100% browser-compatible (no `node:fs` imports inside `src/rules/`) so your rule automatically works in the CLI, GitHub Action, MCP Server, AND the live Web Playground!
