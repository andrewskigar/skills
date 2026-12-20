# Control-Flow Complexity & Readability Metrics

> Complexity metrics quantify how hard a function is to test and understand. Cyclomatic Complexity (McCabe 1976) counts linearly independent execution paths to bound testability, while Cognitive Complexity (Campbell 2018) penalizes nesting depth, broken linear flow, and tangled boolean logic to measure human reading effort. Flattening control flow with guard clauses, early returns, and named predicates directly lowers cognitive load without fragmenting code into shallow micro-functions.

## Origin & definitions
- **Cyclomatic Complexity** was introduced by Thomas J. McCabe in "A Complexity Measure" (*IEEE Transactions on Software Engineering*, 1976, `https://doi.org/10.1109/TSE.1976.233837`). Defined on a function's control-flow graph as $V(G) = E - N + 2P$ (edges $E$, nodes $N$, connected components $P$; for a single function, $1 + \text{decision points}$), it measures the number of linearly independent paths—establishing a lower bound on branch/path test cases. McCabe originally suggested an upper bound of 10 as a practical warning threshold.
- **Cognitive Complexity** was introduced by G. Ann Campbell (SonarSource) in "Cognitive Complexity: An Overview and Evaluation" (*TechDebt '18*, 2018, `https://doi.org/10.1145/3194164.3194186`) to address a key limitation of McCabe's metric: a flat 10-case `switch` has high cyclomatic complexity despite being trivial to read, whereas deeply nested `if`/`for` blocks are far harder for humans to trace. Cognitive Complexity increments for:
  1. **Breaks in linear flow** (`if`, `else if`, `else`, loops, `catch`, recursion, jumps to labels, sequences of mixed boolean operators like `a && b || c`).
  2. **Nesting depth** (each nested control-flow structure adds a penalty equal to its current nesting level).
  3. **Zero penalty for shorthand** that collapses branching into readable idioms (e.g., null-coalescing `??`, optional chaining `?.`, or a single flat `switch`/`match` counted once rather than per case).
- **Structured control flow & early returns:** McConnell (*Code Complete*, 2nd ed., ch. 17 & ch. 19) and Fowler (*Refactoring*, 2nd ed., ch. 10 "Replace Nested Conditional with Guard Clauses") document flattening nested conditionals into guard clauses and extracting complex boolean expressions into named predicates.

## Why it matters
- **Distinguishes testability from understandability:** High Cyclomatic Complexity warns that a function requires many test paths; high Cognitive Complexity warns that a reader must hold too many nested conditions in working memory at once.
- **Concrete, checkable target for agents:** Unlike subjective "keep it clean" advice, nesting depth (e.g., $\le 2\text{--}3$ levels) and boolean-clause tangling are directly observable in code *(author's synthesis)*.
- **Avoids premature micro-splitting:** Lowering nesting via guard clauses keeps linear logic in one *deep* function rather than shattering it into conjoined 3-line helpers (see [../architecture/deep-modules-and-complexity.md](../architecture/deep-modules-and-complexity.md)).

## Heuristics / actionable rules
- **Use guard clauses and early returns** to handle edge cases, preconditions, and invalid inputs at the top of a function, leaving the main "happy path" unindented at the left margin (Fowler, *Refactoring* ch. 10).
- **Keep nesting depth shallow** (target $\le 2\text{--}3$ levels of control-flow indentation). When a loop body contains nested `if`/`for` blocks, extract the inner body into a cohesive helper function or invert the condition with `continue` *(author's synthesis)*.
- **Prefer positive conditionals** (`if (isEligible)` rather than `if (!isNotEligible)`), and invert `if`/`else` so the shorter or exceptional branch exits first (McConnell, *Code Complete* ch. 19.1).
- **Name non-trivial boolean expressions.** When a condition mixes `&&` and `||` across 3+ clauses, extract a named boolean variable or pure predicate function (`const canAutoApprove = ...`) so the branch reads in domain terms (Fowler, *Refactoring* ch. 10 "Decompose Conditional").
- **Treat flat exhaustive `switch`/`match` as low cognitive load**, and avoid replacing a clear 6-way `match` with 6 shallow classes solely to game a cyclomatic-complexity linter *(author's synthesis)*.

## Smells & violations
- **Arrow code (arrowhead anti-pattern):** 4+ levels of nested `if` / `for` / `try` blocks marching across the screen.
- **Boolean spaghetti:** `if ((a && !b) || (c && d && !e))` inline inside an `if` or `while` header.
- **Double negatives:** `if (!user.isNotBanned && !isDisabled)`.
- **Redundant `else` after return:** wrapping the rest of a function in `else { ... }` when the `if` branch already returns or throws.
- **Linter-gaming fragmentation:** splitting a simple flat `switch` into tiny indirection classes just to reduce Cyclomatic Complexity below an arbitrary number.

## Trade-offs, limits & counter-arguments
- **Metrics are indicators, not goals (Goodhart's Law):** Optimizing strictly for low Cyclomatic Complexity can worsen readability by scattering cohesive state transitions across many tiny methods (Ousterhout, *APOSD* ch. 9).
- **Single-exit dogma vs. guard clauses:** Older structured-programming rules advocated a single `return` at the bottom of every function (useful in manual C resource cleanup without RAII/`defer`), which often *increases* nesting. Modern languages with RAII, `defer`, `with`, or `try/finally` make early returns both safe and clearer (McConnell, *Code Complete* ch. 17.1).

## Example
```ts
// Bad: deep nesting (cognitive complexity spikes) and mixed boolean logic
function applyPromo(order: Order, promo: Promo | null): Money {
  if (order.items.length > 0) {
    if (promo !== null) {
      if (!promo.isExpired && (promo.minTotal === null || order.subtotal.gte(promo.minTotal))) {
        return order.subtotal.subtract(promo.discountFor(order.subtotal));
      }
    }
  }
  return order.subtotal;
}

// Good: guard clauses + named predicate -> flat, linear reading flow
function applyPromo(order: Order, promo: Promo | null): Money {
  if (order.items.length === 0 || promo === null) return order.subtotal;

  const meetsMinimum = promo.minTotal === null || order.subtotal.gte(promo.minTotal);
  if (promo.isExpired || !meetsMinimum) return order.subtotal;

  return order.subtotal.subtract(promo.discountFor(order.subtotal));
}
```

## Language notes
- **Go:** Idiomatic Go strongly favors left-aligned "happy paths" with early `if err != nil { return ... }` and `continue` guards (*Effective Go*, "If" — omit `else` when the `if` body ends in `return` or `break`).
- **Rust:** The `?` operator, `let ... else` statements, and exhaustive `match` eliminate most nested `if let` pyramids cleanly.
- **Python:** Guard clauses + `continue` keep indentation flat (PEP 20: "Flat is better than nested"); comprehensions and `any()`/`all()` replace noisy single-purpose loops.
- **PHP:** Early returns, `match` expressions (PHP 8.0+), and null-safe `?->` / `??` operators replace nested `if (isset(...))` blocks.
- **JavaScript / TypeScript:** Early returns, optional chaining (`?.`), nullish coalescing (`??`), and `.filter().map()` pipelines flatten nested imperative loops; avoid chaining ternary operators (`a ? b : c ? d : e`).

## Related topics
- [functions-and-methods.md](./functions-and-methods.md), [code-smells-and-refactoring.md](./code-smells-and-refactoring.md)
- [../architecture/deep-modules-and-complexity.md](../architecture/deep-modules-and-complexity.md), [../architecture/principle-conflicts.md](../architecture/principle-conflicts.md)

## Skill seeds
### Candidate rules
- Flatten nested conditionals with guard clauses and early returns so the main path stays left-aligned (target $\le 2\text{--}3$ nesting levels).
- Drop redundant `else` blocks after a `return`, `throw`, `break`, or `continue`.
- Extract complex boolean conditions (3+ clauses or mixed `&&`/`||`) into named variables or pure predicate functions.
- Prefer positive boolean names and conditionals; avoid double negatives.
- Do not shatter a flat, readable `switch`/`match` into shallow classes solely to lower a cyclomatic-complexity count.

### Review checklist
- Does any function nest control flow more than 3 levels deep where guard clauses or helper extraction would flatten it?
- Are complex boolean expressions named clearly in domain terms?
- Are there redundant `else` branches after early exits or chained ternaries that hurt readability?

### Conflicts / tensions
- **Low complexity score vs. deep modules:** Gaming Cyclomatic Complexity by splitting flat dispatch into tiny classes creates shallow modules ([../architecture/deep-modules-and-complexity.md](../architecture/deep-modules-and-complexity.md)).

## References
- Campbell, G. A. "Cognitive Complexity: An Overview and Evaluation." *TechDebt '18: International Conference on Technical Debt*, May 2018. https://doi.org/10.1145/3194164.3194186
- Fowler, M. *Refactoring: Improving the Design of Existing Code*, 2nd ed. Addison-Wesley, 2018 (ch. 10 "Simplifying Conditional Logic").
- McCabe, T. J. "A Complexity Measure." *IEEE Transactions on Software Engineering* SE-2(4):308–320, December 1976. https://doi.org/10.1109/TSE.1976.233837
- McConnell, S. *Code Complete*, 2nd ed. Microsoft Press, 2004 (ch. 17, ch. 19).
- Ousterhout, J. *A Philosophy of Software Design*, 2nd ed. Yaknyam Press, 2021 (ch. 9).
- Peters, T. "PEP 20 – The Zen of Python." https://peps.python.org/pep-0020/
- The Go Authors. "Effective Go." https://go.dev/doc/effective_go
