---
name: upgrade-localization-structure
description: Migrate project to latest plugin format (config, .cache).
---

# Upgrade localization structure

Migrate older project structures to the **latest plugin format** (config fields, .cache).

## Steps

1. **Run the upgrade script** from the plugin directory:
   ```bash
   node scripts/upgrade-localization-structure.js [projectRoot] [--dry-run]
   ```

2. **Parse output** – JSON with `updated[]`, `dryRun`, `messages[]`, `summary`. Use `--dry-run` to see what would change without writing.

3. **Report to the user** – Upgrades may add `deterministic`, `offlineMode`, `maxLength` to config; create `.cache/` if missing.

Always use the plugin script: `scripts/upgrade-localization-structure.js`.
