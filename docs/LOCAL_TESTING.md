# Local testing before publishing

Use this checklist to test the plugin locally before submitting to the Cursor marketplace.

## 1. Plugin structure (submission checklist)

- [x] **Manifest:** `.cursor-plugin/plugin.json` exists with required `name` (lowercase, kebab-case).
- [x] **Description:** `description` clearly explains the plugin's purpose.
- [x] **Rules:** All files in `rules/` are `.mdc` with YAML frontmatter (`description`, `alwaysApply` or `globs`).
- [x] **Skills:** Each skill under `skills/` has a `SKILL.md` with frontmatter (`name`, `description`).
- [x] **Agents:** All files in `agents/` have frontmatter (`name`, `description`).
- [x] **Commands:** All files in `commands/` have frontmatter (`name`, `description`).
- [x] **MCP:** `.mcp.json` at repo root with valid `mcpServers` entries.
- [x] **Paths:** No `..` or absolute paths in the manifest (folder discovery is used).
- [ ] **Logo (optional):** If you add `assets/logo.svg`, set `"logo": "assets/logo.svg"` in `plugin.json`.
- [x] **README:** Documents usage and configuration.

## 2. Test from the plugin directory

Run all commands from the **plugin root** (e.g. `Desktop/Tools/AI Tools/cursor-google-translate`).

### Dependencies

```bash
npm install
```

### Translate script (CLI)

```bash
node scripts/translate.js "Hello world" "ta"
# Expect: Tamil translation on stdout (or BAD_REQUEST if Google blocks the request)
```

With project root for config/glossary:

```bash
node scripts/translate.js "Save" "hi" "button label" /path/to/your/project
```

### MCP server (stdio)

The MCP server is started by Cursor with `node` and `scripts/mcp-server.js`; the working directory must be the **plugin root** so that `scripts/` and `lib/` resolve.

Manual test (optional):

```bash
# From plugin root; send a JSON-RPC request via stdin (e.g. tools/list then tools/call)
node scripts/mcp-server.js
```

### List languages

```bash
node scripts/list-languages.js
```

## 3. Install into Cursor for full local testing

From the plugin root:

```bash
bash scripts/install-plugin.sh
```

Then **restart Cursor**. The script copies the plugin to `~/.cursor/plugins/cursor-google-translate` (or the path your install script uses) and runs `npm install` there.

- **Commands:** In Cursor, use the command palette and look for `/translate-selection`, `/translate-to-english`, `/detect-language`, etc.
- **Rules & skills:** Ensure **“Include third-party Plugins, Skills, and other configs”** is enabled in **Settings → Features** so Cursor loads the plugin’s rules and skills.
- **MCP:** In **Settings → Features → Model Context Protocol**, add or enable the server from the plugin’s `.mcp.json` (e.g. `cursor-google-translate` with command `node`, args `["scripts/mcp-server.js"]`). The MCP process is run with the plugin directory as the working directory.

## 4. Test in a real project

In another repo (e.g. an app with `strings.xml` or `locales/`):

1. Point the project’s translation script at this plugin if needed (e.g. `CURSOR_GOOGLE_TRANSLATE_DEV=/path/to/cursor-google-translate`).
2. Run a translation command or script that uses `node scripts/translate.js` from the plugin path.
3. Confirm the plugin’s translation memory and config (e.g. `.cursor-google-translate.json` in the project) are used when passed the project root as the 5th argument.

## 5. Submission

When local testing passes:

1. Push the plugin to a **public Git repository**.
2. Submit at **cursor.com/marketplace/publish** with the repository URL.
3. Use the [submission checklist](https://cursor.com/marketplace/publish) (valid manifest, README, tested locally, etc.).
