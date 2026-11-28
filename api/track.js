import { AXES_META, DAY_TO_AXIS } from "../reels-quiz/quiz-data.mjs";
import { cleanFunnelEntry, cleanFunnelSource, FUNNEL_EVENTS, isFunnelSessionKey } from "../reels-quiz/funnel.mjs";
import { serveApi } from "../server/bridge.mjs";
import { productionReelsStore } from "../server/reels-store.mjs";

const PRODUCTION_ORIGIN = "https://health-decoder.com";
const MAX_BODY_BYTES = 2 * 1024;
const safetyHeaders = {
  "cache-control": "no-store, no-cache, must-revalidate, private",
  "x-content-type-options": "nosniff",
};
const eventFields = new Set(["session_key", "event_name", "day", "axis", "entry_id", "src", "device_type"]);

function json(error, status, headers = {}) {
  return Response.json({ error }, { status, headers: { ...safetyHeaders, ...headers } });
}

function sameOrigin(headers, origin) {
  const source = headers.get("origin");
  const referrer = headers.get("referer");
  if (source === null && referrer === null) return false;
  if (source !== null && source !== origin) return false;
  if (referrer === null) return true;
  try {
    return new URL(referrer).origin === origin;
  } catch {
    return false;
  }
}

export async function trackReels(request, { store, origin }) {
  if (request.method !== "POST") return json("不支援此操作", 405, { allow: "POST" });
  if (!sameOrigin(request.headers, origin)) return json("來源未獲接受。", 403);
  const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (type !== "application/json") return json("請使用 JSON 格式。", 415);

  let payload;
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw) > MAX_BODY_BYTES) return json("資料太大。", 413);
    payload = JSON.parse(raw);
  } catch {
    return json("資料格式不正確。", 400);
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload) ||
      Object.keys(payload).some(key => !eventFields.has(key))) return json("事件資料不正確。", 400);
  const { session_key, event_name, day = "01", axis = "metabolic", entry_id, src, device_type = "mobile" } = payload;
  if (!isFunnelSessionKey(session_key) || typeof event_name !== "string" || !Object.hasOwn(FUNNEL_EVENTS, event_name) ||
      typeof day !== "string" || !Object.hasOwn(DAY_TO_AXIS, day) ||
      typeof axis !== "string" || !Object.hasOwn(AXES_META, axis) || !["desktop", "mobile"].includes(device_type)) {
    return json("事件資料不正確。", 400);
  }

  try {
    await store.recordFunnelEvent({
      sessionKey: session_key, eventName: event_name, dayCode: day, axisCode: axis,
      entryId: cleanFunnelEntry(entry_id, day, axis), srcTag: cleanFunnelSource(src), deviceType: device_type,
    });
    return new Response(null, { status: 204, headers: safetyHeaders });
  } catch {
    return json("暫時未能記錄事件。", 503);
  }
}

export function serveReelsTrack(req, res, { origin, store }) {
  return serveApi(req, res, { fetch: request => trackReels(request, { store, origin }) }, origin, {
    maxBodyBytes: MAX_BODY_BYTES, errorHeaders: safetyHeaders,
  });
}

export default function handler(req, res) {
  return serveReelsTrack(req, res, {
    origin: process.env.APP_ORIGIN || PRODUCTION_ORIGIN,
    store: { recordFunnelEvent: event => productionReelsStore().recordFunnelEvent(event) },
  });
}
