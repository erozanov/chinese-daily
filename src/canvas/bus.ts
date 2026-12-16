// Tiny bus: lets other parts of the app (e.g. the listening transcript)
// send text onto the canvas. Queues messages until the canvas editor mounts.

type AddTextFn = (text: string) => void;

let handler: AddTextFn | null = null;
const queue: string[] = [];

export function setCanvasTextHandler(fn: AddTextFn | null): void {
  handler = fn;
  if (fn) {
    for (const text of queue) fn(text);
    queue.length = 0;
  }
}

export function sendTextToCanvas(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (handler) {
    handler(trimmed);
    return true;
  }
  queue.push(trimmed);
  return true;
}
