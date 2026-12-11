function isPinnedPackage(arg) {
  if (!arg || arg.startsWith("-")) return true;
  if (arg.startsWith(".") || arg.startsWith("/") || arg.startsWith("http")) return true;
  const withoutScope = arg.startsWith("@") ? arg.slice(arg.indexOf("/") + 1) : arg;
  return /@\d+\.\d+/.test(withoutScope);
}

export default {
  id: "SEC005",
  name: "pin-mcp-package-versions",
  category: "security",
  severity: "warning",
  fixable: false,
  platforms: ["mcp", "claude-code", "cursor", "codex"],
  summary: "Require pinned versions for `npx` / `uvx` packages in MCP server configs to prevent supply-chain rug pulls.",
  docs: "Running `npx -y @org/mcp-server` without a pinned version executes whatever is published to `latest` on every agent launch. Pin an exact version like `@org/mcp-server@1.2.3`.",
  check(file) {
    if (file.kind !== "mcp") return [];
    let parsed;
    try {
      parsed = JSON.parse(file.content);
    } catch {
      return [];
    }
    const servers = parsed.mcpServers || parsed.servers;
    if (!servers || typeof servers !== "object") return [];
    const diagnostics = [];
    const lines = file.content.split(/\r?\n/);
    for (const [name, cfg] of Object.entries(servers)) {
      if (!cfg || typeof cfg !== "object") continue;
      const cmd = String(cfg.command || "");
      const args = Array.isArray(cfg.args) ? cfg.args.map(String) : [];
      if (/(?:^|\/)npx$|^(?:uvx|pnpx|bunx)$/.test(cmd)) {
        const pkgArg = args.find((a) => !a.startsWith("-"));
        if (pkgArg && !isPinnedPackage(pkgArg)) {
          const lineIdx = lines.findIndex((l) => l.includes(pkgArg));
          diagnostics.push({
            ruleId: "SEC005",
            severity: "warning",
            line: lineIdx >= 0 ? lineIdx + 1 : 1,
            column: 1,
            message: `MCP server \`${name}\` runs unpinned package \`${pkgArg}\` via \`${cmd}\`.`,
            help: `Pin an exact version (e.g. \`${pkgArg}@1.0.0\`) to prevent silent supply-chain updates.`,
            fixable: false,
          });
        }
      }
    }
    return diagnostics;
  },
};
