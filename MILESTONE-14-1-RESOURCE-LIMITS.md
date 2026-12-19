# Q-Lite Milestone 14.1: VM Resource Limits

## Added protections

- `maxCallDepth` limits active user-function frames. Default: `256`.
- `maxOperandStack` limits values on the VM operand stack. Default: `10_000`.
- Existing `maxSteps` remains available. Default: `100_000`.
- All configured limits must be positive safe integers.
- Resource-limit violations use runtime error code `R006`.

## API example

```ts
new QLVM().execute(bytecode, {
  maxSteps: 100_000,
  maxCallDepth: 256,
  maxOperandStack: 10_000,
});
```

The limits are per execution. The operand-stack guard is centralized so every VM push path is covered, including constants, loads, arithmetic, standard-library results, and function returns.

## Regression coverage

- Operand stack limit rejection and stable `R006` code.
- Recursive function call-depth rejection and stable `R006` code.
- Invalid zero/negative limit configuration rejection.

## Verification note

This patch was prepared against the supplied Q-Lite source archive. The archive's bundled `node_modules` was incomplete, and a clean dependency installation could not complete in the build environment. Run the workspace typecheck and test suite after applying the patch on the development device.
