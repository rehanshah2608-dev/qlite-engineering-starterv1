# Q-Lite Grammar Decisions

Status: PARTIALLY VERIFIED

Primary source: Q-Lite Volume I
RFC-0001: Variables & Constants
Verified pages: 16-25

## CONFIRMED RULES

### Variables
set variable_name = value

### Constants
const CONSTANT_NAME = value

### Output
emit(value)

### Built-in Types
string
int
float
bool
list
dict
object

### Literals
Strings: "text"
Integers: 123
Floats: 3.14
Booleans: true, false
Lists: [1, 2, 3]
Dictionaries: { key: value }

### Comments
// single-line comment

### Type System
- Strongly typed
- Type inference
- Variables are mutable
- Constants cannot be reassigned
- Variables follow scope rules

## NOT YET VERIFIED

- Program entry syntax
- Function declaration and return syntax
- Conditions and loops
- Operators and precedence
- String escaping
- Multiline comments
- Semicolon and newline termination
- Import and module syntax
- Error handling
- Async and generics

## IMPLEMENTATION POLICY

Do not invent grammar rules.
Verify each feature against its RFC before implementation.
Preserve Volume I backward compatibility.

## RFC-0002: OPERATORS & EXPRESSIONS

Source: Q-Lite Volume I, pages 36-44

### Arithmetic Operators
+  Addition
-  Subtraction
*  Multiplication
/  Division
%  Modulus
** Exponentiation

### Assignment Operators
=
+=
-=
*=
/=
%=

### Comparison Operators
==
!=
>
<
>=
<=

### Logical Operators
and
or
not

### Operator Precedence
1. Parentheses: ()
2. Exponentiation: **
3. Multiplication, Division, Modulus: *, /, %
4. Addition, Subtraction: +, -
5. Greater/Less comparisons: >, >=, <, <=
6. Equality comparisons: ==, !=
7. Logical AND: and
8. Logical OR: or

### Associativity
- Exponentiation: Right to Left
- Other listed binary operators: Left to Right

### Implementation Status
- Source syntax verified.
- Lexer implementation pending.
- Parser implementation pending.
- Runtime evaluation pending.


## RFC-0003: CONTROL FLOW STATEMENTS

Source: Q-Lite Volume I, pages 51-68

### Verified Conditional Statements

if (condition) {
    // code
}

if (condition) {
    // code
} else {
    // code
}

if (condition1) {
    // code
} else if (condition2) {
    // code
} else {
    // code
}

### Verified Match Statement

match (expression) {
    case value1 {
        // code
    }
    case value2 {
        // code
    }
    default {
        // fallback
    }
}

### Control Flow Keywords Listed in Quick Reference

if
else
else if
match
repeat
while
for
break
continue

### Verification Status

- if/else syntax: verified
- else-if syntax: verified
- match/case/default syntax: verified
- repeat syntax: pending detailed verification
- while syntax: pending detailed verification
- for syntax: pending detailed verification
- break and continue syntax: pending detailed verification

### Implementation Status

- Source syntax documented.
- Parser implementation pending.
- Runtime execution pending.


### RFC-0003: ADVANCED MATCH PATTERNS

Source: Q-Lite Volume I, pages 71-74

#### Pattern Types
- Literal: case 10:
- Multiple values: case 1, 2, 3:
- Range: case 1..10:
- Variable: case x:
- Conditional: case x when x > 0:
- Wildcard: case _:
- Default: default:

#### Additional Conditional Syntax
when (condition) {
    // code
} otherwise {
    // code
}

when (condition1) {
    // code
} otherwise when (condition2) {
    // code
} otherwise {
    // code
}

#### Verification Notes
- Advanced match patterns documented.
- Colon-based and brace-based match examples both exist.
- Relationship between when/otherwise and if/else needs clarification.
- Loop syntax remains pending detailed verification.

