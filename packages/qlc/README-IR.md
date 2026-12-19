# Q-Lite IR Generator milestone 06

Adds an initial, human-readable three-address IR. Supported forms: set/const, literals, identifiers, grouping, unary/binary expressions, calls, emit, blocks, if/else and while. Instructions: const, load, unary, binary, call, store, emit, label, branch_false and jump. Every instruction retains source line/column. This is not machine-code generation. Function declarations, return, match, for/repeat, structs, traits, generics, optimization and executable code generation remain future work. QLT's `ir` command runs semantic analysis before lowering.
