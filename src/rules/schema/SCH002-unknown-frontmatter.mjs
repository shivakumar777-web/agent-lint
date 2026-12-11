import { parseFrontmatter } from "./SCH001-skill-frontmatter.mjs";

const TYPO_MAP = {
  allowed_tools: "allowed-tools",
  user_invocable: "user-invocable",
  disable_model_invocation: "disable-model-invocation",
  always_apply: "alwaysApply",
  apply_to: "applyTo",
  argument_hint: "argument-hint",
};

export default {
  id: "SCH002",
  name: "no-frontmatter-field-typos",
  category: "schema",
  severity: "warning",
  fixable: true,
  platforms: ["claude-code", "cursor", "copilot"],
  summary: "Catch silently ignored snake_case frontmatter typos like `allowed_tools` -> `allowed-tools`.",
  docs: "Coding agents silently ignore misspelled YAML frontmatter keys. Using `allowed_tools` instead of `allowed-tools` or `always_apply` instead of `alwaysApply` has zero effect.",
  check(file) {
    if (!["skill", "cursor-rule", "agent"].includes(file.kind)) return [];
    const fm = parseFrontmatter(file.content);
    if (!fm) return [];
    const diagnostics = [];
    for (const [key, info] of fm.fields.entries()) {
      if (TYPO_MAP[key]) {
        diagnostics.push({
          ruleId: "SCH002",
          severity: "warning",
          line: info.line,
          column: 1,
          message: `Unknown frontmatter key \`${key}\` is silently ignored. Did you mean \`${TYPO_MAP[key]}\`?`,
          help: `Run \`agent-lint --fix\` to rename \`${key}\` to \`${TYPO_MAP[key]}\`.`,
          fixable: true,
        });
      }
    }
    return diagnostics;
  },
  fix(file) {
    if (!["skill", "cursor-rule", "agent"].includes(file.kind)) return file.content;
    let out = file.content;
    const fmMatch = out.match(/^(---\r?\n)([\s\S]*?)(\r?\n---)/);
    if (!fmMatch) return out;
    let body = fmMatch[2];
    for (const [bad, good] of Object.entries(TYPO_MAP)) {
      body = body.replace(new RegExp(`^${bad}(\\s*:)`, "gm"), `${good}$1`);
    }
    return fmMatch[1] + body + fmMatch[3] + out.slice(fmMatch[0].length);
  },
};
