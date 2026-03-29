#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { SocksProxyAgent } from "socks-proxy-agent";

const XAI_API_KEY = process.env.XAI_API_KEY;
const XAI_MODEL = process.env.XAI_MODEL || "grok-4-1-fast";
const XAI_BASE_URL = process.env.XAI_BASE_URL || "https://api.x.ai/v1";
const SOCKS_PROXY = process.env.SOCKS_PROXY;

if (!XAI_API_KEY) {
  console.error("XAI_API_KEY environment variable is required");
  process.exit(1);
}

let proxyAgent = null;
if (SOCKS_PROXY) {
  proxyAgent = new SocksProxyAgent(SOCKS_PROXY);
}

async function xaiFetch(url, options) {
  if (proxyAgent) {
    const { default: nodeFetch } = await import("node-fetch");
    return nodeFetch(url, { ...options, agent: proxyAgent });
  }
  return fetch(url, options);
}

const server = new McpServer({
  name: "grok-x-search",
  version: "2.0.0",
});

async function callGrokSearch(query, tools) {
  const payload = {
    model: XAI_MODEL,
    input: [{ role: "user", content: query }],
    tools,
  };

  const response = await xaiFetch(`${XAI_BASE_URL}/responses`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${XAI_API_KEY}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`xAI API error (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  let result = "";
  const citations = [];

  for (const item of data.output || []) {
    if (item.type === "message") {
      for (const c of item.content || []) {
        if (c.type === "output_text" || c.type === "text") {
          result += c.text;
        }
        if (c.type === "cite") {
          citations.push(c);
        }
      }
    }
  }

  if (!result) result = "No response from search.";

  if (citations.length > 0) {
    result += "\n\n--- Sources ---\n";
    for (const cite of citations) {
      if (cite.url) {
        result += `- ${cite.title || cite.url}: ${cite.url}\n`;
      }
    }
  }

  const usage = data.usage || {};
  result += `\n[Search stats: ${usage.num_server_side_tools_used || 0} tool calls, ${usage.total_tokens || 0} tokens]`;

  return result;
}

server.tool(
  "x_search",
  "Search X (Twitter) for real-time information, trends, discussions, and recent posts using Grok's native x_search capability",
  {
    query: z.string().describe("The search query to find on X/Twitter"),
  },
  async ({ query }) => {
    try {
      const result = await callGrokSearch(query, [{ type: "x_search" }]);
      return { content: [{ type: "text", text: result }] };
    } catch (error) {
      return {
        content: [{ type: "text", text: `Error: ${error.message}` }],
        isError: true,
      };
    }
  }
);

server.tool(
  "grok_search",
  "Search the web and X (Twitter) for comprehensive information using Grok. Good for technical docs, solutions, and recent developments.",
  {
    query: z.string().describe("The search query"),
  },
  async ({ query }) => {
    try {
      const result = await callGrokSearch(query, [
        { type: "web_search" },
        { type: "x_search" },
      ]);
      return { content: [{ type: "text", text: result }] };
    } catch (error) {
      return {
        content: [{ type: "text", text: `Error: ${error.message}` }],
        isError: true,
      };
    }
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
