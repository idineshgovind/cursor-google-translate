---
name: export-translations
description: Export project translations to CSV, JSON, or PO for editing or backup.
---

# Export translations

Export localization data from the project so the user can edit or backup.

## Steps

1. **Run the plugin export script** from the plugin directory:
   ```bash
   node scripts/export-translations.js [projectRoot] [format] [outputPath]
   ```
   - **format**: `csv` (default), `json`, or `po`.
   - **outputPath**: optional; if omitted, output is printed to stdout.

2. **CSV format** – Header: `key,english,tamil,french,...`. Each row: key and value per language. Example:
   ```
   key,english,tamil,french
   save,Save,சேமி,Enregistrer
   logout,Logout,வெளியேறு,Déconnexion
   ```

3. **JSON format** – Object with `keys`, `baseLanguage`, `translations: { en: {...}, ta: {...} }`.

4. **PO format** – Gettext-style `msgid` / `msgstr` entries.

5. **Tell the user** where the file was written (or show a sample if stdout). Mention that they can edit the export and use `/import-translations` to bring changes back.

**Use only the plugin script. Do not invent export formats.**
