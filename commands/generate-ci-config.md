---
name: generate-ci-config
description: Copy CI/CD localization pipeline templates (GitHub Actions, GitLab, Bitbucket) into the project.
---

# Generate CI config

Copy ready-to-use CI templates into the project for automated localization on push.

## Steps

1. **Run the script** from the plugin directory:
   ```bash
   node scripts/generate-ci-config.js [projectRoot] [github|gitlab|bitbucket|all]
   ```
   Default is `all`. Templates are in `ci-templates/`.

2. **Output** – JSON with `copied[]` (e.g. `{ key: "github", path: ".github/workflows/localization.yml" }`) and `errors[]`.

3. **Adjust** – After copy, edit the workflow file if needed (e.g. branch name, working-directory). GitHub template runs `node scripts/auto-localize.js . --ci`; ensure the project has the plugin scripts available in CI (e.g. install plugin or copy scripts into repo).

Always use the plugin script: `scripts/generate-ci-config.js`.
