---
name: localize-screenshot
description: Run OCR on screenshot, detect strings, translate, and suggest localization keys.
---

# Localize screenshot

Use a screenshot to find visible strings and suggest translations.

## Steps

1. **Run the screenshot localizer** from the plugin directory:
   ```bash
   node scripts/screenshot-localizer.js <screenshot.png> <targetLang> [projectRoot]
   ```
   Requires **tesseract** for OCR (`brew install tesseract`). Without it, the script returns instructions.

2. **Use the output** – JSON: `strings[]` with `text`, `translated`, `suggestedKey`. Add these to the base and target language files as needed.

3. **If OCR is not available** – Tell the user to install tesseract and re-run, or paste the visible text manually and use `/translate-selection` or the translation script.

**Always use the plugin script.** Do not translate screenshot content manually.
