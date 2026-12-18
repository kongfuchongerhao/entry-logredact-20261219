# entry-logredact-20261219

[![make.fun · u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![rank](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/kongfuchongerhao/entry-logredact-20261219/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![reward](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/kongfuchongerhao/entry-logredact-20261219/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)

Fastest log secret redactor for the
[make.fun bounty](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f):
mask API keys (`sk_`/`pk_`/`mfk_…`), email addresses and 16-digit card
numbers in the brief's exact order, leaving every other byte untouched.

The log is handled as latin1 bytes (every pattern character is ASCII
and non-ASCII bytes fall in no pattern class, so this is byte-for-byte
identical to working on the decoded UTF-8 text). Keys and cards are
single native regex replaces; emails — the pass whose greedy
local-part class makes a regex backtrack at almost every word
character — are scanned anchored on `@` with byte-class tables,
reproducing the regex's leftmost greedy semantics exactly (maximal
local run before the `@`, rightmost usable dot in the maximal domain
run) at a cost proportional to the number of `@` signs.

## Run it

```sh
node main.ts
```

Reads the single log in `/input/<id>.in`, writes the sanitized log to
`/output/<id>.out` (override with `MAKEFUN_INPUT_DIR` /
`MAKEFUN_OUTPUT_DIR`).
