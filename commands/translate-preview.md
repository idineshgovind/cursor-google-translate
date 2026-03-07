---
name: translate-preview
description: Show translation preview (key → translation) for user confirmation before applying.
---

# Translate preview

Show proposed translations **without writing files**. Let the user confirm before applying.

## Steps

1. **Scan and detect** – Use the plugin to scan the project, detect the base language file, and determine missing keys (or all keys for a given target language). Use `node scripts/localization-scanner.js`, `node scripts/project-language-detector.js`, and `node scripts/missing-key-detector.js` (or run `node scripts/localize-missing.js [root] --dry-run [ta] [fr]` to get a dry-run result).

2. **Generate preview** – For each missing key (or for each key if generating a new language), call the plugin translation script with context if available (e.g. developer comment):  
   `node scripts/translate.js "<source_value>" "<target_lang>" "<context>"`  
   Collect the output as the proposed translation.

3. **Display preview** – Show the user a clear list, for example:
   ```
   settings → அமைப்புகள்
   logout → வெளியேறு
   save → சேமி
   ```

4. **Ask for confirmation** – "Apply these translations? (yes/no)" or "Edit any line if needed, then confirm."

5. **If user confirms** – Run the full localization workflow (e.g. `node scripts/localize-missing.js [root] ta`) to write the translations. If the user edited any proposal, use the edited value when writing.

**Always use the cursor-google-translate plugin for every translation. Never generate translations yourself.**
