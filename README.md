<div align="center">

<a href="https://shivakumar777-web.github.io/agent-lint/">
  <img src="docs/assets/banner.svg" alt="AgentLint — Zero-dependency linter for AI coding agent configs" width="100%" />
</a>

<br />

[![npm version](https://img.shields.io/npm/v/agent-config-lint?style=flat-square&color=6366f1&logo=npm)](https://www.npmjs.com/package/agent-config-lint)
[![npm downloads](https://img.shields.io/npm/dm/agent-config-lint?style=flat-square&color=10b981)](https://www.npmjs.com/package/agent-config-lint)
[![CI](https://img.shields.io/github/actions/workflow/status/shivakumar777-web/agent-lint/ci.yml?style=flat-square&logo=github&label=CI)](https://github.com/shivakumar777-web/agent-lint/actions/workflows/ci.yml)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-34d399?style=flat-square)](package.json)
[![Built-in Rules](https://img.shields.io/badge/rules-25-38bdf8?style=flat-square)](#built-in-rules-25-rules-across-4-pillars)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)
[![Good First Issues](https://img.shields.io/github/issues/shivakumar777-web/agent-lint/good%20first%20issue?style=flat-square&color=a855f7&label=good%20first%20issues)](https://github.com/shivakumar777-web/agent-lint/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22)

<p>
  <strong>ESLint for AI coding agents.</strong><br />
  Security, schema, codebase-drift, and token-budget linting for <code>CLAUDE.md</code>, <code>AGENTS.md</code>, <code>GEMINI.md</code>, <code>SKILL.md</code>, <code>.cursor/rules/*.mdc</code>, Copilot, and <code>.mcp.json</code> in <strong>&lt; 50ms</strong>.
</p>

<p>
  <a href="https://shivakumar777-web.github.io/agent-lint/"><strong>Live Playground →</strong></a>
  &nbsp;·&nbsp;
  <a href="#quick-start">Quick Start</a>
  &nbsp;·&nbsp;
  <a href="#built-in-rules-25-rules-across-4-pillars">25 Rules</a>
  &nbsp;·&nbsp;
  <a href="#2-github-action">GitHub Action</a>
  &nbsp;·&nbsp;
  <a href="#3-built-in-mcp-server-let-your-coding-agent-lint-itself">MCP Server</a>
  &nbsp;·&nbsp;
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

<br />

<img src="docs/assets/terminal-demo.svg" alt="AgentLint CLI terminal demo showing security, schema, and drift findings plus auto-fix" width="94%" />

</div>

<br />

> **Try it right now with zero install and zero login:**
> **[Open the 100% Client-Side Web Playground & Public GitHub Repo Scanner →](https://shivakumar777-web.github.io/agent-lint/)**

---

## One Zero-Dependency Engine, Four Surfaces

Because every rule in `src/rules/` is pure browser-compatible ESM with **0 runtime dependencies**, a single rule file automatically powers all four surfaces:

```mermaid
flowchart LR
  A["src/engine.mjs<br/>25 Rules · 0 Dependencies"] --> B["CLI<br/>npx agent-config-lint ."]
  A --> C["GitHub Action<br/>SARIF 2.1.0 & PR Annotations"]
  A --> D["stdio MCP Server<br/>agent-lint --mcp"]
  A --> E["Web Playground<br/>100% Client-Side Scanner"]
```

---

## Why AgentLint?

AI coding agents follow your repo's instruction and MCP files literally—and fail silently when they rot, exceed context caps, or get poisoned:

| Capability | `agent-lint` | Typical Schema Linters |
| :--- | :---: | :---: |
| **Zero runtime dependencies (< 50ms startup)** | **Yes** | Often Rust toolchain or heavy deps |
| **Hidden Unicode / Trojan Source prompt-injection guard (`SEC001`)** | **Yes (`--fix`)** | No |
| **Hardcoded secrets, `curl \| sh`, unpinned `npx -y` & plain `http://` MCP guard** | **Yes** | Partial |
| **Cross-file drift: broken `@imports`, lockfile mismatch, missing npm scripts** | **Yes (`--fix`)** | Partial |
| **Cross-file `Always` vs `Never` contradiction detector (`DRF004`)** | **Yes** | Rarely |
| **Context cliff & token budget audit (40K char / 200-line `MEMORY.md`)** | **Yes** | Rarely |
| **Built-in stdio MCP Server (`agent-lint --mcp`)** | **Yes** | Rarely |
| **Live Browser Playground + Public GitHub `owner/repo` Scanner** | **Yes** | Rarely |
| **1-File = 1-Rule contributor architecture (Node + Browser shared)** | **Yes** | Complex multi-crate |

---

## Quick Start

### 1. CLI (Node.js 20+, zero install)

```bash
npx agent-config-lint .
```

Useful flags:

```bash
npx agent-config-lint .                 # Pretty terminal report + A+..F Health Grade
npx agent-config-lint --fix .           # Auto-fix hidden Unicode, kebab-case names, frontmatter typos, PM drift
npx agent-config-lint --strict .        # Fail CI on warnings as well as errors
npx agent-config-lint --format sarif .  # SARIF 2.1.0 for GitHub Code Scanning
npx agent-config-lint --format github . # GitHub Actions inline PR annotations
npx agent-config-lint --format json .   # Machine-readable JSON report
npx agent-config-lint explain SEC001    # Detailed explanation & remediation for any rule
npx agent-config-lint rules             # List all 25 built-in rules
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

Add to `.mcp.json` or your Claude Code / Cursor / Codex MCP settings:

```json
{
  "mcpServers": {
    "agent-lint": {
      "command": "npx",
      "args": ["-y", "agent-config-lint@1.0.0", "--mcp"]
    }
  }
}
```

Exposes 4 MCP tools: `lint_repo`, `lint_text`, `explain_rule`, and `list_rules`.

---

## Built-in Rules (25 Rules Across 4 Pillars)

| Pillar | Rule ID | Severity | Auto-Fix | What It Catches |
| :--- | :--- | :---: | :---: | :--- |
| **Security** | `SEC001` | error | Yes | Hidden zero-width / bidi override / Unicode Tag prompt injection |
| **Security** | `SEC002` | error | — | Hardcoded API keys (`sk-`, `ghp_`, `AKIA`, `AIza`, `xoxb-`, private keys) |
| **Security** | `SEC003` | error | — | Remote `curl \| sh` / `wget \| bash` / `eval $(curl ...)` pipes |
| **Security** | `SEC004` | warning | — | `--dangerously-skip-permissions`, wildcard `"*"` auto-approvals, force-push `main` |
| **Security** | `SEC005` | warning | — | Unpinned `npx`/`uvx` packages in `.mcp.json` (supply-chain rug-pull risk) |
| **Security** | `SEC006` | warning | — | Literal `$VAR` placeholders in static MCP HTTP headers |
| **Security** | `SEC008` | warning | — | Plain `http://` URLs for remote (non-loopback) MCP servers in `.mcp.json` |
| **Security** | `SEC007` | warning | — | Hardcoded exfiltration webhook URLs (webhook.site, requestbin, ngrok.io, pipedream.net) |
| **Security** | `SEC009` | warning | — | Prompt-injection override phrases and long hidden `<!-- -->` comment directives |
| **Schema** | `SCH001` | error | Yes | Missing/invalid `SKILL.md` YAML frontmatter or non-kebab-case `name` |
| **Schema** | `SCH002` | warning | Yes | Silently ignored frontmatter typos (`allowed_tools` → `allowed-tools`, `always_apply` → `alwaysApply`) |
| **Schema** | `SCH003` | error | — | Invalid MCP JSON, missing `mcpServers`, missing `command`/`url` transport |
| **Schema** | `SCH004` | warning | — | Cursor `.mdc` rules missing activation trigger (`description`, `globs`, or `alwaysApply`) |
| **Schema** | `SCH005` | error | — | Duplicate `name:` across `SKILL.md` or subagent files |
| **Drift** | `DRF001` | error | — | Broken `@path/to/file` imports that no longer exist in the repo |
| **Drift** | `DRF002` | warning | Yes | Package manager mismatch between lockfile (`pnpm`/`yarn`/`bun`/`npm`) and instructions |
| **Drift** | `DRF003` | error | — | `npm run <script>` referencing a script missing from `package.json` |
| **Drift** | `DRF004` | warning | — | Contradictory `Always <action>` vs `Never <action>` directives across agent files |
| **Drift** | `DRF006` | error | — | Broken relative markdown links in agent instruction files |
| **Budget** | `BUD001` | error/warn | — | Claude Code 40,000-char truncation cliff and 256 KB hard file cap |
| **Budget** | `BUD002` | warning | — | `MEMORY.md` 200-line / 25 KB session-load cap |
| **Budget** | `BUD003` | warning | — | Always-loaded instruction files exceeding 3,000 estimated tokens |
| **Budget** | `BUD004` | warning | — | Vague `SKILL.md` descriptions (< 30 chars) that fail to trigger agents |
| **Budget** | `BUD005` | warning | — | Large instruction blocks duplicated across `CLAUDE.md` and `AGENTS.md` |
| **Budget** | `BUD006` | warning | — | Fenced code blocks longer than 80 lines in always-loaded instruction files |

---

## Contributing (Add a Rule in 5 Minutes)

We designed `agent-lint` to be effortless to contribute to: **1 file = 1 rule**, zero dependencies, instant `node --test` feedback.

1. Pick an open [`good first issue`](https://github.com/shivakumar777-web/agent-lint/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) or [`help wanted`](https://github.com/shivakumar777-web/agent-lint/issues?q=is%3Aissue+is%3Aopen+label%3A%22help+wanted%22) rule ticket.
2. Follow the 4-step rule template in [CONTRIBUTING.md](CONTRIBUTING.md).
3. Run `npm run test` and `npm run lint` and open a PR!

### Contributors

<a href="https://github.com/shivakumar777-web/agent-lint/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=shivakumar777-web/agent-lint" alt="AgentLint contributors" />
</a>

## License

[MIT](LICENSE)
