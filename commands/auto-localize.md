---
name: auto-localize
description: Full automatic localization pipeline for the project.
---

# Auto-localize

Run the complete localization pipeline: scan, extract strings, update base, detect missing, translate, validate, report.

## Steps

1. **Run the pipeline** from the plugin directory:
   ```bash
   node scripts/auto-localize.js [projectRoot] [--ci] [ta] [fr] [ja] ...
   ```
   - With **--ci**: no prompts, auto-apply, machine-friendly output.
   - Target languages: pass as args or use `targetLanguages` from `.cursor-google-translate.json`.

2. **Pipeline steps** (script does):
   - Scan repository for localization files
   - Detect base language
   - (Optional) Extract hardcoded strings
   - Detect missing translations and translate via plugin
   - Lint localization files
   - Generate coverage report

3. **Return the report** – Summary: base keys, languages, lint errors/warnings, coverage. Present to the user.

**Always use the plugin.** All translation must go through cursor-google-translate (script/MCP). Do not translate manually.
