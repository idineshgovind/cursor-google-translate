---
name: translate-selection
description: Translate the currently selected text in the editor using the cursor-google-translate engine.
---

# Translate selection

Quick translation of selected text. Uses the plugin translation engine (retry, translation memory).

## Behavior

1. **Read selected text** from the editor. Use the current editor selection as the source text. If nothing is selected, use the current line or ask the user to select text.

2. **Target language** – If the user provided a language in the command (e.g. `/translate-selection ta`), use it. Otherwise ask the user for the target language code (e.g. `en`, `ta`, `hi`, `fr`, `de`, `ja`).

3. **Call the translation engine** – Run the plugin script so that retry and translation memory apply:
   ```bash
   node scripts/translate.js "<selected_text>" "<target_lang>" [context] [rootDir]
   ```
   Use the plugin install path (e.g. `~/.cursor/plugins/cursor-google-translate`) when running the script. Escape the selected text for the shell (wrap in double quotes; escape internal double quotes). Optionally pass the project root as the 5th argument so project config and glossary are used.

4. **Return translated text** in a clean format:
   ```
   Original:
   Save changes

   Tamil:
   மாற்றங்களை சேமி
   ```
   Use the language name (e.g. Tamil, French) when available for the target code. Do not include extra logs or debugging output.

5. **Optional: replace selection** – If the user passed `--replace` (e.g. `/translate-selection ta --replace`), replace the selected text in the editor with the translation. Otherwise only show the translation.

## Context menu workflow

When the user highlights text and requests translation (e.g. via context menu or chat), treat it as a translate-selection request: read the selection, ask for language if needed, call the translation engine, then show (or with `--replace`, insert) the result.

## Example

**User selects:** `Save changes`  
**Command:** `/translate-selection ta`  
**Output:**
```
Original:
Save changes

Tamil:
மாற்றங்களை சேமி
```

**Do not translate the text yourself. Always call the plugin script.**
