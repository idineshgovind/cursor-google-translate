---
name: translation-diff
description: Show differences between current and proposed translations; allow confirmation before applying.
---

# Translation diff

Show a diff of current vs proposed translations for a target language. User can confirm before writing.

## Steps

1. **Run the diff script** from the plugin directory:
   ```bash
   node scripts/translation-diff.js [projectRoot] <targetLang> [--dry-run]
   ```

2. **Present the output** – For each key: `key`, `current`, `proposed`. Example:
   ```
   settings → அமைப்புகள்
   logout → வெளியேறு
   ```

3. **Ask for confirmation** – If the user confirms, run the full localization (e.g. `localize-missing.js`) to apply. With `--dry-run`, no files are written.

**Always use the plugin.** Never generate translations yourself.
