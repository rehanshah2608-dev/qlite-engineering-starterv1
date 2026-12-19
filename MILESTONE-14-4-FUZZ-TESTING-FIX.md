# Q-Lite Milestone 14.4 - Fuzz Test Corpus Correction

The first device run found a test-corpus assumption issue, not a runtime crash:
`{ kind: "QLBytecode", version: "0.1", instructions: [] }` is a valid empty
bytecode program under the current bytecode contract. The malformed-header
fuzzer had accidentally generated that valid combination and expected it to
throw R005.

The corpus now excludes an empty instruction array from the malformed
instruction choices. All remaining generated combinations are malformed and
should be rejected with the stable R005 runtime error.

No VM runtime behavior or validation rules were changed. Only the deterministic
fuzz test input corpus was corrected.
