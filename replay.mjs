// Offline Lane 3 replay. The only inputs to Box are the five Markdown cards.
// Upstream workflows: docs/guides/{pack-share-mount,receipt-bundle,verified-answer}.md
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync,
  renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline';
import { answer } from './answer.mjs';

const root = import.meta.dirname;
const mode = process.argv[2] ?? 'replay';
assert(['test', 'replay', 'record', 'answer'].includes(mode), 'Use test, replay, record or answer');
const topics = {
  folding: 'mirror frequency',
  candidates: 'joint candidates',
  cadence: 'probe cadence',
  intervals: 'error bands',
  limits: 'scope limits',
};
const names = Object.keys(topics);
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const read = path => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
const json = path => JSON.parse(read(path));
const encode = obj => JSON.stringify(obj, null, 2) + '\n';
const bin = (name, version, file) => {
  const dir = join(root, 'node_modules', '@knolo', name);
  assert.equal(json(join(dir, 'package.json')).version, version);
  return join(dir, 'bin', file + '.mjs');
};
const cli = bin('cli', '6.2.11', 'knolo');
const mcp = bin('mcp', '0.2.4', 'knolo-mcp');
const box = bin('box', '0.1.2', 'knolo-box');

const cards = join(root, 'cards');
assert(lstatSync(cards).isDirectory());
assert.deepEqual(readdirSync(cards).sort(), names.map(n => n + '.md').sort());
const evidence = join(root, 'evidence');
if (!existsSync(evidence)) mkdirSync(evidence);
assert(lstatSync(evidence).isDirectory());
const temp = mkdtempSync(join(evidence, '.session-'));
const out = join(temp, 'results');
const pack = join(out, 'files.v5');
const policy = join(out, 'policy.json');
const mount = join(temp, 'mount.json');
const agent = 'reader';
const id = 'alias-lab';
// No inherited host credentials, Knolo variables, MCP config or Node preload hooks.
const env = { HOME: temp, USERPROFILE: temp, GROK_HOME: temp, TMP: temp, TEMP: temp, TMPDIR: temp };
if (process.env.SystemRoot) env.SystemRoot = process.env.SystemRoot;
const options = { cwd: temp, env, windowsHide: true, timeout: 30000 };
const run = (program, ...args) => execFileSync(process.execPath, [program, ...args],
  { ...options, encoding: 'utf8' }).replace(/\r\n/g, '\n');
const knolo = (...args) => JSON.parse(run(cli, ...args));

function build() {
  const config = join(temp, 'box.json');
  const output = join(temp, 'build');
  writeFileSync(config, encode({ output, grokHome: temp, scopes: {
    files: { roots: [join(temp, 'cards')] },
    memory: { roots: [] }, transcripts: { roots: [] }, skills: { roots: [] },
  }}));
  const status = JSON.parse(run(box, 'build', '--config', config));
  assert.equal(status.length, 1);
  assert(status[0].id === 'files' && status[0].pinMatches && !status[0].stale);
  const report = JSON.parse(run(box, 'export', '--config', config, '--scope', 'files',
    '--out', join(temp, 'export'), '--license', 'Apache-2.0'));
  assert(report.ok && report.images.length === 1 && !report.findings.length && !report.overrides.length);
  const { scope, chunks, sha256, stateRoot } = report.images[0];
  assert.equal(scope, 'files');
  assert.equal(chunks, names.length);
  renameSync(join(temp, 'export', 'files.v5'), pack);
  assert.equal(hash(pack), hash(join(output, 'files.v5')));
  writeFileSync(policy, read(join(output, 'policy.json')));
  writeFileSync(join(out, 'pin.json'), encode({ sha256, stateRoot }));
}

// Requests are sequential. Fail on errors, early EOF or a mismatched response ID.
async function search(pin) {
  const mounted = knolo('mount', 'add', 'sha256:' + pin.sha256, '--path', pack,
    '--policy', policy, '--config', mount, '--id', id, '--agent', agent,
    '--audit-dir', join(temp, 'audit'));
  assert(mounted.ok && mounted.principal === 'box:reader' && mounted.stateRoot === pin.stateRoot);
  const child = spawn(process.execPath, [mcp, '--config', mount],
    { ...options, stdio: ['pipe', 'pipe', 'inherit'] });
  const closed = once(child, 'close');
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  let seq = 0;
  async function request(method, params) {
    const notify = method === 'notifications/initialized';
    const msg = { jsonrpc: '2.0', method, params };
    if (!notify) msg.id = ++seq;
    child.stdin.write(JSON.stringify(msg) + '\n');
    if (notify) return;
    const line = await lines.next();
    assert(!line.done, 'Unexpected EOF from knolo-mcp');
    const reply = JSON.parse(line.value);
    assert.equal(reply.id, seq);
    assert(!reply.error && !reply.result.isError, JSON.stringify(reply.error ?? reply.result.content));
    return reply.result;
  }
  const call = async (name, args) =>
    (await request('tools/call', { name, arguments: args })).structuredContent;
  const hits = new Map();
  try {
    const hello = await request('initialize', {
      protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: id, version: '1.0.0' },
    });
    assert.equal(hello.serverInfo.version, '0.2.4');
    await request('notifications/initialized', {});
    const { tools } = await request('tools/list', {});
    assert.deepEqual(tools.map(t => t.name).sort(), ['knolo_get', 'knolo_search', 'knolo_status', 'knolo_verify']);
    assert(tools.every(t => t.annotations.readOnlyHint && !t.annotations.destructiveHint));
    for (const name of names) {
      const query = JSON.stringify(topics[name]);
      const result = await call('knolo_search', { query });
      assert.equal(result.hits.length, 1, query);
      const hit = result.hits[0];
      const { imageId, objectId, stateRoot, receiptId } = hit;
      assert.equal(imageId, id);
      assert.equal(stateRoot, pin.stateRoot);
      assert.equal(hit.match, 'all');
      assert.equal(result.receipts[0].receiptId, receiptId);
      const item = await call('knolo_get', { imageId, objectId, stateRoot });
      const body = read(join(temp, 'cards', name + '.md'));
      const source = 'cards/' + name + '.md';
      const header = 'source: ' + source + '\nlocator: lines 1-' + body.split('\n').length + '\n\n';
      assert.equal(item.content, header + body.trim(), 'MCP content mismatch for ' + source);
      assert.equal(hit.excerpt, item.content);
      hits.set(name, hit);
    }
  } finally {
    child.stdin.end();
    const [code] = await closed;
    assert.equal(code, 0, 'MCP process failed');
  }
  return hits;
}

function verify(pin, hits, saved) {
  const citations = {};
  const lines = ['Knolo Box 0.1.2 / CLI 6.2.11 / MCP 0.2.4 (stdio)', encode(pin)];
  for (const name of names) {
    const filename = name + '.bundle.json';
    const path = join(out, filename);
    const hit = hits.get(name);
    if (!saved) {
      const result = knolo('receipt', 'export', hit.receiptId, '--config', mount, '--out', path);
      assert(result.ok && !result.redactedCaller);
    }
    const { receipt, policy: rules } = json(path);
    assert.deepEqual(rules, json(policy));
    assert.equal(receipt.query, JSON.stringify(topics[name]));
    assert.equal(receipt.hitCount, 1);
    assert.equal(receipt.match, 'all');
    assert.equal(receipt.imageId, id);
    assert.equal(receipt.queryResult.planRoot, hit.planRoot);
    assert.equal(receipt.queryResult.resultRoot, hit.resultRoot);
    assert.deepEqual(receipt.returned, [{ objectId: hit.objectId, start: hit.start, end: hit.end }]);
    if (!saved) assert.equal(receipt.receiptId, hit.receiptId);
    lines.push('knolo_search ' + receipt.query + ' -> cards/' + name + '.md', hit.objectId);
    for (const verb of ['verify', 'cite']) {
      const raw = run(cli, 'receipt', verb, path, '--pack', pack);
      const value = JSON.parse(raw);
      if (verb === 'verify') {
        assert(value.ok && value.decision === 'allow' && value.integrity === 'record-and-replay');
        assert.equal(value.receiptId, receipt.receiptId);
        assert.equal(value.byteSha256, pin.sha256);
        assert.equal(value.stateRoot, pin.stateRoot);
      } else {
        assert.equal(value.bundleSha256, 'sha256-' + hash(path));
        assert.deepEqual(value.pack, { byteSha256: pin.sha256, stateRoot: pin.stateRoot });
        citations[name] = { card: 'cards/' + name + '.md', query: receipt.query,
          objectId: hit.objectId, bundle: 'evidence/' + filename, cite: value };
      }
      const dest = join(out, name + '.' + verb + '.json');
      if (saved) assert.equal(read(dest), raw);
      else writeFileSync(dest, raw);
      lines.push('$ knolo receipt ' + verb + ' ' + filename + ' --pack files.v5', raw);
    }
  }
  const log = lines.join('\n');
  const trace = join(out, 'replay.txt');
  if (saved) assert.equal(read(trace), log);
  else writeFileSync(trace, log);
  if (mode !== 'answer') console.log(log);
  return citations;
}

async function main() {
  mkdirSync(out);
  mkdirSync(join(temp, 'cards'));
  for (const name of names) {
    const file = name + '.md';
    const src = join(cards, file);
    assert(lstatSync(src).isFile(), 'Expected a regular file: ' + file);
    writeFileSync(join(temp, 'cards', file), read(src));
  }
  const saved = mode === 'test' || mode === 'answer';
  if (saved) {
    const files = ['files.v5', 'pin.json', 'policy.json', 'replay.txt',
      ...names.flatMap(n => ['bundle', 'verify', 'cite'].map(k => n + '.' + k + '.json'))];
    for (const file of files) {
      const src = join(evidence, file);
      assert(lstatSync(src).isFile());
      writeFileSync(join(out, file), readFileSync(src));
    }
  } else {
    build();
  }
  const pin = json(join(out, 'pin.json'));
  assert.equal(hash(pack), pin.sha256);
  const image = knolo('verify', pack);
  assert(image.verified && image.version === 5 && image.stateRoot === pin.stateRoot);
  if (mode === 'replay') {
    assert.deepEqual(pin, json(join(evidence, 'pin.json')), 'Rebuild changed the pin');
    assert.equal(hash(join(evidence, 'files.v5')), pin.sha256);
  }
  const citations = verify(pin, await search(pin), saved);
  if (mode === 'answer' || mode === 'test') {
    const custom = mode === 'answer' && process.argv[3];
    const report = answer(json(custom || join(root, 'case.json')), citations);
    if (!custom) {
      assert.equal(report.calculation.trial.margin, 0);
      assert.equal(report.calculation.recommended.rate, 16);
      assert.equal(report.calculation.recommended.margin, 4);
      assert.deepEqual(report.method.chooseRate.cite, json(join(evidence, 'cadence.cite.json')));
    }
    if (mode === 'answer') {
      console.log(encode(report));
      return;
    }
  }
  // Only portable, explicitly produced files leave the isolated working directory.
  // Absolute config paths, audit files and raw Box reports stay in the session.
  if (mode === 'record') {
    for (const file of readdirSync(out)) {
      const path = join(out, file);
      assert(!readFileSync(path).includes(Buffer.from(root)));
      renameSync(path, join(evidence, file));
    }
  }
  console.log(mode + ' passed. Five verified queries. Integrity does not establish scientific truth.');
}

try {
  await main();
} finally {
  assert.equal(dirname(temp), evidence);
  rmSync(temp, { recursive: true, force: true });
}
