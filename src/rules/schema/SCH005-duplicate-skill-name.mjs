import { parseFrontmatter } from "./SCH001-skill-frontmatter.mjs";

export default {
  id: "SCH005",
  name: "no-duplicate-skill-names",
  category: "schema",
  severity: "error",
  fixable: false,
  platforms: ["claude-code", "codex", "cursor", "copilot"],
  summary: "Detect duplicate `name:` values across SKILL.md and subagent files in the same repository.",
  docs: "When two skills or agents share the same `name:`, one silently shadows the other at runtime.",
  check(file, ctx) {
    if (file.kind !== "skill" && file.kind !== "agent") return [];
    const fm = parseFrontmatter(file.content);
    const name = fm?.fields.get("name")?.value;
    if (!name) return [];
    const dupes = (ctx.allFiles || []).filter((other) => {
      if (other.path === file.path || other.kind !== file.kind) return false;
      const otherFm = parseFrontmatter(other.content);
      return otherFm?.fields.get("name")?.value === name;
    });
    if (dupes.length === 0) return [];
    return [{
      ruleId: "SCH005",
      severity: "error",
      line: fm.fields.get("name").line,
      column: 1,
      message: `Duplicate ${file.kind} name \`${name}\` also declared in \`${dupes[0].path}\`.`,
      help: "Give each skill and agent a unique kebab-case `name:`.",
      fixable: false,
    }];
  },
};
