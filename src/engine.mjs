import { RULES, RULES_BY_ID } from "./rules/index.mjs";
import { estimateTokens } from "./rules/budget/BUD003-token-budget-bloat.mjs";

export function classifyFileKind(filePath) {
  const norm = filePath.replace(/\\/g, "/");
  const base = norm.split("/").pop().toLowerCase();
  if (
    base === ".mcp.json" ||
    base === "mcp.json" ||
    norm.endsWith("/.cursor/mcp.json") ||
    norm.endsWith("/.vscode/mcp.json") ||
    norm.endsWith("/claude_desktop_config.json")
  ) {
    return "mcp";
  }
  if (base === "skill.md" || /\/skills\/.+\.md$/i.test(norm)) {
    return "skill";
  }
  if (
    base === ".cursorrules" ||
    /\/\.cursor\/rules\/.+\.(?:mdc|md)$/i.test(norm) ||
    norm.startsWith(".cursor/rules/")
  ) {
    return "cursor-rule";
  }
  if (/\/(?:\.claude|\.codex|\.github|\.opencode)\/agents\/.+\.md$/i.test(norm)) {
    return "agent";
  }
  if (
    ["claude.md", "agents.md", "gemini.md", "copilot-instructions.md", "memory.md", ".windsurfrules"].includes(base) ||
    norm.endsWith(".instructions.md")
  ) {
    return "instructions";
  }
  return "other";
}

export function computeGrade(score) {
  if (score >= 97) return "A+";
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

/**
 * Pure, browser- and Node-compatible lint engine.
 * @param {Array<{path: string, content: string, kind?: string}>} files
 * @param {object} options
 */
export function lintFiles(files, options = {}) {
  const normalized = files.map((f) => ({
    path: f.path.replace(/\\/g, "/"),
    content: String(f.content ?? ""),
    kind: f.kind || classifyFileKind(f.path),
  }));

  const onlySet = options.only ? new Set(options.only.map((s) => s.toUpperCase())) : null;
  const ignoreSet = options.ignore ? new Set(options.ignore.map((s) => s.toUpperCase())) : new Set();

  const activeRules = RULES.filter((rule) => {
    if (onlySet && !onlySet.has(rule.id)) return false;
    if (ignoreSet.has(rule.id)) return false;
    return true;
  });

  const ctx = {
    allFiles: normalized,
    fileExists: options.fileExists || null,
    packageManager: options.packageManager || null,
    npmScripts: options.npmScripts || new Set(),
    pythonToolchain: options.pythonToolchain || null,
  };

  const diagnostics = [];
  let totalTokens = 0;
  let alwaysLoadedTokens = 0;

  for (const file of normalized) {
    const tokens = estimateTokens(file.content);
    totalTokens += tokens;
    if (file.kind === "instructions") alwaysLoadedTokens += tokens;

    for (const rule of activeRules) {
      const hits = rule.check(file, ctx) || [];
      for (const h of hits) {
        diagnostics.push({
          ...h,
          path: file.path,
          category: rule.category,
          ruleName: rule.name,
        });
      }
    }
  }

  let errorCount = 0;
  let warningCount = 0;
  let fixableCount = 0;
  for (const d of diagnostics) {
    if (d.severity === "error") errorCount++;
    else if (d.severity === "warning") warningCount++;
    if (d.fixable) fixableCount++;
  }

  // Deterministic 0-100 health score
  const penalty = errorCount * 15 + warningCount * 5;
  const score = Math.max(0, Math.min(100, 100 - penalty));
  const grade = computeGrade(score);

  return {
    filesChecked: normalized.length,
    rulesEvaluated: activeRules.length,
    score,
    grade,
    errorCount,
    warningCount,
    fixableCount,
    totalTokens,
    alwaysLoadedTokens,
    diagnostics,
    files: normalized.map((f) => ({
      path: f.path,
      kind: f.kind,
      tokens: estimateTokens(f.content),
      chars: f.content.length,
    })),
  };
}

/**
 * Pure auto-fixer that returns updated file contents for fixable diagnostics.
 */
export function fixFiles(files, options = {}) {
  const normalized = files.map((f) => ({
    path: f.path.replace(/\\/g, "/"),
    content: String(f.content ?? ""),
    kind: f.kind || classifyFileKind(f.path),
  }));

  const ctx = {
    allFiles: normalized,
    fileExists: options.fileExists || null,
    packageManager: options.packageManager || null,
    npmScripts: options.npmScripts || new Set(),
    pythonToolchain: options.pythonToolchain || null,
  };

  const fixes = [];
  for (const file of normalized) {
    let current = file.content;
    const appliedRules = [];
    for (const rule of RULES) {
      if (!rule.fixable || typeof rule.fix !== "function") continue;
      const next = rule.fix({ ...file, content: current }, ctx);
      if (typeof next === "string" && next !== current) {
        current = next;
        appliedRules.push(rule.id);
      }
    }
    if (appliedRules.length > 0) {
      fixes.push({ path: file.path, before: file.content, after: current, rules: appliedRules });
    }
  }
  return fixes;
}

export function getRule(ruleId) {
  return RULES_BY_ID.get(String(ruleId || "").toUpperCase()) || null;
}

export { RULES };
