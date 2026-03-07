# Plugin assets

- **`logo.svg`** — Plugin logo (shown in Cursor). The repo includes a placeholder. To use your own, copy from Downloads:
  ```bash
  cp ~/Downloads/Logo.svg "assets/logo.svg"
  ```
  Then run `bash scripts/install-plugin.sh` and restart Cursor.

The manifest references `assets/logo.svg` (`.cursor-plugin/plugin.json` → `"logo": "assets/logo.svg"`).
