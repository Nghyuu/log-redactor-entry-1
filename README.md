# Fastest Log Secret Redactor

[![make.fun bounty](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![rank](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/Nghyuu/log-redactor-entry-1/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![reward](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/Nghyuu/log-redactor-entry-1/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)

Reads the only file in `$MAKEFUN_INPUT_DIR` (fallback `/input`), masks API
keys, email addresses and card numbers in that order, and writes
`<id>.out` to `$MAKEFUN_OUTPUT_DIR` (fallback `/output`), leaving every
other byte unchanged.

Approach: the input is handled as latin1 so bytes round-trip exactly
(all three patterns are ASCII-only). Keys and cards use the native regex
engine, which filters well on their starting characters. Emails use a
hand-written scanner anchored on `@` via `indexOf`, expanding the local
part backwards and the domain forwards, because the email regex retries
a greedy local-part run at nearly every position in a log line. The
scanner reproduces the regex's leftmost-match, greedy-domain and
resume-after-match behaviour exactly, including cases such as
`a@b.co1`, `a@b.com.x@y.org` and a key inside an email address.

Run with Node.js 22: `node main.ts`
