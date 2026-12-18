---
title: "Limnium is now AI-enabled: bring your own model to review duplicates and organize folders"
description: "Limnium's opt-in AI assistant uses any OpenAI-compatible endpoint — local Ollama or LM Studio over loopback HTTP, or a remote HTTPS gateway — to review duplicate clusters, propose validated folder organization plans with vault-backed undo, and answer read-only questions about vault state. Prompts carry paths and metadata, never file contents."
author: "Limnium"
date: 2026-12-18
subjects:
  - Limnium
  - AI
  - Duplicates
  - Privacy
---

Limnium can ask an OpenAI-compatible chat-completions endpoint for help with
three bounded jobs: duplicate review, folder organization plans, and read-only
Q&A over vault and space summaries. None of it is on by default. The default
build stays air-gapped: no request is made until you configure an endpoint and
run a command that sends one. Every model-capable command also accepts
`--dry-run`, which prints a redacted request preview and makes zero network
calls.

## Bring your own endpoint

`limnium ai config` accepts any OpenAI-compatible chat-completions URL. Local
model servers are first-class — Ollama on loopback port 11434, LM Studio on
1234, llama.cpp, or vLLM, all over `http://127.0.0.1` (or `localhost`,
`[::1]`). Remote endpoints must use `https://`: the in-process pure-Rust TLS
client (rustls 0.23 with a pure-Rust crypto provider and Mozilla roots)
verifies certificates and hostnames with no skip-verify switch. Plain `http://`
to any other host is refused unless you explicitly set `--allow-insecure-http`
for a trusted LAN server, and URL userinfo is rejected.

Credentials are stored only as `env:VAR` or `file:PATH` references. The secret
is resolved in memory at call time, never written to `ai.json`, never printed
in config output or previews, and redacted from errors. With no key reference
set, no Authorization header is sent.

```sh
limnium ai config --endpoint http://127.0.0.1:11434/v1/chat/completions \
  --model llama3.1 --clear-key
limnium ai test --dry-run --json
limnium ai ask "how are my snapshots growing?" --context --json
```

## Advisory review under the Trust law

`limnium ai duplicates --path ~/Pictures` runs the same read-only scanner as
`limnium duplicates scan`, then sends a bounded digest of clusters: ids, kinds,
evidence, policy suggestions, and member paths with sizes and timestamps — never
file contents. The reply is validated strictly: every sent cluster id appears
exactly once, keep and delete entries are exact sent paths, keep is non-empty
and disjoint from delete, confidence is between 0 and 1, reasons are non-empty,
and extra keys are rejected. Any violation is a clear error, not a partial
result.

The Trust law still applies. Suggestions are advisory (`advisory: true`) and
this command never deletes or moves files. Exact clusters get `trust: "exact"`,
which can feed the existing confirmed `duplicates cleanup` → `reclaim execute`
flow; near and perceptual clusters are `review_required`.

The folder organizer is the most concrete piece. `limnium ai organize plan
~/Downloads` inventories regular files (metadata only, capped at 500 by
default) and asks for strict JSON moves. Core validates every path: relative
forward-slash paths only, no escaping the root, no overwrites, no symlink
ancestors. The canonical plan carries a SHA-256-prefix `plan_id`.
`apply --confirm <plan_id>` revalidates the filesystem, takes a pre-organize
vault snapshot by default, and journals every same-root rename. `undo` reverses
applied moves and removes only empty directories the plan created, stopping
with a conflict report rather than clobbering user data.

## Privacy and cost honesty

Prompts carry paths and metadata — never file contents. Context is
deterministically bounded: 16 KiB for `ai ask`, 64 KiB for the duplicate
digest, 256 KiB for the organizer inventory. Live calls report token usage and,
when usage and configured per-million prices are available,
`estimated_cost_usd`; if the endpoint omits usage, cost stays unset rather than
guessed. `max_requests_per_call` defaults to 1 and caps each command. The model
is untrusted input: review plans before confirming.

## What is not there yet

There is no GUI surface and the AI commands are not wired into `limniumd` IPC
yet — run them directly. There is no streaming, conversation history, or
multi-request tool loop: one prompt in, one structured answer out. The organizer
handles same-root, same-filesystem file moves only — no directory moves,
cross-device moves, or deletions. Duplicate review covers only the sent cluster
universe. And model judgment can still be wrong, which is why every action
stays advisory or explicitly confirmed. See the [features page](/features/) and
the [download page](/download/).
