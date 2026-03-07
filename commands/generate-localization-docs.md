---
name: generate-localization-docs
description: Generate docs/localization.md with supported languages, workflow, commands, config.
---

# Generate localization docs

Auto-generate project localization documentation.

## Steps

1. **Run the script** from the plugin directory:
   ```bash
   node scripts/doc-generator.js [projectRoot]
   ```

2. **Output** – Creates `docs/localization.md` with:
   - Supported languages (from config)
   - Project configuration and base file
   - List of locale files
   - Workflow steps and CLI commands
   - Cursor commands and optional glossary/lock

3. **Confirm** – JSON output `{ generated: "path/to/docs/localization.md" }`.

Always use the plugin script: `scripts/doc-generator.js`.
