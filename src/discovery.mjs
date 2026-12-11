import fs from "node:fs";
import path from "node:path";
import { classifyFileKind } from "./engine.mjs";

const IGNORED_DIRS = new Set([
  ".git", "node_modules", "dist", "build", "target", ".next", ".venv", "venv",
  "__pycache__", ".pytest_cache", "coverage", ".turbo", ".cache",
]);

const EXACT_FILES = new Set([
  "CLAUDE.md", "AGENTS.md", "GEMINI.md", "MEMORY.md",
  ".cursorrules", ".windsurfrules", ".clinerules", ".mcp.json", "mcp.json",
  "copilot-instructions.md", "claude_desktop_config.json",
]);

function isAgentFile(relPath) {
  const norm = relPath.replace(/\\/g, "/");
  const base = path.posix.basename(norm);
  if (EXACT_FILES.has(base)) return true;
  if (base === "SKILL.md") return true;
  if (norm === ".github/copilot-instructions.md") return true;
  if (norm.startsWith(".github/instructions/") && norm.endsWith(".instructions.md")) return true;
  if (norm.startsWith(".cursor/rules/") && (norm.endsWith(".mdc") || norm.endsWith(".md"))) return true;
  if (norm.startsWith(".windsurf/rules/") && norm.endsWith(".md")) return true;
  if (/^\.(?:claude|codex|opencode|github)\/(?:agents|skills|commands)\/.+\.md$/i.test(norm)) return true;
  if (norm === ".cursor/mcp.json" || norm === ".vscode/mcp.json") return true;
  return false;
}

export function detectRepoContext(rootDir) {
  let packageManager = null;
  if (fs.existsSync(path.join(rootDir, "pnpm-lock.yaml"))) packageManager = "pnpm";
  else if (fs.existsSync(path.join(rootDir, "bun.lock")) || fs.existsSync(path.join(rootDir, "bun.lockb"))) packageManager = "bun";
  else if (fs.existsSync(path.join(rootDir, "yarn.lock"))) packageManager = "yarn";
  else if (fs.existsSync(path.join(rootDir, "package-lock.json"))) packageManager = "npm";

  const npmScripts = new Set();
  const pkgPath = path.join(rootDir, "package.json");
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
      if (pkg.scripts && typeof pkg.scripts === "object") {
        for (const key of Object.keys(pkg.scripts)) npmScripts.add(key);
      }
    } catch {
      // ignore malformed package.json
    }
  }

  const pythonToolchain = { usesUv: false, usesRuff: false };
  if (fs.existsSync(path.join(rootDir, "uv.lock"))) pythonToolchain.usesUv = true;
  const pyprojectPath = path.join(rootDir, "pyproject.toml");
  if (fs.existsSync(pyprojectPath)) {
    try {
      const pyproject = fs.readFileSync(pyprojectPath, "utf8");
      if (/\[tool\.ruff\]/.test(pyproject)) pythonToolchain.usesRuff = true;
    } catch {
      // ignore unreadable pyproject.toml
    }
  }

  return {
    packageManager,
    npmScripts,
    pythonToolchain,
    fileExists: (relPath) => fs.existsSync(path.resolve(rootDir, relPath)),
  };
}

export function discoverAgentFiles(targetPath) {
  const resolved = path.resolve(targetPath);
  const stat = fs.statSync(resolved);

  if (stat.isFile()) {
    const rel = path.basename(resolved);
    return {
      rootDir: path.dirname(resolved),
      files: [{
        path: rel,
        absPath: resolved,
        content: fs.readFileSync(resolved, "utf8"),
        kind: classifyFileKind(rel),
      }],
    };
  }

  const found = [];
  function walk(dir, depth) {
    if (depth > 6) return;
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (IGNORED_DIRS.has(entry.name)) continue;
        walk(path.join(dir, entry.name), depth + 1);
      } else if (entry.isFile()) {
        const full = path.join(dir, entry.name);
        const rel = path.relative(resolved, full).replace(/\\/g, "/");
        if (isAgentFile(rel)) {
          const st = fs.statSync(full);
          if (st.size <= 1024 * 1024) {
            found.push({
              path: rel,
              absPath: full,
              content: fs.readFileSync(full, "utf8"),
              kind: classifyFileKind(rel),
            });
          }
        }
      }
    }
  }

  walk(resolved, 0);
  found.sort((a, b) => a.path.localeCompare(b.path));
  return { rootDir: resolved, files: found };
}
