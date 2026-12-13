import { connection } from "next/server";

/**
 * Resolve the internal FastAPI backend base URL at runtime via the
 * Vercel service binding (`BACKEND_URL`) declared in `vercel.json`.
 * Never called during `next build` or in middleware.
 */
export async function getBackendBaseUrl(): Promise<string> {
  await connection();
  const boundUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL;
  if (!boundUrl) {
    throw new Error(
      "BACKEND_URL service binding is not configured. Run via `vercel dev` or deploy with vercel.json bindings."
    );
  }
  return boundUrl;
}

export async function forwardToBackend(
  request: Request,
  pathPrefix: "/api" | "/storage",
  segments: string[]
): Promise<Response> {
  const baseUrl = await getBackendBaseUrl();
  const incomingUrl = new URL(request.url);
  const targetPath = `${pathPrefix}/${segments.join("/")}${incomingUrl.search}`;
  const targetUrl = new URL(targetPath, baseUrl);

  const headers = new Headers(request.headers);
  headers.delete("host");

  const method = request.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD";

  const upstream = await fetch(targetUrl, {
    method,
    headers,
    body: hasBody ? await request.arrayBuffer() : undefined,
    cache: "no-store",
  });

  const responseHeaders = new Headers(upstream.headers);
  responseHeaders.delete("content-encoding");
  responseHeaders.delete("transfer-encoding");

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}
