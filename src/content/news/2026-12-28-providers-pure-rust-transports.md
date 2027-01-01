---
title: "Every provider in pure Rust: rustls HTTPS, OAuth clouds, SFTP, SMB2/3, FUSE and mTLS"
description: "Limnium's provider stack carries no C crypto and spawns no subprocesses: in-process rustls HTTPS for S3 and WebDAV, OAuth2 device and loopback flows for Dropbox, Google Drive and OneDrive, a self-contained SSH-2 + SFTP v3 client, a pure-Rust SMB2/3 transport, a read-only FUSE snapshot mount, client certificates and private CA trust, and OS-keychain credential references."
author: "Limnium"
date: 2026-12-28
publishedAt: "2026-12-28T05:37:08+08:00"
updatedAt: "2027-01-02T00:38:00+08:00"
subjects:
  - Limnium
  - Providers
  - Security
---

If your backup tool shells out to `openssl`, links `libssh2`, or loads
`libsmbclient`, it has an attack surface you cannot audit. Limnium's provider
stack was built the other way round: one pure-Rust HTTP/1.1 client, one pure-Rust
TLS stack, and no subprocess anywhere between the vault and its storage. Over
the December wave that rule held while the stack grew from S3-compatible buckets
and WebDAV to three consumer clouds, SSH-2/SFTP, SMB2/3, a FUSE mount, mutual
TLS, and keychain-backed credentials — so you can point a vault at the storage
you already have without adding C crypto or a subprocess to the trust boundary.

Three site posts are folded into this page, and each former URL redirects to its
entry at the end. Material those posts carried outside the transport story sits
in the companion digests: the Linux desktop CI gate and the cross-platform
packages in
[One codebase, three desktops](/blog/2026-12-28-desktop-platforms-packages/),
alongside the OAuth post's Quick Look work; native Trash and the new perceptual
formats in
[Space, duplicates and safe cleanup](/blog/2026-12-28-space-duplicates-cleanup/).
Evidence lives in the
[0.1.0 release notes](https://github.com/limnium/limnium/releases/tag/v0.1.0),
which itemize the wave pull requests, and the
[providers guide](https://github.com/limnium/limnium/blob/main/docs/providers.md)
and [FUSE mount guide](https://github.com/limnium/limnium/blob/main/docs/fuse-mount.md)
in the repository.

## HTTPS without C crypto

S3-compatible and WebDAV endpoints accept both `http://` and `https://`. You can
use either scheme; HTTPS
runs in-process over rustls 0.23 with the pure-Rust RustCrypto crypto provider
(`rustls-rustcrypto`) and the bundled Mozilla root store (`webpki-roots`, pinned
at 0.26.7). There is no `aws-lc-rs`, `ring`, `openssl`, or `native-tls` in the
core or CLI dependency tree, and no subprocess fallback.

Server certificates are verified against the Mozilla roots, with the endpoint
host used for SNI and for hostname or IP verification; invalid server names are
rejected at configuration time. There is no skip-verify switch, so a failed TLS
handshake — unknown issuer, wrong host, expired certificate — is reported as a
transport error and not retried. In that pass you could not configure private
or enterprise CA root stores: the documented route was `http://` to a local
TLS-terminating proxy, which the client-certificate and private-CA work later in
the wave superseded. Plain `http://` stays supported for local proxies,
gateways, and private networks.

The same stream layer carries every method: SigV4-signed S3 list, put, ranged
get, head, delete, and archive restore, and WebDAV PUT, GET, HEAD, PROPFIND,
MKCOL, and DELETE. Local TLS mock servers in the test suite reuse the S3 and
WebDAV mocks with a static test CA and leaf certificate, covering untrusted-CA
rejection and the full method surface over HTTPS.

## limnium serve over TLS, then mTLS

`limnium serve` can terminate HTTPS in-process with `--tls-cert` and `--tls-key`
(or `tls_cert`/`tls_key` in `serve.json`). Every route — catalog, index, locate,
manifests, ranged slabs, health, and the read-only `/dav/` bridge — runs over
rustls 0.23 with the pure-Rust RustCrypto provider, with no `rustls-pemfile` and
no C crypto. PEM chains and PKCS#8, PKCS#1, and SEC1 keys are validated before
the socket binds, and `Server::url()` reports `https://` so `limnium agent`,
remote restores, and `target add --serve-url` switch over automatically,
verifying against the OS native trust store with no skip-verify switch. Plain
HTTP remains the default until you pass a certificate and key.

The next step added mutual TLS. `--tls-client-ca <client-ca.pem>` (or
`tls_client_ca` in `serve.json`) makes the server request and require a client
certificate signed by a configured CA, and `--tls-require-client-cert` /
`require_client_cert` states the requirement explicitly. Bearer tokens remain
required on every protected route, so a client certificate is an additional
gate rather than a replacement for one. Certificate, key, and client-CA files
are re-checked by size and mtime on each accepted connection and reloaded
without a restart; an invalid update keeps the previous configuration and
records a warning. `limnium --json serve` reports `tls`, `mtls`, and a
`tls_info` object — chain length, client CA count, protocols, cipher suites,
ALPN, and reload counters. Library clients present a client certificate with
`HttpClient::with_client_auth`; the CLI flags for `agent`, `restore`, and
`target` did not expose client-certificate paths at that point, which the
client-flag work below closed.

## Client certificates and private CA trust for every HTTPS client

Every HTTPS client surface then accepted private trust anchors and client
certificates, so you can verify Limnium Serve and private endpoints against the
CAs you run:

- `limnium agent`, `limnium restore --from <url>`, and
  `limnium target add --serve-url <url>` take `--tls-ca <ca.pem>`,
  `--tls-client-cert <chain.pem>`, and `--tls-client-key <key.pem>`. The CA is
  added to — never replaces — the OS trust store, and there is still no
  skip-verify switch. Target pairing stores the option paths, never key contents,
  in `targets.json`, so `target test` and the daemon's scheduled pushes reuse
  them.
- HTTP-range provider endpoints add optional `ca_file`, `client_cert`, and
  `client_key` configuration fields with matching `--tls-*` flags on
  `provider add`/`setup` and fields in the desktop app's provider form.
- Library callers use `ClientTlsOptions` with `HttpClient::new_with_tls`, or call
  `with_ca_file` / `with_client_auth`, which compose. Every path validates the
  same way: the certificate and key must be set together, files must be readable
  PEM, the key must match the leaf certificate, and errors name files and reasons
  only — never key material.

## OAuth2: Dropbox, Google Drive, and OneDrive

You can add Dropbox, Google Drive, and OneDrive as opt-in storage providers
alongside S3-compatible buckets and WebDAV. Each speaks its HTTPS REST API over
the existing pure-Rust HTTP/1.1 client — no C, no subprocesses — and plugs into
routing, placement, `provider sync`, cost preview, the usage ledger, and ranged
restore.

`limnium provider oauth <provider>` runs a device-code flow (RFC 8628, the
default for Google Drive and OneDrive) or a loopback authorization-code flow
with PKCE S256 on `127.0.0.1:0` (required for Dropbox, available for all three).
Token files are written atomically with `0600` permissions, and `providers.json`
stores only a `file:PATH` token reference plus an optional `env:`/`file:`
client-secret reference; raw tokens are rejected. Tokens refresh proactively
within 60 seconds of expiry, refresh once and retry on a 401, write rotated
tokens back, and stay redacted in logs and errors. The backends cover listing,
put, ranged get, delete, bootstrap folder creation, session and resumable
uploads, cloud sync with resume and restore, and a write-probe test. None of the
three consumer APIs exposes Object Lock, so WORM-eligible sync or placement
refuses with `PolicyRefused` — a policy answer, not a silent downgrade.

## SFTP: a self-contained SSH-2 + SFTP v3 client

An SFTP server — OpenSSH `internal-sftp`, a NAS, a self-hosted host — became a
first-class provider endpoint through a self-contained pure-Rust SSH-2 + SFTP
v3 client: no C or assembly crypto, no subprocesses
([#144](https://github.com/limnium/limnium/pull/144)). You can point a vault at
it through the same provider commands as S3 and WebDAV.

The reason it had not existed earlier was concrete dependency evidence, not
disinterest: `russh` 0.63.1 (MSRV 1.85) would not compile without `ring` or
`aws-lc-rs`, both of which bring C or assembly crypto; `russh` 0.66.2 raised
MSRV to 1.89; `russh-sftp` builds on `russh`; `ssh2` links `libssh2`; and the
`openssh` crate shells out to `ssh`. No SFTP code or dependency was added until
the client could be written in-tree.

The first release negotiated `curve25519-sha256` key exchange, `ssh-ed25519`
host keys, and `aes128-ctr` with `hmac-sha2-256`, authenticating with a password
or an Ed25519 public key (OpenSSH keys, optional passphrase). Host-key
verification is fail closed: a configured SHA256 fingerprint and/or known_hosts
reference must verify alongside the server signature, and there is no
trust-on-first-use mode. Credentials stay `env:`/`file:` references and redacted
in output. The SFTP v3 layer supports CRUD, ranged reads and writes in 32 KiB
chunks, deterministic listings, rename, and mkdir, and plugs into the same
provider routing, placement, sync, cost preview, bootstrap and test probes, and
ranged restore path as S3 and WebDAV. Object Lock and WORM are refused with
`PolicyRefused`, because SFTP v3 has no Object Lock API. The CLI
(`provider add/setup/test/bootstrap/sync`) and the GUI Provider setup both speak
it. The subset was deliberate: no RSA or ECDSA keys, no OpenSSH certificates, no
ssh-agent, no ProxyJump, no keyboard-interactive, no hashed known_hosts, no AEAD
ciphers.

Three releases then widened it, and the widening is the story:

- `chacha20-poly1305@openssh.com`, `aes256-ctr`, and AES-GCM ciphers; Ed25519,
  ECDSA, and RSA host keys and hashed `known_hosts`; Ed25519, ECDSA, and RSA
  public keys, keyboard-interactive, or a Unix ssh-agent for authentication;
  OpenSSH `ssh_config` via `--sftp-config` or a host alias; ProxyJump hop chains
  (`--sftp-proxy-jump`); and the `posix-rename@openssh.com` and
  `fsync@openssh.com` extensions
  ([#149](https://github.com/limnium/limnium/pull/149)).
- `aes192-ctr`, `hmac-sha2-512`, and encrypt-then-MAC variants; a `ssh_config`
  parser that evaluates `Match` blocks (`all`, `host`, `originalhost`, `user`);
  ssh-agent on Windows through the OpenSSH named pipe
  (`\\.\pipe\openssh-ssh-agent`) with an audited overlapped-I/O client; and
  OpenSSH host certificates for Ed25519, ECDSA P-256/P-384, and RSA — the
  server certificate's CA signature verified, its validity window and wildcard
  principals checked, and accepted only when signed by a `@cert-authority` CA
  from `known_hosts` or pinned by fingerprint
  ([#150](https://github.com/limnium/limnium/pull/150)).
- `ecdh-sha2-nistp256` and `ecdh-sha2-nistp384` (RFC 5656) joining
  `curve25519-sha256`; `zlib@openssh.com` (which activates only after successful
  authentication) and `zlib` (immediate after `NEWKEYS`) with stateful
  per-direction streams and bounded decompression; and OpenSSH user
  certificates, pairing a private key with a `*-cert-v01@openssh.com`
  certificate via `--sftp-key-cert-ref` or a matched `ssh_config`
  `CertificateFile`, validated locally — CA signature, certificate type,
  validity window, principal matching the username, subject-key match — before
  it is presented for `publickey` authentication
  ([#153](https://github.com/limnium/limnium/pull/153)).

`ProxyCommand` stays refused, because it would mean a subprocess. Port
forwarding, and `Match` criteria other than `all`/`host`/`originalhost`/`user`,
remain out of scope.

## SMB2/3 for Windows shares, Samba, and NAS appliances

Windows shares, Samba, and NAS appliances are now first-class provider endpoints
through a pure-Rust SMB2/3 client built on the `smb2` crate — no C or FFI, no
`libsmbclient`, no subprocesses, no OS mount — and opt-in: nothing is contacted
until you configure an SMB endpoint and request an operation.

The transport speaks named-account NTLM authentication with credential
references only (`env:`, `file:`, or `keychain:`), requires request signing by
default (HMAC-SHA256 on SMB 2.1, AES-CMAC/GMAC on SMB 3.x), and can optionally
require SMB3 encryption (`require_encryption`), negotiated with the server. It
covers deterministic directory listings, whole-object put, whole and ranged get,
`HEAD` probes, delete, idempotent directory creation, bounded chunked IO,
timeouts, and retries, and plugs into the full provider stack: routing,
placement, cloud sync with resume, restore, bootstrap (`--create-bucket`),
connection tests (`--write-probe`), and WORM refusal (`PolicyRefused`).

You configure endpoints with `limnium provider add`/`setup` flags (`--smb-host`,
`--smb-port`, `--smb-share`, `--smb-username`, `--smb-password-ref`,
`--smb-domain`, `--smb-prefix`, `--smb-require-encryption`, `--smb-timeout-ms`,
`--smb-max-attempts`), all drivable through `limniumd` with `--daemon`, or
through the desktop app's provider form. A loopback mock SMB2 server in the test
suite exercises CRUD, ranges, listing, credential redaction, retry and failure
mapping, routing, sync, restore, and WORM refusal.

## A read-only FUSE snapshot mount

`limnium mount <seq|latest> <mountpoint>` lets you browse a snapshot as a normal
read-only filesystem for Finder, any editor, and any script: `--path` selects a
subtree, `--json` emits a machine-readable ready line, and `--identity` unlocks
encrypted vaults.

The filesystem logic lives in `limnium-core/src/snapshot_fs.rs` — path
resolution, attributes including symlinks and special file kinds, ranged reads,
deterministic `readdir`, `statfs`, and `EROFS` for every mutation. The thin OS
adapter in `limnium-cli/src/mount.rs` is compiled only with the opt-in `fuse`
Cargo feature and uses the pure-Rust `fuse3` crate, so there are no C build
dependencies; Linux needs `/dev/fuse` and `fusermount3`, macOS needs macFUSE, and
Windows keeps `limnium serve --webdav`. Mountpoint validation refuses unsafe
targets and root mounts require `--allow-root`. The vault is never written or
locked, and a pending mount ends cleanly with `Ctrl-C` or
`umount`/`fusermount3 -u`.

## Credentials in the OS keychain

Secrets across S3, WebDAV, OAuth client secrets, SSH/SFTP, AI, policy, webhook,
and serve-target configurations can now be `keychain:SERVICE/ACCOUNT` references
alongside `env:VAR` and `file:PATH`. Backends are the macOS login Keychain
through the bundled `LimniumKeychain.dylib` Security.framework shim, Linux
Secret Service over the session D-Bus, and Windows Credential Manager — with no
plaintext fallback. You store entries with `limnium secret set <ref> --stdin`
and remove them with `limnium secret delete <ref>`; `ai config --key-ref` and
`target add --token-ref` select keychain references. Secrets still resolve in
memory and stay redacted everywhere. For example:

```sh
limnium provider oauth <provider>                     # Dropbox, Google Drive, or OneDrive
limnium secret set keychain:limnium/backup --stdin    # secret read from STDIN
limnium mount latest /mnt/snap                        # read-only FUSE snapshot mount
```

## Honest gaps and limitations

Private CA root stores were not configurable for in-process TLS in the first
HTTPS pass, and there is no built-in ACME; certificate files reload without a
restart, but issuance is your job. None of the three consumer cloud APIs exposes
Object Lock, so consumer-cloud targets cannot carry WORM-eligible placement.
SFTP refuses `ProxyCommand` and port forwarding, and its `Match` support covers
four criteria. The FUSE mount is read-only by construction, so you cannot write
through it, and Windows has no FUSE path — `limnium serve --webdav` is the
Windows answer.

## The posts folded into this page

- <span id="https"></span>**Pure-Rust HTTPS, Linux desktop CI, and cross-platform
  packages** — 2026-12-19 — in-process rustls for S3 and WebDAV, the Mozilla
  root store, and no skip-verify switch. Its Linux desktop CI gate and
  cross-platform package work is in
  [One codebase, three desktops](/blog/2026-12-28-desktop-platforms-packages/).
- <span id="oauth"></span>**OAuth cloud providers, Quick Look, native Trash, and
  HEIC/AVIF/AV1 dedup** — 2026-12-19 — Dropbox, Google Drive, and OneDrive over
  OAuth2, plus the concrete dependency evidence that kept SFTP out until a
  pure-Rust client was possible. Quick Look is in
  [One codebase, three desktops](/blog/2026-12-28-desktop-platforms-packages/);
  native Trash and the new dedup formats are in
  [Space, duplicates and safe cleanup](/blog/2026-12-28-space-duplicates-cleanup/).
- <span id="smb-fuse-mtls"></span>**SMB2/3 provider, read-only FUSE snapshot
  mount, mTLS client certificates, and the final SSH edges** — 2026-12-20 — the
  SMB2/3 transport, `limnium mount`, `--tls-*` client flags, and ECDH key
  exchange, zlib compression, and OpenSSH user certificates for SFTP.
