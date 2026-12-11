import { RULES } from "./rules/index.mjs";

const C = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  green: "\x1b[32m",
  cyan: "\x1b[36m",
  magenta: "\x1b[35m",
};

export function formatPretty(report, { color = true } = {}) {
  const paint = (code, text) => (color ? `${code}${text}${C.reset}` : text);
  const out = [];

  if (report.filesChecked === 0) {
    return paint(C.dim, "agent-lint: No AI agent configuration files found in target path.");
  }

  const byFile = new Map();
  for (const d of report.diagnostics) {
    if (!byFile.has(d.path)) byFile.set(d.path, []);
    byFile.get(d.path).push(d);
  }

  for (const [filePath, items] of byFile.entries()) {
    out.push("");
    out.push(paint(C.bold + C.cyan, filePath));
    for (const d of items) {
      const sev = d.severity === "error" ? paint(C.red, "error") : paint(C.yellow, "warn ");
      const loc = paint(C.dim, `${d.line}:${d.column}`.padEnd(7));
      const id = paint(C.magenta, d.ruleId);
      const fixTag = d.fixable ? paint(C.green, " [fixable]") : "";
      out.push(`  ${loc} ${sev}  ${id}  ${d.message}${fixTag}`);
      if (d.help) {
        out.push(`          ${paint(C.dim, `help: ${d.help}`)}`);
      }
    }
  }

  const gradeColor = report.score >= 90 ? C.green : report.score >= 70 ? C.yellow : C.red;
  out.push("");
  out.push(
    `${paint(C.bold, "AgentLint Summary")}  ` +
    `Grade: ${paint(C.bold + gradeColor, `${report.grade} (${report.score}/100)`)}  |  ` +
    `Files: ${report.filesChecked}  |  ` +
    `Errors: ${paint(report.errorCount ? C.red : C.green, String(report.errorCount))}  |  ` +
    `Warnings: ${paint(report.warningCount ? C.yellow : C.green, String(report.warningCount))}  |  ` +
    `Always-loaded: ~${report.alwaysLoadedTokens.toLocaleString()} tokens`
  );

  if (report.fixableCount > 0) {
    out.push(paint(C.dim, `Hint: ${report.fixableCount} issue(s) can be auto-fixed with \`agent-lint --fix\`.`));
  }
  return out.join("\n");
}

export function formatGitHub(report) {
  return report.diagnostics
    .map((d) => {
      const level = d.severity === "error" ? "error" : "warning";
      return `::${level} file=${d.path},line=${d.line},col=${d.column},title=${d.ruleId} (${d.ruleName})::${d.message}`;
    })
    .join("\n");
}

export function formatSarif(report, version = "1.0.0") {
  const sarif = {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [
      {
        tool: {
          driver: {
            name: "agent-lint",
            version,
            informationUri: "https://github.com/shivakumar777-web/agent-lint",
            rules: RULES.map((r) => ({
              id: r.id,
              name: r.name,
              shortDescription: { text: r.summary },
              fullDescription: { text: r.docs },
              defaultConfiguration: { level: r.severity === "error" ? "error" : "warning" },
            })),
          },
        },
        results: report.diagnostics.map((d) => ({
          ruleId: d.ruleId,
          level: d.severity === "error" ? "error" : "warning",
          message: { text: d.message },
          locations: [
            {
              physicalLocation: {
                artifactLocation: { uri: d.path },
                region: { startLine: d.line, startColumn: d.column },
              },
            },
          ],
        })),
      },
    ],
  };
  return JSON.stringify(sarif, null, 2);
}
