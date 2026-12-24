/* Mean topological similarity (1 - RF) between the trees of the genes of a functional term, using
 * only pairs of genes located on different chromosomes, and its distribution in random sets of the
 * same size. In each permutation every gene is replaced by another gene of its resolution stratum,
 * so the random set has the same size and the same distribution of number of internal branches.
 * Called from revision_rev1c.R with .C(); compiled with R CMD SHLIB.
 * M: n x n similarity (float, passed as single); chr, stratum: one value per gene (from 0);
 * ptr, idx: genes of each term in compressed form (from 0). */
#include <stdint.h>
#include <stdlib.h>
#include <math.h>
static uint64_t s[4];
static inline uint64_t rotl(uint64_t x, int k) { return (x << k) | (x >> (64 - k)); }
static inline uint64_t nxt(void) { uint64_t r = rotl(s[1] * 5, 7) * 9, t = s[1] << 17; s[2] ^= s[0]; s[3] ^= s[1]; s[1] ^= s[2]; s[0] ^= s[3]; s[2] ^= t; s[3] = rotl(s[3], 45); return r; }
static void seed64(uint64_t x) { for (int i = 0; i < 4; i++) { x += 0x9e3779b97f4a7c15ULL; uint64_t z = x; z = (z ^ (z >> 30)) * 0xbf58476d1ce4e5b9ULL; z = (z ^ (z >> 27)) * 0x94d049bb133111ebULL; s[i] = z ^ (z >> 31); } }
/* M0 is M with zeros for the pairs of the same chromosome, so the sum needs no comparison; the number of
 * pairs on different chromosomes is obtained from the number of genes of the set on each chromosome. */
static double mean_pairs(const float *M0, int n, const int *chr, int *cc, int nc, const int *g, int m, int *np) {
  double t = 0; long c = (long)m * m;
  for (int k = 0; k < nc; k++) cc[k] = 0;
  for (int a = 0; a < m; a++) { const float *f = M0 + (size_t)g[a] * n; float u = 0; cc[chr[g[a]]]++; for (int b = 0; b < a; b++) u += f[g[b]]; t += u; }
  for (int k = 0; k < nc; k++) c -= (long)cc[k] * cc[k];
  *np = (int)(c / 2); return c ? 2 * t / c : NAN;
}
void funcpairs(float *M, int *n_, int *chr, int *stratum, int *nt_, int *ptr, int *idx, int *nperm_, int *seed_, double *obs, int *pairs, double *mu, double *sd, int *ge) {
  int n = *n_, nt = *nt_, B = *nperm_, ns = 0; seed64((uint64_t)*seed_);
  int *pi = malloc(n * sizeof(int)), *ord = malloc(n * sizeof(int)), *g = malloc(n * sizeof(int)), *use = malloc(nt * sizeof(int));
  for (int i = 0; i < n; i++) if (stratum[i] + 1 > ns) ns = stratum[i] + 1;
  int nc = 0; for (int i = 0; i < n; i++) if (chr[i] + 1 > nc) nc = chr[i] + 1;
  int *cc = malloc(nc * sizeof(int));
  for (int i = 0; i < n; i++) for (int j = 0; j < n; j++) if (chr[i] == chr[j]) M[(size_t)i * n + j] = 0;   /* M is a copy made by .C() */
  int *b0 = calloc(ns + 1, sizeof(int)); for (int i = 0; i < n; i++) b0[stratum[i] + 1]++; for (int k = 0; k < ns; k++) b0[k + 1] += b0[k];
  int *pos = malloc((ns + 1) * sizeof(int)); for (int k = 0; k <= ns; k++) pos[k] = b0[k];
  for (int i = 0; i < n; i++) ord[pos[stratum[i]]++] = i;
  int *sh = malloc(n * sizeof(int)); for (int i = 0; i < n; i++) sh[i] = ord[i];
  for (int t = 0; t < nt; t++) { obs[t] = mean_pairs(M, n, chr, cc, nc, idx + ptr[t], ptr[t + 1] - ptr[t], &pairs[t]); mu[t] = sd[t] = 0; ge[t] = 0; use[t] = 0; }
  for (int b = 0; b < B; b++) {
    for (int k = 0; k < ns; k++) for (int i = b0[k + 1] - 1; i > b0[k]; i--) { int j = b0[k] + (int)(((__uint128_t)nxt() * (uint64_t)(i - b0[k] + 1)) >> 64); int v = sh[i]; sh[i] = sh[j]; sh[j] = v; }
    for (int i = 0; i < n; i++) pi[ord[i]] = sh[i];
    for (int t = 0; t < nt; t++) { int m = ptr[t + 1] - ptr[t], np; for (int a = 0; a < m; a++) g[a] = pi[idx[ptr[t] + a]];
      double x = mean_pairs(M, n, chr, cc, nc, g, m, &np); if (!np) continue; use[t]++; mu[t] += x; sd[t] += x * x; if (x >= obs[t] - 1e-12) ge[t]++; }
  }
  for (int t = 0; t < nt; t++) { double m = mu[t] / use[t]; sd[t] = sqrt(fmax(0, sd[t] / use[t] - m * m)); mu[t] = m; }
  free(pi); free(ord); free(g); free(use); free(b0); free(pos); free(sh); free(cc);
}
