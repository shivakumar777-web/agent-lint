import readline from "node:readline";
import { discoverAgentFiles, detectRepoContext } from "./discovery.mjs";
import { lintFiles, getRule, RULES } from "./engine.mjs";

const TOOLS = [
  {
    name: "lint_repo",
    description: "Lint all AI agent configuration files (CLAUDE.md, AGENTS.md, SKILL.md, .cursor/rules, .mcp.json) in a directory.",
    inputSchema: {
      type: "object",
      properties: {
        path: { type: "string", description: "Directory or file path to lint (defaults to current working directory)." },
      },
    },
  },
  {
    name: "lint_text",
    description: "Lint a single agent configuration snippet directly from text.",
    inputSchema: {
      type: "object",
      properties: {
        filename: { type: "string", description: "Filename such as CLAUDE.md, SKILL.md, or .mcp.json" },
        content: { type: "string", description: "Full text content to lint" },
      },
      required: ["filename", "content"],
    },
  },
  {
    name: "explain_rule",
    description: "Explain an AgentLint rule by ID (e.g., SEC001, SCH002, DRF001, BUD001).",
    inputSchema: {
      type: "object",
      properties: {
        ruleId: { type: "string", description: "Rule identifier (e.g., SEC001)" },
      },
      required: ["ruleId"],
    },
  },
  {
    name: "list_rules",
    description: "List all available AgentLint rules across security, schema, drift, and budget categories.",
    inputSchema: { type: "object", properties: {} },
  },
];

function handleToolCall(name, args = {}) {
  if (name === "lint_repo") {
    const target = args.path || process.cwd();
    const { rootDir, files } = discoverAgentFiles(target);
    const repoCtx = detectRepoContext(rootDir);
    return lintFiles(files, repoCtx);
  }
  if (name === "lint_text") {
    return lintFiles([{ path: args.filename || "CLAUDE.md", content: args.content || "" }]);
  }
  if (name === "explain_rule") {
    const rule = getRule(args.ruleId);
    if (!rule) return { error: `Unknown rule: ${args.ruleId}` };
    return {
      id: rule.id,
      name: rule.name,
      category: rule.category,
      severity: rule.severity,
      fixable: rule.fixable,
      platforms: rule.platforms,
      summary: rule.summary,
      docs: rule.docs,
    };
  }
  if (name === "list_rules") {
    return RULES.map((r) => ({
      id: r.id,
      name: r.name,
      category: r.category,
      severity: r.severity,
      fixable: r.fixable,
      summary: r.summary,
    }));
  }
  throw new Error(`Unknown tool: ${name}`);
}

export function startMcpServer() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

  function send(msg) {
    process.stdout.write(JSON.stringify(msg) + "\n");
  }

  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let req;
    try {
      req = JSON.parse(trimmed);
    } catch {
      return;
    }
    const { id, method, params } = req;
    if (method === "initialize") {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: "agent-lint", version: "1.0.0" },
        },
      });
    } else if (method === "notifications/initialized") {
      // no-op notification
    } else if (method === "tools/list") {
      send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    } else if (method === "tools/call") {
      try {
        const result = handleToolCall(params?.name, params?.arguments);
        send({
          jsonrpc: "2.0",
          id,
          result: { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] },
        });
      } catch (err) {
        send({
          jsonrpc: "2.0",
          id,
          result: { isError: true, content: [{ type: "text", text: err.message }] },
        });
      }
    } else if (id !== undefined) {
      send({ jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } });
    }
  });
}
