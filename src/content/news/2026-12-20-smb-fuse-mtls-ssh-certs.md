---
title: "SMB2/3 provider, read-only FUSE snapshot mount, mTLS client certificates, and the final SSH edges"
description: "Limnium adds a pure-Rust SMB2/3 provider transport, a read-only FUSE snapshot mount (limnium mount), mTLS client flags and custom CA trust for serve and provider endpoints, and closes the last SSH edges with ECDH P-256/P-384 KEX, zlib compression, and OpenSSH user certificates."
author: "Limnium"
date: 2026-12-20
subjects:
  - Limnium
  - Providers
  - Security
  - Storage
---

Wave 19 closes the four remaining documented SOTA gaps: SMB2/3 provider storage, a read-only FUSE view of snapshots, mTLS client flags for every HTTPS client surface, and the final SSH/SFTP edges.

## SMB2/3 provider transport

Windows shares, Samba, and NAS appliances are now first-class provider endpoints through a pure-Rust SMB2/3 client built on the `smb2` crate — no C/FFI, no `libsmbclient`, no subprocesses, no OS mount, and opt-in: nothing is contacted until an SMB endpoint is configured and an operation is requested.

The transport speaks named-account NTLM authentication with credential references only (`env:`, `file:`, or `keychain:`), requires request signing by default (HMAC-SHA256 on SMB 2.1, AES-CMAC/GMAC on SMB 3.x), and optionally requires SMB3 encryption (`require_encryption`) negotiated with the server. It covers deterministic directory listings, whole-object put, whole and ranged get, `HEAD` probes, delete, idempotent directory creation, bounded chunked IO, timeouts, and retries, and plugs into the full provider stack: routing, placement, cloud sync with resume, restore, bootstrap (`--create-bucket`), connection tests (`--write-probe`), and WORM refusal (`PolicyRefused`).

Configure an endpoint with `limnium provider add`/`setup` flags (`--smb-host`, `--smb-port`, `--smb-share`, `--smb-username`, `--smb-password-ref`, `--smb-domain`, `--smb-prefix`, `--smb-require-encryption`, `--smb-timeout-ms`, `--smb-max-attempts`) — all drivable through `limniumd` with `--daemon` — or through the desktop app’s provider form. A loopback mock SMB2 server in the test suite exercises CRUD, ranges, listing, credential redaction, retry and failure mapping, routing, sync, restore, and WORM refusal.

## Read-only FUSE snapshot mount

`limnium mount <seq|latest> <mountpoint>` exposes a snapshot as a normal read-only filesystem for Finder, any editor, and any script: `--path` selects a subtree of the snapshot, `--json` emits a machine-readable ready line, and `--identity` unlocks encrypted vaults.

The filesystem logic lives in `limnium-core/src/snapshot_fs.rs` (path resolution, attributes including symlinks and special file kinds, ranged reads, deterministic readdir, statfs, and `EROFS` for every mutation). The thin OS adapter in `limnium-cli/src/mount.rs` is compiled only with the opt-in `fuse` Cargo feature and uses the pure-Rust `fuse3` crate (no C build dependencies; Linux needs `/dev/fuse` and `fusermount3`, macOS needs macFUSE; Windows keeps `limnium serve --webdav`). Mountpoint validation refuses unsafe targets, root mounts require `--allow-root`, the vault is never written or locked, and a pending mount is cleanly ended with `Ctrl-C` or `umount`/`fusermount3 -u`. `docs/fuse-mount.md` covers prerequisites and usage.

## mTLS client flags and custom CA trust

Every HTTPS client surface now accepts private CA trust anchors and client certificates:

- `limnium agent`, `limnium restore --from <url>`, and `limnium target add --serve-url <url>` take `--tls-ca <ca.pem>`, `--tls-client-cert <chain.pem>`, and `--tls-client-key <key.pem>`. The CA is added to — never replaces — the OS trust store, and there is still no skip-verify switch. Target pairing stores the option paths (never key contents) in `targets.json`, so `target test` and the daemon’s scheduled pushes reuse them.
- HTTP-range provider endpoints add optional `ca_file`, `client_cert`, and `client_key` config fields with matching `--tls-*` flags on `provider add`/`setup` and fields in the desktop app’s provider form.
- Library callers use `ClientTlsOptions` with `HttpClient::new_with_tls`, or call `with_ca_file` / `with_client_auth` (which compose). Every path validates the same way: the certificate and key must be set together, files must be readable PEM, the key must match the leaf certificate, and errors name files and reasons only — never key material.

## The final SSH edges

The pure-Rust SSH-2/SFTP v3 provider closes its remaining gaps:

- **Key exchange**: `ecdh-sha2-nistp256` and `ecdh-sha2-nistp384` (RFC 5656) join `curve25519-sha256`.
- **Compression**: `zlib@openssh.com` (activates only after successful authentication) and `zlib` (immediate after `NEWKEYS`) with stateful per-direction streams and bounded decompression.
- **OpenSSH user certificates**: pair a private key with a `*-cert-v01@openssh.com` certificate via `--sftp-key-cert-ref` or a matched ssh_config `CertificateFile`; the certificate is validated locally (CA signature, certificate type, validity window, principal matching the username, and subject-key match) before it is presented for `publickey` authentication. ssh-agent identities that advertise user certificates are validated and presented the same way.
- **ssh_config aliases**: when `config_ref` + `host_alias` are configured on a transport, `IdentityFile` and `CertificateFile` are resolved at connection time as well as at configuration time; `ProxyCommand` remains refused (no subprocesses).

With wave 19, every documented SOTA item is implemented and tested; the only remaining items are operational (signing/notarization secrets for the first public release) or out-of-scope boundaries documented in `docs/providers.md` and `docs/fuse-mount.md`.
