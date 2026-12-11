const HIDDEN_RE = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]|\u{E0000}|[\u{E0001}-\u{E007F}]/gu;

export default {
  id: "SEC001",
  name: "no-hidden-unicode",
  category: "security",
  severity: "error",
  fixable: true,
  platforms: ["all"],
  summary: "Disallow invisible Unicode, bidi overrides, and Unicode tag characters used in hidden prompt injection.",
  docs: "Attackers hide prompt-injection payloads inside CLAUDE.md, AGENTS.md, or SKILL.md using zero-width characters, Trojan Source bidi overrides (U+202E), or Unicode Tags (U+E0000-U+E007F). Remove all invisible control characters.",
  check(file) {
    const diagnostics = [];
    const lines = file.content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      HIDDEN_RE.lastIndex = 0;
      const matches = [...line.matchAll(HIDDEN_RE)];
      if (matches.length > 0) {
        const first = matches[0];
        const cp = first[0].codePointAt(0).toString(16).toUpperCase().padStart(4, "0");
        diagnostics.push({
          ruleId: "SEC001",
          severity: "error",
          line: i + 1,
          column: (first.index ?? 0) + 1,
          message: `Found ${matches.length} hidden/bidi Unicode character(s) (first: U+${cp}) — potential invisible prompt injection.`,
          help: "Run `agent-lint --fix` to strip invisible Unicode control characters.",
          fixable: true,
        });
      }
    }
    return diagnostics;
  },
  fix(file) {
    return file.content.replace(HIDDEN_RE, "");
  },
};
