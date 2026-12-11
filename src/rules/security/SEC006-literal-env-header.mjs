export default {
  id: "SEC006",
  name: "no-literal-env-header",
  category: "security",
  severity: "warning",
  fixable: false,
  platforms: ["mcp", "codex", "claude-code", "cursor"],
  summary: "Detect literal `$VAR` placeholders in static MCP `headers`/`http_headers` that are sent verbatim instead of expanded.",
  docs: "Many MCP clients (including Codex `http_headers`) send static header values literally without shell expansion, causing authentication failures with literal `$API_KEY` strings.",
  check(file) {
    if (file.kind !== "mcp" && !file.path.endsWith(".toml")) return [];
    const diagnostics = [];
    const lines = file.content.split(/\r?\n/);
    const re = /(?:Authorization|X-API-Key|Bearer)[^\n]*\$[A-Z_][A-Z0-9_]*/g;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/env_http_headers|\$\{[A-Z0-9_]+\}/.test(line)) continue;
      re.lastIndex = 0;
      const m = re.exec(line);
      if (m) {
        diagnostics.push({
          ruleId: "SEC006",
          severity: "warning",
          line: i + 1,
          column: m.index + 1,
          message: "Possible unexpanded `$VAR` placeholder inside static HTTP header.",
          help: "Use `${VAR}` (where supported) or `env_http_headers` in Codex so the secret is read from the environment rather than sent literally.",
          fixable: false,
        });
      }
    }
    return diagnostics;
  },
};
