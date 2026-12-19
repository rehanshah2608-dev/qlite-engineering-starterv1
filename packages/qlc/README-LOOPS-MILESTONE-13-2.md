# Q-Lite Milestone 13.2: Advanced Loops

Adds C-style `for (initializer; condition; update)`, nested loops, `repeat { ... } until (condition);`, assignment statements, `break`, and `continue`.

Control flow is lowered to labels and jumps in IR and bytecode. `break` and `continue` bind to the nearest enclosing loop. A `for` continue targets its update clause; a `repeat` continue targets its trailing condition check. The VM's existing step limit protects execution from non-terminating loops.

Example:

```ql
set total = 0;
for (set i = 1; i <= 5; i = i + 1) {
    if (i == 3) { continue; }
    total = total + i;
}
emit(total);

set count = 0;
repeat { count = count + 1; } until (count >= 4);
emit(count);
```

Run with `qlite run examples/advanced-loops.ql`.
