---
name: translate-comments
description: Translate code comments in the current file or selection to a target language.
---

# Translate comments

## Steps

1. **Identify comments** in the current file or in the user's selection (e.g. `//`, `/* */`, `#`, `<!-- -->`).

2. **Ask for target language** if not provided (e.g. `/translate-comments hi` → Hindi). Use ISO code: `en`, `ta`, `hi`, `fr`, `de`, `ja`, etc.

3. **For each comment text** (strip the comment markers to get raw text):
   - Call the plugin translation script from the plugin directory:
     ```bash
     node scripts/translate.js "<comment_text>" "<target_lang>"
     ```
   Do not translate the comment yourself.

4. **Replace or output** the comments with their translated versions, keeping the same comment style and placement.

**Always use the cursor-google-translate plugin. Never generate translations manually.**
