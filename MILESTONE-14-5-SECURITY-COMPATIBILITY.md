# Q-Lite Milestone 14.5: Security Regression & Compatibility Testing

## Scope

This patch adds regression coverage against the current project snapshot. It intentionally changes tests only and does not modify compiler, bytecode, runtime, or VM implementation files.

## Coverage

- Legacy QLBytecode v0.1 without a source map remains executable.
- A valid empty bytecode program remains a no-op rather than being incorrectly classified as malformed.
- Optional source maps may leave individual instruction locations unmapped.
- Existing arithmetic and standard-library programs retain their results.
- User-defined recursive functions retain their established behaviour.
- Loops and match retain their established execution behaviour.
- Optimized and unoptimized execution produce identical observable output for representative programs.
- Malformed bytecode is rejected with stable R005 before output callbacks can run.
- Supported legacy instruction sequences remain accepted by the VM validator.

## Apply and verify

From the repository root:

```bash
unzip -o /sdcard/Download/qlite-m14-5-security-compatibility.zip -d .
npm run typecheck
npm test
```

This patch is test-only. Mark the task verified only after the complete workspace typecheck and tests pass on the target environment.
