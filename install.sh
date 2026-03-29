#!/bin/bash
# Grok X Search — MCP + Skill installer for Claude Code
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
MCP_DIR="$HOME/mcp-servers/grok-x-search"
SKILL_DIR="$HOME/.claude/commands"
CLAUDE_JSON="$HOME/.claude.json"

echo "=== Grok X Search Installer ==="

# 1. Install MCP server
echo "[1/3] Installing MCP server to $MCP_DIR ..."
mkdir -p "$MCP_DIR"
cp "$SCRIPT_DIR/server.js" "$MCP_DIR/"
cp "$SCRIPT_DIR/package.json" "$MCP_DIR/"
cd "$MCP_DIR" && npm install --production 2>&1 | tail -1
echo "  Done."

# 2. Install skill
echo "[2/3] Installing skill to $SKILL_DIR ..."
mkdir -p "$SKILL_DIR"
cp "$SCRIPT_DIR/grok-x-search.md" "$SKILL_DIR/"
echo "  Done."

# 3. Configure MCP in .claude.json
echo "[3/3] Configuring MCP server in $CLAUDE_JSON ..."

if ! command -v python3 &>/dev/null; then
  echo "  ERROR: python3 not found, please add MCP config manually."
  echo "  Add to .claude.json mcpServers:"
  echo '    "grok-x-search": { "command": "node", "args": ["'$MCP_DIR'/server.js"], "env": { "XAI_API_KEY": "<your-key>", "XAI_MODEL": "grok-4-1-fast" } }'
  exit 1
fi

# Prompt for API key
if [ -t 0 ]; then
  read -rp "  Enter XAI_API_KEY (or press Enter to skip, configure later): " API_KEY
else
  API_KEY=""
fi

if [ -z "$API_KEY" ]; then
  API_KEY="REPLACE_ME"
  echo "  Using placeholder — update XAI_API_KEY in $CLAUDE_JSON before use."
fi

python3 -c "
import json, sys

path = '$CLAUDE_JSON'
try:
    with open(path) as f:
        data = json.load(f)
except FileNotFoundError:
    data = {}

if 'mcpServers' not in data:
    data['mcpServers'] = {}

if 'grok-x-search' in data.get('mcpServers', {}):
    print('  MCP server already configured, skipping.')
    sys.exit(0)

data['mcpServers']['grok-x-search'] = {
    'command': 'node',
    'args': ['$MCP_DIR/server.js'],
    'env': {
        'XAI_API_KEY': '$API_KEY',
        'XAI_MODEL': 'grok-4-1-fast',
        'SOCKS_PROXY': ''
    }
}

with open(path, 'w') as f:
    json.dump(data, f, indent=2)
print('  MCP server configured.')
"

echo ""
echo "=== Installation complete ==="
echo "Restart Claude Code to load the new MCP server."
echo "Use: /grok-x-search for skill help, or call mcp__grok-x-search__grok_search directly."
