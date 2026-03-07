# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-03-08

### Added

- Initial release for Cursor IDE.
- Translation via Google Apps Script web app (no API key).
- MCP server: `translate`, `translate_text`, `translate_batch`, `detect_language`, `translate_file`, `scan_localization_files`, `list_languages`, `get_translation_setup_status`, `set_apps_script_url`.
- First-time setup flow: agent asks for web app URL in chat and saves it once.
- Rules: translation enforcement, i18n detection, quick translation and localization, first-time setup.
- Skills: translator.
- Agents: translation-agent.
- Commands: translate-selection, translate-to-english, detect-language, translate-file, translate-i18n, localize-repo, add-language, and 27+ more localization commands.
- Translation memory, format preservation, placeholder and ICU safety.
- Logo and marketplace-ready manifest.
