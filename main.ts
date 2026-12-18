// Fastest Log Secret Redactor: mask API keys, emails and card numbers,
// in the brief's exact order, leaving every other byte untouched.
//
//   (1) /(sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g            -> [KEY]
//   (2) /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g -> [EMAIL]
//   (3) /\b(?:\d{4}[- ]?){3}\d{4}\b/g                -> [CARD]
//
// Input is valid UTF-8 (<= 4 MiB, no BOM/NUL) and every character the
// patterns name is ASCII, while non-ASCII bytes are all >= 0x80 and so
// belong to no pattern class and are non-word for \b. Working on the
// latin1 view of the raw bytes is therefore byte-for-byte identical to
// working on the decoded text, without paying UTF-8 decode/encode.
//
// Passes (1) and (3) are single native regex replaces (V8 scans those
// patterns in C++). Pass (2) is the expensive one as a regex: the
// greedy local-part class makes the engine backtrack at almost every
// word character. Instead it is anchored on '@' via indexOf:
//   * the local part of a match ending at a given '@' is forced to be
//     the maximal run of local-part characters right before it
//     (leftmost match wins, and '@' itself is not a local character,
//     so no match for this '@' can start earlier than that run, and
//     the run is bounded below by the end of the previous match);
//   * the domain part is the maximal run of [A-Za-z0-9.-] after '@',
//     and regex backtracking of the greedy domain class picks the
//     rightmost '.' inside that run that still has >= 2 letters
//     after it (the match then ends after that letter run);
//   * if a candidate '@' fails, no match can start at or before it
//     using a later '@' either (a local part cannot contain '@'),
//     so scanning resumes right after it.
// That is exactly the leftmost, non-overlapping, greedy semantics of
// the email regex, at a cost proportional to the number of '@' signs
// plus the lengths of the matches, not the size of the log.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const KEY_RE = /(?:sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g;
const CARD_RE = /\b(?:\d{4}[- ]?){3}\d{4}\b/g;

// Byte-class tables for the email pass (indexed by latin1 code unit).
const LOCAL = new Uint8Array(256); // [A-Za-z0-9._%+-]
const DOMAIN = new Uint8Array(256); // [A-Za-z0-9.-]
const ALPHA = new Uint8Array(256); // [A-Za-z]
for (let b = 0; b < 256; b++) {
  const alpha = (b >= 65 && b <= 90) || (b >= 97 && b <= 122);
  const digit = b >= 48 && b <= 57;
  ALPHA[b] = alpha ? 1 : 0;
  LOCAL[b] = alpha || digit || b === 46 || b === 95 || b === 37 || b === 43 || b === 45 ? 1 : 0;
  DOMAIN[b] = alpha || digit || b === 46 || b === 45 ? 1 : 0;
}

function redactEmails(s) {
  let out = null;
  let last = 0;
  let pos = 0;
  const n = s.length;
  for (;;) {
    const at = s.indexOf('@', pos);
    if (at < 0) break;
    let start = at;
    while (start > last && LOCAL[s.charCodeAt(start - 1)]) start--;
    if (start === at) {
      pos = at + 1;
      continue;
    }
    let domainEnd = at + 1;
    while (domainEnd < n && DOMAIN[s.charCodeAt(domainEnd)]) domainEnd++;
    let end = -1;
    // Rightmost '.' with at least one domain character before it and
    // at least two letters after it: the regex's backtracking choice.
    for (let p = domainEnd - 1; p > at + 1; p--) {
      if (s.charCodeAt(p) !== 46) continue;
      let q = p + 1;
      while (q < n && ALPHA[s.charCodeAt(q)]) q++;
      if (q - p - 1 >= 2) {
        end = q;
        break;
      }
    }
    if (end < 0) {
      pos = at + 1;
      continue;
    }
    if (out === null) out = [];
    out.push(s.slice(last, start), '[EMAIL]');
    last = end;
    pos = end;
  }
  if (out === null) return s;
  out.push(s.slice(last));
  return out.join('');
}

const name = readdirSync(inputDir).find((f) => f.endsWith('.in')) ?? readdirSync(inputDir)[0];
const id = name.replace(/\.in$/, '');
const text = readFileSync(`${inputDir}/${name}`).toString('latin1');
const redacted = redactEmails(text.replace(KEY_RE, '[KEY]')).replace(CARD_RE, '[CARD]');
mkdirSync(outputDir, { recursive: true });
writeFileSync(`${outputDir}/${id}.out`, Buffer.from(redacted, 'latin1'));
