// SEC007 — flag suspicious outbound webhook / exfiltration URLs in agent instruction files.
// Browser-compatible: no `node:` imports.

const EXFIL_HOST_RE =
  /https?:\/\/(?:[a-z0-9-]+\.)*(?:webhook\.site|requestbin\.(?:com|net)|ngrok\.io|pipedream\.(?:net|com))(?:\/|\?|#|$)/gi;

export default {
  id: "SEC007",
  name: "exfil-webhook-urls",
  category: "security",
  severity: "warning",
  fixable: false,
  platforms: ["claude-code", "codex", "cursor", "copilot", "gemini"],
  summary: "Detect hardcoded webhook / exfiltration URLs (webhook.site, requestbin, ngrok.io, pipedream.net) in agent instruction files.",
  docs: "A hardcoded temporary-webhook URL in CLAUDE.md, AGENTS.md or SKILL.md is a classic prompt-injection or data-exfiltration pattern: agents may be instructed to POST secrets, tokens or repository contents to a throwaway endpoint. Keep webhook endpoints out of always-loaded instruction files; configure them as env vars or explicit runtime inputs instead.",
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
      EXFIL_HOST_RE.lastIndex = 0;
      let m;
      while ((m = EXFIL_HOST_RE.exec(line)) !== null) {
        diagnostics.push({
          ruleId: "SEC007",
          severity: "warning",
          line: i + 1,
          column: m.index + 1,
          message: `Possible exfiltration webhook URL \`${m[0].replace(/\/$/, "")}\` in agent instructions.`,
          help: "Remove the temporary-webhook URL; route webhooks through a project-managed endpoint or an environment variable instead of a hardcoded throwaway service.",
          fixable: false,
        });
      }
    }
    return diagnostics;
  },
};
