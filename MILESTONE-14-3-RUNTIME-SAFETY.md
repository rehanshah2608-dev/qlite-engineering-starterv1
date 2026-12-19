# Q-Lite Milestone 14: Runtime Safety Validation

This patch adds a bytecode preflight validator to the QLVM. It rejects malformed program headers, non-array instruction lists, unknown opcodes, malformed operands, invalid call metadata, out-of-range jump/function targets, non-finite constants, and invalid source-map coordinates before the VM begins execution.

Malformed bytecode is reported as stable runtime error `R005`; when an instruction index is known, its bytecode index and valid source location are attached. Existing valid Q-Lite bytecode remains supported.

Regression coverage adds tests for unknown instructions, invalid jumps, invalid call metadata, non-finite constants, and invalid source-map coordinates.

Verification note: run `npm run typecheck` and `npm test` in the target Termux workspace. This patch is not considered verified until those commands pass there.
