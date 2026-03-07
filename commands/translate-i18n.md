---
name: translate-i18n
description: Scan project for localization files, detect missing keys, and generate translations. Supports --dry-run and multiple languages.
---

# Translate i18n

Full localization workflow. **Always use the cursor-google-translate plugin** (scripts and MCP). Never translate manually.

## Workflow

1. **Scan project** – Run the localization scanner to find all localization files (Android `values/`, `values-xx/`, Web `locales/*.json`, iOS `*.lproj`, generic `*.po`, `*.json`, `*.properties`).

2. **Detect base language** – Identify the base/source language file (e.g. `values/strings.xml`, `locales/en.json`, `en.lproj/Localizable.strings`). Use the plugin script: `node scripts/project-language-detector.js [rootDir]`.

3. **Load config** (optional) – If the project has `.cursor-google-translate.json`, use `sourceLanguage`, `targetLanguages`, `ignoreKeys`, `placeholderPatterns`. Otherwise ask for target language(s).

4. **Detect missing keys** – For each target language file, compare with the base file and list keys that are missing or empty. Use `scripts/missing-key-detector.js` or the parsers (`parsers/xml-parser.js`, `parsers/json-parser.js`, `parsers/ios-strings-parser.js`).

5. **Translate missing values** – For each missing key, call the plugin translation script with **placeholder protection** so that `%s`, `%d`, `%1$s`, `{variable}`, `${variable}` are preserved. Use translation memory for consistency (same source string → same translation).

6. **Insert into target files** – Write the translated values into the correct language files. If a target file does not exist (e.g. `values-ta/strings.xml`), generate it from the base structure using `scripts/language-file-generator.js` or the same parsers.

7. **Plurals** – For Android `<plurals>`, translate each `<item quantity="...">` value with placeholder protection.

## Commands

- **With target languages:** `/translate-i18n ta fr ja de` – Generate or update translations for Tamil, French, Japanese, German.
- **Dry run:** `/translate-i18n --dry-run` or `/translate-i18n --dry-run ta fr` – Show what would be translated and which keys are missing **without writing files**.
- **Using config:** If `.cursor-google-translate.json` exists with `targetLanguages`, you can run `/translate-i18n` and use those languages.

## Scripts to use

From the plugin directory (e.g. `~/.cursor/plugins/cursor-google-translate` or repo root):

- `node scripts/localize-missing.js [rootDir] [--dry-run] [ta] [fr] [ja] [de]` – Full workflow: scan, detect base, missing keys, translate, write (or dry-run).
- `node scripts/localization-scanner.js [rootDir]` – List localization files.
- `node scripts/project-language-detector.js [rootDir]` – Get base language and base file.
- `node scripts/missing-key-detector.js '<baseKeysJson>' '<targetKeysJson>'` – Get missing keys.
- `node scripts/language-file-generator.js <baseFilePath> <targetLang> [rootDir] [--dry-run]` – Create a new target language file from base and translate all keys.

Respect **ignoreKeys** from config (e.g. `debug_*`, `internal_*`). Use **placeholder protection** so placeholders are not altered.
