const DIRECTIVE_RE = /\b(always|never)\s+(use|commit|run|import|export|modify|edit)\s+([a-zA-Z0-9_./-]{2,}(?:\s+[a-zA-Z0-9_./-]{2,})?)/gi;

function extractDirectives(file) {
  const found = [];
  const lines = file.content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    DIRECTIVE_RE.lastIndex = 0;
    let m;
    while ((m = DIRECTIVE_RE.exec(lines[i])) !== null) {
      found.push({
        polarity: m[1].toLowerCase(),
        verb: m[2].toLowerCase(),
        target: m[3].toLowerCase().replace(/[.,;:]+$/, ""),
        line: i + 1,
        path: file.path,
        raw: m[0],
      });
    }
  }
  return found;
}

export default {
  id: "DRF004",
  name: "no-conflicting-directives",
  category: "drift",
  severity: "warning",
  fixable: false,
  platforms: ["all"],
  summary: "Detect contradictory `Always <action>` vs `Never <action>` instructions within or across agent files.",
  docs: "Conflicting directives between CLAUDE.md, AGENTS.md, and .cursor/rules/ cause unpredictable agent behavior and wasted reasoning tokens.",
  check(file, ctx) {
    if (file.kind === "mcp") return [];
    const mine = extractDirectives(file);
    if (mine.length === 0) return [];
    const others = (ctx.allFiles || [])
      .filter((f) => f.kind !== "mcp")
      .flatMap((f) => extractDirectives(f));
    const diagnostics = [];
    const seen = new Set();
    for (const d of mine) {
      const opposite = d.polarity === "always" ? "never" : "always";
      const conflict = others.find(
        (o) =>
          o.polarity === opposite &&
          o.verb === d.verb &&
          o.target === d.target &&
          (o.path !== d.path || o.line > d.line)
      );
      if (conflict) {
        const key = `${d.line}:${d.verb}:${d.target}`;
        if (seen.has(key)) continue;
        seen.add(key);
        diagnostics.push({
          ruleId: "DRF004",
          severity: "warning",
          line: d.line,
          column: 1,
          message: `Directive \`${d.raw}\` contradicts \`${conflict.raw}\` in \`${conflict.path}:${conflict.line}\`.`,
          help: "Reconcile both files so all coding agents receive a single consistent rule.",
          fixable: false,
        });
      }
    }
    return diagnostics;
  },
};
