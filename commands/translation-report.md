---
name: translation-report
description: Generate localization coverage statistics (key counts, missing, coverage %).
---

# Translation report

Generate a **localization coverage report** for the current project. Uses the cursor-google-translate plugin scripts only.

## Steps

1. **Run the coverage script** from the plugin directory:
   ```bash
   node scripts/translation-coverage.js [projectRoot]
   ```
   Default `projectRoot` is the current workspace root.

2. **Parse the output** – The script outputs JSON with:
   - `baseLanguage`, `baseFile`, `baseKeys` (total keys in base)
   - `languages[]`: for each target language: `language`, `file`, `totalKeys`, `translated`, `missing`, `missingKeys`, `coverage` (e.g. `"91%"`)
   - `visualCoverage` / `visualSummary`: bar-style lines (e.g. `Tamil   █████████░ 90%`) for readable coverage

3. **Present to the user** in a clear summary. Prefer showing `visualSummary` when available.

## Example output

Use the report’s **summaryText** or **summary** array for a clear table:

```
Languages analyzed: 4
en keys: 250
Tamil (ta): 230 translated, 20 missing, Coverage: 92%
French (fr): 200 translated, 50 missing, Coverage: 80%
Hindi (hi): 250 translated, 0 missing, Coverage: 100%
Japanese (ja): 225 translated, 25 missing, Coverage: 90%
```

Missing keys are in each language’s `missingKeys` array so the user can run `/translate-i18n` to fill them.

**Always use the plugin script.** Do not compute stats from hand-written logic; use `scripts/translation-coverage.js`.
