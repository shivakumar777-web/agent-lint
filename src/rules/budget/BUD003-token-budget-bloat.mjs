export function estimateTokens(text) {
  return Math.ceil((text || "").length / 4);
}

export default {
  id: "BUD003",
  name: "context-token-budget",
  category: "budget",
  severity: "warning",
  fixable: false,
  platforms: ["all"],
  summary: "Warn when an always-loaded instruction file exceeds 3,000 estimated tokens (~12,000 chars).",
  docs: "Research shows instruction-following degrades as always-loaded system context grows bloated, and every token is re-billed on every turn of every session.",
  check(file) {
    if (file.kind !== "instructions") return [];
    const tokens = estimateTokens(file.content);
    if (tokens > 3000) {
      return [{
        ruleId: "BUD003",
        severity: "warning",
        line: 1,
        column: 1,
        message: `Always-loaded instruction file consumes ~${tokens.toLocaleString()} tokens (recommended: <= 3,000 tokens).`,
        help: "Trim boilerplate and move rarely-needed workflows into scoped `.cursor/rules/` or on-demand `SKILL.md` files.",
        fixable: false,
      }];
    }
    return [];
  },
};
