# Changelog

This changelog records notable project-level changes. It is not a promise of stable API compatibility.

## 0.6.0-dev

### Added
- QLT terminal commands for lexing, parsing, semantic checks, IR generation, optimization, bytecode inspection, VM execution, and REPL use.
- Typed user-defined functions, return values, recursion, advanced loops, and `match` pattern matching.
- QPM local-registry manifest and dependency workflows.
- VM resource limits, source-coordinate diagnostics, bytecode pre-validation, and deterministic fuzz-style regression coverage.
- Release smoke validation and source-archive packaging workflow.
- User-facing language overview, CLI reference, and release instructions.

### Quality and compatibility
- Retained compatibility checks for legacy bytecode without source maps.
- Added regression coverage for language features, optimizer behavior, malformed bytecode, and output safety.
- Consolidated QLT's displayed version string so help, version, and REPL output agree.

### Limitations
- This is a development build, not a stable release.
- Grammar decisions marked unverified remain subject to the source specifications and future review.
- QPM currently uses a local registry workflow; this project does not configure public package publication.
- The runtime workspace currently has no standalone test cases.
