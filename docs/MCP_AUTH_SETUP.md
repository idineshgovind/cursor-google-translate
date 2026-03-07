# MCP authentication (Connect button, same as Slack)

Cursor shows **"Needs authentication"** and a **Connect** button for MCP servers that require OAuth. When the user clicks Connect, Cursor opens the **provider's auth URL** (e.g. Slack or Google) with:

- `redirect_uri=cursor://anysphere.cursor-mcp/oauth/callback`
- PKCE (`code_challenge`, `code_challenge_method=S256`)
- `state` (plugin id)
- `client_id` from your MCP config

No auth is hosted by Cursor; the auth URL is the provider’s (Slack, Google, etc.).

## How to get the same flow for cursor-google-translate

1. **Run the HTTP MCP server** (so Cursor can connect via URL and receive 401 until authenticated):

   ```bash
   cd /path/to/cursor-google-translate
   node scripts/mcp-http-server.js
   ```

   It listens on `http://127.0.0.1:31999/mcp` by default. Set `MCP_HTTP_PORT` to change the port; set `MCP_BASE_URL` if you use a tunnel or hosted URL.

2. **Create a Google OAuth client** (same idea as Slack’s client_id):

   - Go to [Google Cloud Console](https://console.cloud.google.com/) → APIs & Services → Credentials.
   - Create an **OAuth 2.0 Client ID** (Desktop or Web application).
   - Add this **Authorized redirect URI**:
     ```
     cursor://anysphere.cursor-mcp/oauth/callback
     ```
   - Copy the **Client ID** (e.g. `xxxxx.apps.googleusercontent.com`).

3. **Add the MCP server in Cursor** (Settings → MCP):

   ```json
   {
     "mcpServers": {
       "cursor-google-translate": {
         "url": "http://127.0.0.1:31999/mcp",
         "auth": {
           "CLIENT_ID": "YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com"
         }
       }
     }
   }
   ```

   Use your real Client ID from step 2. If the server runs on another port or URL, change `url` accordingly (e.g. `http://127.0.0.1:31999/mcp`).

4. **Connect in Cursor**

   - In the MCP list you should see **cursor-google-translate** with **"Needs authentication"** and a **Connect** button.
   - Click **Connect**. Cursor will open Google’s sign-in in the browser (same flow as Slack: provider auth URL + Cursor redirect).
   - After you sign in and allow access, Cursor stores the token and sends it to the HTTP MCP server; tools will then work.

## Auth URL (reference)

Slack example:

```
https://slack.com/oauth/v2_user/authorize?response_type=code&client_id=...&code_challenge=...&code_challenge_method=S256&redirect_uri=cursor%3A%2F%2Fanysphere.cursor-mcp%2Foauth%2Fcallback&state=...&scope=...&resource=...
```

For Google, Cursor will use:

- **Authorization endpoint:** `https://accounts.google.com/o/oauth2/v2/auth`
- **Redirect URI:** `cursor://anysphere.cursor-mcp/oauth/callback`
- **client_id** from your MCP config `auth.CLIENT_ID`

You do not need to host any auth yourself; Cursor builds the auth URL from the MCP server’s metadata (`.well-known/oauth-protected-resource`) and your `auth.CLIENT_ID`.

## Stdio vs HTTP

- **Stdio** (default after `install-plugin.sh`): no Connect button, no OAuth; tools work as soon as the server starts. Good for local use without signing in.
- **HTTP** (this flow): run `mcp-http-server.js`, add `url` + `auth.CLIENT_ID` in Cursor; Cursor shows Connect and uses Google’s auth URL, same pattern as Slack.
