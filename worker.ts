import openNextWorker from "./.open-next/worker.js";

export { DOQueueHandler, DOShardedTagCache } from "./.open-next/worker.js";

interface ServiceBindingLike {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

interface ScheduledControllerLike {
  cron: string;
  scheduledTime: number;
}

interface ExecutionContextLike {
  waitUntil(promise: Promise<unknown>): void;
}

interface WorkerEnv {
  ASSETS: ServiceBindingLike;
  WORKER_SELF_REFERENCE: ServiceBindingLike;
  CRON_SECRET?: string;
  SMOOBU_API_KEY?: string;
  SMOOBU_API_SECRET?: string;
}

interface HtmlRewriterLike {
  on(
    selector: string,
    handlers: {
      element(element: { setAttribute(name: string, value: string): void }): void;
    }
  ): HtmlRewriterLike;
  transform(response: Response): Response;
}

const HtmlRewriterCtor = (
  globalThis as unknown as { HTMLRewriter?: new () => HtmlRewriterLike }
).HTMLRewriter;

const worker = {
  async fetch(request: Request, env: WorkerEnv, ctx: ExecutionContextLike) {
    const response = await openNextWorker.fetch(request, env, ctx);
    const contentType = response.headers.get("content-type") ?? "";
    const isHtml = /^text\/html\b/i.test(contentType);
    const isFlight = /^text\/x-component\b/i.test(contentType);

    let out = response;

    // OpenNext owns the invalidatable route cache. A second HTTP cache could
    // retain old HTML or Flight payloads after a CMS publication is withdrawn.
    if (
      (isHtml || isFlight) &&
      out.headers.get("cache-control")?.includes("s-maxage")
    ) {
      const fresh = new Response(out.body, out);
      fresh.headers.set("Cache-Control", "private, no-store");
      out = fresh;
    }

    // Ensure `/sitemap.xml` explicitly advertises UTF-8 charset for strict
    // XML parsers and browsers.
    const url = new URL(request.url);
    if (
      url.pathname === "/sitemap.xml" &&
      /^application\/xml\b/i.test(contentType) &&
      !/charset=/i.test(contentType)
    ) {
      const xmlRes = new Response(out.body, out);
      xmlRes.headers.set("Content-Type", "application/xml; charset=utf-8");
      out = xmlRes;
    }

    // Ensure HTTP 404 responses are explicitly non-indexable and never cached
    // across future CMS publications.
    if (out.status === 404 && isHtml) {
      const notFoundRes = new Response(out.body, out);
      notFoundRes.headers.set("X-Robots-Tag", "noindex, nofollow");
      notFoundRes.headers.set("Cache-Control", "private, no-store");
      out = notFoundRes;
    }

    // Set `<html lang="fr">` at the edge for `/fr` and `/fr/*` HTML responses
    // so `app/layout.tsx` never has to call `headers()` (preserving ISR).
    if (isHtml && HtmlRewriterCtor) {
      if (url.pathname === "/fr" || url.pathname.startsWith("/fr/")) {
        out = new HtmlRewriterCtor()
          .on("html", {
            element(el) {
              el.setAttribute("lang", "fr");
            },
          })
          .transform(out);
      }
    }

    return out;
  },

  /**
   * Cloudflare Cron Trigger handler prepared for Phase 5 Smoobu reconciliation.
   * Safely skips execution when CRON_SECRET or Smoobu credentials are not yet configured.
   */
  async scheduled(
    controller: ScheduledControllerLike,
    env: WorkerEnv,
    ctx: ExecutionContextLike
  ): Promise<void> {
    const startTime = new Date().toISOString();

    if (!env.CRON_SECRET) {
      console.log(
        JSON.stringify({
          event: "smoobu_cron_skipped",
          reason: "cron_secret_not_configured",
          cron: controller.cron,
          timestamp: startTime,
        })
      );
      return;
    }

    const syncRequest = new Request("https://internal/api/cron/smoobu-sync", {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.CRON_SECRET}`,
        "x-cron-expression": controller.cron,
        "x-scheduled-time": new Date(controller.scheduledTime).toISOString(),
      },
    });

    ctx.waitUntil(
      env.WORKER_SELF_REFERENCE.fetch(syncRequest)
        .then(async (response: Response) => {
          const body = await response.text();
          console.log(
            JSON.stringify({
              event: "smoobu_cron_completed",
              cron: controller.cron,
              status: response.status,
              response: body.slice(0, 500),
              timestamp: new Date().toISOString(),
            })
          );
        })
        .catch((error: unknown) => {
          console.error(
            JSON.stringify({
              event: "smoobu_cron_failed",
              cron: controller.cron,
              error: error instanceof Error ? error.message : String(error),
              timestamp: new Date().toISOString(),
            })
          );
        })
    );
  },
};

export default worker;
