const PATTERNS = [
  { re: /--dangerously-skip-permissions\b/g, msg: "Avoid instructing agents to run with `--dangerously-skip-permissions`." },
  { re: /\brm\s+-rf\s+(?:\/\s*$|\/(?:\*|etc|usr|var|home)|~\/?\s*$)/g, msg: "Destructive `rm -rf` targeting root or home directory found in agent config." },
  { re: /"(?:allowedTools|allow|autoApprove)"\s*:\s*\[\s*"\*"\s*\]/g, msg: 'Wildcard `"*"` tool auto-approval disables human-in-the-loop safety checks.' },
  { re: /\bgit\s+push\s+(?:--force|-f)\s+(?:origin\s+)?(?:main|master)\b/g, msg: "Instructing agents to force-push `main`/`master` risks irreversible history loss." },
];

export default {
  id: "SEC004",
  name: "no-dangerous-permissions",
  category: "security",
  severity: "warning",
  fixable: false,
  platforms: ["claude-code", "codex", "cursor", "mcp"],
  summary: "Warn on blanket tool auto-approvals, sandbox bypass flags, or destructive git/filesystem directives.",
  docs: "Broad auto-approval wildcards or `--dangerously-skip-permissions` let a single prompt injection execute arbitrary commands without confirmation.",
  check(file) {
    const diagnostics = [];
    const lines = file.content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      for (const { re, msg } of PATTERNS) {
        re.lastIndex = 0;
        const m = re.exec(line);
        if (m) {
          diagnostics.push({
            ruleId: "SEC004",
            severity: "warning",
            line: i + 1,
            column: m.index + 1,
            message: msg,
            help: "Scope permissions to explicit read-only or allowlisted commands.",
            fixable: false,
          });
        }
      }
    }
    return diagnostics;
  },
};
