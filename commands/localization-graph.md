---
name: localization-graph
description: Analyze localization dependency graph (duplicated keys, shared keys, unused keys).
---

# Localization graph

Analyze relationships between localization files and keys.

## Steps

1. **Run the script** from the plugin directory:
   ```bash
   node scripts/localization-graph.js [projectRoot]
   ```

2. **Parse output** – JSON with:
   - `keyToFiles`: key → list of files containing it
   - `fileToKeys`: file → list of keys
   - `duplicatedKeys`: keys that appear in more than one file
   - `sharedKeys`: list of shared key names
   - `keysOnlyInNonBase`: keys in non-base locales but not in base
   - `summary`: totalFiles, totalKeys, duplicatedCount, sharedKeysCount

3. **Summarize** for the user to find duplicated or orphan keys.

Always use the plugin script: `scripts/localization-graph.js`.
