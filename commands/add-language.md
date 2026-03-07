---
name: add-language
description: Add a new language to the project (create folder/file, copy base structure, translate all keys).
---

# Add language

Add a new target language: create the language folder/file, copy base structure, translate all keys via the plugin.

## Steps

1. **Get target language code** – From the command (e.g. `/add-language ta`) or ask the user. Use ISO code: `ta`, `hi`, `fr`, `de`, `ja`, etc.

2. **Run the plugin language-file-generator** from the plugin directory:
   ```bash
   node scripts/language-file-generator.js <baseFilePath> <targetLang> [projectRoot] [--dry-run]
   ```
   To get **baseFilePath**, run:
   ```bash
   node scripts/project-language-detector.js [projectRoot]
   ```
   Use the returned `baseFile` value. If the target file already exists, the generator can overwrite or you may use `localize-missing` to only fill missing keys.

3. **Behavior of language-file-generator**:
   - **Android**: Creates `values-<lang>/strings.xml` from `values/strings.xml` (or base locale), translates all string and plural values with placeholder protection and context (comments). Respects `ignoreKeys` and `lockedKeys` from config.
   - **Web**: Creates e.g. `locales/ta.json` from `locales/en.json`, translates all keys.
   - **iOS**: Creates `ta.lproj/Localizable.strings` from base `.lproj`, translates all keys.

4. **Confirm** – Tell the user the new file path and that all keys were translated. Suggest running `/translation-report` to see coverage.

**Always use the plugin. Never translate manually. Use `language-file-generator.js` or equivalent plugin logic.**
