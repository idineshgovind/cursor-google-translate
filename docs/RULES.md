# Cursor rules and behavior

This document summarizes how the cursor-google-translate plugin rules and markdown files guide the AI. (Rules index; rule files themselves are in `rules/*.mdc`.)

## Rules (`.cursor-plugin` / plugin rules)

The plugin ships rules in **rules/** that Cursor applies when the plugin is enabled:

### 1. Translation enforcement (always apply)

- **File:** `rules/translation-enforcement.mdc`
- **Behavior:** For any translation request, the AI must **not** translate by itself. It must call the plugin via:
  - **Commands:** `/translate-selection`, `/translate-to-english`, `/translate-i18n`, etc.
  - **MCP tools:** `translate`, `translate_text`, `detect_language`, `translate_batch`, `scan_localization_files`, `list_languages`.
  - **Scripts:** `node scripts/translate.js "<text>" "<lang>"` from the plugin directory.
- **Reason:** Ensures consistent, real Google Translate output and no hallucinated translations.

### 2. i18n detection (always apply)

- **File:** `rules/i18n-detection.mdc`
- **Behavior:** When the user asks to translate project content, the AI should search for localization files (Android `strings.xml`, Web `locales/*.json`, iOS `Localizable.strings`, etc.) and use the plugin to generate and insert translations.

### 3. Quick translation and localization (when relevant)

- **File:** `rules/quick-translation-and-localization.mdc`
- **Behavior:**
  - **Selected text:** Use `/translate-selection [lang]`, `/translate-selection [lang] --replace`, `/translate-to-english`, or `/detect-language`; or MCP `translate_text` / `detect_language`. Output in the format `Original: ... / <Language>: ...`.
  - **Full localization:** Use plugin commands or scripts; the plugin runs **each target language in parallel** (e.g. ta, fr, ja, de at the same time) for faster response.

## Agent (translation-agent.md)

- **File:** `agents/translation-agent.md`
- **Behavior:** Defines the translation agent: use plugin for every translation, prefer MCP then commands then scripts, never generate translations manually. Documents quick translation commands, `translate_text`, and that full localization runs languages in parallel.

## Commands (commands/*.md)

Each command has a markdown file that describes:

- **Frontmatter:** `name`, `description` for the command palette.
- **Steps:** What the AI should do (e.g. read selection, call script, format output, optional `--replace`).
- **Constraint:** “Do not translate yourself; always call the plugin.”

Examples: `translate-selection.md`, `translate-to-english.md`, `detect-language.md`, `translate-i18n.md`, etc.

## Summary table

| Intent | Use |
|--------|-----|
| Translate selected text | `/translate-selection [lang]` or `translate_text` MCP |
| Replace selection with translation | `/translate-selection [lang] --replace` |
| Translate selection to English | `/translate-to-english` |
| Detect language of text | `/detect-language` or `detect_language` MCP |
| Full project localization (multi-language) | `/translate-i18n` or `localize-missing.js` (languages in parallel) |
| Never | Generate translations manually; always use the plugin |
