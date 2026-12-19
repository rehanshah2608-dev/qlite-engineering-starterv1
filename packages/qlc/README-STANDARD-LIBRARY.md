# Q-Lite Standard Library 0.1.0

This milestone adds deterministic built-in functions callable from Q-Lite expressions.

## String functions
`len(string)`, `upper(string)`, `lower(string)`, `trim(string)`, `contains(string, search)`, `startsWith(string, prefix)`, `endsWith(string, suffix)`, `substring(string, start[, end])`, `replace(string, search, replacement)`.

## Math functions
`abs(number)`, `sqrt(number)`, `floor(number)`, `ceil(number)`, `round(number)`, `min(number, ...)`, `max(number, ...)`, `pow(base, exponent)`.

All built-ins validate argument count and types. Domain errors are reported as runtime errors. Non-finite numeric results are rejected.

## Scope
The current VM value model is number, string, boolean and null. Collection values, file/network I/O, concurrency, cryptography and user-defined module imports are not implemented in this milestone. These require further language and runtime design rather than pretending to be available through built-ins.
