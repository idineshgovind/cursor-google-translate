---
name: translate-file
description: Translate all text content inside the current file to a target language.
---

# Translate file

## Steps

1. **Read the current file** content. Identify all user-facing or translatable text (strings, comments, labels, etc.) that should be translated. If the file is a localization source (e.g. default `strings.xml`, `en.json`), treat each key's value as text to translate.

2. **Ask for target language** if not provided (e.g. user said `/translate-file ta` → Tamil). Use ISO code: `en`, `ta`, `hi`, `fr`, `de`, `ja`, etc.

3. **For each segment** of text to translate:
   - Call the plugin translation script from the plugin directory:
     ```bash
     node scripts/translate.js "<text>" "<target_lang>"
     ```
   - Collect the translated output. Do not translate the text yourself.

4. **Update the file** (or create a target locale file) with the translated values. Preserve structure (e.g. XML tags, JSON keys). For resource files (Android `values-xx`, `locales/xx.json`), insert translations in the correct format.

**Always use the cursor-google-translate plugin. Never generate translations manually.**
