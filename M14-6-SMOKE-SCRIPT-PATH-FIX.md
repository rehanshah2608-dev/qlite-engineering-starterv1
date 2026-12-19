# Milestone 14.6 Smoke Script Path Fix

The release smoke script invokes QLT through an npm workspace. npm runs that workspace command with `packages/qlt` as its working directory, while the repository's sample programs live in the root `examples/` directory.

The original script used `examples/...`, which incorrectly resolved under `packages/qlt/examples`. This fix changes those paths to `../../examples/...`. No compiler, VM, test, or language implementation files are modified.

Apply from the repository root and rerun:

```bash
unzip -o /sdcard/Download/qlite-m14-6-smoke-path-fix.zip -d .
bash qlite-engineering-starter/scripts/release-smoke.sh
```

If the ZIP is extracted directly into the repository root rather than its parent, use `bash scripts/release-smoke.sh`.
