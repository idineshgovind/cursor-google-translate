# Plugin rules

These rules guide the AI when working with translations and localization in Cursor.

## Rule files (.mdc)

| File | When applied | Purpose |
|------|----------------|--------|
| **translation-enforcement.mdc** | Always | Never translate directly; always use the cursor-google-translate plugin (scripts, commands, or MCP tools like `translate`, `translate_text`, `detect_language`). |
| **i18n-detection.mdc** | Always | When the user asks for translations, search for language resource files (strings.xml, locales/*.json, Localizable.strings, etc.) and use the plugin to fill them. |
| **quick-translation-and-localization.mdc** | When relevant | Quick translation: use `/translate-selection`, `/translate-to-english`, `/detect-language`, or `translate_text` MCP. Localization runs target languages in parallel for faster response. |

## Quick reference

- **Translate selected text** → `/translate-selection [lang]` or `/translate-selection [lang] --replace` or MCP `translate_text(text, targetLanguage)`.
- **Translate selection to English** → `/translate-to-english`.
- **Detect language of selection** → `/detect-language` or MCP `detect_language(text)`.
- **Full localization (multi-language)** → `/translate-i18n` or `/localize-repo` or `node scripts/localize-missing.js`; languages are processed in parallel.
- **Never** output your own translation; always call the plugin.
