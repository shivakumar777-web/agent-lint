export function parseFrontmatter(content) {
  const m = content.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!m) return null;
  const fields = new Map();
  const lines = m[1].split(/\r?\n/);
  lines.forEach((raw, idx) => {
    const kv = raw.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (kv) {
      fields.set(kv[1], { value: kv[2].trim().replace(/^["']|["']$/g, ""), line: idx + 2, raw });
    }
  });
  return { raw: m[1], fields, endOffset: m[0].length };
}

export default {
  id: "SCH001",
  name: "valid-skill-frontmatter",
  category: "schema",
  severity: "error",
  fixable: true,
  platforms: ["claude-code", "codex", "cursor", "copilot", "gemini"],
  summary: "Validate required YAML frontmatter (`name` in kebab-case and `description`) in SKILL.md files.",
  docs: "Agent skill loaders require valid `---` YAML frontmatter with a lowercase kebab-case `name` and non-empty `description`. Invalid names cause skills to be silently ignored.",
  check(file) {
    if (file.kind !== "skill") return [];
    const fm = parseFrontmatter(file.content);
    if (!fm) {
      return [{
        ruleId: "SCH001",
        severity: "error",
        line: 1,
        column: 1,
        message: "SKILL.md is missing YAML frontmatter (`---` ... `---`).",
        help: "Add frontmatter with `name` (kebab-case) and `description` at the top of SKILL.md.",
        fixable: false,
      }];
    }
    const diagnostics = [];
    const nameField = fm.fields.get("name");
    if (!nameField || !nameField.value) {
      diagnostics.push({
        ruleId: "SCH001",
        severity: "error",
        line: 1,
        column: 1,
        message: "SKILL.md frontmatter is missing required `name` field.",
        help: "Add `name: my-skill-name` in lowercase kebab-case.",
        fixable: false,
      });
    } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(nameField.value)) {
      const fixed = nameField.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      diagnostics.push({
        ruleId: "SCH001",
        severity: "error",
        line: nameField.line,
        column: 1,
        message: `Skill name \`${nameField.value}\` must be lowercase kebab-case (e.g. \`${fixed}\`).`,
        help: "Run `agent-lint --fix` to convert the skill name to kebab-case.",
        fixable: true,
      });
    }
    const descField = fm.fields.get("description");
    if (!descField || !descField.value) {
      diagnostics.push({
        ruleId: "SCH001",
        severity: "error",
        line: 1,
        column: 1,
        message: "SKILL.md frontmatter is missing required `description` field.",
        help: "Add a specific `description:` explaining when the agent should invoke this skill.",
        fixable: false,
      });
    }
    return diagnostics;
  },
  fix(file) {
    if (file.kind !== "skill") return file.content;
    return file.content.replace(
      /^(---\r?\n[\s\S]*?^name\s*:\s*)(["']?)([^\r\n"']+)(["']?)/m,
      (_, prefix, q1, val, q2) => {
        const clean = val.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        return `${prefix}${q1}${clean}${q2}`;
      }
    );
  },
};
