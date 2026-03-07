---
name: import-translations
description: Import translations from CSV or JSON file into project localization files.
---

# Import translations

Import edited or external translations into the project’s localization files.

## Steps

1. **Get the import file path** – User provides a path to a CSV or JSON file (e.g. from a previous export or from a translator). If the user did not specify, ask for the path.

2. **Run the plugin import script** from the plugin directory:
   ```bash
   node scripts/import-translations.js [projectRoot] <inputPath> [format]
   ```
   **format**: `csv` (default) or `json`. If the file has `.json` extension, use `json`.

3. **CSV format expected** – Header: `key,en,ta,fr,...`. Rows: key and one column per language. The script maps languages to the project’s locale paths (e.g. `values-ta/strings.xml`, `locales/ta.json`).

4. **After import** – Confirm to the user how many keys and languages were imported. Suggest running `/translation-report` to see coverage.

**Use only the plugin script. Respect existing locked keys (config); the import script writes to target files.**
