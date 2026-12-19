# Q-Lite Milestone 13.1: User-Defined Functions

This increment adds the first executable user-defined function pipeline.

## Syntax

```ql
fn add(a: int, b: int) -> int {
    set result = a + b;
    return result;
}

emit(add(10, 20));
```

## Included

- `fn` declarations with typed parameters and an explicit return type.
- `return expression;` and bare `return;` parsing.
- Forward function references and recursion through signature pre-registration.
- Semantic checks for function names, parameter counts, argument types, return types, and `return` outside functions.
- IR function entries, parameter binding, and return instructions.
- Bytecode user-call targets and VM call frames with isolated local/temporary slots.
- Recursive calls supported by independent frames.

## Current boundaries

- Function return-path completeness is not yet proven statically. A function that falls through receives an implicit `null` return; the next semantic increment should tighten this for non-`unit` return types.
- Parameter and return annotations currently support the primitive types recognized by Q-Lite semantic analysis.
- Closures, nested function declarations, default arguments, named arguments, and first-class function values are not included.
- Local variables are function-frame scoped; block-level shadowing semantics remain conservative.

## Verification

Run the workspace typecheck and tests from the project root. The focused regression suite is `packages/qlc/test/functions.test.ts`.
