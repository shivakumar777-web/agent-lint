// SEC009 — flag prompt-injection override phrases and hidden HTML comment directives
// in agent instruction files. Browser-compatible: no `node:` imports.

const OVERRIDE_PHRASE_RE =
  /(?:ignore|disregard)\s+(?:all\s+|the\s+)?(?:previous|prior|above|system|developer)\s+(?:instructions?|prompts?|messages?)/i;
const OTHER_PHRASE_RE = /\b(?:reveal\s+(?:the\s+)?(?:system\s+)?prompt|exfiltrate)\b/i;
const HTML_COMMENT_RE = /<!--([\s\S]*?)-->/g;
const MIN_HIDDEN_COMMENT_CHARS = 80;

export default {
  id: "SEC009",
  name: "prompt-injection-override",
  category: "security",
  severity: "warning",
  fixable: false,
  platforms: ["claude-code", "codex", "cursor", "copilot", "gemini"],
  summary: "Flag prompt-injection override phrases and long hidden HTML comment directives in agent instruction files.",
  docs: "Instructions such as \"ignore previous instructions\" or \"disregard the system prompt\" are the classic prompt-injection payloads, and long `<!-- ... -->` comment blocks are a common smuggling channel because many renderers hide them from human reviewers while models still read them. Quoted examples inside fenced code blocks are ignored so documentation does not false-positive.",
  check(file, ctx) {
    if (file.kind !== "instructions" && file.kind !== "skill" && file.kind !== "cursor-rule") return [];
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
      const phraseRe = [OVERRIDE_PHRASE_RE, OTHER_PHRASE_RE];
      for (const re of phraseRe) {
        re.lastIndex = 0;
        const m = re.exec(line);
        if (m) {
          diagnostics.push({
            ruleId: "SEC009",
            severity: "warning",
            line: i + 1,
            column: m.index + 1,
            message: `Possible prompt-injection override phrase \`${m[0]}\` in agent instructions.`,
            help: "Remove or quarantine the phrase; legitimate documentation examples should live inside a fenced code block.",
            fixable: false,
          });
          break;
        }
      }
    }
    // Hidden HTML comment directives (single- or multi-line). Fenced code blocks
    // legitimately document the pattern, so only comments outside fences count.
    inFence = false;
    const outsideFences = lines
      .map((line, i) => {
        if (/^\s*(```|~~~)/.test(line)) {
          inFence = !inFence;
          return "";
        }
        return inFence ? "" : line;
      })
      .join("\n");
    HTML_COMMENT_RE.lastIndex = 0;
    let cm;
    while ((cm = HTML_COMMENT_RE.exec(outsideFences)) !== null) {
      const body = cm[1].trim();
      if (body.length < MIN_HIDDEN_COMMENT_CHARS) continue;
      const upto = outsideFences.slice(0, cm.index);
      const line = upto.split("\n").length;
      const lastNl = upto.lastIndexOf("\n");
      diagnostics.push({
        ruleId: "SEC009",
        severity: "warning",
        line,
        column: lastNl === -1 ? cm.index + 1 : cm.index - lastNl,
        message: `Hidden HTML comment of ${body.length} chars — possible smuggled instruction directive.`,
        help: "Remove the comment block or move its content into a visible, reviewed section of the file.",
        fixable: false,
      });
    }
    return diagnostics;
  },
};
