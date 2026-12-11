const PM_CMD_RE = /\b(npm|pnpm|yarn|bun)\s+(install|add|run|test|exec|ci)\b/g;

export default {
  id: "DRF002",
  name: "consistent-package-manager",
  category: "drift",
  severity: "warning",
  fixable: true,
  platforms: ["all"],
  summary: "Detect package manager commands in agent instructions that contradict the repository's lockfile.",
  docs: "If your repo uses `pnpm-lock.yaml` but `CLAUDE.md` tells the agent to run `npm install`, the agent will create a conflicting `package-lock.json` and install mismatched versions.",
  check(file, ctx) {
    if (file.kind === "mcp" || !ctx.packageManager) return [];
    const expected = ctx.packageManager;
    const diagnostics = [];
    const lines = file.content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      PM_CMD_RE.lastIndex = 0;
      let m;
      while ((m = PM_CMD_RE.exec(line)) !== null) {
        const used = m[1];
        if (used !== expected) {
          diagnostics.push({
            ruleId: "DRF002",
            severity: "warning",
            line: i + 1,
            column: m.index + 1,
            message: `Repository uses \`${expected}\` (lockfile detected), but instructions reference \`${m[0]}\`.`,
            help: `Run \`agent-lint --fix\` to replace \`${used}\` with \`${expected}\`.`,
            fixable: true,
          });
        }
      }
    }
    return diagnostics;
  },
  fix(file, ctx) {
    if (file.kind === "mcp" || !ctx.packageManager) return file.content;
    const expected = ctx.packageManager;
    return file.content.replace(PM_CMD_RE, (full, used, sub) => {
      if (used === expected) return full;
      const mappedSub = sub === "ci" && expected !== "npm" ? "install --frozen-lockfile" : sub;
      return `${expected} ${mappedSub}`;
    });
  },
};
