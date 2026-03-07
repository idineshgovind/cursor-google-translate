---
name: pseudo-localize
description: Pseudo-localize text for UI layout testing (e.g. [Ĥéļļõ ŵõŕļđ!!!]).
---

# Pseudo-localize

Transform text into pseudo-localized form to test layout and overflow. Placeholders are preserved.

## Steps

1. **Get text** – Use selected editor text or the string(s) the user wants to test.

2. **Run the pseudo-localizer** from the plugin directory:
   ```bash
   node scripts/pseudo-localizer.js "<text>"
   ```
   Or pipe: `echo "Hello world" | node scripts/pseudo-localizer.js`

3. **Return the result** – Output is like `[Ĥéļļõ ŵõŕļđ!!!]`. Use it to replace or show the user for layout testing.

**Always use the plugin script.** Placeholders (e.g. `%s`, `{var}`) remain unchanged.
