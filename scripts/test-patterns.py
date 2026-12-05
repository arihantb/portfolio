#!/usr/bin/env python3
"""Checks every code snippet in src/data/patterns.ts against brute force.

    python3 scripts/test-patterns.py
"""
import itertools
import math
import os
import random
import re
from collections import defaultdict
from pathlib import Path

SOURCE = Path(__file__).resolve().parent.parent / "src" / "data" / "patterns.ts"


def load_categories():
    text = SOURCE.read_text()
    categories = {}
    for block in re.split(r'\n  \{\n    slug: "', text)[1:]:
        slug = block.split('"', 1)[0]
        snippets = re.findall(r"code: py`\n(.*?)`,", block, re.S)
        namespace = {}
        for snippet in snippets:
            exec(snippet, namespace)
        categories[slug] = namespace
    return categories


random.seed(7)
ns = load_categories()


def random_graph(n, m, directed=True):
    graph = [[] for _ in range(n)]
    for _ in range(m):
        u, v = random.randrange(n), random.randrange(n)
        graph[u].append(v)
        if not directed:
            graph[v].append(u)
    return graph


def reachable(graph, source):
    seen, stack = {source}, [source]
    while stack:
        for v in graph[stack.pop()]:
            if v not in seen:
                seen.add(v)
                stack.append(v)
    return seen


# --- graph -----------------------------------------------------------------
g = ns["graph"]
for _ in range(200):
    n = random.randint(1, 9)
    graph = random_graph(n, random.randint(0, 20), directed=False)
    # BFS vs. Floyd–Warshall on unit weights
    dist = [[math.inf] * n for _ in range(n)]
    for u in range(n):
        dist[u][u] = 0
        for v in graph[u]:
            dist[u][v] = min(dist[u][v], 1)
    for k, i, j in itertools.product(range(n), repeat=3):
        dist[i][j] = min(dist[i][j], dist[i][k] + dist[k][j])
    got = g["bfs"](graph, 0)
    assert got == {v: dist[0][v] for v in range(n) if dist[0][v] < math.inf}

    count, comp = g["connected_components"](n, graph)
    for u, v in itertools.product(range(n), repeat=2):
        assert (comp[u] == comp[v]) == (v in reachable(graph, u))
    assert count == len(set(comp))

    # Dijkstra vs. Bellman–Ford
    weighted = [[(v, random.randint(0, 9)) for v in random.sample(range(n), random.randint(0, n))] for _ in range(n)]
    best = [math.inf] * n
    best[0] = 0
    for _ in range(n):
        for u in range(n):
            for v, w in weighted[u]:
                best[v] = min(best[v], best[u] + w)
    assert g["dijkstra"](weighted, 0) == {v: best[v] for v in range(n) if best[v] < math.inf}

    # DSU vs. components
    dsu = g["DSU"](n)
    for u in range(n):
        for v in graph[u]:
            dsu.union(u, v)
    for u, v in itertools.product(range(n), repeat=2):
        assert (dsu.find(u) == dsu.find(v)) == (comp[u] == comp[v])

    # SCCs vs. mutual reachability
    directed = random_graph(n, random.randint(0, 15))
    reach = [reachable(directed, u) for u in range(n)]
    same = lambda u, v: v in reach[u] and u in reach[v]
    components = g["tarjan_scc"](n, directed)
    assert sorted(x for c in components for x in c) == list(range(n))
    for c in components:
        assert all(same(c[0], x) for x in c)
    assert len(components) == len({frozenset(v for v in range(n) if same(u, v)) for u in range(n)})
    # reverse topological order: no edge from an earlier component to a later one
    position = {x: i for i, c in enumerate(components) for x in c}
    assert all(position[u] >= position[v] for u in range(n) for v in directed[u])
    k_count, k_comp = g["kosaraju_scc"](n, directed)
    assert k_count == len(components)
    for u, v in itertools.product(range(n), repeat=2):
        assert (k_comp[u] == k_comp[v]) == same(u, v)

    # topological sort
    edges = [(u, v) for u in range(n) for v in directed[u]]
    order = g["topological_sort"](n, edges)
    acyclic = all(len(c) == 1 for c in components) and all(u != v for u, v in edges)
    if acyclic:
        index = {x: i for i, x in enumerate(order)}
        assert sorted(order) == list(range(n)) and all(index[u] < index[v] for u, v in edges)
    else:
        assert order is None

# --- number theory -----------------------------------------------------------
t = ns["number_theory"]
for _ in range(500):
    b, e, m = random.randint(0, 10**9), random.randint(0, 10**6), random.randint(1, 10**9)
    assert t["power"](b, e, m) == pow(b, e, m)
for n in range(0, 300):
    primes = t["sieve"](n)
    assert primes == [x > 1 and all(x % d for d in range(2, int(x**0.5) + 1)) for x in range(n + 1)]
spf = t["smallest_prime_factors"](10**4)
for x in range(2, 10**4 + 1):
    factors = t["factorise"](x, spf)
    assert math.prod(p**k for p, k in factors.items()) == x
    assert all(t["sieve"](p)[p] for p in factors) if x < 300 else True
fact, inv_fact = t["build_factorials"](60)
for n in range(61):
    for k in range(-1, 62):
        expected = math.comb(n, k) % t["MOD"] if 0 <= k <= n else 0
        assert t["n_choose_k"](n, k, fact, inv_fact) == expected
for _ in range(100):
    p = [random.randrange(1000) for _ in range(random.randint(1, 40))]
    q = [random.randrange(1000) for _ in range(random.randint(1, 40))]
    naive = [0] * (len(p) + len(q) - 1)
    for i, a in enumerate(p):
        for j, b in enumerate(q):
            naive[i + j] = (naive[i + j] + a * b) % 998244353
    assert t["multiply"](p, q) == naive

# --- data structures -----------------------------------------------------------
d = ns["data_structures"]
for _ in range(100):
    n = random.randint(1, 40)
    values = [random.randint(-50, 50) for _ in range(n)]
    fenwick, seg_min = d["FenwickTree"](n), d["SegmentTree"](values)
    seg_sum = d["SegmentTree"](values, op=lambda a, b: a + b, identity=0)
    for i, v in enumerate(values):
        fenwick.add(i, v)
    sparse = d["SparseTable"](values)
    for left in range(n):
        for right in range(left + 1, n + 1):
            assert sparse.query(left, right) == min(values[left:right])
    for _ in range(100):
        i, v = random.randrange(n), random.randint(-50, 50)
        fenwick.add(i, v - values[i])
        seg_min.update(i, v)
        seg_sum.update(i, v)
        values[i] = v
        left = random.randrange(n)
        right = random.randint(left + 1, n)
        assert fenwick.range_sum(left, right) == sum(values[left:right])
        assert seg_min.query(left, right) == min(values[left:right])
        assert seg_sum.query(left, right) == sum(values[left:right])
    expected = [next((j for j in range(i + 1, n) if values[j] > values[i]), -1) for i in range(n)]
    assert d["next_greater"](values) == expected

words = {"".join(random.choice("ab") for _ in range(random.randint(1, 5))) for _ in range(30)}
trie = d["Trie"]()
for w in words:
    trie.insert(w)
for _ in range(500):
    probe = "".join(random.choice("abc") for _ in range(random.randint(0, 6)))
    assert trie.contains(probe) == (probe in words)
    assert trie.starts_with(probe) == any(w.startswith(probe) for w in words)

# --- strings -------------------------------------------------------------------
s = ns["string"]
for _ in range(500):
    text = "".join(random.choice("ab") for _ in range(random.randint(0, 30)))
    pattern = "".join(random.choice("ab") for _ in range(random.randint(1, 4)))
    expected = [i for i in range(len(text) - len(pattern) + 1) if text[i : i + len(pattern)] == pattern]
    assert s["find_all"](text, pattern) == expected
    assert s["rabin_karp"](text, pattern) == expected
    assert s["rabin_karp"](text, "") == list(range(len(text) + 1))
    z = s["z_function"](text)
    assert z == [len(os.path.commonprefix([text, text[i:]])) for i in range(len(text))]
    pi = s["prefix_function"](text)
    assert pi == [max(k for k in range(i + 1) if text[:k] == text[i + 1 - k : i + 1]) for i in range(len(text))]

# --- geometry ------------------------------------------------------------------
geo = ns["geometry"]
for _ in range(2000):
    pts = [(random.randint(-4, 4), random.randint(-4, 4)) for _ in range(4)]
    p1, p2, q1, q2 = pts
    # brute force: sample both segments on a fine rational grid via exact parametric solve
    def intersects(a, b, c, e):
        denom = (b[0] - a[0]) * (e[1] - c[1]) - (b[1] - a[1]) * (e[0] - c[0])
        if denom == 0:
            if geo["cross"](a, b, c) != 0:
                return False
            return any(geo["on_segment"](x, y, z) for x, y, z in [(a, b, c), (a, b, e), (c, e, a), (c, e, b)])
        from fractions import Fraction
        s_ = Fraction((c[0] - a[0]) * (e[1] - c[1]) - (c[1] - a[1]) * (e[0] - c[0]), denom)
        t_ = Fraction((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0]), denom)
        return 0 <= s_ <= 1 and 0 <= t_ <= 1
    if p1 != p2 and q1 != q2:
        assert geo["segments_intersect"](p1, p2, q1, q2) == intersects(p1, p2, q1, q2)

for _ in range(300):
    pts = [(random.randint(-6, 6), random.randint(-6, 6)) for _ in range(random.randint(1, 15))]
    hull = geo["convex_hull"](pts)
    if len(hull) >= 3:
        for i in range(len(hull)):  # strictly convex, counter-clockwise
            assert geo["cross"](hull[i], hull[(i + 1) % len(hull)], hull[(i + 2) % len(hull)]) > 0
        for p in pts:  # every point inside or on the boundary
            assert all(geo["cross"](hull[i], hull[(i + 1) % len(hull)], p) >= 0 for i in range(len(hull)))
assert geo["polygon_area"]([(0, 0), (4, 0), (4, 3), (0, 3)]) == 12
assert geo["polygon_area"]([(0, 0), (0, 3), (4, 3), (4, 0)]) == 12
assert geo["polygon_area"]([(0, 0), (2, 0), (1, 1)]) == 1

# --- algebra -------------------------------------------------------------------
alg = ns["algebra"]
for _ in range(2000):
    a, b = random.randint(-1000, 1000), random.randint(-1000, 1000)
    assert alg["gcd"](a, b) == math.gcd(a, b)
    assert alg["lcm"](a, b) == math.lcm(a, b)
    g_, x, y = alg["extended_gcd"](abs(a), abs(b))
    assert g_ == math.gcd(a, b) and abs(a) * x + abs(b) * y == g_
    m = random.randint(1, 1000)
    inv = alg["mod_inverse"](a, m)
    if math.gcd(a, m) == 1:
        assert inv is not None and (a * inv) % m == 1 % m
    else:
        assert inv is None
fib = [0, 1]
for _ in range(200):
    fib.append(fib[-1] + fib[-2])
assert all(alg["fibonacci"](n) == fib[n] % alg["MOD"] for n in range(200))

print("all pattern snippets passed:", ", ".join(ns))
