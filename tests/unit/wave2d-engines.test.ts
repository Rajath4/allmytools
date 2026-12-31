import { describe, it, expect } from 'vitest';
import { PDFDocument } from '@allmytools/pdf-shared-engine';
import {
  evaluateJsonPath,
  generateTypeScriptAndZod,
  jsonToCsv,
  jsonToToml,
  jsonToXml,
  jsonToYaml,
  parseSimpleYaml,
  repairJsonString,
  sortJsonDeep,
} from '@allmytools/json-yaml-workbench/engine';
import { decodeJwtLocal, signJwtHmac, verifyJwtHmac } from '@allmytools/jwt-auth-inspector/engine';
import { canonicalizeJson, computeLineDiff } from '@allmytools/text-diff/engine';
import {
  decryptBytesAes256Gcm,
  encryptBytesAes256Gcm,
  generatePassphrase,
  generateSecurePassword,
  generateUlid,
  generateUuidV4,
  hashBytesHex,
} from '@allmytools/password-crypto-vault/engine';
import { evaluateRegex, explainAndScheduleCron } from '@allmytools/regex-workbench/engine';
import {
  rgbToOklch,
  runTransformPipeline,
  wcagContrastRatio,
} from '@allmytools/encode-transform-lab/engine';
import {
  applyBatesNumbering,
  imposePdfBooklet,
  imposePdfNup,
} from '@allmytools/pdf-impose-nup/engine';

describe('Wave 2D Developer, Crypto & PDF Imposition Engines', () => {
  it('repairs JSON5, converts JSON <-> YAML/TOML/CSV/XML, runs JSONPath & generates TS/Zod', () => {
    const dirty = `{ /* comment */ z: 1, a: 'hello', list: [{ id: 10 }, { id: 20 },], }`;
    const parsed = JSON.parse(repairJsonString(dirty));
    const sorted = sortJsonDeep(parsed);
    expect(Object.keys(sorted as Record<string, unknown>)).toEqual(['a', 'list', 'z']);

    const yaml = jsonToYaml(sorted);
    expect(yaml).toContain('a: hello');
    const back = parseSimpleYaml(yaml) as Record<string, unknown>;
    expect(back.z).toBe(1);

    expect(jsonToToml({ app: 'amt', meta: { port: 443 } })).toContain('[meta]');
    expect(jsonToCsv([{ a: 1, b: 'x,y' }])).toContain('"x,y"');
    expect(jsonToXml({ ok: true }, 'resp')).toContain('<ok>true</ok>');
    expect(evaluateJsonPath(parsed, '$.list[*].id')).toEqual([10, 20]);

    const { ts, zod } = generateTypeScriptAndZod(parsed, 'Config');
    expect(ts).toContain('export interface Config');
    expect(zod).toContain('z.object(');
  });

  it('signs, decodes, audits, and verifies JWT HS256 tokens locally via Web Crypto', async () => {
    const now = Math.floor(Date.now() / 1000);
    const token = await signJwtHmac(
      { alg: 'HS256', typ: 'JWT' },
      { sub: 'u_42', iat: now, exp: now + 600 },
      'top-secret-key'
    );
    const decoded = decodeJwtLocal(token, now);
    expect(decoded.header.alg).toBe('HS256');
    expect(decoded.payload.sub).toBe('u_42');
    expect(decoded.isExpired).toBe(false);

    expect(await verifyJwtHmac(token, 'top-secret-key')).toBe(true);
    expect(await verifyJwtHmac(token, 'wrong-key')).toBe(false);
  });

  it('computes accurate LCS line diffs and semantic key-order-independent JSON diffs', () => {
    const a = canonicalizeJson('{"b":2,"a":1}');
    const b = canonicalizeJson('{"a":1,"b":2}');
    const same = computeLineDiff(a, b);
    expect(same.added).toBe(0);
    expect(same.removed).toBe(0);

    const diff = computeLineDiff('alpha\nbeta\ngamma', 'alpha\nbeta-2\ngamma\ndelta');
    expect(diff.added).toBe(2);
    expect(diff.removed).toBe(1);
    expect(diff.unifiedPatch).toContain('+delta');
  });

  it('generates unbiased passwords, hashes SHA-256, round-trips AES-256-GCM vault & ULIDs', async () => {
    const pw = generateSecurePassword({
      length: 24,
      lower: true,
      upper: true,
      digits: true,
      symbols: true,
      excludeAmbiguous: true,
    });
    expect(pw.value).toHaveLength(24);
    expect(pw.entropyBits).toBeGreaterThan(100);
    expect(generatePassphrase(4).value.split('-')).toHaveLength(4);
    expect(generateUuidV4()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(generateUlid()).toHaveLength(26);

    const plain = new TextEncoder().encode('confidential-allmytools-payload-2026');
    const sha = await hashBytesHex(plain, 'SHA-256');
    expect(sha).toHaveLength(64);

    // Use 10k iterations in unit test for fast CI; studio uses 600k OWASP standard
    const enc = await encryptBytesAes256Gcm(plain, 'correct-horse-battery', 10_000);
    const dec = await decryptBytesAes256Gcm(enc, 'correct-horse-battery');
    expect(new TextDecoder().decode(dec)).toBe('confidential-allmytools-payload-2026');
    await expect(decryptBytesAes256Gcm(enc, 'wrong-password')).rejects.toThrow();
  });

  it('evaluates Regex named capture groups and schedules next 10 Cron UTC runs', () => {
    const rx = evaluateRegex('(?<yr>\\d{4})-(?<mo>\\d{2})', 'g', '2026-04 and 2027-11', '$<mo>/$<yr>');
    expect(rx.matches).toHaveLength(2);
    expect(rx.matches[0].namedGroups).toEqual({ yr: '2026', mo: '04' });
    expect(rx.replaced).toBe('04/2026 and 11/2027');

    const cron = explainAndScheduleCron('30 8 * * 1-5', 5, new Date('2026-05-04T00:00:00Z'));
    expect(cron.nextRunsUtc).toHaveLength(5);
    expect(cron.nextRunsUtc[0]).toBe('2026-05-04 08:30 UTC');
  });

  it('chains Gzip+Base64 transforms and calculates exact OKLCH & WCAG 2.2 contrast ratios', () => {
    const roundtrip = runTransformPipeline('Hello 世界 🚀', ['gzip-b64', 'gunzip-b64']);
    expect(roundtrip).toBe('Hello 世界 🚀');
    expect(runTransformPipeline('helloWorldTest', ['snake-case'])).toBe('hello_world_test');

    const ratio = wcagContrastRatio('#000000', '#ffffff');
    expect(ratio).toBe(21);
    const oklch = rgbToOklch(226, 74, 43);
    expect(oklch.css).toMatch(/^oklch\(\d+(\.\d+)?% \d+(\.\d+)? \d+(\.\d+)?\)$/);
  });

  it('imposes PDFs N-Up, builds saddle-stitch booklets, and stamps Legal Bates numbers', async () => {
    const doc = await PDFDocument.create();
    for (let i = 0; i < 6; i++) {
      const p = doc.addPage([400, 600]);
      p.drawText(`Page ${i + 1}`, { x: 40, y: 500, size: 18 });
    }
    const samplePdf = await doc.save();

    const nup = await imposePdfNup(samplePdf, { pagesPerSheet: 4, sheetSize: 'A4', drawBorders: true });
    expect(nup.inputPages).toBe(6);
    expect(nup.outputSheets).toBe(2);

    const booklet = await imposePdfBooklet(samplePdf, { sheetSize: 'A4', drawFoldLine: true });
    expect(booklet.outputSheets).toBe(4); // 6 padded to 8 -> 4 spreads (2 duplex sheets)

    const bates = await applyBatesNumbering(samplePdf, { prefix: 'DEF-', startNumber: 100, digits: 5 });
    expect(bates.pageCount).toBe(6);
    expect(bates.firstLabel).toBe('DEF-00100');
    expect(bates.lastLabel).toBe('DEF-00105');
    expect(bates.bytes.byteLength).toBeGreaterThan(samplePdf.byteLength);
  });
});
