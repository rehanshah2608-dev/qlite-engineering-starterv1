# Q-Lite Package Manager (QPM) 0.1.0

QPM milestone 11 provides a local-registry-first package workflow.

## Commands

- `qlite qpm init [name]`
- `qlite qpm add <name> [version-range]`
- `qlite qpm remove <name>`
- `qlite qpm install`
- `qlite qpm list`
- `qlite qpm search <name>`

## Manifest

QPM reads and writes `qpm.toml` with `[package]` and `[dependencies]` sections. It writes a deterministic JSON lockfile named `qpm.lock` and installs packages into `qpm_modules/`.

## Local registry layout

Set `QPM_REGISTRY` to a directory containing:

`<registry>/<package-name>/<version>/qpm.toml`

The package directory contains the package files. QPM copies those files into `qpm_modules/<package-name>`.

This milestone intentionally uses a local registry only. Network registry transport, cryptographic signing, SHA-256 artifact verification, access tokens, vulnerability scanning, transitive dependency graph solving and full SemVer range grammar are future work. Supported ranges: exact, `^`, `~`, `>=`, `*`, and `latest`.
