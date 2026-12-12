// BUD006 — flag oversized fenced code blocks inside always-loaded instruction files.

import { parseFrontmatter } from "../schema/SCH001-skill-frontmatter.mjs";

const FENCE_RE = /^\s*(```|~~~)/;

export default {
  id: "BUD006",
  name: "oversized-code-block",
  category: "budget",
  severity: "warning",
  fixable: false,
  platforms: ["all"],
  summary: "Warn when an always-loaded instruction file contains a fenced code block longer than 80 lines.",
  docs: "Long inline code blocks are re-billed as context on every turn of every session. Reference a file path instead and keep the always-loaded instructions lean.",
  check(file) {
    let startLine = 0;
    if (file.kind === "cursor-rule" && file.path.endsWith(".mdc")) {
      const fm = parseFrontmatter(file.content);
      if (fm?.fields.get("alwaysApply")?.value !== "true") return [];
      startLine = file.content.slice(0, fm.endOffset).split(/\r?\n/).length - 1;
    } else if (file.kind !== "instructions") {
      return [];
    }
    const lines = file.content.split(/\r?\n/);
    const diagnostics = [];
    let inFence = false;
    let fenceLine = 0;
    let count = 0;
    for (let i = startLine; i < lines.length; i++) {
      if (FENCE_RE.test(lines[i])) {
        if (inFence) {
          if (count > 80) {
            diagnostics.push({
              ruleId: "BUD006",
              severity: "warning",
              line: fenceLine,
              column: 1,
              message: `Fenced code block starting at line ${fenceLine} is ${count} lines long (recommended: <= 80).`,
              help: "Move the block into a referenced file (e.g. `scripts/`, `docs/`) and link it from the instructions instead.",
              fixable: false,
            });
          }
          inFence = false;
        } else {
          inFence = true;
          fenceLine = i + 1;
          count = 0;
        }
      } else if (inFence) {
        count += 1;
      }
    }
    if (inFence && count > 80) {
      diagnostics.push({
        ruleId: "BUD006",
        severity: "warning",
        line: fenceLine,
        column: 1,
        message: `Fenced code block starting at line ${fenceLine} is ${count} lines long and never closed (recommended: <= 80).`,
        help: "Close the fence or move the block into a referenced file.",
        fixable: false,
      });
    }
    return diagnostics;
  },
};
