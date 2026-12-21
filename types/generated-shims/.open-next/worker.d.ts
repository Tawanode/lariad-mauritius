declare const openNextWorker: {
  fetch(request: Request, env: unknown, ctx: unknown): Promise<Response>;
};

export default openNextWorker;
export { DOQueueHandler } from "@opennextjs/cloudflare/durable-objects/queue";
export { DOShardedTagCache } from "@opennextjs/cloudflare/durable-objects/sharded-tag-cache";
