const fs = require("node:fs");

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const inputName = fs.readdirSync(inputDir)[0];
const dot = inputName.lastIndexOf(".");
const id = dot > 0 ? inputName.slice(0, dot) : inputName;

// latin1 maps bytes 0-255 to code points 0-255 one-to-one, so every byte
// that is not part of an ASCII match round-trips exactly. Multi-byte UTF-8
// sequences consist of bytes >= 0x80: non-word characters for \b and
// unmatched by the ASCII-only patterns, exactly as after UTF-8 decoding.
let text = fs.readFileSync(inputDir + "/" + inputName).toString("latin1");

// Pass 1: API keys. The native regex engine filters on the s/p/m start
// characters, so this scan is already cheap.
text = text.replace(/(?:sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g, "[KEY]");

// Pass 2: emails. The brief's regex is slow here because its local-part
// class matches most of a log line, so the engine retries a greedy run at
// nearly every position. Instead anchor on "@" (native indexOf) and expand
// each candidate by hand, which is equivalent:
//  - For a match, the local part is the maximal run of local characters
//    ending at the "@", but never reaching back before the end of the
//    previous match (the regex resumes its search there).
//  - The domain is the maximal run of domain characters after the "@";
//    the regex's greedy domain plus backtracking picks the rightmost dot
//    that has at least one domain character before it and at least two
//    letters after it, and the match ends after that letter run.
//  - If a candidate "@" fails, no match can start inside its local run
//    (same "@", same domain), and the next "@" is at or after the end of
//    the domain run (domain characters exclude "@"), so the search can
//    jump straight there; a later match may still start inside that run,
//    which the backward local expansion from the next "@" finds.
const LOCAL = new Uint8Array(256);
const DOMAIN = new Uint8Array(256);
const LETTER = new Uint8Array(256);
for (let c = 48; c <= 57; c++) { LOCAL[c] = 1; DOMAIN[c] = 1; }
for (let c = 65; c <= 90; c++) { LOCAL[c] = 1; DOMAIN[c] = 1; LETTER[c] = 1; }
for (let c = 97; c <= 122; c++) { LOCAL[c] = 1; DOMAIN[c] = 1; LETTER[c] = 1; }
LOCAL[46] = LOCAL[95] = LOCAL[37] = LOCAL[43] = LOCAL[45] = 1; // . _ % + -
DOMAIN[46] = DOMAIN[45] = 1; // . -

{
  const t = text;
  const n = t.length;
  let parts = null;
  let last = 0;
  let search = 0;
  let at;
  while ((at = t.indexOf("@", search)) !== -1) {
    let s = at;
    while (s > last && LOCAL[t.charCodeAt(s - 1)]) s--;
    if (s === at) {
      search = at + 1;
      continue;
    }
    let j = at + 1;
    let dotPos = -1;
    while (j < n) {
      const c = t.charCodeAt(j);
      if (!DOMAIN[c]) break;
      if (c === 46 && j > at + 1 && LETTER[t.charCodeAt(j + 1)] && LETTER[t.charCodeAt(j + 2)]) {
        dotPos = j;
      }
      j++;
    }
    if (dotPos === -1) {
      search = j;
      continue;
    }
    let e = dotPos + 1;
    while (e < n && LETTER[t.charCodeAt(e)]) e++;
    if (parts === null) parts = [];
    parts.push(t.slice(last, s), "[EMAIL]");
    last = e;
    search = j;
  }
  if (parts !== null) {
    parts.push(t.slice(last));
    text = parts.join("");
  }
}

// Pass 3: card numbers.
text = text.replace(/\b(?:\d{4}[- ]?){3}\d{4}\b/g, "[CARD]");

fs.mkdirSync(outputDir, { recursive: true });
const outputPath = outputDir + "/" + id + ".out";
fs.writeFileSync(outputPath, Buffer.from(text, "latin1"));
try {
  fs.chmodSync(outputPath, 0o644);
} catch {
  // Output content matters; permission tightening is best-effort.
}
