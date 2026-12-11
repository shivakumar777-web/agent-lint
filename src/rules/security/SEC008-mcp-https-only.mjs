function isLoopbackHost(hostname) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  return (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host === "::1" ||
    /^127(?:\.\d{1,3}){3}$/.test(host)
  );
}

export default {
  id: "SEC008",
  name: "mcp-https-only",
  category: "security",
  severity: "warning",
  fixable: false,
  platforms: ["mcp", "claude-code", "cursor", "codex"],
  summary: "Flag remote MCP servers in `.mcp.json` that use plain `http://` instead of `https://`.",
  docs: "A remote MCP server reached over plain `http://` sends tool calls, results and any auth headers unencrypted, so anyone on the network path can read or change them. Use `https://`. Loopback hosts (`localhost`, `127.0.0.1`, `[::1]`) are not flagged, since local development servers often run without TLS.",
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
      if (!cfg || typeof cfg !== "object" || typeof cfg.url !== "string") continue;
      let url;
      try {
        url = new URL(cfg.url);
      } catch {
        continue;
      }
      if (url.protocol !== "http:" || isLoopbackHost(url.hostname)) continue;
      const lineIdx = lines.findIndex((l) => l.includes(cfg.url));
      diagnostics.push({
        ruleId: "SEC008",
        severity: "warning",
        line: lineIdx >= 0 ? lineIdx + 1 : 1,
        column: lineIdx >= 0 ? lines[lineIdx].indexOf(cfg.url) + 1 : 1,
        message: `MCP server \`${name}\` uses unencrypted \`http://\` for remote host \`${url.hostname}\`.`,
        help: "Use an `https://` URL so tool calls and auth headers are encrypted in transit.",
        fixable: false,
      });
    }
    return diagnostics;
  },
};
