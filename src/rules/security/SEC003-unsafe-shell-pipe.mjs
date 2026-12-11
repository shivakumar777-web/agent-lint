const UNSAFE_PIPE_RE = /\b(?:curl|wget)\b[^\n|]*\|\s*(?:sudo\s+)?(?:sh|bash|zsh|fish|python3?|node)\b/gi;
const EVAL_CURL_RE = /\beval\s+["']?\$\(\s*(?:curl|wget)\b/gi;

export default {
  id: "SEC003",
  name: "no-unsafe-shell-pipe",
  category: "security",
  severity: "error",
  fixable: false,
  platforms: ["all"],
  summary: "Flag remote pipe-to-shell commands (curl | sh, wget | bash) in agent instructions, hooks, and MCP configs.",
  docs: "Agents follow shell commands literally. Piping remote URLs directly to a shell enables silent remote code execution if the upstream URL is compromised.",
  check(file) {
    const diagnostics = [];
    const lines = file.content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      for (const re of [UNSAFE_PIPE_RE, EVAL_CURL_RE]) {
        re.lastIndex = 0;
        const m = re.exec(line);
        if (m) {
          diagnostics.push({
            ruleId: "SEC003",
            severity: "error",
            line: i + 1,
            column: m.index + 1,
            message: `Unsafe remote pipe-to-shell command detected: \`${m[0].trim()}\`.`,
            help: "Download and verify checksums or install a pinned package version instead of piping remote scripts to a shell.",
            fixable: false,
          });
        }
      }
    }
    return diagnostics;
  },
};
