# Q-Lite release process

## Current release identity

- CLI version: `0.6.0-dev`.
- Release channel: development / pre-release.
- Workspace package manifests: private internal packages, currently marked `private: true` and using internal `0.1.0` metadata.
- Public npm publication: not configured.

Do not describe this build as `1.0.0`, stable, production-certified, or publicly published.

## Pre-release checklist

1. Start from a clean copy of the intended source tree.
2. Install dependencies with `npm install`.
3. Run `npm run typecheck`.
4. Run `npm test`.
5. Run `bash scripts/release-smoke.sh`.
6. Review `CHANGELOG.md`, `README.md`, and `spec/GRAMMAR-DECISIONS.md`.
7. Create the source archive with `bash scripts/release-package.sh`.
8. Verify the generated archive and its `.sha256` checksum before sharing.

## Source archive

The packaging script creates a version-labelled `.tar.gz` source archive under `dist/` and a SHA-256 checksum file beside it. It excludes `.git`, `node_modules`, and the output directory itself. The archive contains the project directory so it can be extracted as a single folder.

## Install from a source archive

After extracting the archive, enter the project folder and run:

```bash
npm install
npm run typecheck
npm test
```

## Android / Termux

The same npm commands work from the project folder in Termux with a supported Node.js and npm installation. The release scripts require Bash, `tar`, and `sha256sum`.

## Release limitations

This process creates a source snapshot only. It does not compile a standalone executable, publish npm packages, sign artifacts, run an independent security audit, or certify production readiness. Keep the development label until a separately approved stable-release process exists.
