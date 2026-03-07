---
name: localization-diagnostics
description: Check plugin health (config, memory, locale structure, dependencies).
---

# Localization diagnostics

Run **plugin diagnostics** to verify configuration, translation memory, and localization structure.

## Steps

1. **Run the diagnostics script** from the plugin directory:
   ```bash
   node scripts/diagnostics.js [projectRoot]
   ```

2. **Parse output** – JSON with `ok` (boolean) and `checks[]`: each has `name`, `status` (ok/warn/error), `message`, and optional details (e.g. entries, baseFile).

3. **Summarize for the user** – If any check is `error`, recommend fixing (e.g. add config, install dependencies). Use for troubleshooting and CI.

Always use the plugin script: `scripts/diagnostics.js`.
