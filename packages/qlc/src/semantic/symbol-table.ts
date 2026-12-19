import type { Token } from "../lexer/token.js";
export type QLiteType = "int" | "float" | "bool" | "char" | "string" | "any" | "unit" | "never" | "unknown";
export interface SymbolEntry { name: string; kind: "variable" | "constant"; type: QLiteType; scopeId: number; declaration: Token; }
interface Scope { id: number; parent?: Scope; symbols: Map<string, SymbolEntry>; }
export class SymbolTable {
  private nextScopeId = 1;
  private current: Scope = { id: 0, symbols: new Map() };
  get currentScopeId(): number { return this.current.id; }
  enterScope(): number {
    this.current = { id: this.nextScopeId++, parent: this.current, symbols: new Map() };
    return this.current.id;
  }
  exitScope(): void {
    if (!this.current.parent) throw new Error("Cannot exit the global Q-Lite scope.");
    this.current = this.current.parent;
  }
  declare(entry: Omit<SymbolEntry, "scopeId">): { ok: true; symbol: SymbolEntry } | { ok: false; previous: SymbolEntry } {
    const previous = this.current.symbols.get(entry.name);
    if (previous) return { ok: false, previous };
    const symbol = { ...entry, scopeId: this.current.id };
    this.current.symbols.set(entry.name, symbol);
    return { ok: true, symbol };
  }
  resolve(name: string): SymbolEntry | undefined {
    let scope: Scope | undefined = this.current;
    while (scope) { const found = scope.symbols.get(name); if (found) return found; scope = scope.parent; }
    return undefined;
  }
  snapshot(): SymbolEntry[] {
    const chain: Scope[] = [];
    let scope: Scope | undefined = this.current;
    while (scope) { chain.unshift(scope); scope = scope.parent; }
    return chain.flatMap((item) => [...item.symbols.values()]);
  }
}