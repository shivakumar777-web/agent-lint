const IMPORT_RE = /(?:^|\s)@([A-Za-z0-9_./-]+\.(?:md|mdx|txt|json|ya?ml|toml|ts|tsx|js|mjs|py|rs|go))\b/g;

export default {
  id: "DRF001",
  name: "no-broken-file-imports",
  category: "drift",
  severity: "error",
  fixable: false,
  platforms: ["claude-code", "codex", "cursor", "copilot", "gemini"],
  summary: "Verify `@path/to/file` imports in CLAUDE.md/AGENTS.md actually exist in the repository.",
  docs: "Broken `@file` imports silently load nothing, leaving the agent without critical architecture or style instructions.",
  check(file, ctx) {
    if (file.kind === "mcp" || typeof ctx.fileExists !== "function") return [];
    const diagnostics = [];
    const lines = file.content.split(/\r?\n/);
    let inFence = false;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        continue;
      }
      if (inFence) continue;
      IMPORT_RE.lastIndex = 0;
      let m;
      while ((m = IMPORT_RE.exec(line)) !== null) {
        const refPath = m[1];
        if (!ctx.fileExists(refPath)) {
          diagnostics.push({
            ruleId: "DRF001",
            severity: "error",
            line: i + 1,
            column: m.index + 1,
            message: `Broken import \`@${refPath}\` — file does not exist in repository.`,
            help: "Update the path to the moved/renamed file or remove the stale `@import`.",
            fixable: false,
          });
        }
      }
    }
    return diagnostics;
  },
};
