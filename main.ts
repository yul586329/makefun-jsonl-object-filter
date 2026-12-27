import { readFileSync } from 'node:fs';

// Keep only lines that parse as a JSON object (not array / null / scalar).
// Input is file argv[2] if given, else stdin. Kept lines are emitted as
// their original bytes and always end with \n: a CRLF stays CRLF, and a
// final kept line without a newline gains one.
const buf: Buffer = readFileSync(process.argv[2] ?? 0);
const kept: Buffer[] = [];

let start = 0;
while (start < buf.length) {
  const nl: number = buf.indexOf(0x0a, start);
  const end: number = nl === -1 ? buf.length : nl + 1; // segment incl. LF
  const segment: Buffer = buf.subarray(start, end);
  try {
    const value: unknown = JSON.parse(segment.toString('utf8'));
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      kept.push(segment);
      if (segment[segment.length - 1] !== 0x0a) kept.push(Buffer.from('\n'));
    }
  } catch {
    // not JSON: drop the line
  }
  start = end;
}

process.stdout.write(Buffer.concat(kept));
