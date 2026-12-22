/* Reads a VCF from stdin and writes the retained SNPs as allele dosages.
   Same filters as bosque_SCerevisiae.R: biallelic SNPs, FILTER PASS or '.', genotype calls in
   at least 90% of the isolates and at least two distinct dosages. Dosage = ALT copies / ploidy of GT.
   Output: sites.tsv (chr, pos) and dos.bin (one byte per isolate: 12*dosage, 255 = missing). */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
int main(void) {
  size_t cap = 1 << 26; char *line = malloc(cap); FILE *fs = fopen("sites.tsv", "w"), *fb = fopen("dos.bin", "wb"), *fn = fopen("samples.txt", "w");
  int n = 0; unsigned char *d = NULL; long kept = 0, bial = 0, low = 0, cons = 0, raw = 0;
  while (getline(&line, &cap, stdin) > 0) {
    if (line[0] == '#') { if (line[1] != '#') { char *p = line; int f = 0; for (char *t = strtok(p, "\t\n"); t; t = strtok(NULL, "\t\n")) { if (f >= 9) { fprintf(fn, "%s\n", t); n++; } f++; } d = malloc(n); fclose(fn); } continue; }
    raw++;
    char *f[9]; char *p = line; int i;
    for (i = 0; i < 9; i++) { f[i] = p; p = strchr(p, '\t'); if (!p) break; *p++ = 0; }
    if (i < 9) continue;
    if (strlen(f[3]) != 1 || strlen(f[4]) != 1 || !strchr("ACGT", f[3][0]) || !strchr("ACGT", f[4][0])) continue;
    if (strcmp(f[6], ".") && strcmp(f[6], "PASS")) continue;
    bial++;
    int called = 0, seen[13] = {0}, nd = 0;
    for (i = 0; i < n; i++) {
      int alt = 0, pl = 0, miss = 0; char *q = p;
      while (*q && *q != ':' && *q != '\t' && *q != '\n') { if (*q == '.') miss = 1; else if (*q == '0') pl++; else if (*q == '1') { pl++; alt++; } else if (*q != '/' && *q != '|') miss = 1; q++; }
      if (miss || pl == 0 || 12 % pl) d[i] = 255; else { d[i] = (unsigned char)(12 * alt / pl); called++; if (!seen[d[i]]) { seen[d[i]] = 1; nd++; } }
      p = strchr(q, '\t'); if (!p) { for (i++; i < n; i++) d[i] = 255; break; } p++;
    }
    if (called < 0.9 * n) { low++; continue; }
    if (nd < 2) { cons++; continue; }
    fprintf(fs, "%s\t%s\n", f[0], f[1]); fwrite(d, 1, n, fb); kept++;
  }
  fprintf(stderr, "records %ld | biallelic SNPs with accepted FILTER %ld | low call rate %ld | constant %ld | kept %ld | samples %d\n", raw, bial, low, cons, kept, n);
  return 0;
}
