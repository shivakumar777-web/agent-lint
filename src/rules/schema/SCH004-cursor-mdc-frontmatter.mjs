import { parseFrontmatter } from "./SCH001-skill-frontmatter.mjs";

export default {
  id: "SCH004",
  name: "valid-cursor-mdc",
  category: "schema",
  severity: "warning",
  fixable: false,
  platforms: ["cursor"],
  summary: "Ensure `.cursor/rules/*.mdc` files declare `description`, `globs`, or `alwaysApply` in frontmatter.",
  docs: "Cursor `.mdc` rules without `description`, `globs`, or `alwaysApply: true` are never automatically attached to agent sessions.",
  check(file) {
    if (file.kind !== "cursor-rule" || !file.path.endsWith(".mdc")) return [];
    const fm = parseFrontmatter(file.content);
    if (!fm) {
      return [{
        ruleId: "SCH004",
        severity: "warning",
        line: 1,
        column: 1,
        message: "Cursor `.mdc` rule is missing YAML frontmatter (`description`, `globs`, or `alwaysApply`).",
        help: "Add frontmatter with `description` or `alwaysApply: true` so Cursor attaches the rule.",
        fixable: false,
      }];
    }
    const hasTrigger =
      (fm.fields.get("description")?.value?.length ?? 0) > 0 ||
      (fm.fields.get("globs")?.value?.length ?? 0) > 0 ||
      fm.fields.get("alwaysApply")?.value === "true";
    if (!hasTrigger) {
      return [{
        ruleId: "SCH004",
        severity: "warning",
        line: 1,
        column: 1,
        message: "Cursor `.mdc` rule has no activation trigger (`description`, `globs`, or `alwaysApply: true`).",
        help: "Set `description`, a `globs` pattern, or `alwaysApply: true`.",
        fixable: false,
      }];
    }
    return [];
  },
};
