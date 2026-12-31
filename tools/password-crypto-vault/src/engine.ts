/**
 * Web Crypto CSPRNG Password/Passphrase Generator, File/Text SHA-256/512 Hasher,
 * PBKDF2-SHA256 + AES-256-GCM File Vault (.amtenc), and UUID v4 / ULID Generator.
 */

const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIGITS = '0123456789';
const SYMBOLS = '!@#$%^&*()-_=+[]{}|;:,.<>?';
const AMBIGUOUS = /[Il1O0o]/g;

const PASSPHRASE_WORDS = [
  'amber', 'anchor', 'atlas', 'aurora', 'badge', 'basalt', 'beacon', 'birch', 'bison', 'blaze',
  'boulder', 'breeze', 'bridge', 'bronze', 'canyon', 'carbon', 'cedar', 'cinder', 'cipher', 'cobalt',
  'comet', 'compass', 'copper', 'coral', 'crater', 'crest', 'crystal', 'cypress', 'delta', 'dune',
  'echo', 'eclipse', 'ember', 'falcon', 'fjord', 'flint', 'forest', 'forge', 'fossil', 'frost',
  'galaxy', 'garnet', 'geyser', 'glacier', 'granite', 'harbor', 'hawk', 'helium', 'horizon', 'indigo',
  'iron', 'island', 'ivory', 'jasper', 'juniper', 'kelvin', 'kestrel', 'lagoon', 'lantern', 'larch',
  'laser', 'laurel', 'lichen', 'linden', 'lotus', 'lunar', 'lynx', 'magnet', 'maple', 'marble',
  'meadow', 'mercury', 'mesa', 'meteor', 'mica', 'monolith', 'moss', 'nebula', 'nickel', 'north',
  'oak', 'oasis', 'obsidian', 'ochre', 'olive', 'onyx', 'opal', 'orbit', 'orchid', 'osprey',
  'otter', 'oxide', 'pebble', 'pelican', 'pepper', 'petal', 'phoenix', 'pine', 'plaza', 'plume',
  'polar', 'prism', 'pulse', 'puma', 'quartz', 'quasar', 'quiver', 'radar', 'raven', 'redwood',
  'reef', 'ridge', 'river', 'robin', 'saffron', 'sage', 'salmon', 'sapphire', 'saturn', 'sequoia',
  'shale', 'signal', 'silver', 'slate', 'solar', 'spruce', 'starling', 'steel', 'stone', 'storm',
  'summit', 'tarmac', 'thistle', 'timber', 'titanium', 'topaz', 'trident', 'tundra', 'umber', 'valley',
  'velvet', 'vermilion', 'vertex', 'violet', 'voyager', 'walnut', 'willow', 'winter', 'xenon', 'zephyr',
];

/** Rejection-sampled unbiased random integer in [0, max). */
export function randomIntUnbiased(max: number): number {
  if (max <= 1) return 0;
  const limit = Math.floor(0x1_0000_0000 / max) * max;
  const buf = new Uint32Array(1);
  while (true) {
    crypto.getRandomValues(buf);
    if (buf[0] < limit) return buf[0] % max;
  }
}

export function generateSecurePassword(opts: {
  length: number;
  lower: boolean;
  upper: boolean;
  digits: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
}): { value: string; entropyBits: number } {
  const clean = (s: string) => (opts.excludeAmbiguous ? s.replace(AMBIGUOUS, '') : s);
  const pools: string[] = [];
  if (opts.lower) pools.push(clean(LOWER));
  if (opts.upper) pools.push(clean(UPPER));
  if (opts.digits) pools.push(clean(DIGITS));
  if (opts.symbols) pools.push(SYMBOLS);
  if (!pools.length) pools.push(clean(LOWER), clean(DIGITS));

  const combined = pools.join('');
  const len = Math.max(6, Math.min(128, Math.round(opts.length)));
  const chars: string[] = [];

  // Guarantee at least one character from each enabled pool
  for (const pool of pools) {
    if (chars.length < len && pool.length) {
      chars.push(pool[randomIntUnbiased(pool.length)]);
    }
  }
  while (chars.length < len) {
    chars.push(combined[randomIntUnbiased(combined.length)]);
  }
  // Unbiased Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomIntUnbiased(i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  const entropyBits = Math.round(len * Math.log2(Math.max(2, combined.length)));
  return { value: chars.join(''), entropyBits };
}

export function generatePassphrase(words = 5, separator = '-', addNumber = true): { value: string; entropyBits: number } {
  const count = Math.max(3, Math.min(12, words));
  const picked: string[] = [];
  for (let i = 0; i < count; i++) {
    picked.push(PASSPHRASE_WORDS[randomIntUnbiased(PASSPHRASE_WORDS.length)]);
  }
  if (addNumber) {
    picked[randomIntUnbiased(picked.length)] += String(randomIntUnbiased(90) + 10);
  }
  const entropyBits = Math.round(count * Math.log2(PASSPHRASE_WORDS.length) + (addNumber ? Math.log2(90) : 0));
  return { value: picked.join(separator), entropyBits };
}

export async function hashBytesHex(
  bytes: Uint8Array,
  alg: 'SHA-256' | 'SHA-512' | 'SHA-384' | 'SHA-1'
): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest(alg, bytes as BufferSource));
  let hex = '';
  for (let i = 0; i < digest.length; i++) hex += digest[i].toString(16).padStart(2, '0');
  return hex;
}

// Binary container: Magic "AMTE" (4) | Version 1 (1) | Iterations u32 BE (4) | Salt (16) | IV (12) | Ciphertext+Tag
const VAULT_MAGIC = new Uint8Array([0x41, 0x4d, 0x54, 0x45]);
const PBKDF2_ITERS = 600_000;

async function deriveAes256Key(password: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptBytesAes256Gcm(plaintext: Uint8Array, password: string, iterations = PBKDF2_ITERS): Promise<Uint8Array> {
  if (!password) throw new Error('Enter a strong passphrase to encrypt.');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAes256Key(password, salt, iterations);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext as BufferSource));

  const out = new Uint8Array(4 + 1 + 4 + 16 + 12 + cipher.length);
  out.set(VAULT_MAGIC, 0);
  out[4] = 1;
  new DataView(out.buffer).setUint32(5, iterations, false);
  out.set(salt, 9);
  out.set(iv, 25);
  out.set(cipher, 37);
  return out;
}

export async function decryptBytesAes256Gcm(vaultBytes: Uint8Array, password: string): Promise<Uint8Array> {
  if (vaultBytes.length < 38 || vaultBytes[0] !== 0x41 || vaultBytes[1] !== 0x4d || vaultBytes[2] !== 0x54 || vaultBytes[3] !== 0x45) {
    throw new Error('Not a valid .amtenc AES-256-GCM encrypted vault file.');
  }
  const iterations = new DataView(vaultBytes.buffer, vaultBytes.byteOffset, vaultBytes.byteLength).getUint32(5, false);
  const salt = vaultBytes.subarray(9, 25);
  const iv = vaultBytes.subarray(25, 37);
  const cipher = vaultBytes.subarray(37);
  const key = await deriveAes256Key(password, salt, iterations);
  try {
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv as BufferSource }, key, cipher as BufferSource);
    return new Uint8Array(plain);
  } catch {
    throw new Error('Decryption failed: incorrect passphrase or corrupted ciphertext (GCM auth tag mismatch).');
  }
}

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

export function generateUlid(): string {
  let time = Date.now();
  let out = '';
  for (let i = 9; i >= 0; i--) {
    out = CROCKFORD[time % 32] + out;
    time = Math.floor(time / 32);
  }
  for (let i = 0; i < 16; i++) {
    out += CROCKFORD[randomIntUnbiased(32)];
  }
  return out;
}

export function generateUuidV4(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
