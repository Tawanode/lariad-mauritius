import { handleSmoobuWebhookRequest } from "@/lib/integrations/smoobu/webhook-handler";

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  return handleSmoobuWebhookRequest(request, token);
}
