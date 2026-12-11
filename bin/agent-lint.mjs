#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { discoverAgentFiles, detectRepoContext } from "../src/discovery.mjs";
import { lintFiles, fixFiles, getRule, RULES } from "../src/engine.mjs";
import { formatPretty, formatGitHub, formatSarif } from "../src/formatters.mjs";
import { startMcpServer } from "../src/mcp-server.mjs";

const HELP = `
agent-lint — Zero-dependency security, schema, drift & token-budget linter for AI coding agents.

Usage:
  agent-lint [path] [options]
  agent-lint explain <RULE_ID>
  agent-lint rules
  agent-lint --mcp

Options:
  --fix                Auto-fix fixable issues in place
  --strict             Treat warnings as errors (non-zero exit code)
  --format <fmt>       Output format: pretty (default), json, sarif, github
  --only <ids>         Comma-separated rule IDs to run (e.g. SEC001,SEC002)
  --ignore <ids>       Comma-separated rule IDs to skip
  --watch              Re-run whenever an agent config file changes
  --mcp                Run as a stdio MCP server for Claude Code / Cursor / Codex
  --no-color           Disable ANSI terminal colors
  -h, --help           Show this help
`;

function main() {
  const args = process.argv.slice(2);
  if (args.includes("-h") || args.includes("--help")) {
    console.log(HELP.trim());
    process.exit(0);
  }
  if (args.includes("--mcp")) {
    startMcpServer();
    return;
  }
  if (args[0] === "rules") {
    for (const r of RULES) {
      console.log(`${r.id}  [${r.category.padEnd(8)}]  ${r.severity.padEnd(7)}  ${r.fixable ? "(fixable) " : ""}${r.summary}`);
    }
    process.exit(0);
  }
  if (args[0] === "explain") {
    const rule = getRule(args[1]);
    if (!rule) {
      console.error(`Unknown rule: ${args[1] || "(none)"}`);
      process.exit(2);
    }
    console.log(`${rule.id} (${rule.name}) — ${rule.category} | ${rule.severity}${rule.fixable ? " | auto-fixable" : ""}`);
    console.log(`Platforms: ${rule.platforms.join(", ")}\n`);
    console.log(rule.summary);
    console.log("\n" + rule.docs);
    process.exit(0);
  }

  let target = ".";
  let fix = false;
  let strict = false;
  let watch = false;
  let format = "pretty";
  let only = null;
  let ignore = null;
  let color = process.stdout.isTTY !== false;

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--fix") fix = true;
    else if (a === "--strict") strict = true;
    else if (a === "--watch") watch = true;
    else if (a === "--no-color") color = false;
    else if (a === "--format") format = args[++i] || "pretty";
    else if (a === "--only") only = (args[++i] || "").split(",").filter(Boolean);
    else if (a === "--ignore") ignore = (args[++i] || "").split(",").filter(Boolean);
    else if (!a.startsWith("-")) target = a;
  }

  let discovered;
  try {
    discovered = discoverAgentFiles(target);
  } catch (err) {
    console.error(`agent-lint error: ${err.message}`);
    process.exit(2);
  }

  const repoCtx = detectRepoContext(discovered.rootDir);

  if (fix && discovered.files.length > 0) {
    const applied = fixFiles(discovered.files, repoCtx);
    for (const item of applied) {
      const targetFile = discovered.files.find((f) => f.path === item.path);
      if (targetFile?.absPath) {
        fs.writeFileSync(targetFile.absPath, item.after, "utf8");
        targetFile.content = item.after;
      }
    }
  }

  const runAndPrint = () => {
    let red;
    try {
      red = discoverAgentFiles(target);
    } catch (err) {
      console.error(`agent-lint error: ${err.message}`);
      return null;
    }
    const rc = detectRepoContext(red.rootDir);
    const r = lintFiles(red.files, { ...rc, only, ignore });
    if (format === "json") console.log(JSON.stringify(r, null, 2));
    else if (format === "sarif") console.log(formatSarif(r));
    else if (format === "github") console.log(formatGitHub(r));
    else console.log(formatPretty(r, { color }));
    return r;
  };

  const report = runAndPrint();

  if (!watch) {
    const failed = !report || report.errorCount > 0 || (strict && report.warningCount > 0);
    process.exit(failed ? 1 : 0);
  }

  console.error(`agent-lint: watching ${discovered.rootDir} for agent config changes (Ctrl+C to exit)`);
  let pending = null;
  const queue = () => {
    if (pending) return;
    pending = setTimeout(() => {
      pending = null;
      runAndPrint();
    }, 150);
  };
  try {
    fs.watch(discovered.rootDir, { recursive: true }, (eventType, filename) => {
      if (!filename) return;
      queue();
    });
  } catch (err) {
    console.error(`agent-lint error: fs.watch failed (${err.message})`);
    process.exit(2);
  }
  // Keep the event loop alive while watching.
  setInterval(() => {}, 1 << 30);
}

main();
