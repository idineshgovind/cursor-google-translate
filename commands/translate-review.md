---
name: translate-review
description: Generate translations, display proposals, let user confirm or edit, then write results.
---

# Translate review

Review workflow: generate → display proposals → user confirms or edits → write.

## Steps

1. **Generate translations** – Run the plugin to compute all missing (or target) translations. Use the translation script with context where available (e.g. from developer comments). Use placeholder protection and translation memory. Do not write files yet.

2. **Display proposals** – Show the user a list of key → proposed translation (e.g. in a table or as `key → translation` lines). Group by target language if multiple.

3. **User review** – Allow the user to:
   - **Confirm** – Accept all and proceed.
   - **Edit** – Change specific proposed translations (user provides corrections).
   - **Skip** – Leave some keys untranslated for this run.

4. **Write results** – Apply the final set of translations (confirmed + user-edited) to the localization files using the plugin’s write logic (e.g. parsers and file paths from the plugin). Do not overwrite locked keys (from config `lockedKeys`).

**Always use the cursor-google-translate plugin to generate translations. Use plugin scripts and parsers to read/write files.**
