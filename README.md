# AgentLint

[![CI](https://github.com/shivakumar777-web/agent-lint/actions/workflows/ci.yml/badge.svg)](https://github.com/shivakumar777-web/agent-lint/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](package.json)
[![Live Playground](https://img.shields.io/badge/Playground-Live%20Web%20Scanner-8b5cf6.svg)](https://shivakumar777-web.github.io/agent-lint/)

**Zero-dependency security, schema, codebase-drift, and token-budget linter for AI coding agent configs.**

Validates `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `SKILL.md`, `.cursor/rules/*.mdc`, `.cursorrules`, `.github/copilot-instructions.md`, `MEMORY.md`, and `.mcp.json` in **< 50ms** — as a **CLI**, **GitHub Action (SARIF 2.1.0)**, **stdio MCP Server**, and **100% client-side Web Playground + GitHub Repo Scanner**.

> **Try it instantly in your browser (no install, no login):**
> **[Open the Live Playground & GitHub Repo Scanner →](https://shivakumar777-web.github.io/agent-lint/)**

---

## Why AgentLint?

AI coding agents follow your repo's instruction and MCP files literally—and fail silently when they rot or get poisoned:

| Capability | `agent-lint` | Typical Schema Linters |
| :--- | :---: | :---: |
| **Zero runtime dependencies (< 50ms startup)** | Yes | Often Rust toolchain or heavy deps |
| **Hidden Unicode / Trojan Source prompt-injection guard (`SEC001`)** | Yes (`--fix`) | No |
| **Hardcoded secrets, `curl \| sh`, unpinned `npx -y` MCP rug-pull guard** | Yes | Partial |
| **Cross-file drift: broken `@imports`, lockfile mismatch, missing npm scripts** | Yes (`--fix`) | Partial |
| **Cross-file `Always` vs `Never` contradiction detector (`DRF004`)** | Yes | Rarely |
| **Context cliff & token budget audit (40K char / 200-line `MEMORY.md`)** | Yes | Rarely |
| **Built-in stdio MCP Server (`agent-lint --mcp`)** | Yes | Rarely |
| **Live Browser Playground + Public GitHub `owner/repo` Scanner** | Yes | Rarely |
| **1-File = 1-Rule contributor architecture (Node + Browser shared)** | Yes | Complex multi-crate |

---

## Quick Start

### 1. CLI (Node.js 20+, zero install via git or local clone)

```bash
git clone https://github.com/shivakumar777-web/agent-lint.git
cd agent-lint
node bin/agent-lint.mjs /path/to/your-repo
```

Useful flags:

```bash
agent-lint .                      # Pretty terminal report + A+..F Health Grade
agent-lint --fix .                # Auto-fix hidden Unicode, kebab-case names, frontmatter typos, PM drift
agent-lint --strict .             # Fail CI on warnings as well as errors
agent-lint --format sarif .       # SARIF 2.1.0 for GitHub Code Scanning
agent-lint --format github .      # GitHub Actions inline PR annotations
agent-lint --format json .        # Machine-readable JSON report
agent-lint explain SEC001         # Detailed explanation & remediation for any rule
agent-lint rules                  # List all 19 built-in rules
```

### 2. GitHub Action

```yaml
name: AgentLint
on: [push, pull_request]
jobs:
  lint-agents:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: shivakumar777-web/agent-lint@main
        with:
          path: "."
          strict: "true"
          sarif-file: "agent-lint.sarif"
```

### 3. Built-in MCP Server (Let Your Coding Agent Lint Itself)

Add to `.mcp.json` or Claude Code / Cursor / Codex MCP settings:

```json
{
  "mcpServers": {
    "agent-lint": {
      "command": "node",
      "args": ["/path/to/agent-lint/bin/agent-lint.mjs", "--mcp"]
    }
  }
}
```

Exposes 4 MCP tools: `lint_repo`, `lint_text`, `explain_rule`, `list_rules`.

---

## Built-in Rules (19 Rules Across 4 Pillars)

| Category | Rule ID | Severity | Auto-Fix | What It Catches |
| :--- | :--- | :---: | :---: | :--- |
| **Security** | `SEC001` | error | Yes | Hidden zero-width / bidi override / Unicode Tag prompt injection |
| **Security** | `SEC002` | error | — | Hardcoded API keys (`sk-`, `ghp_`, `AKIA`, `AIza`, `xoxb-`, private keys) |
| **Security** | `SEC003` | error | — | Remote `curl \| sh` / `wget \| bash` / `eval $(curl ...)` pipes |
| **Security** | `SEC004` | warning | — | `--dangerously-skip-permissions`, wildcard `"*"` auto-approvals, force-push `main` |
| **Security** | `SEC005` | warning | — | Unpinned `npx`/`uvx` packages in `.mcp.json` (supply-chain rug-pull risk) |
| **Security** | `SEC006` | warning | — | Literal `$VAR` placeholders in static MCP HTTP headers |
| **Schema** | `SCH001` | error | Yes | Missing/invalid `SKILL.md` YAML frontmatter or non-kebab-case `name` |
| **Schema** | `SCH002` | warning | Yes | Silently ignored frontmatter typos (`allowed_tools` → `allowed-tools`, `always_apply` → `alwaysApply`) |
| **Schema** | `SCH003` | error | — | Invalid MCP JSON, missing `mcpServers`, missing `command`/`url` transport |
| **Schema** | `SCH004` | warning | — | Cursor `.mdc` rules missing activation trigger (`description`, `globs`, or `alwaysApply`) |
| **Schema** | `SCH005` | error | — | Duplicate `name:` across `SKILL.md` or subagent files |
| **Drift** | `DRF001` | error | — | Broken `@path/to/file` imports that no longer exist in the repo |
| **Drift** | `DRF002` | warning | Yes | Package manager mismatch between lockfile (`pnpm`/`yarn`/`bun`/`npm`) and instructions |
| **Drift** | `DRF003` | error | — | `npm run <script>` referencing a script missing from `package.json` |
| **Drift** | `DRF004` | warning | — | Contradictory `Always <action>` vs `Never <action>` directives across agent files |
| **Budget** | `BUD001` | error/warn | — | Claude Code 40,000-char truncation cliff and 256 KB hard file cap |
| **Budget** | `BUD002` | warning | — | `MEMORY.md` 200-line / 25 KB session-load cap |
| **Budget** | `BUD003` | warning | — | Always-loaded instruction files exceeding 3,000 estimated tokens |
| **Budget** | `BUD004` | warning | — | Vague `SKILL.md` descriptions (< 30 chars) that fail to trigger agents |

---

## Contributing (Add a Rule in 5 Minutes!)

We designed `agent-lint` specifically to be joyful to contribute to: **1 file = 1 rule**, zero dependencies, instant `node --test` feedback. Check [CONTRIBUTING.md](CONTRIBUTING.md) and our [`good first issue`](https://github.com/shivakumar777-web/agent-lint/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) list to pick a rule!

## License

[MIT](LICENSE)
