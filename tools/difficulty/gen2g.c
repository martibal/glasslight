// Two-light board generator for any board graph (Kuber first).
// Input (stdin): n G, then G lines "count c1 c2 ..." (the fixed groups: loops, rows, columns),
// then n lines of conflicts "count ...", then n lines of edge neighbours "count ...".
// Regions: R regions, one large and R-1 small ones of SMIN..SMAX cells, as the existing Kuber
// boards are built. Border cells move between regions until the board has exactly one solution.
// Output: one JSON line per board: {"regions":[...],"solution":[...]}
//
//   gcc -O3 -march=native -o /tmp/gen2g tools/difficulty/gen2g.c
//   python3 tools/difficulty/graph.py cube | /tmp/gen2g COUNT SEED R SMIN SMAX BIGMIN [K] > out.jsonl
// K is the lights per group (2 by default, 1 for Ett lys).
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef unsigned __int128 M;
#define BIT(i) (((M)1) << (i))
static int n, G, R, SMIN, SMAX, BIGMIN, K = 2;
static M fixedg[64], conf[128], *dummy;
static int orth[128][8], north[128];
static int reg[128];
static unsigned long long rng = 88172645463325252ULL;
static unsigned rnd(void) { rng ^= rng << 13; rng ^= rng >> 7; rng ^= rng << 17; return (unsigned)(rng >> 11); }
static int pc(M x) { return __builtin_popcountll((unsigned long long)x) + __builtin_popcountll((unsigned long long)(x >> 64)); }
static int low(M x) { unsigned long long a = (unsigned long long)x; return a ? __builtin_ctzll(a) : 64 + __builtin_ctzll((unsigned long long)(x >> 64)); }

static M grp[96]; static int ng;
static int nsol, cap; static M solm, best;

static void rec(M cand, int *need, M placed) {
  if (nsol >= cap) return;
  int bi = -1, bc = 1 << 30;
  for (int g = 0; g < ng; g++) if (need[g] > 0) {
    int c = pc(cand & grp[g]);
    if (c < need[g]) return;
    if (c < bc) { bc = c; bi = g; }
  }
  if (bi < 0) { nsol++; if (nsol == 1) best = placed; return; }
  int c = low(cand & grp[bi]);
  // place c
  int nd[96]; memcpy(nd, need, sizeof(int) * ng);
  int okp = 1; M nc = cand & ~conf[c] & ~BIT(c);
  for (int g = 0; g < ng; g++) if (grp[g] & BIT(c)) { if (--nd[g] < 0) okp = 0; if (nd[g] == 0) nc &= ~grp[g]; }
  if (okp) rec(nc, nd, placed | BIT(c));
  // exclude c
  rec(cand & ~BIT(c), need, placed);
}

static int count(int limit) {
  ng = 0;
  for (int g = 0; g < G; g++) grp[ng++] = fixedg[g];
  for (int r = 0; r < R; r++) { M m = 0; for (int i = 0; i < n; i++) if (reg[i] == r) m |= BIT(i); grp[ng++] = m; }
  int need[96]; for (int g = 0; g < ng; g++) need[g] = K;
  M all = 0; for (int i = 0; i < n; i++) all |= BIT(i);
  nsol = 0; cap = limit; rec(all, need, 0);
  return nsol;
}

static int size_of(int r) { int s = 0; for (int i = 0; i < n; i++) s += reg[i] == r; return s; }
static int connected_without(int cell) {
  int g = reg[cell], seen[128] = {0}, st[128], sp = 0, start = -1, total = 0;
  for (int i = 0; i < n; i++) if (reg[i] == g && i != cell) { total++; if (start < 0) start = i; }
  if (!total) return 0;
  st[sp++] = start; seen[start] = 1; int got = 1;
  while (sp) { int c = st[--sp]; for (int j = 0; j < north[c]; j++) { int x = orth[c][j]; if (x != cell && !seen[x] && reg[x] == g) { seen[x] = 1; got++; st[sp++] = x; } } }
  return got == total;
}
static int sizes_ok(void) {
  for (int r = 0; r < R; r++) { int s = size_of(r); if (r == 0 ? s < BIGMIN : (s < SMIN || s > SMAX)) return 0; }
  return 1;
}

static int init(void) {
  // region 0 is the large one; small regions grow from random seeds up to a random target size
  for (int i = 0; i < n; i++) reg[i] = 0;
  for (int r = 1; r < R; r++) {
    int target = SMIN + rnd() % (SMAX - SMIN + 1), c, tries = 0;
    do c = rnd() % n; while (reg[c] != 0 && ++tries < 1000);
    reg[c] = r; int sz = 1;
    for (int t = 0; t < 2000 && sz < target; t++) {
      int a = rnd() % n; if (reg[a] != r) continue;
      int b = orth[a][rnd() % north[a]]; if (reg[b] != 0) continue;
      reg[b] = r; sz++;
    }
    if (sz < SMIN) return 0;
  }
  // the large region must be connected
  int any = -1; for (int i = 0; i < n; i++) if (reg[i] == 0) { any = i; break; }
  int saved = reg[any]; (void)saved;
  int seen[128] = {0}, st[128], sp = 0, got = 1, total = 0; for (int i = 0; i < n; i++) total += reg[i] == 0;
  st[sp++] = any; seen[any] = 1;
  while (sp) { int c = st[--sp]; for (int j = 0; j < north[c]; j++) { int x = orth[c][j]; if (!seen[x] && reg[x] == 0) { seen[x] = 1; got++; st[sp++] = x; } } }
  return got == total && sizes_ok();
}

static void readmask(M *m) { int k, x; *m = 0; if (scanf("%d", &k) != 1) exit(2); while (k--) { if (scanf("%d", &x) != 1) exit(2); *m |= BIT(x); } }

int main(int argc, char **argv) {
  int want = atoi(argv[1]); rng ^= (unsigned long long)atoll(argv[2]) * 2654435761ULL;
  R = atoi(argv[3]); SMIN = atoi(argv[4]); SMAX = atoi(argv[5]); BIGMIN = atoi(argv[6]); if (argc > 7) K = atoi(argv[7]);
  if (scanf("%d %d", &n, &G) != 2) return 2;
  for (int g = 0; g < G; g++) readmask(&fixedg[g]);
  for (int i = 0; i < n; i++) readmask(&conf[i]);
  for (int i = 0; i < n; i++) { if (scanf("%d", &north[i]) != 1) return 2; for (int j = 0; j < north[i]; j++) if (scanf("%d", &orth[i][j]) != 1) return 2; }
  int made = 0;
  while (made < want) {
    if (!init()) continue;
    int cur = count(300);
    for (int step = 0; step < 6000 && cur != 1; step++) {
      int c = rnd() % n, x = orth[c][rnd() % north[c]];
      if (reg[x] == reg[c]) continue;
      int g = reg[c];
      if (!connected_without(c)) continue;
      reg[c] = reg[x];
      if (!sizes_ok()) { reg[c] = g; continue; }
      int nc = count(300);
      if (nc == 0 || (nc > cur && rnd() % 8)) reg[c] = g; else cur = nc;
    }
    if (cur != 1) continue;
    count(2);
    printf("{\"regions\":[");
    for (int i = 0; i < n; i++) printf("%d%s", reg[i], i < n - 1 ? "," : "");
    printf("],\"solution\":[");
    int first = 1; for (int i = 0; i < n; i++) if (best & BIT(i)) { printf("%s%d", first ? "" : ",", i); first = 0; }
    printf("]}\n"); fflush(stdout);
    made++;
  }
  return 0;
}
