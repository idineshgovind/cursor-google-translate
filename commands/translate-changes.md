---
name: translate-changes
description: Translate only newly added or changed strings (using git diff).
---

# Translate changes

Translate **only the new or changed strings** detected via `git diff` (e.g. against `HEAD` or `main`). Uses the cursor-google-translate plugin for all translations.

## Steps

1. **Detect changed localization files** – Run the git change scanner from the plugin directory:
   ```bash
   node scripts/git-change-scanner.js [projectRoot] [baseRef]
   ```
   `baseRef` defaults to `HEAD` (e.g. use `main` or `origin/main` to compare against main branch). Output is JSON: `{ "files": [...], "addedOrChangedKeys": { "path/to/file": ["key1", "key2"] } }`.

2. **For each file** in `addedOrChangedKeys`, determine the base language and target language from the file path (e.g. `values-ta/strings.xml` → target Tamil). Get the source string for each added/changed key from the **base** language file (e.g. `values/strings.xml` or `values-en/strings.xml`).

3. **Translate** each source string using the plugin:
   ```bash
   node scripts/translate.js "<source_text>" "<target_lang>"
   ```
   Use placeholder protection (from config or default patterns) so `%s`, `%d`, `{variable}` etc. are preserved. Use translation memory for consistency.

4. **Update the target files** – Insert the translated values for the new/changed keys only. Do not overwrite existing translations.

**Always use the plugin.** Never translate manually. Reuse translation memory for the same source string to keep consistency (e.g. "Home" → "முகப்பு" everywhere).
