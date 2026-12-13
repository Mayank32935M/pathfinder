import { forwardToBackend } from "@/lib/server-api";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ path: string[] }> };

export async function GET(request: Request, context: RouteContext) {
  const { path } = await context.params;
  return forwardToBackend(request, "/storage", path);
}
