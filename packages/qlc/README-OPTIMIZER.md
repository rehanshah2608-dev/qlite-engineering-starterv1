# Q-Lite IR Optimizer milestone 07

Initial optimization passes:
- Constant folding for numeric, boolean and selected string operations.
- Propagation of immutable `const` declarations within straight-line regions.
- Dead pure temporary instruction elimination.
- Optimization counters and before/after IR display in QLT.

Safety/correctness boundaries:
- Division/modulo by zero are not folded.
- Constant knowledge is cleared at labels and control-flow instructions.
- Calls are retained because they may have side effects.
- This is a conservative first optimizer, not a global data-flow optimizer.
- Mutable `set` variables are not propagated.
