// DRF005 — flag Python tool commands in CLAUDE.md / AGENTS.md that contradict
// the repository's configured toolchain (uv / ruff). Browser-compatible: no
// `node:` imports.

const PIP_INSTALL_RE = /\b(?:pip|pip3)\s+install\b/g;
const FLAKE8_RE = /\bflake8\b/g;

export default {
  id: "DRF005",
  name: "python-toolchain-drift",
  category: "drift",
  severity: "warning",
  fixable: false,
  platforms: ["all"],
  summary: "Detect Python tool commands in agent instructions that contradict the repository's configured toolchain (uv / ruff).",
  docs: "If the repo is managed with uv (`uv.lock` present) but `CLAUDE.md` tells the agent to run `pip install`, the agent bypasses the lockfile and installs mismatched versions. Likewise, a repo that configures ruff in `pyproject.toml` should lint with `ruff check`, not `flake8`.",
  check(file, ctx) {
    const base = file.path.split("/").pop().toLowerCase();
    if (base !== "claude.md" && base !== "agents.md") return [];
    const tc = ctx.pythonToolchain || null;
    if (!tc) return [];
    const diagnostics = [];
    const lines = file.content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (tc.usesUv) {
        PIP_INSTALL_RE.lastIndex = 0;
        let m;
        while ((m = PIP_INSTALL_RE.exec(line)) !== null) {
          diagnostics.push({
            ruleId: "DRF005",
            severity: "warning",
            line: i + 1,
            column: m.index + 1,
            message: `Repository uses uv (\`uv.lock\` detected), but instructions reference \`${m[0]}\`.`,
            help: "Use `uv pip install` or `uv add` so installs stay inside the uv-managed environment.",
            fixable: false,
          });
        }
      }
      if (tc.usesRuff) {
        FLAKE8_RE.lastIndex = 0;
        let m;
        while ((m = FLAKE8_RE.exec(line)) !== null) {
          diagnostics.push({
            ruleId: "DRF005",
            severity: "warning",
            line: i + 1,
            column: m.index + 1,
            message: "Repository configures ruff in `pyproject.toml`, but instructions reference `flake8`.",
            help: "Use `ruff check` to match the repository's configured linter.",
            fixable: false,
          });
        }
      }
    }
    return diagnostics;
  },
};
