export const PRODUCTION_ORIGIN = "https://health-decoder.com";

/**
 * Resolve the trusted origin for Vercel Production, Preview, and fallback environments.
 */
export function resolveAppOrigin(env = process.env) {
  if (env.VERCEL_ENV === "preview" && env.VERCEL_URL) {
    return `https://${env.VERCEL_URL}`;
  }
  return env.APP_ORIGIN || PRODUCTION_ORIGIN;
}

export async function serveApi(req, res, app, origin, { maxBodyBytes, errorHeaders } = {}) {
  try {
    const source = new URL(req.url, origin),
      rewritten = source.searchParams.get("route");
    const path =
      rewritten !== null ? "/api/health-intake/" + rewritten : source.pathname;
    const url = new URL(path, origin);
    const headers = new Headers();
    for (const [name, value] of Object.entries(req.headers)) {
      if (value !== undefined)
        headers.set(name, Array.isArray(value) ? value.join(", ") : value);
    }
    const limit = maxBodyBytes ?? (path.startsWith("/api/health-intake/tracker/") ? 4194304 : 262144);
    const tooLarge = () => {
      res.writeHead(413, {
        "content-type": "application/json",
        "cache-control": "no-store",
        ...errorHeaders,
      });
      res.end(JSON.stringify({ error: "資料太大，請縮短內容" }));
    };
    let body;
    if (!["GET", "HEAD"].includes(req.method)) {
      if (maxBodyBytes && Number(headers.get("content-length")) > limit) return tooLarge();
      if (req.body !== undefined)
        body =
          typeof req.body === "string" ? req.body : JSON.stringify(req.body);
      else {
        const chunks = [];
        let bytes = 0;
        for await (const chunk of req) {
          bytes += chunk.length;
          if (bytes > limit) return tooLarge();
          chunks.push(chunk);
        }
        body = Buffer.concat(chunks);
      }
      if (Buffer.byteLength(body) > limit) return tooLarge();
    }
    const response = await app.fetch(
      new Request(url, { method: req.method, headers, body }),
    );
    for (const [name, value] of response.headers)
      if (name !== "set-cookie") res.setHeader(name, value);
    const cookies = response.headers.getSetCookie();
    if (cookies.length) res.setHeader("set-cookie", cookies);
    res.statusCode = response.status;
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    res.writeHead(503, {
      "content-type": "application/json",
      "cache-control": "no-store",
      ...errorHeaders,
    });
    res.end(
      JSON.stringify({ error: "記錄服務尚未連接，請稍後重試或聯絡跟進者。" }),
    );
  }
}
