---
name: lint-localization
description: Lint localization files and report errors/warnings.
---

# Lint localization

Run the localization linter and report issues.

## Steps

1. **Run the linter** from the plugin directory:
   ```bash
   node scripts/localization-linter.js [projectRoot]
   ```

2. **Parse output** – JSON report with `errors`, `warnings`, `summary`. Issues include:
   - **missing_placeholder** – Target string has different placeholder count than base
   - **broken_html** – Mismatched HTML tags
   - **missing_translation** – Key present in base but missing in target
   - **duplicate_key** – Same key appears twice in a file
   - **invalid_plural_missing_other** – Android plural without `other` quantity

3. **Present the report** to the user and suggest fixes.

**Always use the plugin script.** Do not implement custom lint rules.
