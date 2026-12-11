export default {
  id: "BUD002",
  name: "memory-file-cap",
  category: "budget",
  severity: "warning",
  fixable: false,
  platforms: ["claude-code"],
  summary: "Warn when `MEMORY.md` exceeds Claude Code's 200-line / 25 KB auto-load limit.",
  docs: "Claude Code only auto-loads the first 200 lines (~25 KB) of `MEMORY.md`; entries below line 200 are silently invisible to the agent.",
  check(file) {
    if (!/(?:^|\/)MEMORY\.md$/i.test(file.path)) return [];
    const lines = file.content.split(/\r?\n/);
    if (lines.length > 200 || file.content.length > 25600) {
      return [{
        ruleId: "BUD002",
        severity: "warning",
        line: Math.min(201, lines.length),
        column: 1,
        message: `MEMORY.md has ${lines.length} lines (${(file.content.length / 1024).toFixed(1)} KB), exceeding the 200-line / 25 KB session-load cap.`,
        help: "Archive older notes into topic files and keep MEMORY.md as a concise index under 200 lines.",
        fixable: false,
      }];
    }
    return [];
  },
};
