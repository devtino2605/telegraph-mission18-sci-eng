import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_CATALOG_PATH = path.resolve(__dirname, '../../catalog/canonical-intents.json');

const ALLOWED_ROOT_KEYS = new Set([
  'version',
  'kind',
  'id',
  'slug',
  'protocol',
  'name',
  'description',
  'base_url',
  'docs',
  'limitations',
  'auth',
  'errors',
  'polling',
  'cache_ttl_sec',
  'rate_limit_per_sec',
  'circuit_threshold',
  'circuit_cooldown_seconds',
  'endpoints',
  'input_schema',
  'output_schema',
  'intent_mapping',
  'semantics',
  'on_chain',
]);

const ALLOWED_ENDPOINT_KEYS = new Set([
  'path',
  'external_path',
  'method',
  'description',
  'intents',
  'params',
  'endpoint_base_url',
  'content_type',
  'multipart_fields',
  'param_map',
]);

const ALLOWED_AUTH_KEYS = new Set(['type', 'header_name', 'value_prefix', 'inject']);
const ALLOWED_SIGNAL_MAPPING_KEYS = new Set(['confidence_field', 'label_field', 'reason_field']);
const SLUG_REGEX = /^(?=.*[a-z])[a-z0-9]+(-[a-z0-9]+)*$/;

export function loadCanonicalCatalog(catalogPath = DEFAULT_CATALOG_PATH) {
  const raw = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  return {
    prefixes: new Set(raw.prefixes || []),
    intents: raw.intents || {},
  };
}

export function computeLfSha256Hex(rawText) {
  const lfBytes = Buffer.from(String(rawText).replace(/\r\n/g, '\n'), 'utf8');
  return '0x' + crypto.createHash('sha256').update(lfBytes).digest('hex');
}

export function validateMinerV2Yaml(yamlText, options = {}) {
  const catalog = options.catalog || loadCanonicalCatalog(options.catalogPath);
  const allowTemplateBaseUrl = options.allowTemplateBaseUrl !== false;
  const errors = [];

  let doc;
  try {
    doc = yaml.load(yamlText);
  } catch (err) {
    return { valid: false, errors: [`YAML parse failure: ${err.message}`], yamlHash: null };
  }

  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    return { valid: false, errors: ['Root YAML document must be a mapping'], yamlHash: null };
  }

  for (const key of Object.keys(doc)) {
    if (!ALLOWED_ROOT_KEYS.has(key)) {
      errors.push(`root: Additional property '${key}' is not allowed`);
    }
  }

  for (const reqKey of ['version', 'kind', 'slug', 'name', 'base_url']) {
    if (doc[reqKey] == null || String(doc[reqKey]).trim() === '') {
      errors.push(`root: Missing required top-level field '${reqKey}'`);
    }
  }

  if (doc.version !== '1') {
    errors.push(`version: expected "1", got ${JSON.stringify(doc.version)}`);
  }
  if (!['miner', 'validator', 'subnet'].includes(doc.kind)) {
    errors.push(`kind: invalid value ${JSON.stringify(doc.kind)}`);
  }
  if (doc.slug && !SLUG_REGEX.test(String(doc.slug))) {
    errors.push(`slug: '${doc.slug}' violates V2 kebab-case + letter pattern`);
  }

  const baseUrlStr = String(doc.base_url || '');
  const isTemplatePlaceholder = /^\$\{[A-Z0-9_]+\}$/.test(baseUrlStr);
  if (!isTemplatePlaceholder || !allowTemplateBaseUrl) {
    let parsedBase = null;
    try {
      parsedBase = new URL(baseUrlStr);
    } catch {
      parsedBase = null;
    }
    if (!parsedBase || !['http:', 'https:'].includes(parsedBase.protocol)) {
      errors.push(`base_url: must be a valid HTTP/HTTPS origin (got '${baseUrlStr}')`);
    }
  }

  if (doc.auth != null) {
    if (typeof doc.auth !== 'object' || Array.isArray(doc.auth)) {
      errors.push('auth: must be an object');
    } else {
      for (const k of Object.keys(doc.auth)) {
        if (!ALLOWED_AUTH_KEYS.has(k)) {
          errors.push(`auth: Additional property '${k}' is not allowed`);
        }
      }
    }
  }

  const declaredPaths = new Set();
  const endpointIntents = new Set();

  if (!Array.isArray(doc.endpoints) || doc.endpoints.length === 0) {
    errors.push('endpoints: must be a non-empty array');
  } else {
    doc.endpoints.forEach((ep, idx) => {
      if (!ep || typeof ep !== 'object') {
        errors.push(`endpoints.${idx}: must be an object`);
        return;
      }
      for (const k of Object.keys(ep)) {
        if (!ALLOWED_ENDPOINT_KEYS.has(k)) {
          errors.push(`endpoints.${idx}: Additional property '${k}' is not allowed`);
        }
      }
      if (!ep.path || !String(ep.path).startsWith('/')) {
        errors.push(`endpoints.${idx}.path: must start with '/'`);
      } else {
        declaredPaths.add(String(ep.path));
      }
      if (!ep.description || !String(ep.description).trim()) {
        errors.push(`endpoints.${idx}.description: required`);
      }
      if (!Array.isArray(ep.intents) || ep.intents.length === 0) {
        errors.push(`endpoints.${idx}.intents: must be a non-empty list of canonical intents`);
      } else {
        for (const intent of ep.intents) {
          if (catalog.prefixes.has(intent) && !catalog.intents[intent]) {
            errors.push(`endpoints.${idx}.intents: '${intent}' is a family prefix, not a canonical intent`);
          } else if (!catalog.intents[intent]) {
            errors.push(`endpoints.${idx}.intents: '${intent}' is not in canonical catalog`);
          } else {
            endpointIntents.add(intent);
          }
        }
      }
    });
  }

  if (!doc.semantics || typeof doc.semantics !== 'object') {
    errors.push('semantics: required block');
  } else {
    for (const k of Object.keys(doc.semantics)) {
      if (!['signal_mapping', 'supported_intents'].includes(k)) {
        errors.push(`semantics: Additional property '${k}' is not allowed`);
      }
    }
    if (doc.semantics.signal_mapping != null) {
      const sm = doc.semantics.signal_mapping;
      if (typeof sm !== 'object' || Array.isArray(sm)) {
        errors.push('semantics.signal_mapping: must be an object');
      } else {
        for (const k of Object.keys(sm)) {
          if (!ALLOWED_SIGNAL_MAPPING_KEYS.has(k)) {
            errors.push(`semantics.signal_mapping: Additional property '${k}' is not allowed`);
          }
        }
      }
    }
    if (!Array.isArray(doc.semantics.supported_intents) || doc.semantics.supported_intents.length === 0) {
      errors.push('semantics.supported_intents: must be a non-empty array');
    } else {
      for (const intent of doc.semantics.supported_intents) {
        if (catalog.prefixes.has(intent) && !catalog.intents[intent]) {
          errors.push(`semantics.supported_intents: '${intent}' is a family prefix, not a canonical intent`);
        } else if (!catalog.intents[intent]) {
          errors.push(`semantics.supported_intents: '${intent}' is not in canonical catalog`);
        }
      }
    }
  }

  if (doc.intent_mapping != null) {
    if (typeof doc.intent_mapping !== 'object' || Array.isArray(doc.intent_mapping)) {
      errors.push('intent_mapping: must be a mapping');
    } else {
      for (const [intentName, spec] of Object.entries(doc.intent_mapping)) {
        const catEntry = catalog.intents[intentName];
        if (!catEntry) {
          errors.push(`intent_mapping.${intentName}: not a canonical intent`);
          continue;
        }
        if (!spec || typeof spec !== 'object') {
          errors.push(`intent_mapping.${intentName}: must be an object`);
          continue;
        }
        if (!declaredPaths.has(String(spec.endpoint || ''))) {
          errors.push(`intent_mapping.${intentName}.endpoint: '${spec.endpoint}' is not a declared endpoint path`);
        }
        if (spec.output && typeof spec.output === 'object') {
          const allowedAnswerFields = new Set(catEntry.answer || []);
          for (const outField of Object.keys(spec.output)) {
            if (allowedAnswerFields.size > 0 && !allowedAnswerFields.has(outField)) {
              errors.push(`intent_mapping.${intentName}.output.${outField}: not in intent answer fields [${[...allowedAnswerFields].join(', ')}]`);
            }
          }
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    slug: doc.slug || null,
    supportedIntents: doc?.semantics?.supported_intents || [],
    endpointCount: Array.isArray(doc.endpoints) ? doc.endpoints.length : 0,
    yamlHash: computeLfSha256Hex(yamlText),
  };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const dirIdx = process.argv.indexOf('--dir');
  const targetDir = path.resolve(dirIdx >= 0 ? process.argv[dirIdx + 1] : 'yamls');
  const files = fs.readdirSync(targetDir).filter((f) => f.endsWith('.yaml')).sort();
  let allOk = true;
  const results = [];

  for (const file of files) {
    const full = path.join(targetDir, file);
    const content = fs.readFileSync(full, 'utf8');
    const res = validateMinerV2Yaml(content);
    results.push({ file, ...res });
    if (!res.valid) allOk = false;
  }

  console.log(JSON.stringify({ ok: allOk, count: results.length, results }, null, 2));
  if (!allOk) process.exit(1);
}
