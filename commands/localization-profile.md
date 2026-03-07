---
name: localization-profile
description: Measure scan time and memory usage for performance insight.
---

# Localization profile

Generate a **performance report** for localization operations (scan time, memory stats).

## Steps

1. **Run the profile script** from the plugin directory:
   ```bash
   node scripts/localization-profile.js [projectRoot]
   ```

2. **Parse output** – JSON with `scanTimeMs`, `detectorTimeMs`, `memoryEntries`, `summary` (human-readable).

3. **Present the summary** to the user. Use for tuning and identifying slow scans on large repos. Incremental scan is available via `localization-scanner.js [rootDir] --incremental`.

Always use the plugin script: `scripts/localization-profile.js`.
