// SCH008 — validate Windsurf rule files and recognize Cline rule files.
// `.windsurf/rules/*.md` may declare a frontmatter `trigger`; unknown trigger
// values and `trigger: glob` without a pattern are silently inactive rules.
// Browser-compatible: only imports the shared frontmatter parser.

import { parseFrontmatter } from "./SCH001-skill-frontmatter.mjs";

const VALID_TRIGGERS = new Set(["manual", "always_on", "model_decision", "glob"]);

export default {
  id: "SCH008",
  name: "windsurf-cline-schema",
  category: "schema",
  severity: "warning",
  fixable: false,
  platforms: ["windsurf", "cline"],
  summary: "Validate Windsurf rule frontmatter (`trigger`) and recognize Cline `.clinerules` files.",
  docs: "Windsurf workspace rules accept a `trigger` of `manual`, `always_on`, `model_decision`, or `glob`. A `trigger: glob` without a `globs` pattern never matches a file, and an unknown trigger value makes the rule silently inactive.",
  check(file) {
    const norm = file.path.replace(/\\/g, "/");
    if (!/^\.windsurf\/rules\/.+\.md$/i.test(norm)) return [];
    const fm = parseFrontmatter(file.content);
    if (!fm) return [];
    const triggerField = fm.fields.get("trigger");
    if (!triggerField || !triggerField.value) return [];
    const diagnostics = [];
    if (!VALID_TRIGGERS.has(triggerField.value)) {
      diagnostics.push({
        ruleId: "SCH008",
        severity: "warning",
        line: triggerField.line,
        column: 1,
        message: `Unknown Windsurf rule trigger \`${triggerField.value}\` — expected one of: manual, always_on, model_decision, glob.`,
        help: "Set a valid `trigger` value or remove the field.",
        fixable: false,
      });
    } else if (triggerField.value === "glob") {
      const globsField = fm.fields.get("globs") || fm.fields.get("glob");
      if (!globsField || globsField.value.length === 0) {
        diagnostics.push({
          ruleId: "SCH008",
          severity: "warning",
          line: triggerField.line,
          column: 1,
          message: "`trigger: glob` requires a `globs` pattern to match any files.",
          help: "Add `globs:` with at least one pattern (e.g. `**/*.ts`).",
          fixable: false,
        });
      }
    }
    return diagnostics;
  },
};
