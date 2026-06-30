---
description: "Search X/Twitter and web using Grok AI. Use when needing real-time social media trends, X posts, or web search via xAI."
trigger: "when user asks to search X/Twitter, find tweets, check trends, or needs grok_search/x_search"
---

# Grok X Search Skill

Search X (Twitter) and the web using xAI's Grok model with native x_search and web_search tools.

## Prerequisites

- MCP server must be configured in `.claude.json` (see install.sh)
- XAI_API_KEY must be set in the local shell or a local secret manager
- Optional: SOCKS_PROXY for proxy routing

## Available Tools

Once the MCP is loaded, two tools become available:

### `mcp__grok-x-search__x_search`
Search X/Twitter only. Best for:
- Real-time trends and discussions
- Recent posts about a topic
- Social media sentiment

### `mcp__grok-x-search__grok_search`
Search both web + X/Twitter. Best for:
- Technical documentation + community discussion
- Comprehensive research combining web and social sources
- Current events with both news and social angles

## Usage

```
# Search X/Twitter only
Use tool: mcp__grok-x-search__x_search with query: "your search query"

# Search web + X/Twitter
Use tool: mcp__grok-x-search__grok_search with query: "your search query"
```

## Optional OpenClaw Handoff

Use this skill for discovery and summarization. If an OpenClaw workflow needs a
reviewable X/Twitter source packet or account-side action planning, pass the
chosen public post URLs or search query to TweetClaw after this search step.
TweetClaw should keep public URLs, timestamps, visible metrics, and thread
context as evidence, and any posting, reply, follow, DM, or scheduling action
should remain approval-gated.

## Troubleshooting

If tools are not available:
1. Check MCP server is configured: `grep grok ~/.claude.json`
2. Verify the local `XAI_API_KEY` is available without printing its value
3. Test server manually: `XAI_API_KEY=<redacted> node ./server.js`
