# API key setup (recommended — you pay, not the plugin)

Using an **API key** means **your** Google Cloud project is billed for translation. The plugin author does not spend money.

## Step-by-step: Create a Google Cloud project and API key

### 1. Open credentials (create or select project)

- Open this link: **[Create/select project & credentials](https://console.cloud.google.com/projectselector2/apis/credentials)**  
- Sign in with your Google account if prompted.
- **Create a project** (e.g. “Cursor Translate”) or **select an existing one** from the project dropdown at the top.

### 2. Create a project (if needed)

- If you don’t have a project yet: click **“Create Project”** (or the project dropdown → **“New Project”**).
- Enter a name (e.g. **Cursor Translate**) and click **“Create”**.
- Select this project in the project dropdown at the top.

### 3. Enable the Translation API

- Open **[API Library](https://console.cloud.google.com/apis/library)** (or **“APIs & Services”** → **“Library”**).
- Search for **“Cloud Translation API”**.
- Open **“Cloud Translation API”** (Basic/v2).
- Click **“Enable”** for your project.

### 4. Create an API key

- Go back to **[Credentials](https://console.cloud.google.com/projectselector2/apis/credentials)** (or **“APIs & Services”** → **“Credentials”**).
- Click **“+ Create credentials”** → **“API key”**.
- The key is created. Click **“Copy”** to copy it (you can also click “Restrict key” later to limit it to Translation API only).
- **(Optional but recommended)** Click **“Edit API key”** (or the key name):
  - Under **“API restrictions”**, choose **“Restrict key”** and select **“Cloud Translation API”**.
  - Save.

### 5. Add the key to the plugin

**Option A — Project config (recommended for daily use)**

In your **project root** (the repo where you use the plugin), create or edit `.cursor-google-translate.json`:

```json
{
  "googleTranslateApiKey": "YOUR_API_KEY_HERE"
}
```

Replace `YOUR_API_KEY_HERE` with the key you copied. Do not commit this file if the repo is public; add `.cursor-google-translate.json` to `.gitignore`.

**Option B — Environment variable (e.g. for MCP / CI)**

Set the key in the environment before running the plugin or Cursor:

```bash
export GOOGLE_TRANSLATE_API_KEY="YOUR_API_KEY_HERE"
```

**Option C — MCP config (stdio)**

If Cursor runs the MCP server with env from config, you can pass the key via the MCP server’s `env` (if your Cursor version supports it). Otherwise use Option A or B.

---

## Billing

- Translation usage is billed to **your** Google Cloud project.
- New accounts often get free trial credits; check [Google Cloud Pricing](https://cloud.google.com/translate/pricing) for Translation API v2 (Basic) pricing.
- You can set **budgets and alerts** in **“Billing”** → **“Budgets & alerts”** in the Cloud Console.

---

## Summary

| Step | What to do |
|------|------------|
| 1 | Open **[Credentials](https://console.cloud.google.com/projectselector2/apis/credentials)** — create or select a project |
| 2 | Enable **Cloud Translation API** ([API Library](https://console.cloud.google.com/apis/library) → Cloud Translation API → Enable) |
| 3 | Create an **API key** ([Credentials](https://console.cloud.google.com/projectselector2/apis/credentials) → Create credentials → API key), optionally restrict to Translation API |
| 4 | Put the key in `.cursor-google-translate.json` as `"googleTranslateApiKey": "your-key"` or in `GOOGLE_TRANSLATE_API_KEY` |

After that, the plugin uses your key and **you** pay for usage; the plugin author does not.
