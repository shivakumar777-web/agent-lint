import { parseFrontmatter } from "../schema/SCH001-skill-frontmatter.mjs";

export default {
  id: "BUD004",
  name: "specific-skill-description",
  category: "budget",
  severity: "warning",
  fixable: false,
  platforms: ["claude-code", "codex", "cursor", "copilot"],
  summary: "Warn when a SKILL.md `description` is too short (< 30 chars) to reliably trigger agent routing.",
  docs: "The `description` field is the primary signal agents use to decide when to load a skill. A 2-word description like `PDF utilities` rarely triggers; state concrete trigger conditions.",
  check(file) {
    if (file.kind !== "skill") return [];
    const fm = parseFrontmatter(file.content);
    const desc = fm?.fields.get("description");
    if (!desc || !desc.value) return [];
    if (desc.value.length < 30) {
      return [{
        ruleId: "BUD004",
        severity: "warning",
        line: desc.line,
        column: 1,
        message: `Skill description is only ${desc.value.length} chars (\`${desc.value}\`) — too vague for reliable agent triggering.`,
        help: "Describe concrete user intents and trigger conditions (at least 30+ characters).",
        fixable: false,
      }];
    }
    return [];
  },
};
