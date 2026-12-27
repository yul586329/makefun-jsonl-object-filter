import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const main = fileURLToPath(new URL('./main.ts', import.meta.url));

function run(input) {
  const res = spawnSync(process.execPath, [main], { input: Buffer.from(input) });
  assert.equal(res.status, 0, res.stderr?.toString());
  return res.stdout;
}

const cases = [
  ['', ''],
  ['{"a":1}\n', '{"a":1}\n'],
  ['{}\n', '{}\n'],
  ['[1,2]\nnull\n42\n"text"\ntrue\n', ''], // arrays / null / scalars dropped
  ['not json\n{"a":}\n{"b":2} extra\n', ''], // unparseable dropped
  ['\n\n{"a":1}\n\n', '{"a":1}\n'], // blank lines dropped
  // Original bytes: spacing, key order, duplicate keys, escapes untouched.
  ['{  "b" : 2 , "a" : "\\u4f60\\u597d" }\n', '{  "b" : 2 , "a" : "\\u4f60\\u597d" }\n'],
  ['{"a":1,"a":2}\n', '{"a":1,"a":2}\n'],
  ['  {"a":1}  \n', '  {"a":1}  \n'], // surrounding spaces are valid JSON padding
  ['{"a":{"nested":[1,{"x":null}]}}\n', '{"a":{"nested":[1,{"x":null}]}}\n'],
  ['{"a":1}\r\n[1]\r\n{"b":2}\r\n', '{"a":1}\r\n{"b":2}\r\n'], // CRLF preserved
  ['{"a":1}\n{"b":2}', '{"a":1}\n{"b":2}\n'], // missing trailing newline is added
  ['[1]\n{"b":2}', '{"b":2}\n'],
  ['{"a":1}', '{"a":1}\n'],
];

for (const [input, expected] of cases) {
  assert.deepEqual(run(input), Buffer.from(expected), JSON.stringify(input));
}
// File argument argv[2] instead of stdin.
const dir = mkdtempSync(join(tmpdir(), 'jsonl-'));
const file = join(dir, 'in.jsonl');
writeFileSync(file, '{"a":1}\r\n[1]\n{"b":2}');
const fileRes = spawnSync(process.execPath, [main, file], { input: Buffer.from('{"ignored":true}\n') });
assert.equal(fileRes.status, 0, fileRes.stderr?.toString());
assert.deepEqual(fileRes.stdout, Buffer.from('{"a":1}\r\n{"b":2}\n'));

console.log(`jsonl-filter: ${cases.length + 1} cases passed`);
