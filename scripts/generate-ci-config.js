#!/usr/bin/env node
/**
 * Copy CI templates into the project. Use with /generate-ci-config.
 * Usage: node scripts/generate-ci-config.js [rootDir] [github|gitlab|bitbucket|all]
 */
const path = require('path');
const fs = require('fs');

const pluginRoot = path.resolve(__dirname, '..');
const validPlatforms = ['github', 'gitlab', 'bitbucket', 'all'];
const args = process.argv.slice(2).filter((a) => a && !a.startsWith('--'));
const first = args[0];
const second = args[1];
const rootDir = path.resolve(
  first && !validPlatforms.includes(first.toLowerCase()) ? first : process.cwd()
);
const target = (validPlatforms.includes((second || first || '').toLowerCase()) ? (second || first) : first) || 'all';
const want = String(target).toLowerCase();

const templates = {
  github: { file: 'github-actions.yml', dest: '.github/workflows/localization.yml' },
  gitlab: { file: 'gitlab-ci.yml', dest: '.gitlab-ci-localization.yml' },
  bitbucket: { file: 'bitbucket-pipelines.yml', dest: 'bitbucket-pipelines-localization.yml' }
};

const toCopy = want === 'all' ? Object.entries(templates) : Object.entries(templates).filter(([k]) => want === k);
const result = { copied: [], errors: [] };

for (const [key, { file, dest }] of toCopy) {
  const src = path.join(pluginRoot, 'ci-templates', file);
  const fullDest = path.join(rootDir, dest);
  try {
    if (!fs.existsSync(src)) {
      result.errors.push({ key, message: `Template not found: ${file}` });
      continue;
    }
    fs.mkdirSync(path.dirname(fullDest), { recursive: true });
    fs.copyFileSync(src, fullDest);
    result.copied.push({ key, path: dest });
  } catch (e) {
    result.errors.push({ key, message: e.message });
  }
}

process.stdout.write(JSON.stringify(result, null, 2));
