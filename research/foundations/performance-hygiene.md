# Performance Hygiene

> Avoid both premature micro-optimization and avoidable structural slowness. While micro-optimizing cold code hurts clarity for negligible gain, basic performance hygiene—avoiding N+1 queries, accidental quadratic loops, unbounded result sets, and unnecessary full-table loads—is a correctness and maintainability concern that belongs in every implementation.

## Origin & definitions
- **Knuth's rule in full:** Donald E. Knuth in "Structured Programming with `go to` Statements" (*ACM Computing Surveys* 6(4), 1974) wrote: *"We should forget about small efficiencies, say about 97% of the time: premature optimization is the root of all evil. Yet we should not pass up our opportunities in that critical 3%."* The full quote rejects both premature micro-tweaking and ignoring algorithmic or I/O bottlenecks.
- **Algorithmic & I/O scaling:** Jon Bentley (*Programming Pearls*, 2nd ed., 2000) emphasizes choosing the right data structure and asymptotic complexity before tuning code. Martin Kleppmann (*Designing Data-Intensive Applications*, 2017) and Michael T. Nygard (*Release It!*, 2nd ed., 2018) document how unbounded queries, N+1 database round-trips, and missing pagination cause production outages long before CPU micro-efficiency matters.

## Why it matters
- **Structural performance bugs fail silently in development:** An N+1 query or `SELECT *` without a `LIMIT` runs in 5 ms on 10 seed rows and takes down production on 100,000 rows.
- **Accidental $O(n^2)$ is common in generated code:** Repeated linear scans (`array.includes`/`find` inside a loop), repeated array/string copying in a `reduce` accumulator (`[...acc, item]`), or per-item DB queries inside a `for` loop are easy to write and just as easy to avoid with a `Set`/`Map` or batch query *(author's synthesis)*.

## Heuristics / actionable rules
- **Eliminate N+1 I/O in loops:** Never execute a database query, HTTP call, or RPC per item inside a loop when a single batch query (`WHERE id IN (...)`, `JOIN`, DataLoader) or bounded concurrent batch fetches the data in $O(1)$ round-trips.
- **Bound every query and response:** Paginate list endpoints and cap batch/query sizes (`LIMIT`); never load an unbounded table or file into memory when streaming or cursor-based iteration works.
- **Avoid accidental quadratic complexity ($O(n^2)$):** Index lookup collections into a `Set` or `Map`/dict before looping rather than calling `.includes()`/`.find()` inside a loop; use localized mutation (push to a local array/buffer, `strings.Builder`, `StringBuilder`) instead of copying an array or string on every iteration.
- **Project only the columns/fields you need** on large tables or wide payloads, and disable ORM change-tracking overhead on read-only queries.
- **Profile before micro-optimizing:** Do not sacrifice readability, immutability, or clean boundaries for speculative low-level speedups without a benchmark or profile proving the path is hot (Knuth 1974; [../architecture/principle-conflicts.md](../architecture/principle-conflicts.md)).

## Smells & violations
- **N+1 query loop:** `for (const order of orders) { order.customer = await db.findCustomer(order.customerId); }`.
- **Accidental $O(n^2)$ spread/concat:** `items.reduce((acc, x) => [...acc, transform(x)], [])` or `for (x of a) if (b.includes(x))`.
- **Unbounded `findAll()`:** Loading every row from a growing table into application memory to filter, count, or paginate in code.
- **Premature micro-optimization:** Replacing a clear pure helper with bit-twiddling, global object pools, or manual caching on a path called once per minute with no measurement.

## Trade-offs, limits & counter-arguments
- **Simplicity vs. batching on tiny fixed sets:** If a list is statically bounded to 2–3 items (e.g., 3 config keys), a simple loop is fine; the rule matters whenever $N$ grows with user data or traffic *(author's synthesis)*.
- **Caching adds invalidation complexity:** Reach for better queries, indexes, and batching before introducing a cache, which brings staleness, stampedes, and memory-management overhead.

## Example
```ts
// Bad: N+1 DB queries + O(n^2) lookup
async function attachCustomers(orders: Order[], blockedIds: string[]) {
  const result = [];
  for (const order of orders) {
    if (blockedIds.includes(order.customerId)) continue; // O(n) per iteration
    const customer = await db.findCustomer(order.customerId); // 1 query per order
    result.push({ order, customer });
  }
  return result;
}

// Good: O(1) Set lookup + single batched query
async function attachCustomers(orders: readonly Order[], blockedIds: readonly string[]) {
  const blocked = new Set(blockedIds);
  const active = orders.filter((o) => !blocked.has(o.customerId));
  const customerIds = [...new Set(active.map((o) => o.customerId))];
  const customers = await db.findCustomersByIds(customerIds); // 1 query total
  const byId = new Map(customers.map((c) => [c.id, c]));
  return active.map((order) => ({ order, customer: byId.get(order.customerId) }));
}
```

## Language notes
- **JavaScript / TypeScript:** Avoid `[...acc, item]` or `{ ...acc, [k]: v }` inside `reduce` over large arrays; build a local `Map`/`Array` and return it. Use `Set` for membership checks.
- **Go:** Preallocate slices/maps when size is known (`make([]T, 0, len(in))`); use `strings.Builder` instead of `+=` in loops; stream large bodies with `io.Reader` instead of `io.ReadAll`.
- **Python:** Use `set`/`dict` for membership lookups (not `x in list` in a loop), generator expressions for streaming large inputs, `"".join(parts)` instead of string `+=` in loops, and ORM eager loading (`select_related`/`prefetch_related` or `selectinload`) to avoid N+1 queries.
- **PHP:** Use Doctrine/Eloquent eager loading (`with(...)`, `JOIN FETCH`) to prevent N+1 queries; stream large exports with generators/cursors instead of hydrating thousands of ORM entities into memory.
- **Rust:** Prefer iterators and `Vec::with_capacity` when length is known; avoid unnecessary `.clone()` inside loops; borrow slices (`&[T]`, `&str`) instead of allocating owned copies.

## Related topics
- [../architecture/immutability.md](../architecture/immutability.md), [../architecture/principle-conflicts.md](../architecture/principle-conflicts.md)
- [../architecture/concurrency-and-reliability.md](../architecture/concurrency-and-reliability.md), [../patterns/repository.md](../patterns/repository.md)

## Skill seeds
### Candidate rules
- Avoid N+1 I/O: batch database queries and external calls instead of querying per item inside a loop.
- Bound every list query, batch, and response with explicit pagination or limits; stream large datasets instead of loading unbounded tables into memory.
- Avoid accidental $O(n^2)$ loops: use `Set`/`Map` for repeated membership lookups and localized mutation (builders/accumulators) instead of copying collections or strings on every iteration.
- Measure with a benchmark or profile before trading readability or immutability for micro-optimizations.

### Review checklist
- Does any loop issue a database query, network call, or linear scan over another growing collection?
- Are all list queries and batch jobs bounded/paginated rather than loading unbounded data into memory?
- If readability or immutability was traded for speed, is there a measurement or clear asymptotic reason?

### Conflicts / tensions
- **Immutability vs. performance:** Default to immutable across boundaries, and use strictly local mutation inside a function to avoid $O(n^2)$ copying ([../architecture/principle-conflicts.md](../architecture/principle-conflicts.md)).
- **KISS vs. premature optimization:** Keep cold paths simple; fix algorithmic/I/O scaling upfront, defer micro-tuning until profiled.

## References
- Bentley, J. *Programming Pearls*, 2nd ed. Addison-Wesley, 2000.
- Kleppmann, M. *Designing Data-Intensive Applications*. O'Reilly Media, 2017.
- Knuth, D. E. "Structured Programming with `go to` Statements." *ACM Computing Surveys* 6(4):261–301, December 1974. https://doi.org/10.1145/356635.356640
- Nygard, M. T. *Release It!: Design and Deploy Production-Ready Software*, 2nd ed. The Pragmatic Bookshelf, 2018.
