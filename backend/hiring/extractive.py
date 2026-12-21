"""Continuous LexRank over résumé sentences. No third-party inference."""

import math
import re
from collections import Counter

STOP = set(
    "the a an and as at by for from in of on or to with is was were have has this that are".split()
)


def summarize_text(text):
    sentences = []
    terms = []
    seen = set()
    for part in re.split(r"(?<=[.!?])\s+|[•●\n]", text[:12000]):
        line = " ".join(part.split()).strip("–- ")
        if not 24 <= len(line) <= 450 or re.search(r"@|https?://|(?:\d[ ().+-]*){9}", line):
            continue
        words = Counter(w for w in re.findall(r"[\w#+]+", line.casefold()) if w not in STOP)
        key = frozenset(words)
        if len(words) < 3 or key in seen:
            continue
        seen.add(key)
        sentences.append(line)
        terms.append(words)
        if len(terms) == 80:
            break
    n = len(terms)
    if not n:
        return ""
    frequency = Counter(w for row in terms for w in row)
    vectors = []
    for row in terms:
        weights = {
            w: count * (1 + math.log((1 + n) / (1 + frequency[w]))) for w, count in row.items()
        }
        norm = math.sqrt(sum(x * x for x in weights.values()))
        vectors.append({w: x / norm for w, x in weights.items()})

    graph = [
        [sum(x * b.get(w, 0) for w, x in a.items()) if i != j else 0 for j, b in enumerate(vectors)]
        for i, a in enumerate(vectors)
    ]
    transitions = [[v / sum(row) for v in row] if any(row) else [1 / n] * n for row in graph]
    scores = [1 / n] * n
    for _ in range(20):
        scores = [
            0.15 / n + 0.85 * sum(s * p for s, p in zip(scores, column))
            for column in zip(*transitions)
        ]
    chosen = []
    for i in sorted(range(n), key=lambda i: -scores[i]):
        if any(graph[i][j] > 0.8 for j in chosen):
            continue
        if sum(len(sentences[j]) + 1 for j in chosen) + len(sentences[i]) <= 800:
            chosen.append(i)
        if len(chosen) == 3:
            break
    return " ".join(sentences[j] for j in sorted(chosen))
