# Milestone 14.1: Typecheck Fix

The resource-limit patch added `R006` to `RuntimeErrorCode`, but the VM-local `fail()` helper still declared the previous five-code union. The helper now accepts the shared `RuntimeErrorCode` type from `runtime/errors.ts`, keeping the VM error-code contract synchronized with the runtime definition.

No runtime behavior or resource-limit defaults changed.
