import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeLfSha256Hex, validateMinerV2Yaml } from '../src/validators/yaml-v2-validator.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const YAMLS_DIR = path.resolve(__dirname, '../yamls');

export function renderDeploymentYamls(baseUrl, outDir = path.join(YAMLS_DIR, 'rendered')) {
  if (!baseUrl) {
    throw new Error('Pass --base-url or set MINER_BASE_URL to render deployment YAMLs.');
  }
  const cleanBase = String(baseUrl).replace(/\/+$/, '');
  fs.mkdirSync(outDir, { recursive: true });

  const files = fs.readdirSync(YAMLS_DIR).filter((f) => f.endsWith('.yaml')).sort();
  const manifest = [];

  for (const file of files) {
    const rawTemplate = fs.readFileSync(path.join(YAMLS_DIR, file), 'utf8');
    const rendered = rawTemplate.replace(/\$\{MINER_BASE_URL\}/g, cleanBase).replace(/\r\n/g, '\n');
    const check = validateMinerV2Yaml(rendered, { allowTemplateBaseUrl: false });
    if (!check.valid) {
      throw new Error(`Rendered YAML ${file} failed V2 validation: ${check.errors.join('; ')}`);
    }
    const outPath = path.join(outDir, file);
    fs.writeFileSync(outPath, rendered, 'utf8');
    manifest.push({
      file,
      slug: check.slug,
      supportedIntents: check.supportedIntents,
      endpointCount: check.endpointCount,
      yamlHash: computeLfSha256Hex(rendered),
    });
  }

  const manifestPath = path.join(outDir, 'manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify({ baseUrl: cleanBase, miners: manifest }, null, 2) + '\n', 'utf8');
  return { baseUrl: cleanBase, outDir, miners: manifest };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const idx = process.argv.indexOf('--base-url');
  const baseUrl = idx >= 0 ? process.argv[idx + 1] : process.env.MINER_BASE_URL;
  const res = renderDeploymentYamls(baseUrl);
  console.log(JSON.stringify(res, null, 2));
}
