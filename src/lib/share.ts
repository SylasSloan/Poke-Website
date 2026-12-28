// The progress link (7.6): the whole save, compressed, in a URL fragment
// (`/national/#p=...`). A fragment is never sent to a server, so the save
// stays in the browser that opens the link. Runs in browsers and in Node
// (tests/share.test.ts): CompressionStream with deflate-raw, then base64url.
import { normalize, parseImport, type SaveData } from './storage.ts';

/** The fragment key: `#p=<code>`. */
export const LINK_KEY = 'p';

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

function toBase64url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64url(text: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) throw new Error('not base64url');
  const bin = atob(text.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (text.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

/** A save as a link code. Preferences stay out: a link shares progress, not filters. */
export async function encodeSave(data: SaveData): Promise<string> {
  const json = JSON.stringify({ ...normalize(data), prefs: {} });
  return toBase64url(await pipe(new TextEncoder().encode(json), new CompressionStream('deflate-raw')));
}

/** A link code back to a save. Throws if the code is damaged (cut short, edited). */
export async function decodeSave(code: string): Promise<SaveData> {
  let text: string;
  try {
    text = new TextDecoder().decode(await pipe(fromBase64url(code), new DecompressionStream('deflate-raw')));
  } catch {
    throw new Error('This progress link is damaged (it may have been cut short).');
  }
  return { ...parseImport(text), prefs: {} };
}

/** The code in a URL fragment ("#p=..."), or null. */
export function linkCode(hash: string): string | null {
  const code = new URLSearchParams(hash.replace(/^#/, '')).get(LINK_KEY);
  return code ? code : null;
}
