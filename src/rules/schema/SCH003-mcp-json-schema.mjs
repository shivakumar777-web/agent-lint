export default {
  id: "SCH003",
  name: "valid-mcp-json",
  category: "schema",
  severity: "error",
  fixable: false,
  platforms: ["mcp", "claude-code", "cursor", "codex", "gemini"],
  summary: "Validate MCP JSON syntax, `mcpServers` structure, and required `command` or `url` transport.",
  docs: "A single trailing comma or missing transport field in `.mcp.json` causes MCP clients to fail loading all servers in the file.",
  check(file) {
    if (file.kind !== "mcp") return [];
    let parsed;
    try {
      parsed = JSON.parse(file.content);
    } catch (err) {
      return [{
        ruleId: "SCH003",
        severity: "error",
        line: 1,
        column: 1,
        message: `Invalid JSON in MCP config: ${err.message}`,
        help: "Fix JSON syntax errors (remove trailing commas or comments).",
        fixable: false,
      }];
    }
    const servers = parsed.mcpServers || parsed.servers;
    if (!servers || typeof servers !== "object" || Array.isArray(servers)) {
      return [{
        ruleId: "SCH003",
        severity: "error",
        line: 1,
        column: 1,
        message: "MCP config must define a top-level `mcpServers` (or `servers`) object.",
        help: 'Wrap server definitions under `{ "mcpServers": { ... } }`.',
        fixable: false,
      }];
    }
    const diagnostics = [];
    const lines = file.content.split(/\r?\n/);
    for (const [name, cfg] of Object.entries(servers)) {
      const idx = lines.findIndex((l) => l.includes(`"${name}"`));
      const line = idx >= 0 ? idx + 1 : 1;
      if (!cfg || typeof cfg !== "object") {
        diagnostics.push({
          ruleId: "SCH003",
          severity: "error",
          line,
          column: 1,
          message: `MCP server \`${name}\` must be an object.`,
          help: "Define `command` (stdio) or `url` (HTTP/SSE) for this server.",
          fixable: false,
        });
        continue;
      }
      if (!cfg.command && !cfg.url && !cfg.serverUrl) {
        diagnostics.push({
          ruleId: "SCH003",
          severity: "error",
          line,
          column: 1,
          message: `MCP server \`${name}\` is missing both \`command\` and \`url\` transport.`,
          help: 'Specify either `"command"` for stdio or `"url"` for Streamable HTTP/SSE.',
          fixable: false,
        });
      }
      if (cfg.args !== undefined && !Array.isArray(cfg.args)) {
        diagnostics.push({
          ruleId: "SCH003",
          severity: "error",
          line,
          column: 1,
          message: `MCP server \`${name}\` field \`args\` must be an array of strings.`,
          help: 'Change `args` to a JSON string array, e.g. `["-y", "pkg@1.0.0"]`.',
          fixable: false,
        });
      }
    }
    return diagnostics;
  },
};
