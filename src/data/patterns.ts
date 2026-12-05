/**
 * Algorithm notes shown on /patterns. Code is Python and is checked by
 * scripts/test-patterns.py — run it after editing a snippet.
 */

export interface Algorithm {
  slug: string;
  name: string;
  /** When to reach for it. */
  use: string;
  /** How it works, in a few sentences. */
  idea: string;
  complexity: string;
  code: string;
}

export interface PatternCategory {
  slug: string;
  title: string;
  blurb: string;
  algorithms: Algorithm[];
}

/** Tagged template that keeps code verbatim (no escape processing) and trims the edges. */
const py = (strings: TemplateStringsArray) =>
  strings.raw[0].replace(/^\n/, "").trimEnd();

export const patterns: PatternCategory[] = [
  {
    slug: "graph",
    title: "Graphs",
    blurb:
      "Traversals, shortest paths and decompositions. Most graph problems are one of these in disguise once you decide what a node is.",
    algorithms: [
      {
        slug: "bfs",
        name: "Breadth-first search",
        use: "Shortest path when every edge costs the same; level-by-level processing.",
        idea: "Explore the graph in rings around the source using a queue. The first time a node is reached is along a shortest path, so record its distance then and never revisit it.",
        complexity: "O(V + E) time, O(V) space",
        code: py`
from collections import deque

def bfs(graph, source):
    """Shortest distance (in edges) from source to every reachable node."""
    dist = {source: 0}
    queue = deque([source])
    while queue:
        node = queue.popleft()
        for neighbour in graph[node]:
            if neighbour not in dist:
                dist[neighbour] = dist[node] + 1
                queue.append(neighbour)
    return dist`,
      },
      {
        slug: "dfs",
        name: "Depth-first search",
        use: "Connected components, flood fill, cycle detection, anything that needs to exhaust one branch before the next.",
        idea: "Follow edges as deep as possible, backtracking when stuck. An explicit stack avoids Python's recursion limit on large inputs.",
        complexity: "O(V + E) time, O(V) space",
        code: py`
def connected_components(n, graph):
    """Label each node 0..n-1 with the id of its connected component."""
    component = [-1] * n
    count = 0
    for start in range(n):
        if component[start] != -1:
            continue
        component[start] = count
        stack = [start]
        while stack:
            node = stack.pop()
            for neighbour in graph[node]:
                if component[neighbour] == -1:
                    component[neighbour] = count
                    stack.append(neighbour)
        count += 1
    return count, component`,
      },
      {
        slug: "dijkstra",
        name: "Dijkstra's algorithm",
        use: "Single-source shortest paths with non-negative edge weights.",
        idea: "Always settle the closest unsettled node next. A heap gives that node quickly; entries that became stale after a better path was found are simply skipped.",
        complexity: "O((V + E) log V) time, O(V + E) space",
        code: py`
import heapq

def dijkstra(graph, source):
    """graph[u] = [(v, weight), ...] with non-negative weights."""
    dist = {source: 0}
    heap = [(0, source)]
    while heap:
        d, node = heapq.heappop(heap)
        if d > dist[node]:
            continue  # stale entry
        for neighbour, weight in graph[node]:
            nd = d + weight
            if nd < dist.get(neighbour, float("inf")):
                dist[neighbour] = nd
                heapq.heappush(heap, (nd, neighbour))
    return dist`,
      },
      {
        slug: "topological-sort",
        name: "Topological sort (Kahn)",
        use: "Ordering tasks with dependencies; detecting cycles in a directed graph.",
        idea: "Repeatedly take a node with no remaining incoming edges and remove its outgoing edges. If some nodes are never freed, they sit on a cycle.",
        complexity: "O(V + E) time, O(V + E) space",
        code: py`
from collections import deque

def topological_sort(n, edges):
    """An order of 0..n-1 respecting every edge u -> v, or None if there is a cycle."""
    graph = [[] for _ in range(n)]
    indegree = [0] * n
    for u, v in edges:
        graph[u].append(v)
        indegree[v] += 1
    queue = deque(i for i in range(n) if indegree[i] == 0)
    order = []
    while queue:
        node = queue.popleft()
        order.append(node)
        for neighbour in graph[node]:
            indegree[neighbour] -= 1
            if indegree[neighbour] == 0:
                queue.append(neighbour)
    return order if len(order) == n else None`,
      },
      {
        slug: "union-find",
        name: "Union–find (DSU)",
        use: "Merging groups online: Kruskal's MST, connectivity queries, grouping equivalent items.",
        idea: "Each set is a tree identified by its root. Union by size keeps trees shallow and path halving flattens them during lookups, so operations are effectively constant time.",
        complexity: "O(α(n)) amortised per operation",
        code: py`
class DSU:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n

    def find(self, x):
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]  # path halving
            x = self.parent[x]
        return x

    def union(self, a, b):
        a, b = self.find(a), self.find(b)
        if a == b:
            return False
        if self.size[a] < self.size[b]:
            a, b = b, a
        self.parent[b] = a
        self.size[a] += self.size[b]
        return True`,
      },
      {
        slug: "tarjan",
        name: "Tarjan's strongly connected components",
        use: "Condensing a directed graph into its SCC DAG in a single pass (2-SAT, reachability).",
        idea: "Number nodes in DFS order and track the lowest number reachable from each subtree. A node whose low-link equals its own number is the root of a component, and that component is exactly what sits above it on the stack.",
        complexity: "O(V + E) time, O(V) space",
        code: py`
import sys

def tarjan_scc(n, graph):
    """Strongly connected components, in reverse topological order."""
    sys.setrecursionlimit(max(10_000, 2 * n + 10))
    index = [-1] * n
    low = [0] * n
    on_stack = [False] * n
    stack, components = [], []
    counter = 0

    def visit(node):
        nonlocal counter
        index[node] = low[node] = counter
        counter += 1
        stack.append(node)
        on_stack[node] = True
        for neighbour in graph[node]:
            if index[neighbour] == -1:
                visit(neighbour)
                low[node] = min(low[node], low[neighbour])
            elif on_stack[neighbour]:
                low[node] = min(low[node], index[neighbour])
        if low[node] == index[node]:  # node is the root of a component
            component = []
            while True:
                top = stack.pop()
                on_stack[top] = False
                component.append(top)
                if top == node:
                    break
            components.append(component)

    for node in range(n):
        if index[node] == -1:
            visit(node)
    return components`,
      },
      {
        slug: "kosaraju",
        name: "Kosaraju's strongly connected components",
        use: "Same job as Tarjan's; easier to reason about and to write iteratively.",
        idea: "First DFS records the order in which nodes finish. Then, on the reversed graph, start a DFS from each unvisited node in reverse finish order — each search collects exactly one component.",
        complexity: "O(V + E) time, O(V + E) space",
        code: py`
def kosaraju_scc(n, graph):
    """Returns (number of components, component id of each node)."""
    reverse = [[] for _ in range(n)]
    for u in range(n):
        for v in graph[u]:
            reverse[v].append(u)

    seen, order = [False] * n, []
    for start in range(n):  # pass 1: finish order, iterative DFS
        if seen[start]:
            continue
        seen[start] = True
        stack = [(start, iter(graph[start]))]
        while stack:
            node, neighbours = stack[-1]
            for neighbour in neighbours:
                if not seen[neighbour]:
                    seen[neighbour] = True
                    stack.append((neighbour, iter(graph[neighbour])))
                    break
            else:
                stack.pop()
                order.append(node)

    component = [-1] * n
    count = 0
    for start in reversed(order):  # pass 2: DFS on the reversed graph
        if component[start] != -1:
            continue
        component[start] = count
        stack = [start]
        while stack:
            node = stack.pop()
            for neighbour in reverse[node]:
                if component[neighbour] == -1:
                    component[neighbour] = count
                    stack.append(neighbour)
        count += 1
    return count, component`,
      },
    ],
  },
  {
    slug: "number_theory",
    title: "Number theory",
    blurb:
      "Primes, modular arithmetic and fast polynomial multiplication — the toolkit behind every “answer modulo 10⁹ + 7”.",
    algorithms: [
      {
        slug: "fast-power",
        name: "Fast exponentiation",
        use: "Computing aᵇ mod m for huge b; modular inverses modulo a prime.",
        idea: "Square the base and halve the exponent; whenever the current bit of the exponent is set, multiply it into the result.",
        complexity: "O(log b) multiplications",
        code: py`
def power(base, exponent, mod):
    """base**exponent % mod. (Python's pow(base, exponent, mod) does the same.)"""
    result = 1 % mod
    base %= mod
    while exponent:
        if exponent & 1:
            result = result * base % mod
        base = base * base % mod
        exponent >>= 1
    return result`,
      },
      {
        slug: "sieve",
        name: "Sieve of Eratosthenes",
        use: "All primes up to n (n up to ~10⁷ in Python).",
        idea: "Cross out multiples of each prime, starting from its square — smaller multiples were already crossed out by smaller primes. Slice assignment keeps the inner loop in C.",
        complexity: "O(n log log n) time, O(n) space",
        code: py`
def sieve(n):
    """is_prime[i] for 0 <= i <= n."""
    is_prime = [True] * (n + 1)
    for i in range(min(2, n + 1)):
        is_prime[i] = False
    for p in range(2, int(n ** 0.5) + 1):
        if is_prime[p]:
            is_prime[p * p :: p] = [False] * len(range(p * p, n + 1, p))
    return is_prime`,
      },
      {
        slug: "factorisation",
        name: "Smallest-prime-factor sieve",
        use: "Factorising many numbers up to n quickly.",
        idea: "Store each number's smallest prime factor while sieving. Factorising x is then just repeated division by spf[x].",
        complexity: "O(n log log n) build, O(log x) per factorisation",
        code: py`
def smallest_prime_factors(n):
    spf = list(range(n + 1))
    for p in range(2, int(n ** 0.5) + 1):
        if spf[p] == p:
            for multiple in range(p * p, n + 1, p):
                if spf[multiple] == multiple:
                    spf[multiple] = p
    return spf

def factorise(x, spf):
    """Prime factorisation of x (2 <= x <= n) as {prime: exponent}."""
    factors = {}
    while x > 1:
        p = spf[x]
        factors[p] = factors.get(p, 0) + 1
        x //= p
    return factors`,
      },
      {
        slug: "binomial",
        name: "Binomial coefficients mod p",
        use: "Counting problems that need many C(n, k) values modulo a prime.",
        idea: "Precompute factorials and their inverses. By Fermat's little theorem the inverse of a is a^(p−2) mod p; compute it once for n! and walk the rest down.",
        complexity: "O(n) precomputation, O(1) per query",
        code: py`
MOD = 10**9 + 7

def build_factorials(n):
    fact = [1] * (n + 1)
    for i in range(1, n + 1):
        fact[i] = fact[i - 1] * i % MOD
    inv_fact = [1] * (n + 1)
    inv_fact[n] = pow(fact[n], MOD - 2, MOD)
    for i in range(n, 0, -1):
        inv_fact[i - 1] = inv_fact[i] * i % MOD
    return fact, inv_fact

def n_choose_k(n, k, fact, inv_fact):
    if k < 0 or k > n:
        return 0
    return fact[n] * inv_fact[k] % MOD * inv_fact[n - k] % MOD`,
      },
      {
        slug: "ntt",
        name: "Number-theoretic transform",
        use: "Multiplying large polynomials or big integers; convolutions of counts.",
        idea: "The Fourier transform, but over integers modulo a prime with roots of unity of every power-of-two order. Transform both inputs, multiply pointwise, transform back — exact, with no floating-point error.",
        complexity: "O(n log n) time, O(n) space",
        code: py`
MOD = 998244353  # 119 * 2**23 + 1, primitive root 3

def ntt(a, invert):
    n = len(a)
    j = 0
    for i in range(1, n):  # bit-reversal permutation
        bit = n >> 1
        while j & bit:
            j ^= bit
            bit >>= 1
        j |= bit
        if i < j:
            a[i], a[j] = a[j], a[i]
    length = 2
    while length <= n:
        w = pow(3, (MOD - 1) // length, MOD)
        if invert:
            w = pow(w, MOD - 2, MOD)
        half = length // 2
        for start in range(0, n, length):
            wn = 1
            for k in range(start, start + half):
                u, v = a[k], a[k + half] * wn % MOD
                a[k] = (u + v) % MOD
                a[k + half] = (u - v) % MOD
                wn = wn * w % MOD
        length <<= 1
    if invert:
        inv_n = pow(n, MOD - 2, MOD)
        for i in range(n):
            a[i] = a[i] * inv_n % MOD

def multiply(p, q):
    """Coefficients of p(x) * q(x) modulo MOD."""
    size = 1
    while size < len(p) + len(q) - 1:
        size <<= 1
    fa = p + [0] * (size - len(p))
    fb = q + [0] * (size - len(q))
    ntt(fa, False)
    ntt(fb, False)
    product = [x * y % MOD for x, y in zip(fa, fb)]
    ntt(product, True)
    return product[: len(p) + len(q) - 1]`,
      },
    ],
  },
  {
    slug: "data_structures",
    title: "Data structures",
    blurb:
      "Structures that turn an O(n) query into O(log n) or O(1). Most “range something” problems want one of these.",
    algorithms: [
      {
        slug: "fenwick",
        name: "Fenwick tree (binary indexed tree)",
        use: "Prefix sums with point updates; counting inversions.",
        idea: "Index i stores the sum of a block whose length is the lowest set bit of i. Adding or removing that bit walks between blocks, so both operations touch O(log n) of them.",
        complexity: "O(log n) per update and query, O(n) space",
        code: py`
class FenwickTree:
    """0-based indices."""

    def __init__(self, n):
        self.tree = [0] * (n + 1)

    def add(self, i, delta):
        i += 1
        while i < len(self.tree):
            self.tree[i] += delta
            i += i & -i

    def prefix_sum(self, i):
        """Sum of elements [0, i)."""
        total = 0
        while i > 0:
            total += self.tree[i]
            i -= i & -i
        return total

    def range_sum(self, left, right):
        """Sum of elements [left, right)."""
        return self.prefix_sum(right) - self.prefix_sum(left)`,
      },
      {
        slug: "segment-tree",
        name: "Segment tree",
        use: "Range queries for any associative operation (min, max, gcd, sum) with point updates.",
        idea: "A complete binary tree over the array where each node stores the combination of its two children. This bottom-up version stores the tree in a flat list of size 2n and climbs from the leaves.",
        complexity: "O(log n) per update and query, O(n) space",
        code: py`
class SegmentTree:
    def __init__(self, values, op=min, identity=float("inf")):
        self.n = len(values)
        self.op = op
        self.identity = identity
        self.tree = [identity] * self.n + list(values)
        for i in range(self.n - 1, 0, -1):
            self.tree[i] = op(self.tree[2 * i], self.tree[2 * i + 1])

    def update(self, i, value):
        i += self.n
        self.tree[i] = value
        while i > 1:
            i //= 2
            self.tree[i] = self.op(self.tree[2 * i], self.tree[2 * i + 1])

    def query(self, left, right):
        """op over values[left:right]."""
        result_left = result_right = self.identity
        left += self.n
        right += self.n
        while left < right:
            if left & 1:
                result_left = self.op(result_left, self.tree[left])
                left += 1
            if right & 1:
                right -= 1
                result_right = self.op(self.tree[right], result_right)
            left //= 2
            right //= 2
        return self.op(result_left, result_right)`,
      },
      {
        slug: "sparse-table",
        name: "Sparse table",
        use: "Range minimum (or any idempotent operation) on an array that never changes.",
        idea: "Precompute the minimum of every window whose length is a power of two. Any range is covered by two such windows that may overlap — harmless for min.",
        complexity: "O(n log n) build, O(1) per query",
        code: py`
class SparseTable:
    def __init__(self, values):
        self.table = [list(values)]
        j = 1
        while 2 * j <= len(values):
            previous = self.table[-1]
            self.table.append(
                [min(previous[i], previous[i + j]) for i in range(len(values) - 2 * j + 1)]
            )
            j *= 2

    def query(self, left, right):
        """min(values[left:right]); requires left < right."""
        k = (right - left).bit_length() - 1
        row = self.table[k]
        return min(row[left], row[right - (1 << k)])`,
      },
      {
        slug: "monotonic-stack",
        name: "Monotonic stack",
        use: "Next/previous greater or smaller element; largest rectangle in a histogram; stock span.",
        idea: "Keep indices whose answer is still unknown on a stack with values in decreasing order. A new value resolves every smaller value on top of the stack.",
        complexity: "O(n) time — each index is pushed and popped once",
        code: py`
def next_greater(values):
    """For each index, the index of the next strictly greater value, or -1."""
    answer = [-1] * len(values)
    stack = []
    for i, value in enumerate(values):
        while stack and values[stack[-1]] < value:
            answer[stack.pop()] = i
        stack.append(i)
    return answer`,
      },
      {
        slug: "trie",
        name: "Trie",
        use: "Prefix lookups, autocomplete, word search on a grid, maximum-XOR pairs (bitwise trie).",
        idea: "A tree whose edges are characters, so every word is a path from the root and words that share a prefix share a path.",
        complexity: "O(length) per operation, O(total characters) space",
        code: py`
class Trie:
    END = "$"

    def __init__(self):
        self.root = {}

    def insert(self, word):
        node = self.root
        for char in word:
            node = node.setdefault(char, {})
        node[self.END] = True

    def contains(self, word):
        node = self._walk(word)
        return node is not None and self.END in node

    def starts_with(self, prefix):
        return self._walk(prefix) is not None

    def _walk(self, text):
        node = self.root
        for char in text:
            if char not in node:
                return None
            node = node[char]
        return node`,
      },
    ],
  },
  {
    slug: "string",
    title: "Strings",
    blurb:
      "Linear-time pattern matching. The prefix function and Z-function solve surprisingly many problems beyond plain search.",
    algorithms: [
      {
        slug: "kmp",
        name: "Knuth–Morris–Pratt",
        use: "Finding every occurrence of a pattern; periods and borders of a string.",
        idea: "The prefix function records, for each position, the longest proper prefix that is also a suffix. On a mismatch, it says how far the pattern can slide without re-reading the text.",
        complexity: "O(n + m) time, O(m) space",
        code: py`
def prefix_function(s):
    """pi[i] = length of the longest proper prefix of s[:i+1] that is also its suffix."""
    pi = [0] * len(s)
    for i in range(1, len(s)):
        k = pi[i - 1]
        while k and s[i] != s[k]:
            k = pi[k - 1]
        if s[i] == s[k]:
            k += 1
        pi[i] = k
    return pi

def find_all(text, pattern):
    """Start index of every occurrence of a non-empty pattern in text."""
    pi = prefix_function(pattern)
    matches, k = [], 0
    for i, char in enumerate(text):
        while k and char != pattern[k]:
            k = pi[k - 1]
        if char == pattern[k]:
            k += 1
        if k == len(pattern):
            matches.append(i - k + 1)
            k = pi[k - 1]
    return matches`,
      },
      {
        slug: "rabin-karp",
        name: "Rabin–Karp",
        use: "Comparing many substrings quickly; multiple-pattern search; longest duplicate substring with binary search.",
        idea: "Treat each window as a number in base b modulo a large prime and update it in O(1) as the window slides. Equal hashes are only candidates, so confirm them.",
        complexity: "O(n + m) expected time",
        code: py`
def rabin_karp(text, pattern, base=131, mod=(1 << 61) - 1):
    n, m = len(text), len(pattern)
    if m == 0 or m > n:
        return list(range(n + 1)) if m == 0 else []
    high = pow(base, m - 1, mod)
    target = current = 0
    for i in range(m):
        target = (target * base + ord(pattern[i])) % mod
        current = (current * base + ord(text[i])) % mod
    matches = []
    for start in range(n - m + 1):
        if current == target and text[start : start + m] == pattern:
            matches.append(start)
        if start + m < n:
            current = ((current - ord(text[start]) * high) * base + ord(text[start + m])) % mod
    return matches`,
      },
      {
        slug: "z-function",
        name: "Z-function",
        use: "Pattern search (run it on pattern + separator + text), string periods, counting distinct prefixes.",
        idea: "z[i] is how far s[i:] agrees with s. Keep the rightmost window known to match a prefix; inside it, earlier answers give a head start so the total work stays linear.",
        complexity: "O(n) time, O(n) space",
        code: py`
def z_function(s):
    """z[i] = length of the longest common prefix of s and s[i:]."""
    n = len(s)
    z = [0] * n
    left = right = 0  # s[left:right] matches a prefix of s
    for i in range(1, n):
        if i < right:
            z[i] = min(right - i, z[i - left])
        while i + z[i] < n and s[z[i]] == s[i + z[i]]:
            z[i] += 1
        if i + z[i] > right:
            left, right = i, i + z[i]
    if n:
        z[0] = n
    return z`,
      },
    ],
  },
  {
    slug: "geometry",
    title: "Geometry",
    blurb:
      "Almost everything starts from the cross product. Keep coordinates as integers for as long as possible to avoid precision trouble.",
    algorithms: [
      {
        slug: "orientation",
        name: "Cross product and orientation",
        use: "Deciding whether three points turn left, turn right or are collinear.",
        idea: "The z-component of (a − o) × (b − o) is positive for a counter-clockwise turn, negative for clockwise and zero for collinear points. It is also twice the signed area of the triangle.",
        complexity: "O(1)",
        code: py`
def cross(o, a, b):
    """> 0: o -> a -> b turns left, < 0: turns right, 0: collinear."""
    return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])`,
      },
      {
        slug: "segment-intersection",
        name: "Segment intersection",
        use: "Do two line segments touch or cross?",
        idea: "They cross properly when each segment's endpoints lie strictly on opposite sides of the other. Otherwise they can only meet if an endpoint is collinear with, and lies on, the other segment.",
        complexity: "O(1)",
        code: py`
def on_segment(p, q, r):
    """For r collinear with p-q: does r lie between p and q?"""
    return (min(p[0], q[0]) <= r[0] <= max(p[0], q[0])
            and min(p[1], q[1]) <= r[1] <= max(p[1], q[1]))

def segments_intersect(p1, p2, q1, q2):
    d1, d2 = cross(q1, q2, p1), cross(q1, q2, p2)
    d3, d4 = cross(p1, p2, q1), cross(p1, p2, q2)
    if d1 * d2 < 0 and d3 * d4 < 0:
        return True
    return ((d1 == 0 and on_segment(q1, q2, p1))
            or (d2 == 0 and on_segment(q1, q2, p2))
            or (d3 == 0 and on_segment(p1, p2, q1))
            or (d4 == 0 and on_segment(p1, p2, q2)))`,
      },
      {
        slug: "convex-hull",
        name: "Convex hull (monotone chain)",
        use: "Smallest convex polygon around a set of points; farthest pair; fencing problems.",
        idea: "Sort the points, then build the lower and upper hulls separately, popping any point that would make a clockwise turn.",
        complexity: "O(n log n) time, O(n) space",
        code: py`
def convex_hull(points):
    """Hull vertices in counter-clockwise order, without collinear points."""
    points = sorted(set(points))
    if len(points) <= 2:
        return points

    def half(sequence):
        hull = []
        for p in sequence:
            while len(hull) >= 2 and cross(hull[-2], hull[-1], p) <= 0:
                hull.pop()
            hull.append(p)
        return hull

    lower, upper = half(points), half(reversed(points))
    return lower[:-1] + upper[:-1]`,
      },
      {
        slug: "polygon-area",
        name: "Polygon area (shoelace)",
        use: "Area of any simple polygon given its vertices in order; with Pick's theorem, counting lattice points.",
        idea: "Sum the cross products of consecutive vertices: the triangles outside the polygon cancel out, leaving twice the enclosed area.",
        complexity: "O(n)",
        code: py`
def polygon_area(vertices):
    twice_area = 0
    for i in range(len(vertices)):
        x1, y1 = vertices[i]
        x2, y2 = vertices[(i + 1) % len(vertices)]
        twice_area += x1 * y2 - x2 * y1
    return abs(twice_area) / 2`,
      },
    ],
  },
  {
    slug: "algebra",
    title: "Algebra",
    blurb:
      "Euclid's algorithm and matrix powers: small ideas that keep showing up in recurrences and modular arithmetic.",
    algorithms: [
      {
        slug: "gcd",
        name: "GCD and LCM",
        use: "Reducing fractions, cycle lengths, “every k-th day” problems.",
        idea: "gcd(a, b) = gcd(b, a mod b), and the remainder at least halves every two steps. Divide before multiplying in the LCM to keep numbers small.",
        complexity: "O(log min(a, b))",
        code: py`
def gcd(a, b):
    while b:
        a, b = b, a % b
    return abs(a)

def lcm(a, b):
    return abs(a // gcd(a, b) * b) if a and b else 0`,
      },
      {
        slug: "extended-euclid",
        name: "Extended Euclid",
        use: "Solving ax + by = g; modular inverses for any modulus; the Chinese remainder theorem.",
        idea: "Run Euclid's algorithm while tracking how each remainder is written as a combination of a and b.",
        complexity: "O(log min(a, b))",
        code: py`
def extended_gcd(a, b):
    """(g, x, y) with a*x + b*y == g == gcd(a, b)."""
    old_r, r = a, b
    old_x, x = 1, 0
    old_y, y = 0, 1
    while r:
        q = old_r // r
        old_r, r = r, old_r - q * r
        old_x, x = x, old_x - q * x
        old_y, y = y, old_y - q * y
    return old_r, old_x, old_y

def mod_inverse(a, m):
    """Inverse of a modulo m, or None when gcd(a, m) != 1."""
    g, x, _ = extended_gcd(a % m, m)
    return x % m if g == 1 else None`,
      },
      {
        slug: "matrix-power",
        name: "Matrix exponentiation",
        use: "The n-th term of a linear recurrence for n up to 10¹⁸; counting paths of length n.",
        idea: "Write one step of the recurrence as a matrix, then raise it to the n-th power by repeated squaring.",
        complexity: "O(k³ log n) for a k × k matrix",
        code: py`
MOD = 10**9 + 7

def mat_mult(A, B):
    return [
        [sum(A[i][k] * B[k][j] for k in range(len(B))) % MOD for j in range(len(B[0]))]
        for i in range(len(A))
    ]

def mat_pow(M, exponent):
    result = [[int(i == j) for j in range(len(M))] for i in range(len(M))]
    while exponent:
        if exponent & 1:
            result = mat_mult(result, M)
        M = mat_mult(M, M)
        exponent >>= 1
    return result

def fibonacci(n):
    """F(n) mod MOD, using [[1, 1], [1, 0]]^n = [[F(n+1), F(n)], [F(n), F(n-1)]]."""
    return mat_pow([[1, 1], [1, 0]], n)[0][1]`,
      },
    ],
  },
];
