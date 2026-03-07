---
name: preview-language
description: Preview how the app would look with a target language (simulate replacement, no file changes).
---

# Preview language

Simulate translation replacement for a target language without modifying files.

## Steps

1. **Run the script** from the plugin directory:
   ```bash
   node scripts/preview-language.js [projectRoot] <language>
   ```
   Example: `node scripts/preview-language.js . ta`

2. **Parse output** – JSON with `language`, `baseFile`, `targetFile`, `preview`: object of key → `{ source, preview }` (preview is translated value or `[source]` if missing).

3. **Present** the preview to the user for development testing.

Always use the plugin script: `scripts/preview-language.js`. Do not modify locale files.
