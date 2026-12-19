# Q-Lite Code Generator and VM foundation milestone 08

This milestone adds versioned Q-Lite bytecode (`QLBytecode` v0.1), IR-to-bytecode
lowering with label resolution, and a stack-based QLVM execution engine.

Supported operations include constants, variables, arithmetic, comparisons, boolean
logic, branches, loops, `emit`, and `len(string)`. The VM has a configurable instruction
step limit. QLT exposes `bytecode` and `run` commands. `run` performs semantic analysis,
applies the current conservative optimizer, generates bytecode, then executes it.

Limitations: this is an initial VM, not native machine-code generation. User-defined
functions, arrays/objects, modules, async, and full standard-library behavior are not
implemented. `len` currently accepts strings only. Bytecode v0.1 is internal and may
evolve before a stable ABI.
