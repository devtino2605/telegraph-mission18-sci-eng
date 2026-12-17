import fs from 'node:fs';
import path from 'node:path';

/**
 * Runtime configuration loader for Mission 18 Science & Engineering Miners.
 * Upstream endpoints and deployment origins are loaded from environment variables
 * or an optional local JSON config file (UPSTREAM_CONFIG_PATH).
 */
export function loadRuntimeConfig(overrides = {}) {
  let fileCfg = {};
  const cfgPath = overrides.configPath || process.env.UPSTREAM_CONFIG_PATH;
  if (cfgPath && fs.existsSync(cfgPath)) {
    fileCfg = JSON.parse(fs.readFileSync(path.resolve(cfgPath), 'utf8'));
  }

  return {
    port: Number(overrides.port || process.env.PORT || 8787),
    runnablePort: Number(overrides.runnablePort || process.env.RUNNABLE_PORT || 8788),
    minerBaseUrl: overrides.minerBaseUrl || process.env.MINER_BASE_URL || fileCfg.minerBaseUrl || '',
    docsRepositoryUrl: overrides.docsRepositoryUrl || process.env.MINER_DOCS_REPO_URL || fileCfg.docsRepositoryUrl || '',
    openalexWorksUrl: overrides.openalexWorksUrl || process.env.OPENALEX_WORKS_URL || fileCfg.openalexWorksUrl || '',
    crossrefWorksUrl: overrides.crossrefWorksUrl || process.env.CROSSREF_WORKS_URL || fileCfg.crossrefWorksUrl || '',
    openMeteoGeocodeUrl: overrides.openMeteoGeocodeUrl || process.env.OPEN_METEO_GEOCODE_URL || fileCfg.openMeteoGeocodeUrl || '',
    openMeteoForecastUrl: overrides.openMeteoForecastUrl || process.env.OPEN_METEO_FORECAST_URL || fileCfg.openMeteoForecastUrl || '',
    telegraphNodeUrl: overrides.telegraphNodeUrl || process.env.TELEGRAPH_NODE_URL || fileCfg.telegraphNodeUrl || '',
    telegraphBackendUrl: overrides.telegraphBackendUrl || process.env.TELEGRAPH_BACKEND_URL || fileCfg.telegraphBackendUrl || '',
    sepoliaRpcUrl: overrides.sepoliaRpcUrl || process.env.SEPOLIA_RPC_URL || fileCfg.sepoliaRpcUrl || '',
    sepoliaDiamond: overrides.sepoliaDiamond || process.env.SEPOLIA_DIAMOND || fileCfg.sepoliaDiamond || '0x72a70e949362670Bf8bceAd24eFC5b8f950aa08b',
    sepoliaUsdc: overrides.sepoliaUsdc || process.env.SEPOLIA_USDC || fileCfg.sepoliaUsdc || '0xcc194e1a843B658526D0D5C431f670028582Ae17',
    payoutAccount: overrides.payoutAccount || process.env.ANJOMAN_ACCOUNT || fileCfg.payoutAccount || '0x2e7c1b78f1e0847032680e92e794c33480db7d73',
    requestTimeoutMs: Number(overrides.requestTimeoutMs || process.env.REQUEST_TIMEOUT_MS || 6500),
  };
}

export async function fetchJsonWithTimeout(targetUrl, options = {}, timeoutMs = 6500, fetchImpl = globalThis.fetch) {
  if (!targetUrl || typeof fetchImpl !== 'function') return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetchImpl(targetUrl, {
      ...options,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Telegraph-Mission18-SciEng/2.0',
        ...(options.headers || {}),
      },
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
