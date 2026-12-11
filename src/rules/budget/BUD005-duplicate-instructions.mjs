// BUD005 — flag large duplicated instruction blocks repeated across CLAUDE.md and
// AGENTS.md (or other always-loaded instruction files). Browser-compatible: no `node:`
// imports.

const MIN_DUP_CHARS = 120;

function normalizePara(text) {
  return text.replace(/\s+/g, " ").trim();
}

// Split content into paragraphs, tracking the 1-based line where each starts.
function paragraphsWithLines(content) {
  const lines = content.split(/\r?\n/);
  const out = [];
  let buf = [];
  let startLine = 1;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() === "") {
      if (buf.length) {
        out.push({ text: buf.join(" "), line: startLine });
        buf = [];
      }
      continue;
    }
    if (buf.length === 0) startLine = i + 1;
    buf.push(line.trim());
  }
  if (buf.length) out.push({ text: buf.join(" "), line: startLine });
  return out;
}

export default {
  id: "BUD005",
  name: "duplicate-instructions",
  category: "budget",
  severity: "warning",
  fixable: false,
  platforms: ["claude-code", "codex"],
  summary: "Flag large instruction blocks duplicated across CLAUDE.md and AGENTS.md that should use an import instead.",
  docs: "Copy-pasting the same long section into both CLAUDE.md and AGENTS.md burns duplicate tokens on every session and drifts apart as edits land in one file only. Import the shared block once (Claude Code: `@AGENTS.md`; Codex: `~/.codex/AGENTS.md` conventions) and reference it from the other file.",
  check(file, ctx) {
    const base = file.path.split("/").pop().toLowerCase();
    if (base !== "claude.md" && base !== "agents.md") return [];
    const other = (ctx.allFiles || []).find((f) => {
      const b = f.path.split("/").pop().toLowerCase();
      return b !== base && (b === "claude.md" || b === "agents.md");
    });
    if (!other || other.content === undefined) return [];
    const otherParas = new Set(
      paragraphsWithLines(other.content)
        .map((p) => normalizePara(p.text))
        .filter((t) => t.length >= MIN_DUP_CHARS),
    );
    const diagnostics = [];
    for (const p of paragraphsWithLines(file.content)) {
      const text = normalizePara(p.text);
      if (text.length < MIN_DUP_CHARS) continue;
      if (otherParas.has(text)) {
        diagnostics.push({
          ruleId: "BUD005",
          severity: "warning",
          line: p.line,
          column: 1,
          message: `Instruction block duplicated in ${other.path} — same ${text.length} chars in both files.`,
          help: "Keep the block in one file and import it from the other (e.g. Claude Code `@AGENTS.md`) to save duplicate tokens and prevent drift.",
          fixable: false,
        });
      }
    }
    return diagnostics;
  },
};
