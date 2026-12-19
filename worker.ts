import openNextWorker from "./.open-next/worker.js";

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

const worker = {
  fetch: openNextWorker.fetch,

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
