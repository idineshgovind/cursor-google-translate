---
name: review-translations
description: AI-assisted review: flag inconsistent terminology, grammar, untranslated segments.
---

# Review translations

Analyze translations and flag possible issues (inconsistent terminology, untranslated, very long).

## Steps

1. **Run the script** from the plugin directory:
   ```bash
   node scripts/review-translations.js [projectRoot] [targetLang]
   ```
   Default targetLang is `ta`.

2. **Parse output** – JSON with `language`, `issues[]`: each has `type` (missing, untranslated, very_long, possible_terminology), `key`, and type-specific fields. `summary`: total, byType.

3. **Present** the review report so the user can fix flagged items.

Always use the plugin script: `scripts/review-translations.js`. Review is heuristic-based; use for guidance, not as the only quality gate.
