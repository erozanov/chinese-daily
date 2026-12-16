// Share-by-link: the whole note is compressed into the URL hash (#share=…).
export interface SharedNote {
  title: string;
  blocks: unknown[];
}

export async function encodeShare(note: SharedNote): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(note));
  const stream = new Blob([bytes.slice().buffer as ArrayBuffer]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const compressed = new Uint8Array(await new Response(stream).arrayBuffer());
  return bytesToB64Url(compressed);
}

export async function decodeShare(payload: string): Promise<SharedNote | null> {
  try {
    const compressed = b64UrlToBytes(payload);
    const stream = new Blob([compressed.slice().buffer as ArrayBuffer]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    const note = JSON.parse(new TextDecoder().decode(bytes)) as SharedNote;
    if (typeof note.title !== 'string' || !Array.isArray(note.blocks)) return null;
    return note;
  } catch {
    return null;
  }
}

function bytesToB64Url(bytes: Uint8Array): string {
  let bin = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64UrlToBytes(b64: string): Uint8Array {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export function shareUrlFor(payload: string): string {
  return `${window.location.origin}${import.meta.env.BASE_URL}#share=${payload}`;
}
