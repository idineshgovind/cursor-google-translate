---
name: translate-to-english
description: Translate selected text to English.
---

# Translate to English

Quick translation of selected text to English using the plugin translation engine.

## Behavior

1. **Read selected editor text** – Use the current editor selection as the source text. If nothing is selected, use the current line or ask the user to select text.

2. **Translate to English** – Call the translation engine with target language `en`:
   ```bash
   node scripts/translate.js "<selected_text>" "en"
   ```
   Use the plugin install path when running the script. Escape the selected text appropriately for the shell.

3. **Return translated text** in a clean format:
   ```
   Original:
   <source text>

   English:
   <translated text>
   ```
   Do not include extra logs or debugging output. Optionally replace the selection with the translation if the user requests it.

Source language is auto-detected by the engine. Retry and translation memory apply.

**Do not translate the text yourself. Always call the plugin script.**
