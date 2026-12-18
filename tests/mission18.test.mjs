import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { generatePrivateKey } from 'viem/accounts';

import { createMission18Server } from '../src/server.mjs';
import { computeLfSha256Hex, validateMinerV2Yaml } from '../src/validators/yaml-v2-validator.mjs';
import {
  DEFAULT_FOUNDATION_JSON,
  buildFoundationAnchoredCodeReviewPackage,
  validateLoraV2Package,
} from '../evaluator-adapter/lora-v2-package.mjs';
import {
  createRunnableServer,
  uint32BitsToFloat32,
} from '../evaluator-adapter/runnable-server.mjs';
import {
  DEFAULT_ANJOMAN_ACCOUNT,
  signHackathonSubmission,
} from '../scripts/submit-hackathon-api.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

function httpJsonRequest(port, reqPath, method = 'GET', payload = null) {
  return new Promise((resolve, reject) => {
    const bodyStr = payload != null ? JSON.stringify(payload) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: reqPath,
        method,
        headers: bodyStr
          ? {
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(bodyStr),
            }
          : {},
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          resolve({
            status: res.statusCode,
            json: text ? JSON.parse(text) : null,
          });
        });
      }
    );
    req.on('error', reject);
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

test('V2 Miner YAML Validator: all 4 Mission 18 descriptors pass closed-world V2 validation', () => {
  const yamlsDir = path.join(ROOT_DIR, 'yamls');
  const files = fs.readdirSync(yamlsDir).filter((f) => f.endsWith('.yaml')).sort();
  assert.equal(files.length, 4);

  const seenSlugs = new Set();
  for (const file of files) {
    const raw = fs.readFileSync(path.join(yamlsDir, file), 'utf8');
    const res = validateMinerV2Yaml(raw);
    assert.equal(res.valid, true, `${file} failed: ${res.errors.join('; ')}`);
    seenSlugs.add(res.slug);

    const crlfVariant = raw.replace(/\r?\n/g, '\r\n');
    assert.equal(
      computeLfSha256Hex(crlfVariant),
      res.yamlHash,
      'LF-normalized SHA-256 hash must be invariant across CRLF/LF checkouts'
    );
  }

  assert.deepEqual(
    [...seenSlugs].sort(),
    [
      'devtino-chem-materials',
      'devtino-eng-compute',
      'devtino-sci-literature',
      'devtino-sensor-metrology',
    ]
  );
});

test('V2 Miner YAML Validator: rejects prefixes, nested endpoint schemas, and signal_mapping.type', () => {
  const invalidYaml = [
    'version: "1"',
    'kind: miner',
    'slug: bad-test-miner',
    'name: "Invalid Miner"',
    'base_url: "${MINER_BASE_URL}"',
    'endpoints:',
    '  - path: /papers',
    '    method: GET',
    '    description: "Bad endpoint"',
    '    intents: [ACADEMIC_SEARCH]',
    '    input_schema:',
    '      type: object',
    'semantics:',
    '  signal_mapping:',
    '    type: text',
    '    label_field: answer',
    '  supported_intents:',
    '    - ACADEMIC_SEARCH',
  ].join('\n');

  const res = validateMinerV2Yaml(invalidYaml);
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.includes('family prefix')));
  assert.ok(res.errors.some((e) => e.includes("endpoints.0: Additional property 'input_schema'")));
  assert.ok(res.errors.some((e) => e.includes("semantics.signal_mapping: Additional property 'type'")));
});

test('Mission 18 HTTP Server: Academic Search, OpenAlex Inverted-Index Reconstruction, Synthesis & Fact Check', async (t) => {
  const mockFetch = async (target) => {
    if (String(target).includes('openalex-mock')) {
      return {
        ok: true,
        async json() {
          return {
            results: [
              {
                id: 'W9001',
                doi: '10.1038/s41560-024-09999-1',
                display_name: 'High-rate sodium-ion NVPF pouch cell retention at 25 degC',
                publication_year: 2024,
                cited_by_count: 61,
                is_retracted: false,
                primary_location: { source: { display_name: 'Nature Energy' } },
                authorships: [{ author: { display_name: 'H. Tanaka' } }],
                abstract_inverted_index: {
                  'Experimental': [0],
                  'sodium-ion': [1],
                  'NVPF': [2],
                  'cells': [3],
                  'retain': [4],
                  '90.8%': [5],
                  'capacity': [6],
                  'over': [7],
                  '1200': [8],
                  'cycles': [9],
                  'at': [10],
                  '1C.': [11],
                },
              },
              {
                id: 'W9002-SUPP',
                doi: '10.1021/acs.jpcc.4c00123.s001',
                display_name: 'Supporting Information supplement',
                publication_year: 2024,
                cited_by_count: 0,
                is_retracted: false,
              },
              {
                id: 'W9003-OLD',
                doi: '10.1016/j.jpowsour.2019.001',
                display_name: 'Legacy pre-2023 sodium-ion study',
                publication_year: 2019,
                cited_by_count: 88,
                is_retracted: false,
              },
            ],
          };
        },
      };
    }
    return { ok: false };
  };

  const server = createMission18Server({
    config: { openalexWorksUrl: 'openalex-mock-endpoint', requestTimeoutMs: 2000 },
    fetchImpl: mockFetch,
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(() => server.close());
  const { port } = server.address();

  const health = await httpJsonRequest(port, '/health');
  assert.equal(health.status, 200);
  assert.equal(health.json.miners.length, 4);

  const papers = await httpJsonRequest(
    port,
    '/papers?query=Find+experimental+studies+on+sodium-ion+battery+cycle+life+since+2023'
  );
  assert.equal(papers.status, 200);
  assert.equal(papers.json.total_matches, 1);
  assert.equal(papers.json.dois[0], '10.1038/s41560-024-09999-1');
  assert.ok(papers.json.studies[0].abstract.includes('90.8% capacity over 1200 cycles'));

  const synth = await httpJsonRequest(
    port,
    '/synthesis?question=Compare+sodium-ion+cathode+cycle+retention+studies+since+2023'
  );
  assert.equal(synth.status, 200);
  assert.ok(synth.json.source_count >= 1);
  assert.ok(synth.json.answer.includes('Applicable Limitations'));

  const fc = await httpJsonRequest(
    port,
    '/fact-check?claim=Annealed+6061-O+has+higher+yield+strength+than+6061-T6'
  );
  assert.equal(fc.status, 200);
  assert.equal(fc.json.verdict, 'REFUTED');
});

test('Mission 18 HTTP Server: Alloy Temper Disambiguation, Sensor Datasheets, Telemetry & Engineering Compute', async (t) => {
  const server = createMission18Server();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(() => server.close());
  const { port } = server.address();

  // Outcome 02 & 05: Alloys + Sensors with thermal sensitization & temper alerts
  const mat = await httpJsonRequest(port, '/materials', 'POST', {
    query: 'Compare 6061-T6, 6061-O, and 5083-H116 plus TMP117 and DS18B20 at 100 degC',
    max_temp_c: 100,
    max_density_kg_m3: 2750,
    accuracy_c: 0.2,
  });
  assert.equal(mat.status, 200);
  const a5083 = mat.json.alloy_comparison.find((a) => a.id === 'AA5083-H116');
  const a6061T6 = mat.json.alloy_comparison.find((a) => a.id === 'AA6061-T6');
  assert.equal(a5083.qualified_for_constraints, false);
  assert.equal(a6061T6.qualified_for_constraints, true);
  assert.ok(mat.json.warnings.some((w) => w.includes('TEMPER ALERT')));
  const tmp117 = mat.json.sensor_comparison.find((s) => s.part_number === 'TMP117AIDRVR');
  const ds18b20 = mat.json.sensor_comparison.find((s) => s.part_number === 'DS18B20+');
  assert.equal(tmp117.qualified_for_constraints, true);
  assert.equal(ds18b20.qualified_for_constraints, false);

  // Outcome 04: Telemetry missing interval, +85.0 degC POR sentinel, and F/C scale mismatch
  const tel = await httpJsonRequest(port, '/telemetry', 'POST', {
    sensor: 'CHAMBER-RTD-04',
    metric: 'temperature',
    unit: 'degC',
    expected_interval_sec: 300,
    readings: [
      { timestamp: '2026-12-18T01:00:00Z', value: 20.0, reference: 20.0 },
      { timestamp: '2026-12-18T01:05:00Z', value: 85.0, reference: 20.1 },
      { timestamp: '2026-12-18T01:20:00Z', value: 68.36, reference: 20.2 },
    ],
  });
  assert.equal(tel.status, 200);
  assert.equal(tel.json.verdict, 'TELEMETRY_DEFECT_DETECTED');
  assert.equal(tel.json.missing_intervals.length, 1);
  assert.equal(tel.json.missing_intervals[0].missed_samples, 2);
  assert.ok(tel.json.anomalies.some((a) => a.reason === 'DS18B20_POR_85C_SENTINEL'));
  assert.ok(tel.json.anomalies.some((a) => a.reason === 'FAHRENHEIT_VS_CELSIUS_UNIT_SCALE_MISMATCH'));

  // Outcome 03 & 06: Regression split leakage + workshop W/kW load calculation
  const reg = await httpJsonRequest(port, '/regression', 'POST', {
    change: 'X_s = StandardScaler().fit_transform(X); train_test_split(X_s, y, shuffle=True) for hourly forecast',
    tariff_per_kwh: 0.20,
    days_per_month: 30,
    load_profile: [
      { name: 'CNC Spindle', power: 4.5, unit: 'kW', hours_per_day: 6 },
      { name: 'LED Bench Array', power: 500, unit: 'W', hours_per_day: 8 },
    ],
  });
  assert.equal(reg.status, 200);
  assert.equal(reg.json.regression_found, true);
  assert.equal(reg.json.verdict, 'FAIL');
  assert.equal(reg.json.energy_calculation.daily_kwh, 31);
  assert.equal(reg.json.energy_calculation.monthly_operating_cost, 186);

  // CODE_REVIEW_GENERAL & CODE_PATCH_VERIFY_GENERAL & TASK_EXECUTION_QUALITY_GENERAL
  const cr = await httpJsonRequest(port, '/code-review', 'POST', {
    code: 'function wattsToKw(w) { return w * 1000; }',
  });
  assert.equal(cr.status, 200);
  assert.equal(cr.json.verdict, 'CHANGES_REQUESTED');

  const pv = await httpJsonRequest(port, '/patch-verify', 'POST', {
    patch: '@@ -1,3 +1,3 @@\n-const kw = w * 1000;\n+const kw = w / 1000;',
    commit: '9b4e1a2',
  });
  assert.equal(pv.status, 200);
  assert.equal(pv.json.passed, true);
  assert.equal(pv.json.conclusion, 'success');

  const tq = await httpJsonRequest(port, '/task-quality', 'POST', {
    task: 'Report tensile yield in SI units with datasheet source and uncertainty tolerance.',
    result: 'AA6061-T6 yield strength is 276 MPa +/- 5 MPa per ASM datasheet.',
  });
  assert.equal(tq.status, 200);
  assert.equal(tq.json.verdict, 'PASS');
  assert.equal(tq.json.score, 1);
});

test('Track 2 CODE_REVIEW lora-v2 Safetensors Package & POST /runnable F32-Bit Executor', async (t) => {
  const { pkgBytes, validation } = buildFoundationAnchoredCodeReviewPackage();
  assert.equal(validation.stage1_valid, true);
  assert.equal(validation.tensors, 98);
  assert.equal(validation.intent, 'CODE_REVIEW');
  assert.equal(
    validation.foundation_hash,
    'ec915083f2861de46875bfafee1a9c93070d81d71a91cb22689a4adb4705b726'
  );
  assert.equal(
    validation.tokenizer_hash,
    '8bfb874b90f3b3ea9481289bf351eef77462f0935f526ea107f53789708cc5d4'
  );
  assert.match(validation.keccak256, /^0x[0-9a-f]{64}$/);

  const recheck = validateLoraV2Package(pkgBytes, DEFAULT_FOUNDATION_JSON, 'CODE_REVIEW', 'judgment');
  assert.equal(recheck.keccak256, validation.keccak256);

  const runSrv = createRunnableServer();
  await new Promise((r) => runSrv.listen(0, '127.0.0.1', r));
  t.after(() => runSrv.close());
  const { port } = runSrv.address();

  const batchReq = { batch: [{ tokens: [1, 412, 982, 2045, 2] }, { tokens: [1, 88, 194, 2] }] };
  const r1 = await httpJsonRequest(port, '/runnable', 'POST', batchReq);
  const r2 = await httpJsonRequest(port, '/runnable', 'POST', batchReq);
  assert.equal(r1.status, 200);
  assert.deepEqual(r1.json, r2.json, 'Runnable scoring must be bit-identical across calls');
  assert.equal(r1.json.adapter_hash, validation.keccak256);
  for (const item of r1.json.results) {
    assert.ok(Number.isInteger(item.score) && item.score >= 0 && item.score <= 0xffffffff);
    assert.ok(Number.isFinite(uint32BitsToFloat32(item.score)));
  }

  const badTok = await httpJsonRequest(port, '/runnable', 'POST', {
    batch: [{ tokens: [1, 999999, 2] }],
  });
  assert.equal(badTok.status, 422);
});

test('EIP-191 Hackathon Submission Signer: binds entries cleanly to Track B payout account', async () => {
  const ephemeralPk = generatePrivateKey();
  const signed = await signHackathonSubmission({
    privateKey: ephemeralPk,
    action: 'submit',
    track: 'WASM',
    item: '0xf8ae9e1453cad2d80ad08a990377c0949183650265151e400d9a54fe080da086',
    account: DEFAULT_ANJOMAN_ACCOUNT,
    issuedIso: '2026-12-18T12:00:00.000Z',
  });
  assert.ok(signed.message.startsWith('Telegraph Hackathon S2P2\nAction: submit\nTrack: WASM\n'));
  assert.ok(signed.message.includes(`Account: ${DEFAULT_ANJOMAN_ACCOUNT}`));
  assert.match(signed.signature, /^0x[0-9a-fA-F]{130}$/);
});
