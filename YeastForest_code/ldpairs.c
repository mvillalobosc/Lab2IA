/* Linkage disequilibrium between SNPs of different ORFs within one group of isolates.
   Usage: ldpairs dos.bin n_isolates snps.tsv isolates.txt maf call_rate dist_max out.tsv
   snps.tsv: one line per SNP of dos.bin (chromosome index, position, ORF index or -1), sorted by chromosome and position.
   isolates.txt: 0-based columns of dos.bin that form the group.
   r2 = squared Pearson correlation of the allele dosages over the isolates called at both SNPs (phase is not needed).
   A SNP enters if its call rate in the group is >= call_rate and its minor allele frequency is >= maf.
   Output, one line per pair of ORFs with SNP pairs at <= dist_max bp: orf_a, orf_b, SNP pairs, sum of r2, sum of distances. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#define MAXOFF 512
int main(int argc, char **argv) {
  if (argc < 9) { fprintf(stderr, "arguments\n"); return 1; }
  int n = atoi(argv[2]); double maf = atof(argv[5]), cr = atof(argv[6]); long dmax = atol(argv[7]);
  FILE *f = fopen(argv[3], "r"); long cap = 1 << 21, m = 0; int *chr = malloc(cap * sizeof(int)), *orf = malloc(cap * sizeof(int)); long *pos = malloc(cap * sizeof(long));
  while (fscanf(f, "%d %ld %d", &chr[m], &pos[m], &orf[m]) == 3) { if (++m == cap) { cap *= 2; chr = realloc(chr, cap * sizeof(int)); orf = realloc(orf, cap * sizeof(int)); pos = realloc(pos, cap * sizeof(long)); } }
  fclose(f);
  f = fopen(argv[4], "r"); int *idx = malloc(n * sizeof(int)), ns = 0; while (fscanf(f, "%d", &idx[ns]) == 1) ns++; fclose(f);
  int maxorf = 0; for (long i = 0; i < m; i++) if (orf[i] > maxorf) maxorf = orf[i];
  double *sr = calloc((size_t)(maxorf + 1) * MAXOFF, sizeof(double)), *sd = calloc((size_t)(maxorf + 1) * MAXOFF, sizeof(double)); long *cn = calloc((size_t)(maxorf + 1) * MAXOFF, sizeof(long));
  FILE *fb = fopen(argv[1], "rb"); unsigned char *row = malloc(n);
  long used = 0, pairs = 0, lost = 0, i = 0;
  while (i < m) {
    long j = i; while (j < m && chr[j] == chr[i]) j++;
    long mc = j - i, k = 0; unsigned char *g = malloc((size_t)mc * ns); long *p = malloc(mc * sizeof(long)); int *o = malloc(mc * sizeof(int));
    for (long s = i; s < j; s++) {
      if (fread(row, 1, n, fb) != (size_t)n) { fprintf(stderr, "dos.bin is shorter than snps.tsv\n"); return 1; }
      if (orf[s] < 0) continue;
      unsigned char *gk = g + (size_t)k * ns; int c = 0; long sum = 0;
      for (int a = 0; a < ns; a++) { gk[a] = row[idx[a]]; if (gk[a] != 255) { c++; sum += gk[a]; } }
      if (c < cr * ns) continue;
      double fr = (double)sum / (12.0 * c); if (fr > 0.5) fr = 1 - fr; if (fr < maf) continue;
      p[k] = pos[s]; o[k] = orf[s]; k++;
    }
    used += k;
    for (long a = 0; a < k; a++) { unsigned char *ga = g + (size_t)a * ns;
      for (long b = a + 1; b < k && p[b] - p[a] <= dmax; b++) {
        if (o[b] == o[a]) continue;
        unsigned char *gb = g + (size_t)b * ns; long c = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
        for (int t = 0; t < ns; t++) { int x = ga[t], y = gb[t]; if (x == 255 || y == 255) continue; c++; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; }
        double vx = (double)c * sxx - (double)sx * sx, vy = (double)c * syy - (double)sy * sy; if (c < 3 || vx <= 0 || vy <= 0) continue;
        double cv = (double)c * sxy - (double)sx * sy, r2 = cv * cv / (vx * vy);
        int lo = o[a] < o[b] ? o[a] : o[b], off = abs(o[b] - o[a]); if (off >= MAXOFF) { lost++; continue; }
        size_t q = (size_t)lo * MAXOFF + off; sr[q] += r2; sd[q] += (double)(p[b] - p[a]); cn[q]++; pairs++;
      } }
    free(g); free(p); free(o); i = j;
  }
  FILE *fo = fopen(argv[8], "w"); fprintf(fo, "orf_a\torf_b\tpairs\tsum_r2\tsum_dist\n");
  for (int a = 0; a <= maxorf; a++) for (int off = 1; off < MAXOFF; off++) { size_t q = (size_t)a * MAXOFF + off; if (cn[q]) fprintf(fo, "%d\t%d\t%ld\t%.6f\t%.1f\n", a, a + off, cn[q], sr[q], sd[q]); }
  fclose(fo); fprintf(stderr, "isolates %d | SNPs used %ld | SNP pairs %ld | pairs beyond the ORF offset limit %ld\n", ns, used, pairs, lost);
  return 0;
}
