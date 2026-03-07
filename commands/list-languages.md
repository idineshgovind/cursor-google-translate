---
name: list-languages
description: Return supported language codes for translation (ISO 639-1).
---

# List languages

## Steps

1. **Call the plugin script** from the plugin directory:
   ```bash
   node scripts/list-languages.js
   ```
   Or use the MCP tool `list_languages` if the cursor-google-translate MCP server is enabled.

2. **Return** the list of language codes to the user in a clear format.

Example output:

```
en
ta
hi
fr
de
ja
ko
zh-cn
...
```

Common codes: `en` (English), `ta` (Tamil), `hi` (Hindi), `fr` (French), `de` (German), `ja` (Japanese), `es` (Spanish), `zh-cn` (Chinese Simplified), `ko` (Korean), `ar` (Arabic).
