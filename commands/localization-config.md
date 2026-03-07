---
name: localization-config
description: Generate or update .cursor-google-translate.json (source/target languages, options).
---

# Localization config

Create or update **.cursor-google-translate.json** in the project root.

## Steps

1. **Run the config wizard script** from the plugin directory:
   ```bash
   node scripts/config-wizard.js [projectRoot] [--source en] [--targets ta,fr,ja] [--deterministic] [--offline] [--force]
   ```
   Omit args to keep existing values; use `--force` to overwrite with defaults for unspecified keys.

2. **Interpret output** – JSON with `message`, `path`, and `config`. Confirm the file was written.

3. **Optional** – Remind the user they can edit the file for `ignoreKeys`, `lockedKeys`, `maxLength`, `glossary` path, etc.

Always use the plugin script: `scripts/config-wizard.js`. Do not write config from hand-written JSON unless the user explicitly requests a custom structure.
