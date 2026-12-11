const SECRET_PATTERNS = [
  { label: "OpenAI / Anthropic API key", re: /\bsk-(?:proj-|ant-api\d+-)?[A-Za-z0-9_-]{20,}\b/g },
  { label: "GitHub token", re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g },
  { label: "GitHub fine-grained PAT", re: /\bgithub_pat_[A-Za-z0-9_]{30,}\b/g },
  { label: "AWS Access Key ID", re: /\bAKIA[0-9A-Z]{16}\b/g },
  { label: "Google API key", re: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  { label: "Slack token", re: /\bxox[baprs]-[0-9A-Za-z-]{15,}\b/g },
  { label: "Private key block", re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g },
];

export default {
  id: "SEC002",
  name: "no-hardcoded-secrets",
  category: "security",
  severity: "error",
  fixable: false,
  platforms: ["all"],
  summary: "Detect hardcoded API keys, tokens, and private keys in agent or MCP configs.",
  docs: "Agent instruction files and mcp.json are committed to git and sent to LLM providers on every session. Never hardcode credentials; reference environment variables instead.",
  check(file) {
    const diagnostics = [];
    const lines = file.content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/example|placeholder|your[-_]?key|dummy|xxxx/i.test(line)) continue;
      for (const { label, re } of SECRET_PATTERNS) {
        re.lastIndex = 0;
        const m = re.exec(line);
        if (m) {
          diagnostics.push({
            ruleId: "SEC002",
            severity: "error",
            line: i + 1,
            column: m.index + 1,
            message: `Hardcoded ${label} detected in agent configuration.`,
            help: "Move this credential to an environment variable and rotate the exposed key immediately.",
            fixable: false,
          });
        }
      }
    }
    return diagnostics;
  },
};
