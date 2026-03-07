---
name: test-localization
description: Run localization validation tests (placeholders, HTML, ICU, plurals, non-empty).
---

# Test localization

Run **localization validation tests** and generate a report.

## Steps

1. **Run the test script** from the plugin directory:
   ```bash
   node scripts/localization-tests.js [projectRoot]
   ```

2. **Parse output** – JSON with:
   - `passed`: boolean
   - `errors[]`: { file, key, test, message } (e.g. placeholders_preserved, html_balanced, icu_valid, plural_valid, not_empty, missing_translations)
   - `summary`: { totalErrors, passed }

3. **Present results** – If `passed` is false, list errors so the user can fix locale files or re-translate.

Always use the plugin script. Do not invent validation logic; use `scripts/localization-tests.js`.
