---
name: detect-language
description: Detect language of selected text.
---

# Detect language

Detect the language of the currently selected (or provided) text using the plugin’s language detection.

## Behavior

1. **Read selected text** – Use the current editor selection. If nothing is selected, use the current line or ask the user to select or paste text.

2. **Run the language detector** – Call the plugin script:
   ```bash
   node scripts/language-detector.js "<text>" [rootDir]
   ```
   Use the plugin install path when running the script. Escape the text for the shell. Optional `rootDir` is the project root (for config fallback).

3. **Return the result** in a clear format. The script outputs a line like:
   ```
   Detected language: French
   ```
   (or "Detected language: Unknown" if detection fails). Output only this line to the user; no extra logs or debugging.

## Example

**User selects:** `Bonjour le monde`  
**Output:** `Detected language: French`

**Do not detect the language yourself. Always call the plugin script.**
