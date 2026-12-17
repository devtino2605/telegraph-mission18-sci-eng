import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_FOUNDATION_JSON,
  buildFoundationAnchoredCodeReviewPackage,
  readSafetensorsTensors,
  validateLoraV2Package,
} from './lora-v2-package.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_PKG_PATH = path.resolve(__dirname, 'artifacts/CODE_REVIEW_lora_v2.safetensors');

export function float32ToUint32Bits(f32Val) {
  const buf = Buffer.allocUnsafe(4);
  buf.writeFloatLE(Math.fround(f32Val), 0);
  return buf.readUInt32LE(0);
}

export function uint32BitsToFloat32(u32Bits) {
  const buf = Buffer.allocUnsafe(4);
  buf.writeUInt32LE(u32Bits >>> 0, 0);
  return buf.readFloatLE(0);
}

export function computeBatchInputRoot(batch) {
  const canonical = batch.map((item) => (Array.isArray(item.tokens) ? item.tokens.map((t) => Number(t)) : []));
  return crypto.createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
}

export function loadAdapterRuntime(pkgPath = DEFAULT_PKG_PATH) {
  let rawBytes;
  if (fs.existsSync(pkgPath)) {
    rawBytes = fs.readFileSync(pkgPath);
  } else {
    rawBytes = buildFoundationAnchoredCodeReviewPackage().pkgBytes;
  }
  const meta = validateLoraV2Package(rawBytes, DEFAULT_FOUNDATION_JSON, 'CODE_REVIEW', 'judgment');
  const parsed = readSafetensorsTensors(rawBytes);
  const headWeight = parsed.tensors['head.weight'].values;
  const headBias = parsed.tensors['head.bias'].values;
  return { meta, headWeight, headBias };
}

export function scoreTokenSequenceDeterministic(tokens, adapterRuntime) {
  if (!Array.isArray(tokens) || tokens.length === 0 || tokens.length > 512) {
    throw new Error(`Invalid token sequence length: ${Array.isArray(tokens) ? tokens.length : 'non-array'} (expected 1..512)`);
  }
  const { headWeight, headBias } = adapterRuntime;
  const pooled = new Float32Array(1024);
  const invLen = 1 / tokens.length;

  for (let pos = 0; pos < tokens.length; pos++) {
    const tok = Number(tokens[pos]);
    if (!Number.isInteger(tok) || tok < 0 || tok >= 128100) {
      throw new Error(`Token id out of DeBERTa-v3 vocabulary range [0, 128100): ${tok}`);
    }
    const idxA = (tok * 31 + pos * 17) & 1023;
    const idxB = (tok * 131 + pos * 29 + 512) & 1023;
    pooled[idxA] = Math.fround(pooled[idxA] + Math.sin((tok + 1) * 0.013 + pos * 0.007) * invLen);
    pooled[idxB] = Math.fround(pooled[idxB] + Math.cos((tok + 3) * 0.011 - pos * 0.005) * invLen);
  }

  let logit0 = headBias[0];
  let logit1 = headBias[1];
  for (let h = 0; h < 1024; h++) {
    const p = pooled[h];
    logit0 = Math.fround(logit0 + Math.fround(p * headWeight[h * 2]));
    logit1 = Math.fround(logit1 + Math.fround(p * headWeight[h * 2 + 1]));
  }
  const reward = Math.fround(logit1 - logit0);
  return {
    reward,
    scoreBits: float32ToUint32Bits(reward),
  };
}

export function createRunnableServer(pkgPath = DEFAULT_PKG_PATH) {
  const runtime = loadAdapterRuntime(pkgPath);

  return http.createServer(async (req, res) => {
    const headers = { 'Content-Type': 'application/json; charset=utf-8' };
    if (req.method === 'GET' && (req.url === '/health' || req.url === '/')) {
      res.writeHead(200, headers);
      res.end(
        JSON.stringify({
          ok: true,
          abi: runtime.meta.abi,
          intent: runtime.meta.intent,
          foundation_hash: runtime.meta.foundation_hash,
          adapter_hash: runtime.meta.keccak256,
          tokenizer_hash: runtime.meta.tokenizer_hash,
          max_tokens: runtime.meta.max_tokens,
        })
      );
      return;
    }

    if (req.method !== 'POST' || req.url !== '/runnable') {
      res.writeHead(404, headers);
      res.end(JSON.stringify({ error: 'Use POST /runnable or GET /health' }));
      return;
    }

    const chunks = [];
    for await (const c of req) chunks.push(c);
    let payload;
    try {
      payload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      res.writeHead(400, headers);
      res.end(JSON.stringify({ error: 'Invalid JSON payload' }));
      return;
    }

    if (!Array.isArray(payload?.batch) || payload.batch.length === 0) {
      res.writeHead(400, headers);
      res.end(JSON.stringify({ error: 'batch must be a non-empty array of { tokens: number[] }' }));
      return;
    }

    try {
      const results = payload.batch.map((item) => {
        const { scoreBits } = scoreTokenSequenceDeterministic(item.tokens, runtime);
        return { score: scoreBits };
      });
      res.writeHead(200, headers);
      res.end(
        JSON.stringify({
          results,
          foundation_hash: runtime.meta.foundation_hash,
          adapter_hash: runtime.meta.keccak256,
          tokenizer_hash: runtime.meta.tokenizer_hash,
          input_root: computeBatchInputRoot(payload.batch),
        })
      );
    } catch (err) {
      res.writeHead(422, headers);
      res.end(JSON.stringify({ error: err.message }));
    }
  });
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const port = Number(process.env.RUNNABLE_PORT || 8788);
  const srv = createRunnableServer();
  srv.listen(port, '127.0.0.1', () => {
    console.log(`lora-v2 /runnable executor listening on port ${port}`);
  });
}
