const RUN_SCRIPT_RE = /\b(?:npm|pnpm|yarn|bun)\s+run\s+([a-zA-Z0-9:_-]+)\b/g;

export default {
  id: "DRF003",
  name: "valid-package-scripts",
  category: "drift",
  severity: "error",
  fixable: false,
  platforms: ["all"],
  summary: "Verify that `npm run <script>` / `pnpm run <script>` commands in agent instructions exist in `package.json`.",
  docs: "Stale script names waste agent turns and break autonomous test/build loops.",
  check(file, ctx) {
    if (file.kind === "mcp" || !ctx.npmScripts || ctx.npmScripts.size === 0) return [];
    const diagnostics = [];
    const lines = file.content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      RUN_SCRIPT_RE.lastIndex = 0;
      let m;
      while ((m = RUN_SCRIPT_RE.exec(line)) !== null) {
        const scriptName = m[1];
        if (!ctx.npmScripts.has(scriptName)) {
          const available = [...ctx.npmScripts].slice(0, 6).join(", ");
          diagnostics.push({
            ruleId: "DRF003",
            severity: "error",
            line: i + 1,
            column: m.index + 1,
            message: `Referenced script \`${scriptName}\` does not exist in \`package.json\`.`,
            help: available ? `Available scripts include: ${available}.` : "Add the script to package.json or update this instruction.",
            fixable: false,
          });
        }
      }
    }
    return diagnostics;
  },
};
