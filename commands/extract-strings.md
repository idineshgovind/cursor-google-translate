---
name: extract-strings
description: Extract hardcoded UI strings from source and generate localization keys.
---

# Extract strings

Scan source files for hardcoded UI strings and add them to the base language file (or output as JSON).

## Steps

1. **Run the string extractor** from the plugin directory:
   ```bash
   node scripts/string-extractor.js [projectRoot] [--output json|merge]
   ```
   Detects: Android `Text("...")`, `setText("...")`, Flutter `Text("...")`, React `"..."` in JSX, etc.

2. **Use the output** – Script outputs JSON: extracted entries with `file`, `key`, `value`, `replacement` (e.g. `stringResource(R.string.welcome_to_app)`).

3. **Add to base language file** – Either merge script output into `values/strings.xml` (or project base file) or use the agent to insert new `<string name="key">value</string>` entries for each extracted string.

**Always use the plugin script.** Do not invent extraction logic; use `scripts/string-extractor.js`.
