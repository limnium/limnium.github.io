---
title: "The AI assistant and the policy engine: streaming, history, tools and guardrails"
description: "Limnium's opt-in AI assistant went from one bounded prompt to streaming answers, an eight-turn history and a capped read-only tool loop, drivable through daemon IPC and the desktop app — every step advisory under the Trust law. The same stretch completed the policy engine: an enforced free-space floor, dedup-aware reclamation in the what-if projection, day-scoped bandwidth windows with per-window rates, a separate anomaly cadence, and desktop legal-hold management."
author: "Limnium"
date: 2026-12-28
publishedAt: "2026-12-28T05:37:08+08:00"
subjects:
  - Limnium
  - AI
  - Policy
---

Limnium's AI assistant arrived on 18 December as one bounded prompt and one
structured answer, and by 22 December it streamed, remembered eight turns, and
could call four read-only tools inside a hard request budget. Four site posts are
folded into this page; each former URL redirects to its entry at the end.

The through-line is not capability but constraint. Every step kept the same
shape: the model is untrusted input, its output is validated against the exact
universe Limnium sent, nothing is deleted or moved without an exact plan id, and
prompts carry paths and metadata — never file contents. The safety model those
rules come from is explained once, in the standalone
[Trust law, confirmation, and vault-backed undo](/blog/2026-12-19-trust-law-safe-cleanup/)
post; this page records what shipped.

The same stretch completed the policy engine, which is the other half of letting
a daemon act unattended: a free-space floor enforced before snapshots, reclamation
modelled the way dedup actually behaves, bandwidth windows scoped to days and
rates, and a maintenance cadence of its own. Evidence lives in the
[0.1.0 release notes](https://github.com/limnium/limnium/releases/tag/v0.1.0)
and the repository's [AI guide](https://github.com/limnium/limnium/blob/main/docs/ai.md)
and [policy guide](https://github.com/limnium/limnium/blob/main/docs/policy.md).

## Bring your own endpoint

`limnium ai config` accepts any OpenAI-compatible chat-completions URL. Local
model servers are first-class — Ollama on loopback port 11434, LM Studio on
1234, llama.cpp, or vLLM, all over `http://127.0.0.1` (or `localhost`, `[::1]`).
Remote endpoints must use `https://`: the in-process pure-Rust TLS client
(rustls 0.23 with a pure-Rust crypto provider and Mozilla roots) verifies
certificates and hostnames with no skip-verify switch. Plain `http://` to any
other host is refused unless you explicitly set `--allow-insecure-http` for a
trusted LAN server, and URL userinfo is rejected.

Credentials are stored only as `env:VAR` or `file:PATH` references — and later
as `keychain:SERVICE/ACCOUNT` references. The secret is resolved in memory at
call time, never written to `ai.json`, never printed in config output or
previews, and redacted from errors. With no key reference set, no Authorization
header is sent.

Nothing is on by default. The default build stays air-gapped: no request is made
until you configure an endpoint and run a command that sends one, and every
model-capable command accepts `--dry-run`, which prints a redacted request
preview and makes zero network calls.

```sh
limnium ai config --endpoint http://127.0.0.1:11434/v1/chat/completions \
  --model llama3.1 --clear-key
limnium ai test --dry-run --json
limnium ai ask "how are my snapshots growing?" --context --json
```

## Three bounded jobs, all advisory

The assistant was given three jobs and no others: duplicate review, folder
organization plans, and read-only Q&A over vault and space summaries.

`limnium ai duplicates --path ~/Pictures` runs the same read-only scanner as
`limnium duplicates scan`, then sends a bounded digest of clusters — ids, kinds,
evidence, policy suggestions, and member paths with sizes and timestamps, never
file contents. The reply is validated strictly: every sent cluster id appears
exactly once, keep and delete entries are exact sent paths, keep is non-empty and
disjoint from delete, confidence is between 0 and 1, reasons are non-empty, and
extra keys are rejected. Any violation is a clear error, not a partial result.
Exact clusters get `trust: "exact"`, which can feed the existing confirmed
`duplicates cleanup` → `reclaim execute` flow; near and perceptual clusters are
`review_required`. Suggestions are always advisory (`advisory: true`) and the
command never deletes or moves a file.

The folder organizer is the most concrete piece. `limnium ai organize plan
~/Downloads` inventories regular files (metadata only, capped at 500 by default)
and asks for strict JSON moves. The core validates every path: relative
forward-slash paths only, no escaping the root, no overwrites, no symlink
ancestors. The canonical plan carries a SHA-256-prefix `plan_id`.
`apply --confirm <plan_id>` revalidates the filesystem, takes a pre-organize
vault snapshot by default, and journals every same-root rename. `undo` reverses
applied moves and removes only empty directories the plan created, stopping with
a conflict report rather than clobbering user data.

## Privacy and cost honesty

Prompts carry paths and metadata — never file contents. Context is
deterministically bounded: 16 KiB for `ai ask`, 64 KiB for the duplicate digest,
256 KiB for the organizer inventory. Live calls report token usage and, when
usage and configured per-million prices are both available,
`estimated_cost_usd`; if the endpoint omits usage, cost stays unset rather than
guessed. `max_requests_per_call` defaults to 1 and caps each command. The model
is untrusted input: review plans before confirming.

## Into the daemon and the desktop app

Every `limnium ai` command became drivable through `limniumd`
(`limnium --daemon ai config|test|ask|duplicates|organize plan|apply|undo`),
with serde-defaulted IPC requests and the same deterministic, redacted JSON
replies
([#149](https://github.com/limnium/limnium/pull/149)). The GPUI app is a client
of that IPC: **Settings → AI assistant** configures the endpoint, model,
credential reference, output budget, and JSON mode, with a dry-run preview and a
live **Test connection**. **Review** gained **Ask AI for review (advisory)** with
Trust-law badges (`EXACT · advisory` versus `REVIEW REQUIRED · advisory`),
bounded keep and delete lists, confidence, and usage and cost. **Explorer → Live
disk** gained an AI folder organizer panel with dry run, a bounded plan summary,
**Apply** gated on typing the exact plan id, a pre-organize vault snapshot toggle
on by default, and **Undo journaled moves**. Nothing is deleted or moved, and
sample data shows the surfaces as unavailable.

## Q&A, snapshot review, and organizer integrity

The Q&A panel in **Settings → AI assistant** is read-only: ask a question,
optionally include vault status and snapshot metadata as context, optionally give
a path for a bounded space-scan summary, then run **Ask AI · dry run** (a
redacted preview that sends nothing) or **Ask AI**. The reply is one bounded
answer — 4,000 characters on screen — with usage and estimated cost, over the
same `ai-ask` daemon IPC as `limnium ai ask`
([#150](https://github.com/limnium/limnium/pull/150)). It never mutates anything
and never sends file contents.

AI duplicate review (`limnium ai duplicates` and **Review → duplicates**) then
learned the scanner's own snapshot flags: live paths, vault snapshots only
(`--from-snapshots`, all or a `--seq` set), or live plus snapshots
(`--include-snapshots`). Snapshot members stay immutable and are never cleanup
candidates.

The organizer also acquired content integrity. Each source file's SHA-256
fingerprint is recorded at plan time — streamed locally, never sent to the model
— and included in `plan_id`. `apply` re-checks every recorded fingerprint before
the first move and again before each rename, refusing a modified source with a
fingerprint mismatch. Legacy plans without fingerprints still load and keep the
existence, type, and absence checks.

## Streaming

`limnium ai ask --stream` and `limnium ai chat --stream` stream chat-completions
over SSE with an incremental pure-Rust HTTP reader — chunked or content-length,
`[DONE]`, bounded redacted error snippets, limiter and timeout aware. With
`--json`, deltas go to stderr while stdout stays one JSON report; without it,
deltas print as they arrive. Usage and cost are recorded only when the endpoint
reports them in-stream, never guessed
([#179](https://github.com/limnium/limnium/pull/179)).

Streaming was direct-mode only at first, because daemon IPC was single-reply.
The next release made it work everywhere: `Request::AiAsk` gained a
serde-defaulted `stream` field, and with `stream: true` the daemon writes
newline-delimited `{"ok":true,"delta":"…"}` frames followed by one final
`{"ok":true,"result":…}` (or error) frame, releasing all daemon and vault locks
before the model call. A new `ipc::call_streaming` client backs
`limnium --daemon ai ask --stream` and `--daemon ai chat --stream`. In the
desktop app, live asks stream their partial answer into the panel
(generation-gated, bounded to 4,000 characters on screen) and then apply the
final report, history, tool trace, and usage and cost; dry runs remain previews,
and usage and cost stay unset when a streaming endpoint reports none
([#183](https://github.com/limnium/limnium/pull/183)).

## Bounded conversation history

`AskHistoryTurn` history is bounded to 8 turns and 16 KiB — answers truncated at
4,000 characters, overlong questions rejected — included deterministically in
prompts and previews, and carried over IPC (`ai-ask` gained serde-defaulted
`history` and `tools`). On the CLI: `limnium ai ask --history-file FILE`, and the
interactive multi-turn `limnium ai chat` REPL with `/clear`, `/exit`, `/quit`, and
EOF, plus `--include-vault`, `--path`, `--tools`, `--stream`, `--dry-run`, and
`--json` NDJSON output; `--daemon` sends per-turn IPC. The desktop Q&A panel
keeps a bounded transcript, sends it with each ask, and adds **Clear
conversation**.

## A read-only tool loop

`--tools` runs an OpenAI-compatible function-calling loop over four strictly
local read-only tools that operate only on the already-bounded `AskContext`
metadata: `find_snapshots`, `list_space_directories`, `list_largest_files`, and
`context_overview`. Each has a strict JSON schema and strict argument validation
(`deny_unknown_fields`, type and range checks) and returns a deterministic,
bounded JSON result; unknown tools or invalid arguments are answered with a
bounded error tool message and never executed. The caps are 4 tool calls per
response and 8 per command, with `max_requests_per_call` as the hard request
budget — it needs at least 2 for a loop, raised with `limnium ai config
--max-requests-per-call`. `AiAskReport.tool_calls` records `name`,
`arguments_digest`, `result_bytes`, and an optional `error`, and the GUI gets an
**Allow read-only tools** toggle and a trace display.

That release rejected `--stream` together with `--tools`, and the next one
removed the restriction: the SSE accumulator parses
`choices[0].delta.tool_calls` (index-keyed id, name, and argument-fragment
accumulation), forwards content deltas, executes the read-only metadata tools,
and continues the bounded loop until a final streamed answer — under the same
4-per-response and 8-per-call caps and the same `max_requests_per_call` budget.

## The policy engine completes

Four policy behaviours landed in the same stretch, and one of them stops a
backup rather than warning about it
([#178](https://github.com/limnium/limnium/pull/178)).

**The free-space floor is enforced.** `guardrails.min_free_space_bytes` is now a
pre-snapshot volume check: the daemon measures available space on the vault
volume before a scheduled or manual snapshot and, below the floor, skips the
snapshot with a `snapshot-skipped` telemetry event (`reason:
"min_free_space"`, available and required bytes) and a `low_space` alert — no
in-progress state, and the snapshot closure is never invoked. `limnium backup`
refuses with `PolicyRefused` when `policy.json` sets a floor that is not met. A
measurement failure is telemetry-only and fails open.

**Reclamation is modelled the way dedup behaves.** The what-if projection's
retention simulation now models unique bytes introduced per synthetic snapshot
and per-source carry-forward dedup, so pruning reclaims only bytes that no kept
snapshot still references — under GFS that is typically zero while newer
snapshots are kept, which is the honest dedup result. Reclaimed bytes reduce the
stored-byte and cost trajectory (`RetentionYear.reclaimed_bytes` and
`live_unique_bytes`, `RetentionProjection.reclaimed_bytes`,
`live_unique_bytes`, and `unique_bytes_introduced`, and
`YearProjection.reclaimed_bytes`), and `limnium policy plan`/`explain` prints
`reclaimed … · live unique …`.

**Bandwidth windows are day-scoped and rate-scoped.** `daemon.json` limits can
express UTC weekday scopes (`mon` through `sun`, with wrapping windows attributed
to their start day) and per-window upload and download rates. Windows with no
rates remain pause windows, pause windows win over rate overrides, and the first
declared matching override wins per direction. Old limits JSON loads and
serializes unchanged. `limnium policy apply` maps every `bandwidth.windows` entry
— days and kbps-to-bps rates included — with no "not mapped" warnings, and legacy
migration maps days and rates too.

**Anomaly scans have their own cadence.** `maintenance.anomaly_every_days`
defaults to the audit cadence and `0` disables it, driving the anomaly
maintenance action independently of `audit_every_days`; `policy explain` shows
it, and existing policy files load unchanged.

Policy bandwidth also gained `bandwidth.burst_bytes`, the token-bucket burst
size — validated greater than zero, omitted from JSON when unset, migrated from
legacy `daemon.json` `limits.burst_bytes`, and applied back to daemon limits by
`policy apply`, preserving the existing value when unset. And the desktop Policy
screen gained a **Legal holds** view: current holds as sorted chips, the latest
anomaly summary (incidents, severity, recommended sequence), and pin or release
through the existing `holds`/`holds-set` IPC with an optional dry-run preview,
beside the CLI twins `limnium hold list|add|remove`
([#184](https://github.com/limnium/limnium/pull/184)).

## What the assistant is not

The organizer handles same-root, same-filesystem file moves only — no directory
moves, no cross-device moves, no deletions. Duplicate review covers only the sent
cluster universe. Apply revalidates existence and type rather than content hashes
for legacy plans, and the check-then-rename window is not atomic against a racing
writer. Only the top-level `ai` command description is localized; subcommand
output and the AI GUI panels are English. And model judgment can still be wrong,
which is why every action stays advisory or explicitly confirmed and why an
operator who configures a remote endpoint is still sending paths and metadata to
that endpoint — never file contents.

## Where the rest of the wave went

The native `serve` TLS and mTLS, the OS-keychain credential references, and the
SFTP expansion that rode along in these posts are in
[Every provider in pure Rust](/blog/2026-12-28-providers-pure-rust-transports/).
The Linux and Windows notifications, the AppImage, and the packaging work are in
[One codebase, three desktops](/blog/2026-12-28-desktop-platforms-packages/).
The perceptual codec edges — TIFF palette depths, MACE audio, HDR tone mapping —
are in
[Space, duplicates and safe cleanup](/blog/2026-12-28-space-duplicates-cleanup/).
The Spotlight importer from the policy post is in
[One codebase, three desktops](/blog/2026-12-28-desktop-platforms-packages/).

## The posts folded into this page

- <span id="ai-opt-in"></span>**Limnium is now AI-enabled: bring your own model
  to review duplicates and organize folders** — 2026-12-18 — endpoint rules,
  credential references, `--dry-run`, advisory duplicate review, the organizer
  plan/apply/undo cycle, and what was not there yet.
- <span id="ai-daemon-gui"></span>**AI in the daemon and GUI, native serve TLS,
  OS-keychain credentials, and an expanded SFTP provider** — 2026-12-20 — the AI
  commands over daemon IPC and the Settings, Review, and Explorer panels. Native
  `serve` TLS, keychain references, and the SFTP expansion are in
  [Every provider in pure Rust](/blog/2026-12-28-providers-pure-rust-transports/);
  Linux and Windows notifications and the AppImage are in
  [One codebase, three desktops](/blog/2026-12-28-desktop-platforms-packages/).
- <span id="ai-qa"></span>**AI Q&A, serve mTLS with live reload, SFTP host
  certificates and Match blocks, and HDR perceptual dedup** — 2026-12-20 — the
  read-only Q&A panel, snapshot duplicate review, and organizer fingerprints.
  Serve mTLS and live reload, and the SFTP host certificates, are in
  [Every provider in pure Rust](/blog/2026-12-28-providers-pure-rust-transports/);
  the HDR and TIFF palette work is in
  [Space, duplicates and safe cleanup](/blog/2026-12-28-space-duplicates-cleanup/).
- <span id="ai-streaming"></span>**Policy engine completion, AI
  streaming/history/tools, and the Spotlight import extension** — 2026-12-22 —
  SSE streaming, bounded history, the read-only tool loop, and the four policy
  behaviours above. The Spotlight importer is in
  [One codebase, three desktops](/blog/2026-12-28-desktop-platforms-packages/).
