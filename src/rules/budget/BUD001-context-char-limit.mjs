const TRUNCATION_CLIFF = 40000;
const HARD_FILE_CAP = 256 * 1024;

export default {
  id: "BUD001",
  name: "max-context-char-limit",
  category: "budget",
  severity: "error",
  fixable: false,
  platforms: ["claude-code", "codex", "cursor", "gemini"],
  summary: "Warn/error when an agent instruction file exceeds Claude Code's 40,000-character truncation cliff or 256 KB read cap.",
  docs: "Entry files over 40,000 characters are silently truncated by Claude Code, and files over 256 KB cannot be loaded at all. Split large specs into modular `@imported` docs or on-demand skills.",
  check(file) {
    if (file.kind === "mcp") return [];
    const len = file.content.length;
    if (len > HARD_FILE_CAP) {
      return [{
        ruleId: "BUD001",
        severity: "error",
        line: 1,
        column: 1,
        message: `File is ${(len / 1024).toFixed(1)} KB, exceeding the 256 KB agent read limit.`,
        help: "Split this file into smaller topical docs or on-demand SKILL.md files.",
        fixable: false,
      }];
    }
    if (len > TRUNCATION_CLIFF) {
      return [{
        ruleId: "BUD001",
        severity: "warning",
        line: 1,
        column: 1,
        message: `File is ${len.toLocaleString()} characters, exceeding the 40,000-character truncation cliff.`,
        help: "Move deep reference details out of always-loaded instructions into on-demand skills.",
        fixable: false,
      }];
    }
    return [];
  },
};
