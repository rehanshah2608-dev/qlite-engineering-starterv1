# Q-Lite Runtime Engine (QLRE)

Milestone 09 adds the Runtime Execution Environment entry point, structured runtime diagnostics, and logical memory accounting. The runtime composes the existing bytecode VM with a memory model that tracks code instructions, DATA variable slots, temporary STACK slots, and operand-stack high-water mark.

This is a logical VM memory model, not native address allocation or a production garbage collector. The current bytecode value model is primitive (`number | string | boolean | null`); heap objects, ownership/reference counting, GC, user-defined function frames, scheduler, OS APIs, and sandbox permissions remain future implementation work.

Use `QLRuntime` from `@qlite/qlc/runtime` to execute a `BytecodeProgram`. Runtime failures use `QLRuntimeError` with stable codes and bytecode instruction positions.
