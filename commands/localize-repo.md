---
name: localize-repo
description: Fully localize the repository (scan, detect base, generate missing languages, translate all keys, generate coverage report).
---

# Localize repo

Full repository localization in one workflow. Use only the cursor-google-translate plugin.

## Workflow

1. **Scan entire repository** – Run `node scripts/localization-scanner.js [projectRoot]` to find all localization resources (Android `values/`, `values-xx/`, Web `locales/*.json`, iOS `*.lproj`, generic `*.po`, `*.json`, `*.properties`).

2. **Detect base language** – Run `node scripts/project-language-detector.js [projectRoot]` to get `baseLanguage` and `baseFile`.

3. **Determine target languages** – From config (`.cursor-google-translate.json` → `targetLanguages`) or from existing locale folders/files (e.g. existing `values-ta/`, `locales/ta.json`). If the user specified languages (e.g. `/localize-repo ta fr ja`), use those.

4. **Generate missing language files** – For each target language, if the target file does not exist, run `node scripts/language-file-generator.js <baseFile> <targetLang> [projectRoot]` to create the file and translate all keys. If the file exists, use the full missing-keys workflow.

5. **Translate all keys** – Run `node scripts/localize-missing.js [projectRoot] [ta] [fr] [ja] [de]` to fill any missing keys in existing files and create new files as needed. Use `--ci` for non-interactive/CI: `node scripts/localize-missing.js [projectRoot] --ci ta fr ja`.

6. **Generate coverage report** – Run `node scripts/translation-coverage.js [projectRoot]` and present the summary (e.g. "Languages analyzed: 4", "English keys: 250", per-language translated/missing/coverage %).

7. **Present summary** – Show the user the coverage summary table and list of created/updated files.

**Never translate manually. Use only plugin scripts and MCP tools. Respect `lockedKeys` and `ignoreKeys` from config.**
