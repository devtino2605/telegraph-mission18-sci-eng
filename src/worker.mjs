import { loadRuntimeConfig } from './config.mjs';
import { handleAcademicSearch, handleResearchSynthesis, handleFactCheck } from './miners/sci-literature.mjs';
import { handleMaterialsAndSensors } from './miners/chem-materials.mjs';
import { handleSensorTelemetryVerify, handleWeatherForecast } from './miners/sensor-metrology.mjs';
import {
  handleRegressionVerify,
  handleCodeReview,
  handleCodePatchVerify,
  handleTaskExecutionQuality,
} from './miners/eng-compute.mjs';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Content-Type': 'application/json; charset=utf-8',
};

export async function dispatchMission18Request(method, pathname, queryObj = {}, bodyObj = {}, runtime = {}) {
  if (method === 'OPTIONS') {
    return { status: 204, headers: CORS_HEADERS, body: null };
  }

  const merged = { ...queryObj, ...(bodyObj && typeof bodyObj === 'object' ? bodyObj : {}) };

  if (pathname === '/' || pathname === '/health') {
    return {
      status: 200,
      headers: CORS_HEADERS,
      body: {
        ok: true,
        service: 'telegraph-mission18-sci-eng',
        version: '2.0.0',
        miners: [
          'devtino-sci-literature',
          'devtino-chem-materials',
          'devtino-sensor-metrology',
          'devtino-eng-compute',
        ],
        endpoints: [
          '/papers',
          '/synthesis',
          '/fact-check',
          '/materials',
          '/telemetry',
          '/forecast',
          '/regression',
          '/code-review',
          '/patch-verify',
          '/task-quality',
        ],
      },
    };
  }

  let result;
  switch (pathname) {
    case '/papers':
      result = await handleAcademicSearch(merged, runtime);
      break;
    case '/synthesis':
      result = await handleResearchSynthesis(merged, runtime);
      break;
    case '/fact-check':
      result = await handleFactCheck(merged, runtime);
      break;
    case '/materials':
      result = await handleMaterialsAndSensors(merged);
      break;
    case '/telemetry':
      result = await handleSensorTelemetryVerify(merged);
      break;
    case '/forecast':
      result = await handleWeatherForecast(merged, runtime);
      break;
    case '/regression':
      result = await handleRegressionVerify(merged);
      break;
    case '/code-review':
      result = await handleCodeReview(merged);
      break;
    case '/patch-verify':
      result = await handleCodePatchVerify(merged);
      break;
    case '/task-quality':
      result = await handleTaskExecutionQuality(merged);
      break;
    default:
      result = { status: 404, body: { error: `Unknown endpoint: ${pathname}` } };
  }

  return {
    status: result.status,
    headers: CORS_HEADERS,
    body: result.body,
  };
}

export default {
  async fetch(request, env = {}) {
    const parsed = new URL(request.url);
    const queryObj = Object.fromEntries(parsed.searchParams.entries());
    let bodyObj = {};
    if (request.method === 'POST') {
      try {
        bodyObj = await request.json();
      } catch {
        bodyObj = {};
      }
    }
    const cfg = loadRuntimeConfig({
      openalexWorksUrl: env.OPENALEX_WORKS_URL,
      crossrefWorksUrl: env.CROSSREF_WORKS_URL,
      openMeteoGeocodeUrl: env.OPEN_METEO_GEOCODE_URL,
      openMeteoForecastUrl: env.OPEN_METEO_FORECAST_URL,
    });
    const out = await dispatchMission18Request(request.method, parsed.pathname, queryObj, bodyObj, { config: cfg });
    return new Response(out.body == null ? null : JSON.stringify(out.body), {
      status: out.status,
      headers: out.headers,
    });
  },
};
