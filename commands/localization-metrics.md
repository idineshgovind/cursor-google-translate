---
name: localization-metrics
description: Output localization metrics and per-language statistics.
---

# Localization metrics

Generate metrics: total strings, languages, coverage, per-language stats.

## Steps

1. **Run the metrics script** from the plugin directory:
   ```bash
   node scripts/localization-metrics.js [projectRoot]
   ```

2. **Parse and present** – JSON includes:
   - **totalStrings** – Base language key count
   - **languages** – Number of target languages
   - **totalTranslationEntries** – Sum of translated keys across languages
   - **averageCoveragePercent**
   - **perLanguage** – For each: language, translated, missing, coverage
   - **summaryText** – Human-readable summary

   Example summary:
   ```
   Total strings: 450
   Languages: 5
   Coverage: 92%
   ```

**Always use the plugin script.** Do not compute metrics from custom logic.
