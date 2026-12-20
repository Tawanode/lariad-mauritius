import { handleSmoobuWebhookRequest } from "@/lib/integrations/smoobu/webhook-handler";

export async function POST(request: Request) {
  return handleSmoobuWebhookRequest(request);
}
