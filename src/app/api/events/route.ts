import { requireViewer } from "@/lib/auth";
import { subscribe } from "@/lib/events";

export async function GET(request: Request) {
  const denied = await requireViewer(request);
  if (denied) return denied;

  const encoder = new TextEncoder();
  let unsubscribe = () => {};
  let heartbeat: ReturnType<typeof setInterval> | undefined;

  const stream = new ReadableStream({
    start(controller) {
      const send = (payload: string) => {
        controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
      };
      send(JSON.stringify({ reason: "connected", at: Date.now() }));
      unsubscribe = subscribe(send);
      heartbeat = setInterval(() => {
        controller.enqueue(encoder.encode(`: ping\n\n`));
      }, 15000);
    },
    cancel() {
      unsubscribe();
      if (heartbeat) clearInterval(heartbeat);
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream",
      "cache-control": "private, no-store",
      connection: "keep-alive",
    },
  });
}
