---
title: "AI in the daemon and GUI, native serve TLS, OS-keychain credentials, and an expanded SFTP provider"
description: "Limnium's AI assistant is now wired through daemon IPC and the desktop app, limnium serve terminates HTTPS in-process, secrets can live in the OS keychain, the pure-Rust SFTP provider gains modern ciphers, ProxyJump, ssh_config and ssh-agent, and notifications and dedup edge cases close several remaining gaps."
author: "Limnium"
date: 2026-12-20
subjects:
  - Limnium
  - AI
  - Security
  - Providers
---

This wave touches every layer of Limnium: the AI assistant moved into the
daemon and desktop app, `limnium serve` learned native TLS, credentials can
reference the OS keychain, SFTP grew into a full-featured provider, native
notifications reached all three desktops, and perceptual deduplication closed
its remaining codec edges.

## AI in the daemon and GUI

Every `limnium ai` command is now drivable through `limniumd`
(`limnium --daemon ai config|test|ask|duplicates|organize plan|apply|undo`),
with serde-defaulted IPC requests and the same deterministic, redacted JSON
replies. The GPUI app is a client of that IPC: **Settings → AI assistant**
configures the endpoint, model, credential reference, output budget, and JSON
mode with a dry-run preview and live **Test connection**; **Review** gains
**Ask AI for review (advisory)** with Trust-law badges (`EXACT · advisory` vs
`REVIEW REQUIRED · advisory`), bounded keep/delete lists, confidence, and
usage/cost; and **Explorer → Live disk** gains an AI folder organizer panel
with dry run, a bounded plan summary, **Apply** gated on typing the exact plan
id, a pre-organize vault snapshot toggle on by default, and **Undo journaled
moves**. Nothing is deleted or moved, and sample data shows the surfaces as
unavailable.

## Native TLS for limnium serve

`limnium serve` can terminate HTTPS in-process with `--tls-cert` and
`--tls-key` (or `tls_cert`/`tls_key` in `serve.json`). Every route — catalog,
index, locate, manifests, ranged slabs, health, and the read-only `/dav/`
bridge — runs over rustls 0.23 with the pure-Rust RustCrypto provider, with no
`rustls-pemfile` and no C crypto. PEM chains and PKCS#8/PKCS#1/SEC1 keys are
validated before the socket binds; `Server::url()` reports `https://` so
`limnium agent`, remote restores, and `target add --serve-url` switch
automatically, verifying against the OS native trust store with no
skip-verify switch. Plain HTTP remains the default. Residual: no mTLS, no
certificate rotation without a restart, and no built-in ACME.

## OS-keychain credentials

Secrets across S3, WebDAV, OAuth client secrets, SSH/SFTP, AI, policy,
webhook, and serve-target configurations can now be
`keychain:SERVICE/ACCOUNT` references alongside `env:VAR` and `file:PATH`.
Backends are macOS login Keychain through the bundled `LimniumKeychain.dylib`
Security.framework shim, Linux Secret Service over the session D-Bus, and
Windows Credential Manager — with no plaintext fallback. Store entries with
`limnium secret set <ref> --stdin` and remove them with
`limnium secret delete <ref>`; `ai config --key-ref` and
`target add --token-ref` select keychain references. Secrets still resolve in
memory and stay redacted everywhere.

## SFTP grows up

The pure-Rust SSH-2/SFTP v3 provider now negotiates
`chacha20-poly1305@openssh.com`, `aes256-ctr`, and AES-GCM ciphers, verifies
Ed25519/ECDSA/RSA host keys and hashed `known_hosts`, authenticates with
Ed25519/ECDSA/RSA public keys, keyboard-interactive, or a Unix ssh-agent,
reads OpenSSH `ssh_config` via `--sftp-config`/host alias, tunnels through
ProxyJump hop chains (`--sftp-proxy-jump`), and uses the
`posix-rename@openssh.com` and `fsync@openssh.com` extensions. OpenSSH
certificates, Windows ssh-agent, and `ProxyCommand` remain out of scope.

## Notifications, webhooks, AppImage, and dedup edges

Native alerts now reach all three desktops: macOS through the existing shim,
Linux via `org.freedesktop.Notifications` on the session D-Bus, and Windows
through notification-area balloons. Alert webhooks accept `https://` over the
in-process TLS client, and Linux releases can include an optional AppImage
built with `appimagetool`.

Perceptual dedup gains AIFF-C IMA4 ADPCM, TIFF palette images at 1/2/4/8-bit
depths in strips or tiles (Predictor 2 for 8-bit), H.264 VUI colour metadata
(range and BT.601/709/2020 matrix), and dedicated VP9-in-ISOBMFF fixtures.
Still out of scope: AIFF-C MACE3/MACE6, JPEG-in-TIFF palette compression,
HDR tone mapping, and OpenSSH certificates; there is still no GUI AI Q&A
panel.

See the [features page](/features/) and [docs](/docs/) for the full details.
