// Two-light board generator for flat square boards (Klassisk).
// Random connected regions, then moves single border cells between regions until the board
// has exactly one solution. Prints one JSON object per board: {"n":N,"regions":[...],"solution":[...]}
//
//   gcc -O3 -march=native -o /tmp/gen2 tools/difficulty/gen2.c
//   /tmp/gen2 N COUNT SEED > boards.jsonl
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int N, NN;
static int reg[100];
static unsigned long long rng = 88172645463325252ULL;
static unsigned rnd(void) { rng ^= rng << 13; rng ^= rng >> 7; rng ^= rng << 17; return (unsigned)(rng >> 11); }

// ---- solution counting ------------------------------------------------------------------
static int pairs[64][2], npairs;
static int colc[10], regc[10], regLastRow[10], regCells[10];
static int prevA, prevB, nsol, cap, sol[20], best[20];

static int ok_region_close(int r) {
  // regions that end on row r must have exactly two
  for (int g = 0; g < N; g++) if (regLastRow[g] == r && regc[g] != 2) return 0;
  return 1;
}

static void rec(int r) {
  if (nsol >= cap) return;
  if (r == N) { nsol++; if (nsol == 1) memcpy(best, sol, sizeof(int) * 2 * N); return; }
  int left = N - r;
  for (int c = 0; c < N; c++) if (colc[c] + 2 * left < 2) return;
  for (int p = 0; p < npairs; p++) {
    int a = pairs[p][0], b = pairs[p][1];
    if (colc[a] >= 2 || colc[b] >= 2) continue;
    // columns that need two more must be hit now when only one row... cheap check below
    if (r > 0) {
      if (abs(a - prevA) <= 1 || abs(a - prevB) <= 1 || abs(b - prevA) <= 1 || abs(b - prevB) <= 1) continue;
    }
    int ga = reg[r * N + a], gb = reg[r * N + b];
    if (regc[ga] >= 2 || regc[gb] >= 2 || (ga == gb && regc[ga] >= 1)) continue;
    colc[a]++; colc[b]++; regc[ga]++; regc[gb]++;
    int need = 0;
    for (int c = 0; c < N; c++) need += 2 - colc[c];
    if (need == 2 * (left - 1) && ok_region_close(r)) {
      int pa = prevA, pb = prevB;
      prevA = a; prevB = b; sol[2 * r] = r * N + a; sol[2 * r + 1] = r * N + b;
      int good = 1;
      for (int c = 0; c < N && good; c++) if (2 - colc[c] > left - 1) good = 0;
      if (good) rec(r + 1);
      prevA = pa; prevB = pb;
    }
    colc[a]--; colc[b]--; regc[ga]--; regc[gb]--;
  }
}

static int count(int limit) {
  memset(colc, 0, sizeof colc); memset(regc, 0, sizeof regc);
  for (int g = 0; g < N; g++) { regLastRow[g] = -1; regCells[g] = 0; }
  for (int i = 0; i < NN; i++) { regLastRow[reg[i]] = i / N; regCells[reg[i]]++; }
  nsol = 0; cap = limit; prevA = prevB = -100;
  rec(0);
  return nsol;
}

// ---- regions -----------------------------------------------------------------------------
static int connected_without(int cell) {
  int g = reg[cell], seen[100] = {0}, st[100], sp = 0, start = -1, total = 0;
  for (int i = 0; i < NN; i++) if (reg[i] == g && i != cell) { total++; if (start < 0) start = i; }
  if (total == 0) return 0;
  st[sp++] = start; seen[start] = 1; int got = 1;
  while (sp) {
    int c = st[--sp], r = c / N, k = c % N, nb[4] = {r > 0 ? c - N : -1, r < N - 1 ? c + N : -1, k > 0 ? c - 1 : -1, k < N - 1 ? c + 1 : -1};
    for (int j = 0; j < 4; j++) { int x = nb[j]; if (x >= 0 && x != cell && !seen[x] && reg[x] == g) { seen[x] = 1; got++; st[sp++] = x; } }
  }
  return got == total;
}

static void random_regions(void) {
  for (int i = 0; i < NN; i++) reg[i] = -1;
  for (int g = 0; g < N; g++) { int c; do c = rnd() % NN; while (reg[c] >= 0); reg[c] = g; }
  int left = NN - N;
  while (left) {
    int c = rnd() % NN; if (reg[c] >= 0) continue;
    int r = c / N, k = c % N, nb[4] = {r > 0 ? c - N : -1, r < N - 1 ? c + N : -1, k > 0 ? c - 1 : -1, k < N - 1 ? c + 1 : -1}, opts[4], n = 0;
    for (int j = 0; j < 4; j++) if (nb[j] >= 0 && reg[nb[j]] >= 0) opts[n++] = reg[nb[j]];
    if (n) { reg[c] = opts[rnd() % n]; left--; }
  }
}

int main(int argc, char **argv) {
  N = atoi(argv[1]); NN = N * N; int want = atoi(argv[2]); rng ^= (unsigned long long)atoll(argv[3]) * 2654435761ULL;
  npairs = 0;
  for (int a = 0; a < N; a++) for (int b = a + 2; b < N; b++) { pairs[npairs][0] = a; pairs[npairs][1] = b; npairs++; }
  int made = 0;
  while (made < want) {
    random_regions();
    int sizes[10] = {0}; for (int i = 0; i < NN; i++) sizes[reg[i]]++;
    int bad = 0; for (int g = 0; g < N; g++) if (sizes[g] < 3) bad = 1;
    if (bad) continue;
    int cur = count(200);
    for (int step = 0; step < 4000 && cur != 1; step++) {
      int c = rnd() % NN, r = c / N, k = c % N, nb[4] = {r > 0 ? c - N : -1, r < N - 1 ? c + N : -1, k > 0 ? c - 1 : -1, k < N - 1 ? c + 1 : -1};
      int x = nb[rnd() % 4]; if (x < 0 || reg[x] == reg[c]) continue;
      int g = reg[c]; int sz = 0; for (int i = 0; i < NN; i++) sz += reg[i] == g;
      if (sz <= 3 || !connected_without(c)) continue;
      reg[c] = reg[x];
      int nc = count(200);
      if (nc == 0 || (nc > cur && rnd() % 8)) reg[c] = g; else cur = nc;
    }
    if (cur != 1) continue;
    count(2);
    printf("{\"n\":%d,\"regions\":[", N);
    for (int i = 0; i < NN; i++) printf("%d%s", reg[i], i < NN - 1 ? "," : "");
    printf("],\"solution\":[");
    int s[20]; memcpy(s, best, sizeof(int) * 2 * N);
    for (int i = 0; i < 2 * N; i++) printf("%d%s", s[i], i < 2 * N - 1 ? "," : "");
    printf("]}\n"); fflush(stdout);
    made++;
  }
  return 0;
}
