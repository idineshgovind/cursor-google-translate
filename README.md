# cursor-google-translate

A **global translation plugin for Cursor IDE** that ensures all translation requests use **real Google Translate** via the plugin—never AI-generated translations. It works for any project type: Android, Web, Backend, iOS, Documentation, JSON, YAML, and more.

**Repository:** [github.com/idineshgovind/cursor-google-translate](https://github.com/idineshgovind/cursor-google-translate)  
**Author:** Dinesh G · [contact@dineshdev.com](mailto:contact@dineshdev.com)  
**License:** MIT

---

## Overview

The plugin uses a **Google Apps Script web app** as the translation backend (GET with `q`, `source`, `target`). The script uses [LanguageApp.translate()](https://developers.google.com/apps-script/reference/language/language-app)—no API key, no auth. You deploy the script once and set the URL.

**Backend setup:** Deploy the Apps Script in `scripts/appsscript-translate-webapp.gs` (or your own) as a Web app (Anyone). The web app URL is set **only** in this plugin's own `.cursor-google-translate.json` (key `appsScriptTranslateUrl`) in the cursor-google-translate folder—see [First-time setup (after clone)](#first-time-setup-after-clone). That URL is always used for translation; it cannot be overridden by project config or environment variables.

**What it does:**

- **Enforces plugin usage** – Rules and skills instruct the agent to never translate by itself; always use this plugin (scripts, commands, or MCP tools).
- **Quick translation** – Translate selected text with `/translate-selection [lang]` or `/translate-to-english`; optional `--replace` to replace in editor. Detect language with `/detect-language`. All use the same engine (retry, memory).
- **MCP server** – Exposes translation tools (`translate`, `translate_text`, `detect_language`, etc.) so agents use the plugin engine for quick or batch translation.
- **Translation memory** – Results stored in `memory/translation-memory.json` for consistency (e.g. "Save" → "சேமி" everywhere).
- **Context-aware translation** – Optional context (e.g. "button label") improves quality; developer comments from Android/iOS files are passed as context.
- **Format preservation** – Newlines, tabs, HTML tags, markdown `**bold**` are protected during translation.
- **Placeholder & ICU safety** – Placeholders (`%s`, `{var}`) and ICU message syntax are preserved.
- **Production features** – Locked keys, change detection, preview/review, export/import (CSV, JSON, PO), coverage analytics, CI mode (`--ci`), rate limiting with retry, full repo localization (`/localize-repo`, `/add-language`).
- **Platform features** – String extraction from code (`/extract-strings`), pseudo-localization (`/pseudo-localize`), glossary overrides (`glossary/glossary.json`), semantic translation memory, localization linting (`/lint-localization`), framework detection, screenshot-based suggestions (`/localize-screenshot`), translation diff (`/translation-diff`), auto-localize pipeline (`/auto-localize`), localization metrics (`/localization-metrics`), optional `maxLength` and style guide.
- **Production-grade** – Deterministic mode and offline mode in config; localization validation tests (`/test-localization`); incremental scanning (`.cache/scan-cache.json`, `--incremental`); diagnostics (`/localization-diagnostics`) and profiling (`/localization-profile`); translation sanitization (HTML/placeholder safety); quality warnings in reports; config wizard (`/localization-config`); visual coverage bars; structure upgrade (`/upgrade-localization-structure`).
- **Developer workflows & ecosystem** – CI/CD templates (GitHub Actions, GitLab, Bitbucket) and `/generate-ci-config`; framework adapters (Android, React/i18next, Flutter, iOS) with auto-detection in scanner; language preview (`/preview-language`) without file changes; localization dependency graph (`/localization-graph`); translation confidence scoring in reports; team workflow (`.translation-lock`, conflict detection); auto-generated docs (`/generate-localization-docs` → `docs/localization.md`); AI-assisted review (`/review-translations`); global knowledge base (`knowledge-base/common-ui-phrases.json`) used before translation; modular layout (`core/`, `adapters/`, `parsers/`, `scripts/`).
- **Translation reliability & API stability** – Provider abstraction (`providers/google-translate-provider.js`); retry with exponential backoff (500/1000/2000 ms) via `scripts/retry-manager.js`; translation validator; language detection fallback; offline fallback; translation stats in reports (memory hits, API calls, failed, retries).

---

## First-time setup (after clone)

Do this once after cloning so the plugin can reach the translation backend:

1. **Create plugin config** (in the `cursor-google-translate` folder):
   ```bash
   cp .cursor-google-translate.json.example .cursor-google-translate.json
   ```

2. **Deploy the Google Apps Script backend:**
   - Open [script.google.com](https://script.google.com) → New project.
   - Paste the contents of `scripts/appsscript-translate-webapp.gs` into the editor.
   - Deploy → New deployment → type **Web app** → Execute as **Me**, Who has access **Anyone** → Deploy.
   - Copy the **web app URL** (looks like `https://script.google.com/macros/s/.../exec`).

3. **Add the URL to your local config:**  
   Edit `cursor-google-translate/.cursor-google-translate.json` and set:
   ```json
   "appsScriptTranslateUrl": "https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec"
   ```
   (This file is in `.gitignore` and is never committed.)

   **Alternatively (in Cursor):** If the plugin's MCP server is enabled, you can skip creating the file manually. The first time you ask the agent to translate something, it will show you these same steps and ask you to **paste the web app URL in chat**. Reply with your URL (e.g. `https://script.google.com/macros/s/.../exec`); the agent will save it and you will not be asked again.

After this, install dependencies and the plugin as below. You only need to repeat these steps when you clone on a new machine.

---

## Installation

1. **Clone the plugin:**
   ```bash
   git clone https://github.com/idineshgovind/cursor-google-translate.git
   cd cursor-google-translate
   ```

2. **Do the [First-time setup (after clone)](#first-time-setup-after-clone)** above (create `.cursor-google-translate.json` and set `appsScriptTranslateUrl`).

3. **Install dependencies:**
   ```bash
   npm install
   ```

4. **Install into Cursor:**
   ```bash
   bash scripts/install-plugin.sh
   ```
   Then restart Cursor. Enable **“Include third-party Plugins, Skills, and other configs”** in **Settings → Features** if needed.

5. **Enable the MCP server** (optional but recommended): In Cursor **Settings → Features → Model Context Protocol**, add or enable the server defined in the plugin’s `.mcp.json` (cursor-google-translate, `node scripts/mcp-server.js`). This makes translation tools available so the agent prefers them.

**Local testing before publishing:** See [docs/LOCAL_TESTING.md](docs/LOCAL_TESTING.md) for a pre-publish checklist and how to test the plugin from your dev copy.

---

## Plugin architecture

```
cursor-google-translate/
├── .cursor-plugin/
│   └── plugin.json
├── .mcp.json
├── .cursor-google-translate.json.example
├── assets/
│   └── logo.svg               # Plugin logo (marketplace)
├── .cache/                    # scan cache, run stats (optional)
├── config/
│   └── languages.json         # Language code → name for reports
├── memory/
│   └── translation-memory.json # Reuse translations by source text
├── ci-templates/              # CI/CD pipeline templates
│   ├── github-actions.yml
│   ├── gitlab-ci.yml
│   └── bitbucket-pipelines.yml
├── adapters/                  # Framework adapters (Android, React, Flutter, iOS)
│   ├── index.js
│   ├── android-adapter.js
│   ├── react-i18next-adapter.js
│   ├── flutter-adapter.js
│   └── ios-adapter.js
├── knowledge-base/
│   └── common-ui-phrases.json # Reusable UI phrases (used before translation)
├── core/                      # Core modules (re-exports for structure)
│   ├── translation-engine.js
│   ├── localization-scanner.js
│   └── translation-memory.js
├── parsers/
│   ├── xml-parser.js           # Android strings.xml
│   ├── json-parser.js          # locales/*.json, i18n
│   ├── ios-strings-parser.js   # Localizable.strings
│   └── plural-parser.js       # Android <plurals>
├── rules/
│   ├── translation-enforcement.mdc
│   └── i18n-detection.mdc
├── skills/translator/SKILL.md
├── agents/translation-agent.md
├── commands/
│   ├── translate-selection.md  # Quick translate selection; --replace
│   ├── translate-to-english.md
│   ├── detect-language.md      # Detect language of selection
│   ├── translate-file.md
│   ├── translate-i18n.md        # Full workflow, --dry-run, multi-lang
│   ├── translate-comments.md
│   ├── translate-changes.md
│   ├── translation-report.md
│   ├── translate-preview.md    # Preview before applying
│   ├── translate-review.md    # Proposals → confirm/edit → write
│   ├── export-translations.md
│   ├── import-translations.md
│   ├── add-language.md
│   ├── localize-repo.md        # Full repo localization
│   └── list-languages.md
├── scripts/
│   ├── translate.js            # Optional context arg
│   ├── translate-with-context.js # Memory, format, retry
│   ├── format-protector.js    # \\n, HTML, markdown
│   ├── icu-extractor.js       # ICU plural/select text only
│   ├── translation-memory.js
│   ├── detect-language.js      # ISO code output
│   ├── language-detector.js    # "Detected language: <Name>"
│   ├── batch-translate.js
│   ├── localization-scanner.js
│   ├── config-loader.js       # lockedKeys, fallbackLanguage
│   ├── project-language-detector.js
│   ├── placeholder-protector.js
│   ├── missing-key-detector.js
│   ├── change-detector.js     # Detect updated base strings (git)
│   ├── language-file-generator.js
│   ├── localize-missing.js    # --dry-run, --ci
│   ├── translate-i18n.js      # CLI entry, supports --ci
│   ├── translation-coverage.js # summaryText, languageName
│   ├── export-translations.js # CSV, JSON, PO
│   ├── import-translations.js
│   ├── git-change-scanner.js
│   ├── list-languages.js
│   ├── mcp-server.js
│   └── install-plugin.sh
├── lib/translate-api/
├── package.json
└── README.md
```

---

## Agent integration

- **Rules** (`alwaysApply: true`) – The agent must not translate on its own; it must use this plugin (scripts, commands, or MCP tools). When translation involves a repo, it must search for localization files and use the plugin to fill them.
- **Translator skill** – Used for any translation or localization task: identify text, get target language, call plugin (MCP or script), return result, optionally update files.
- **Translation agent** – Dedicated agent that only performs translations via the plugin (MCP tools, script, or commands).

Agents are instructed to **prefer MCP tools** when the cursor-google-translate MCP server is enabled.

---

## MCP tools

When the MCP server is running, these tools are available:

| Tool | Description |
|------|-------------|
| `translate(text, targetLanguage)` | Translate text; returns translated string. |
| `detect_language(text)` | Detect language of text; returns ISO code. |
| `translate_batch(textArray, targetLanguage)` | Translate multiple strings; returns array. |
| `translate_file(filePath, targetLanguage)` | Translate file content; returns path and translated segments. |
| `scan_localization_files(rootPath?)` | Scan for localization files; returns list of paths. |
| `list_languages()` | Return supported language codes. |

---

## Localization workflow

End-to-end flow for fully localizing app string resources:

1. **Run `/translate-i18n`** (or `node scripts/localize-missing.js [root] [--dry-run] ta fr ja de`).
2. **Plugin scans the project** – Localization scanner finds Android `values/`, `values-xx/`, Web `locales/*.json`, iOS `*.lproj`, generic `*.po`, `*.json`, `*.properties`.
3. **Detect base language** – e.g. `values/strings.xml`, `locales/en.json`, `en.lproj/Localizable.strings`.
4. **Detect missing translations** – Compare base keys to each target language file; list missing keys.
5. **Translate missing values** – Use plugin with **placeholder protection** (`%s`, `%d`, `{variable}`, etc.) and **translation memory** (same string → same translation for consistency).
6. **Generate or update files** – Insert translations into target files; create new language files (e.g. `values-ta/`) if they don’t exist.

**Dry run:** `/translate-i18n --dry-run ta fr` shows what would be translated without writing files.

**Multi-language:** `/translate-i18n ta fr ja de` generates or updates all four languages in one go.

**Config:** Optional `.cursor-google-translate.json` in the project root sets `sourceLanguage`, `targetLanguages`, `ignoreKeys`, `placeholderPatterns`.

---

## Supported file formats

| Platform | Path pattern | Parser |
|----------|--------------|--------|
| Android | `values/strings.xml`, `values-ta/strings.xml` | `parsers/xml-parser.js` (strings + plurals) |
| Web | `locales/en.json`, `locales/ta.json`, `i18n.json` | `parsers/json-parser.js` |
| iOS | `en.lproj/Localizable.strings`, `ta.lproj/` | `parsers/ios-strings-parser.js` |
| Generic | `*.po`, `*.json`, `*.yaml`, `*.properties` | json/po/properties handling |

---

## Configuration options

Create **`.cursor-google-translate.json`** in your **project root** (see `.cursor-google-translate.json.example`). In the **plugin folder** (cursor-google-translate), the same file must contain `appsScriptTranslateUrl` for the backend—see [First-time setup (after clone)](#first-time-setup-after-clone).

| Option | Description | Default |
|--------|-------------|---------|
| `appsScriptTranslateUrl` | (Plugin folder only.) Web app URL from your deployed Apps Script. Required for translation. | — |
| `sourceLanguage` | Base language code | `"en"` |
| `targetLanguages` | List of target codes | `[]` |
| `ignoreKeys` | Glob patterns for keys to skip | `[]` |
| `placeholderPatterns` | Patterns to preserve | Common placeholders |
| `lockedKeys` | Keys that must not be updated by translation | `[]` |
| `fallbackLanguage` | If translation is missing, use this language’s value | `"en"` |
| `maxLength` | Max length by key type for validation (e.g. `{ "button": 20, "label": 40 }`); warnings in reports | `{}` |
| `deterministic` | Prefer memory; avoid re-translating identical strings for stable output | `false` |
| `offlineMode` | Disable API calls; use translation memory only (e.g. CI without internet) | `false` |

Ignore and locked keys are applied during localization. **Language detection:** if detection fails, `sourceLanguage` is used as fallback (e.g. in `detect-language.js` with optional `rootDir`). **Glossary** (`glossary/glossary.json` in project or plugin): source text → language → translation overrides API. **Semantic memory** reuses translations for similar strings (e.g. "Login" / "Log in"). Developer comments (Android `<!-- -->`, iOS `/* */`) are passed as **context**.

---

## Command examples

| Command | Description |
|--------|-------------|
| `/extract-strings` | Extract hardcoded UI strings from Android/React/Flutter and suggest keys. |
| `/pseudo-localize` | Pseudo-localize text for layout testing; placeholders preserved. |
| `/lint-localization` | Lint: missing placeholders, broken HTML, missing translations, duplicate keys. |
| `/localize-screenshot` | OCR screenshot, translate visible strings, suggest keys (needs tesseract). |
| `/translation-diff` | Show current vs proposed translations; confirm before applying. |
| `/export-translations` | Export to CSV, JSON, or PO. |
| `/import-translations` | Import from CSV or JSON into project locale files. |
| `/auto-localize` | Full pipeline: scan, extract, translate, validate, report; supports `--ci`. |
| `/localization-metrics` | Total strings, languages, coverage, per-language stats. |
| `/test-localization` | Run validation tests: placeholders, HTML, ICU, plurals, non-empty. |
| `/localization-diagnostics` | Check config, memory, locale structure, dependencies. |
| `/localization-profile` | Measure scan time and memory usage. |
| `/localization-config` | Generate or update .cursor-google-translate.json (wizard). |
| `/upgrade-localization-structure` | Migrate project to latest plugin format. |
| `/generate-ci-config` | Copy CI templates (GitHub/GitLab/Bitbucket) into project. |
| `/preview-language <lang>` | Preview app with target language (no file changes). |
| `/localization-graph` | Analyze duplicated/shared/unused keys. |
| `/generate-localization-docs` | Generate docs/localization.md. |
| `/review-translations` | Flag terminology, untranslated, quality issues. |
| `/translate-selection [lang] [--replace]` | Quick translate selected text; uses engine (retry, memory). Optional `--replace` to replace selection in editor. |
| `/translate-to-english` | Translate selected text to English. |
| `/detect-language` | Detect language of selected text (outputs e.g. "Detected language: French"). |
| `/translate-file [lang]` | Translate entire file content. |
| `/translate-i18n [--dry-run] [ta] [fr] [ja] [de]` | Full localization: scan, detect base, missing keys, translate, write. Use `--dry-run` to preview. Multiple languages in one run. |
| `/translate-comments [lang]` | Translate code comments. |
| `/translate-changes` | Translate only newly added/changed strings (git diff). |
| `/translation-report` | Coverage analytics: per-language translated/missing/coverage %, visual bars, quality warnings. |
| `/translate-preview` | Show key → translation proposals; user confirms before applying. |
| `/translate-review` | Generate proposals, user confirms or edits, then write. |
| `/add-language` | Add new language (create file, translate all keys). |
| `/localize-repo` | Full workflow: scan, detect base, generate missing, translate all, coverage report. |
| `/list-languages` | Supported language codes. |

Example usage:

```
/translate-selection ta
/translate-file fr
/translate-i18n ta fr ja de
/translate-i18n --dry-run ta
/translate-changes
/translation-report
/translate-comments hi
/list-languages
```

---

## Scripts (for agents / automation)

From the plugin root (after `npm install`):

- **Single translation:** `node scripts/translate.js "Hello world" "ta"`
- **Detect language (code):** `node scripts/detect-language.js "Hello world" [rootDir]`
- **Detect language (name):** `node scripts/language-detector.js "Hello world" [rootDir]` → e.g. "Detected language: French"
- **Batch translate** (parallel with `Promise.all`): `node scripts/batch-translate.js ta '["Hello","World"]'`
- **Scan localization files:** `node scripts/localization-scanner.js [rootPath]`
- **Detect base language:** `node scripts/project-language-detector.js [rootPath]`
- **Full workflow (with --ci for automation):** `node scripts/localize-missing.js [rootPath] [--dry-run] [--ci] ta fr ja de` or `node scripts/translate-i18n.js [rootPath] --ci`
- **Coverage report (with summary table):** `node scripts/translation-coverage.js [rootPath]`
- **Change detection (updated base strings):** `node scripts/change-detector.js <baseFilePath> [rootDir] [baseRef]`
- **Export:** `node scripts/export-translations.js [rootDir] csv|json|po [outputPath]`
- **Import:** `node scripts/import-translations.js [rootDir] <inputPath> csv|json`
- **Git change scanner:** `node scripts/git-change-scanner.js [rootPath] [baseRef]`
- **List languages:** `node scripts/list-languages.js`
- **String extraction:** `node scripts/string-extractor.js [rootDir] [--merge]`
- **Pseudo-localize:** `node scripts/pseudo-localizer.js "<text>"`
- **Lint localization:** `node scripts/localization-linter.js [rootDir]`
- **Framework detection:** `node scripts/framework-detector.js [rootDir]`
- **Screenshot localizer:** `node scripts/screenshot-localizer.js <image.png> <lang> [rootDir]` (requires tesseract)
- **Translation diff:** `node scripts/translation-diff.js [rootDir] <targetLang> [--dry-run]`
- **Auto-localize pipeline:** `node scripts/auto-localize.js [rootDir] [--ci] [ta] [fr] ...`
- **Localization metrics:** `node scripts/localization-metrics.js [rootDir]`
- **Incremental scan:** `node scripts/localization-scanner.js [rootDir] --incremental`
- **Validation tests:** `node scripts/localization-tests.js [rootDir]`
- **Diagnostics:** `node scripts/diagnostics.js [rootDir]`
- **Profile:** `node scripts/localization-profile.js [rootDir]`
- **Quality checker:** `node scripts/translation-quality-checker.js [rootDir]`
- **Config wizard:** `node scripts/config-wizard.js [rootDir] [--source en] [--targets ta,fr] [--deterministic] [--offline]`
- **Upgrade structure:** `node scripts/upgrade-localization-structure.js [rootDir] [--dry-run]`
- **Generate CI config:** `node scripts/generate-ci-config.js [rootDir] [github|gitlab|bitbucket|all]`
- **Preview language:** `node scripts/preview-language.js [rootDir] <lang>`
- **Localization graph:** `node scripts/localization-graph.js [rootDir]`
- **Confidence analyzer:** `node scripts/confidence-analyzer.js [rootDir] [targetLang]`
- **Generate docs:** `node scripts/doc-generator.js [rootDir]`
- **Review translations:** `node scripts/review-translations.js [rootDir] [targetLang]`

Translations check **glossary** and **knowledge-base/common-ui-phrases.json** first, then **semantic memory**, then **project memory**; in **offlineMode** API is skipped. **Deterministic** keeps output stable. Localization runs use **.translation-lock** and **conflict detection**; coverage reports include **confidence scores** and **quality warnings**. **context** (e.g. from comments), **format preservation**, **placeholder protection**, **retry with backoff**; config **ignoreKeys** / **lockedKeys** / **maxLength**.

---

## Supported languages

Use ISO 639-1 codes (e.g. `en`, `ta`, `hi`, `fr`, `de`, `ja`, `ko`, `zh-cn`, `es`, `ar`). Run `node scripts/list-languages.js` or use the MCP tool `list_languages` for the full list. Source language is auto-detected.

---

## Final requirements (summary)

- **Global** – Works for Android, Web, iOS, and generic projects.
- **Enforces** plugin usage (no AI-generated translation).
- **MCP tools** – Agents prefer plugin tools when enabled.
- **Batch translation** with **parallel processing** (`Promise.all`).
- **Complete localization platform:** string extraction, pseudo-localization, glossary, semantic memory, linting, framework detection, screenshot suggestions, translation diff, export/import (CSV, JSON, PO), auto-localize pipeline, localization metrics, CI mode, add-language, full repo localization.
- **Production-grade reliability:** deterministic and offline mode; validation tests; incremental scanning; diagnostics and profiling; sanitization; quality warnings; config wizard; visual coverage; structure upgrade.
- **Developer workflows:** CI templates and generate-ci-config; framework adapters and auto-detection; language preview; localization graph; confidence scoring; translation lock and conflict detection; doc generator; review-translations; knowledge base; core/adapters/parsers/scripts layout.

After installing and restarting Cursor, translation requests should trigger the plugin (MCP tools, scripts, or commands) rather than direct AI translation.

---

## Publishing to the marketplace

To submit this plugin to the Cursor marketplace:

1. **Test locally** – Follow [docs/LOCAL_TESTING.md](docs/LOCAL_TESTING.md) and run the plugin from a local install.
2. **Push to a public Git repository** – Ensure the repo is public and includes the plugin (this repo).
3. **Submit** – Go to [cursor.com/marketplace/publish](https://cursor.com/marketplace/publish) and submit your repository URL.
4. **Checklist** – Use the [Cursor submission checklist](https://cursor.com/docs/reference/plugins#submitting-a-plugin): valid manifest, README, logo (optional), frontmatter on rules/skills/agents/commands, relative paths only.

---

## License

MIT © Dinesh G
