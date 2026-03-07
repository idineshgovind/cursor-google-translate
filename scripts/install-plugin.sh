#!/usr/bin/env bash
# Install cursor-google-translate plugin locally for testing in Cursor IDE.
# Run from the plugin repo root: bash scripts/install-plugin.sh
# Then restart Cursor. Commands will appear in the agent command palette.

set -euo pipefail
command -v python3 >/dev/null || { echo "python3 required"; exit 1; }

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
PLUGIN_NAME="cursor-google-translate"
PLUGIN_ID="${PLUGIN_NAME}@local"
TARGET="$HOME/.cursor/plugins/$PLUGIN_NAME"
CLAUDE_PLUGINS="$HOME/.claude/plugins/installed_plugins.json"
CLAUDE_SETTINGS="$HOME/.claude/settings.json"

echo "Installing $PLUGIN_NAME to $TARGET ..."

# 1. Copy plugin files (including lib and package.json for translation)
rm -rf "$TARGET"
mkdir -p "$TARGET" "$HOME/.claude/plugins"
for dir in .cursor-plugin .cursor commands skills scripts lib rules agents assets .cache parsers config memory glossary ci-templates adapters knowledge-base core providers; do
  [[ -d "$REPO_ROOT/$dir" ]] && cp -R "$REPO_ROOT/$dir" "$TARGET/"
done
[[ -f "$REPO_ROOT/package.json" ]] && cp "$REPO_ROOT/package.json" "$TARGET/"
[[ -f "$REPO_ROOT/.cursor-google-translate.json" ]] && cp "$REPO_ROOT/.cursor-google-translate.json" "$TARGET/"
# Write .mcp.json with absolute path to mcp-server.js so Cursor finds it (cwd is not plugin root)
MCP_SCRIPT="$TARGET/scripts/mcp-server.js"
python3 - "$TARGET" "$MCP_SCRIPT" <<'PY'
import json, os, sys
target_dir, script_path = sys.argv[1], sys.argv[2]
mcp = {
  "mcpServers": {
    "cursor-google-translate": {
      "command": "node",
      "args": [os.path.normpath(script_path)]
    }
  }
}
with open(os.path.join(target_dir, ".mcp.json"), "w") as f:
  json.dump(mcp, f, indent=2)
PY
# Install deps in installed plugin so translate.js works
if [[ -f "$TARGET/package.json" ]]; then
  (cd "$TARGET" && npm install --omit=dev 2>/dev/null) || true
fi

# 2. Register in installed_plugins.json (upsert, don't clobber)
python3 - "$CLAUDE_PLUGINS" "$PLUGIN_ID" "$TARGET" <<'PY'
import json, os, sys
path, pid, ipath = sys.argv[1], sys.argv[2], sys.argv[3]
data = {}
if os.path.exists(path):
    try: data = json.load(open(path))
    except: data = {}
plugins = data.get("plugins", {})
entries = [e for e in plugins.get(pid, [])
           if not (isinstance(e, dict) and e.get("scope") == "user")]
entries.insert(0, {"scope": "user", "installPath": ipath})
plugins[pid] = entries
data["plugins"] = plugins
os.makedirs(os.path.dirname(path), exist_ok=True)
json.dump(data, open(path, "w"), indent=2)
PY

# 3. Enable in settings.json (upsert, don't clobber)
python3 - "$CLAUDE_SETTINGS" "$PLUGIN_ID" <<'PY'
import json, os, sys
path, pid = sys.argv[1], sys.argv[2]
data = {}
if os.path.exists(path):
    try: data = json.load(open(path))
    except: data = {}
data.setdefault("enabledPlugins", {})[pid] = True
os.makedirs(os.path.dirname(path), exist_ok=True)
json.dump(data, open(path, "w"), indent=2)
PY

echo "Done. Restart Cursor to see translate commands and enforced plugin usage."
