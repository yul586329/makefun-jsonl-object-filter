// Works in both CommonJS and ESM (.ts module type follows package.json);
// getBuiltinModule exists since Node 22.3, require is the fallback.
const fs = process.getBuiltinModule ? process.getBuiltinModule('fs') : require('fs');
const buf = fs.readFileSync(process.argv[2]);
const out = [];
const NL = Buffer.from('\n');
let start = 0;
while (start <= buf.length) {
  let end = buf.indexOf(10, start);
  if (end === -1) end = buf.length;
  if (end > start) {
    // Cheap prefilter: a JSON object, ignoring surrounding whitespace,
    // must start with '{' and end with '}'. Anything else is discarded
    // without paying for JSON.parse. Candidates are fully validated.
    let a = start, b = end - 1;
    while (a <= b && (buf[a] === 32 || buf[a] === 9 || buf[a] === 13)) a++;
    while (b >= a && (buf[b] === 32 || buf[b] === 9 || buf[b] === 13)) b--;
    if (a <= b && buf[a] === 123 && buf[b] === 125) {
      try {
        const v = JSON.parse(buf.toString('utf8', start, end));
        if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
          out.push(buf.subarray(start, end), NL);
        }
      } catch {}
    }
  }
  if (end === buf.length) break;
  start = end + 1;
}
if (out.length) process.stdout.write(Buffer.concat(out));
