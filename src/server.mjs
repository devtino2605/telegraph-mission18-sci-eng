import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { loadRuntimeConfig } from './config.mjs';
import { dispatchMission18Request } from './worker.mjs';

export function createMission18Server(runtime = {}) {
  const cfg = runtime.config || loadRuntimeConfig();
  return http.createServer(async (req, res) => {
    const rawReqUrl = String(req.url || '/');
    const qIdx = rawReqUrl.indexOf('?');
    const pathname = qIdx >= 0 ? rawReqUrl.slice(0, qIdx) : rawReqUrl;
    const search = qIdx >= 0 ? rawReqUrl.slice(qIdx + 1) : '';
    const queryObj = Object.fromEntries(new URLSearchParams(search).entries());

    let bodyObj = {};
    if (req.method === 'POST') {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const rawBody = Buffer.concat(chunks).toString('utf8');
      if (rawBody.trim()) {
        try {
          bodyObj = JSON.parse(rawBody);
        } catch {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'Malformed JSON request body' }));
          return;
        }
      }
    }

    const out = await dispatchMission18Request(req.method, pathname, queryObj, bodyObj, {
      config: cfg,
      fetchImpl: runtime.fetchImpl,
    });
    res.writeHead(out.status, out.headers);
    res.end(out.body == null ? '' : JSON.stringify(out.body));
  });
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const cfg = loadRuntimeConfig();
  const server = createMission18Server({ config: cfg });
  server.listen(cfg.port, '127.0.0.1', () => {
    console.log(`Mission 18 Miner HTTP server listening on port ${cfg.port}`);
  });
}
