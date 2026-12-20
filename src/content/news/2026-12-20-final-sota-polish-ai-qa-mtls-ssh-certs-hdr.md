---
title: "AI Q&A, serve mTLS with live reload, SFTP host certificates and Match blocks, and HDR perceptual dedup"
description: "Limnium's AI assistant gains a read-only Q&A panel, snapshot duplicate review and organizer source fingerprints; limnium serve adds mTLS client certificates, live TLS reload and diagnostics; SFTP adds aes192-ctr, ETM MACs, Windows ssh-agent, ssh_config Match blocks and OpenSSH host certificates; and perceptual dedup closes JPEG-in-TIFF palette, MACE and HDR gaps."
author: "Limnium"
date: 2026-12-20
subjects:
  - Limnium
  - AI
  - Security
  - Providers
  - Deduplication
---

This wave closes the last broadly requested gaps across the AI assistant, `limnium serve` TLS, the pure-Rust SFTP provider, and perceptual deduplication.

## AI Q&A, snapshot review, and organizer integrity

**Settings → AI assistant** in the GPUI app now includes a read-only Q&A panel: ask a question, optionally include vault status and snapshot metadata as context, optionally give a path for a bounded space-scan summary, then run **Ask AI · dry run** (a redacted preview that sends nothing) or **Ask AI**. The reply is one bounded answer (4000 characters on screen) with usage and estimated cost, over the same `ai-ask` daemon IPC as `limnium ai ask`. It never mutates anything and never sends file contents.

AI duplicate review (`limnium ai duplicates` and **Review → duplicates**) now runs the same snapshot flags as the scanner: live paths, vault snapshots only (`--from-snapshots`, all or a `--seq` set), or live plus snapshots (`--include-snapshots`). Snapshot members stay immutable and are never cleanup candidates; suggestions remain advisory under the Trust law.

The folder organizer now records each source file's SHA-256 fingerprint at plan time — streamed locally and never sent to the model — and includes it in `plan_id`. `apply` re-checks every recorded fingerprint before the first move and again before each rename, refusing a modified source with a fingerprint mismatch. Legacy plans without fingerprints still load and keep the existence, type, and absence checks.

## Serve mTLS, live reload, and TLS diagnostics

`limnium serve` adds mTLS client certificates: `--tls-client-ca <client-ca.pem>` (or `tls_client_ca` in `serve.json`) makes the server request and require a client certificate signed by a configured CA, and `--tls-require-client-cert` / `require_client_cert` states the requirement explicitly. Bearer tokens remain required on every protected route. Certificate, key, and client-CA files are re-checked by size and mtime on each accepted connection and reloaded without restart; an invalid update keeps the previous configuration and records a warning. `limnium --json serve` reports `tls`, `mtls`, and a `tls_info` object (chain length, client CA count, protocols, cipher suites, ALPN, reload counters). Library clients present a client certificate with `HttpClient::with_client_auth`; the CLI flags for `agent`, `restore`, and `target` do not yet expose client certificate paths.

## SFTP: stronger crypto, Windows agent, config, certificates

The pure-Rust SSH-2/SFTP v3 provider now negotiates `aes192-ctr`, `hmac-sha2-512`, and encrypt-then-MAC variants, and its `ssh_config` parser evaluates `Match` blocks (`all`, `host`, `originalhost`, `user`). ssh-agent works on Windows through the OpenSSH named pipe (`\\.\pipe\openssh-ssh-agent`) with an audited overlapped-I/O client. OpenSSH host certificates are supported for Ed25519, ECDSA P-256/P-384, and RSA: the server certificate's CA signature is verified, the validity window and wildcard principals are checked, and it is accepted only when signed by a `@cert-authority` CA from `known_hosts` (or pinned by fingerprint).

## Perceptual dedup: palette TIFF, MACE, HDR

Perceptual hashing now decodes JPEG-in-TIFF palette images (8-bit grayscale index JPEG strips and tiles), applies sample-level Predictor 2 for 1/2/4/8-bit palette depths, decodes AIFF-C MACE 3:1/6:1 audio, and tone-maps HDR video keyframes: PQ and HLG metadata (H.264 VUI, HEVC SPS VUI, AV1 sequence `color_config`) linearize through ST 2084 or BT.2100 HLG, convert BT.2020/Display P3 primaries to BT.709, apply extended Reinhard, and encode to sRGB before hashing.

Honest residuals: VP9 still has no transfer-metadata path (no HDR tone map), HDR uses a deterministic extended-Reinhard luma map without BT.2390 EETF or further gamut mapping, other AIFF-C codecs (`QDM2`, `Qclp`, `agsm`) remain unsupported, and OpenSSH user certificates, `ProxyCommand`, `Match` criteria other than `all`/`host`/`originalhost`/`user`, and port forwarding remain out of scope. Only the top-level `ai` command description is localized; subcommand output and the AI GUI panels are English.

See the [features page](/features/) and [docs](/docs/) for the full details.
