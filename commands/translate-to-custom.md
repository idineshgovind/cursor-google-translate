---
name: translate-to-custom
description: Translate selected text to any language.
---

# Translate to custom language

## Behavior

1. **Ask user for language code** – Prompt for the target language (ISO 639-1 code). If the user already provided it in the command (e.g. `/translate-to-custom fr`), use that.
2. **Read selected editor text** – Use the current editor selection. If nothing is selected, use the current line or ask the user to select text.
3. **Call translation script**:
   ```bash
   node scripts/translate.js "<selected_text>" "<language_code>"
   ```
4. **Return translated text** – Output only the translated result. Optionally replace the selection or show it for the user to copy/insert.

## Language code examples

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

User can pass the code in the command, e.g. `/translate-to-custom fr`, or you prompt for it.

**Do not translate the text yourself. Always call the plugin script.**
