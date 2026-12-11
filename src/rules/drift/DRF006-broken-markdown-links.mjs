// DRF006 — flag broken relative markdown links inside agent instruction files.
// Browser-compatible: no `node:` imports; resolution uses plain string math.

const MD_LINK_RE = /!?\[[^\]\n]*\]\(([^)\s]+)\)/g;
const SKIP_TARGET_RE = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i;

function normalizeRef(baseDir, target) {
  let raw = target;
  if (raw.startsWith("<") && raw.includes(">")) {
    raw = raw.slice(1, raw.indexOf(">"));
  }
  raw = raw.split(/[?#]/, 1)[0];
  if (!raw || SKIP_TARGET_RE.test(raw)) return null;
  let ref = raw;
  const parts = baseDir
    ? baseDir.split("/").concat(ref.split("/"))
    : ref.split("/");
  const stack = [];
  for (const part of parts) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      if (stack.length) stack.pop();
      continue;
    }
    stack.push(part);
  }
  return stack.length ? stack.join("/") : null;
}

export default {
  id: "DRF006",
  name: "broken-markdown-links",
  category: "drift",
  severity: "error",
  fixable: false,
  platforms: ["claude-code", "codex", "cursor", "copilot", "gemini"],
  summary: "Flag relative markdown links in CLAUDE.md/AGENTS.md/SKILL.md that point to files missing from the repository.",
  docs: "Broken relative links silently load nothing, leaving the agent without the referenced guide or skill. Update the link to the moved/renamed file or remove it.",
  check(file, ctx) {
    if (file.kind === "mcp") return [];
    if (typeof ctx.fileExists !== "function" && (!ctx.allFiles || ctx.allFiles.length <= 1)) {
      // Single-file mode (lint_text / Web Playground editor): there is no repository
      // view to resolve relative links against, so skip existence checks (DRF001 parity).
      return [];
    }
    const normPath = (rel) => rel.replace(/\\/g, "/");
    const fileExists = (rel) => {
      const norm = normPath(rel);
      if (typeof ctx.fileExists === "function" && ctx.fileExists(norm)) return true;
      // Preserve exact path case: `./agents.md` must not satisfy `AGENTS.md`.
      return ctx.allFiles.some((f) => normPath(f.path) === norm);
    };
    const dirExists = (rel) => {
      const norm = normPath(rel).replace(/\/+$/, "") + "/";
      if (typeof ctx.fileExists === "function" && ctx.fileExists(norm)) return true;
      return ctx.allFiles.some((f) => normPath(f.path).startsWith(norm));
    };
    const baseDir = file.path.includes("/")
      ? file.path.slice(0, file.path.lastIndexOf("/"))
      : "";
    const diagnostics = [];
    const lines = file.content.split(/\r?\n/);
    let inFence = false;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/^\s*(```|~~~)/.test(line)) {
        inFence = !inFence;
        continue;
      }
      if (inFence) continue;
      MD_LINK_RE.lastIndex = 0;
      let m;
      while ((m = MD_LINK_RE.exec(line)) !== null) {
        const target = m[1];
        const ref = normalizeRef(baseDir, target);
        if (ref === null) continue;
        const isDirLink = /\/$/.test(target);
        const exists = isDirLink ? dirExists(ref) : fileExists(ref);
        if (!exists) {
          diagnostics.push({
            ruleId: "DRF006",
            severity: "error",
            line: i + 1,
            column: m.index + 1,
            message: `Broken relative link \`${target}\` — file does not exist in repository.`,
            help: "Update the link to the moved/renamed file or remove the stale reference.",
            fixable: false,
          });
        }
      }
    }
    return diagnostics;
  },
};
