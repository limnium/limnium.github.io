---
title: "Limnium 0.1.0 released"
description: "The first Limnium release: a universal macOS DMG (ad-hoc signed until Developer ID secrets are configured), Linux tarball/.deb/.rpm, a Windows zip and WiX MSI, a CycloneDX SBOM, SHA-256 checksums, and Sigstore build-provenance attestations from an owner-gated, cargo-deny-gated release workflow."
author: "Limnium"
date: 2026-12-25
subjects:
  - Limnium
  - Release
  - Security
---

## What shipped

[Limnium 0.1.0](https://github.com/limnium/limnium/releases/tag/v0.1.0) is the first tagged release, attached to the `v0.1.0` tag on GitHub Releases:

- **macOS 14+ universal DMG** (`Limnium-0.1.0.dmg`, Apple silicon + Intel) with the desktop app, the `limnium`/`limniumd` helpers, Spotlight and File Provider extensions, and Sparkle.
- **Linux x86_64**: `limnium-0.1.0-x86_64-linux.tar.gz` (CLI, daemon, GPUI app, README, systemd user unit), `limnium_0.1.0_amd64.deb`, and `limnium-0.1.0-1.x86_64.rpm`, with `SHA256SUMS-linux`.
- **Windows x86_64**: `limnium-0.1.0-x86_64-windows.zip` (CLI, daemon, app), the WiX installer `limnium-0.1.0-x86_64.msi` (Program Files install; the workflow skips it gracefully on a runner without WiX), and `SHA256SUMS-windows`.
- **Supply chain**: `sbom.cyclonedx.json` (CycloneDX, full Cargo workspace graph), `SHA256SUMS` (DMG + SBOM), and the rendered Homebrew cask/formula as `limnium-cask.rb` / `limnium-formula.rb`.

## How it was built

The owner-gated `release` workflow never creates tags: a `resolve` job validates the version and the existing `vX.Y.Z` tag, a `deny` job runs `cargo-deny` (advisory + license scan) on the release commit, and only then do the packaging jobs build with the pinned Rust 1.100.1 toolchain (`RUSTUP_TOOLCHAIN` overrides the repository's `rust-toolchain.toml`), `Cargo.lock` (`--locked`), and `SOURCE_DATE_EPOCH` from the tag commit. Every GitHub Action is pinned to a commit SHA, permissions are minimal (`contents: read` by default; write scopes only on the packaging jobs), and each packaging job attests its artifacts with `actions/attest-build-provenance` before attaching them. The macOS job then re-downloads the published DMG, verifies the checksums, mounts it, and self-tests the bundled helpers.

## Verify it yourself

```sh
gh release download v0.1.0 --repo limnium/limnium \
  -p 'Limnium-0.1.0.dmg' -p 'SHA256SUMS' -p 'sbom.cyclonedx.json'
shasum -a 256 -c SHA256SUMS
gh attestation verify Limnium-0.1.0.dmg --repo limnium/limnium
gh attestation verify sbom.cyclonedx.json --repo limnium/limnium
```

The attestations are Sigstore build-provenance statements bound to this repository, the workflow, the tagged commit, and the run; the Linux tarball, `.deb`, `.rpm`, Windows zip, and MSI carry the same attestations.

## Honest status

- The 0.1.0 macOS DMG is **ad-hoc signed**: no Apple Developer ID / notarization secrets are configured in the repository yet, so Gatekeeper requires right-click → Open on first launch. The same workflow signs and notarizes once those secrets exist.
- Linux and Windows artifacts are unsigned by a platform certificate; integrity is the SHA-256 checksums plus the build-provenance attestations. Release tags are not signed yet (owner-side), and the independent security review is still a pre-1.0 gate.
