---
name: translator
description: Translate text between languages using Google Translate through the cursor-google-translate plugin.
---

# Translator skill

Use this skill whenever:

* a user requests translation
* localization files must be generated
* comments need translation
* documentation translation is requested
* codebase strings require localization

## First-time setup (web app URL)

Before translating, ensure the plugin is configured:

- Call **`get_translation_setup_status`** (MCP). If `configured` is false:
  1. Show the user how to get the web app URL: go to script.google.com → New project → paste the plugin’s `scripts/appsscript-translate-webapp.gs` → Deploy as web app → Anyone → copy the web app URL.
  2. Ask the user to **paste that URL in the next message** (e.g. "Paste your web app URL below:").
  3. When they send a URL (containing `script.google.com`), call **`set_apps_script_url`** with that URL.
  4. Confirm "URL saved. You won’t be asked again." and proceed with translation.
- If `configured` is true, or after saving the URL, **never ask for the URL again**.

## Process

1. **Identify** the source text.
2. **Determine** the target language (ISO code, e.g. `en`, `ta`, `hi`, `fr`, `de`, `ja`).
3. **Call** the plugin to translate:
   - Prefer **MCP tools** when enabled: `translate`, `translate_batch`, `detect_language`, `scan_localization_files`, `list_languages`.
   - Otherwise run: `node scripts/translate.js "<text>" "<target_lang>" [context]`. Use optional **context** (e.g. "button label" or developer comment) to improve quality. The plugin uses **translation memory**, **format preservation**, and **placeholder protection**.
4. **Return** the translated result only.
5. **Insert** the translation into the relevant file if needed (e.g. strings.xml, locales/*.json).

**Never generate translations manually. Always use the plugin.**

## Language codes (examples)

- `en` – English  
- `ta` – Tamil  
- `hi` – Hindi  
- `fr` – French  
- `de` – German  
- `ja` – Japanese  
- `es` – Spanish  
- `zh-cn` – Chinese (Simplified)  
- `ko` – Korean  
- `ar` – Arabic  

Source language is auto-detected; only the target language is required.
