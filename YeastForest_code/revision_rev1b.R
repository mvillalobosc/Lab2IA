# =============================================================================
# REVISION ANALYSES, PART 2 (optional analyses of Reviewer 1), S. cerevisiae
#   R7  functional enrichment of the chromosomally concentrated groups against a
#       local background (the ORFs of the chromosomal segment of each group) and
#       against windows of consecutive ORFs of the same size along the genome
#   R8  linkage disequilibrium within lineages between ORFs of the same
#       concentrated group, of different concentrated groups and outside them
# Run: Rscript revision_rev1b.R, in the folder of revision_rev1.R (its functions and
# CONFIG are used). About 15 minutes with two cores; nearly all of it is the single
# pass over the VCF, which is skipped if dos.bin already exists.
# R7 needs the Bioconductor package org.Sc.sgd.db (its SQLite file is read with
# DBI/RSQLite). The manuscript used version 3.18.0, the release of the enrichment of
# the groups; the script warns if the installed release gives other GO counts. R8 needs gcc and zcat: vcf2dos.c and ldpairs.c (same folder) are
# compiled and run from here. vcf2dos applies the filters of bosque_SCerevisiae.R
# (biallelic SNPs, FILTER PASS or '.', call rate >= 0.90, at least two dosages),
# so it must keep the same number of SNPs as the reference tree; the run stops if not.
# Tables are written to CONFIG$salida with the prefixes R7_ and R8_.
# =============================================================================
Sys.setenv(REVISION_LIBRARY_ONLY = "1")
aqui <- local({ a <- commandArgs(FALSE); f <- sub("^--file=", "", a[grepl("^--file=", a)]); if (length(f)) return(dirname(normalizePath(f)))
  for (i in rev(seq_len(sys.nframe()))) { o <- sys.frame(i)$ofile; if (!is.null(o)) return(dirname(normalizePath(o))) }; getwd() })
source(file.path(aqui, "revision_rev1.R"))
suppressPackageStartupMessages({ library(data.table) })
CONFIG2 <- list(
  permutaciones = 2000L, min_orfs_grupo = 10L,    # concentration test of figuras_MER.R: groups with >= 10 ORFs, 2,000 random samples
  flanco_orfs = 25L,                              # R7: ORFs added on each side of the segment of a group
  sgd_sqlite = "",                                # R7: org.Sc.sgd.sqlite; empty = the one of the installed org.Sc.sgd.db (manuscript: version 3.18.0)
  vcf = "Bosque_cerevisiae/DATA/1011Matrix.gvcf.gz",   # R8: the VCF used by bosque_SCerevisiae.R
  dosis = "rev1_ld",                              # R8: working folder of the dosage matrix (about 1.5 GB)
  linajes_min = 20L, maf = 0.05, tasa_llamado = 0.90,   # R8: lineage size; minor allele frequency and call rate within the lineage
  dist_max = 50000L, cortes_kb = c(0, 0.5, 1, 2, 5, 10, 20, 50)   # R8: maximum distance between SNPs (bp) and distance bins (kb)
)
if (nzchar(Sys.getenv("REVISION_CONFIG2"))) source(Sys.getenv("REVISION_CONFIG2"))   # optional file that redefines CONFIG2 (tests)
CONFIG2$vcf <- ruta(CONFIG2$vcf); CONFIG2$dosis <- ruta(CONFIG2$dosis); dir.create(CONFIG$salida, showWarnings = FALSE, recursive = TRUE)

# Groups concentrated on a chromosome arm: same test as the manuscript (groups with at least ten
# ORFs, share of the most represented arm against random samples of the same size, BH).
grupos_ligados <- function(B, cfg = CONFIG, cfg2 = CONFIG2) {
  set.seed(cfg$semilla); pos <- posiciones(B, cfg)
  g <- merge(B$tab[tree_id != "REF_TOTAL", .(orf, cluster)], pos, by = "orf"); g[, arm := paste0(chr, "-", brazo)]
  tam <- g[, .N, by = cluster][N >= cfg2$min_orfs_grupo]
  res <- rbindlist(lapply(tam$cluster, function(cl) {
    x <- g[cluster == cl, arm]; t <- sort(table(x), decreasing = TRUE); obs <- t[[1L]] / length(x)
    nulo <- vapply(seq_len(cfg2$permutaciones), function(b) max(table(sample(g$arm, length(x)))) / length(x), numeric(1))
    data.table(cluster = cl, orfs = length(x), brazo = names(t)[1L], pct_brazo = 100 * obs, p = (1 + sum(nulo >= obs)) / (cfg2$permutaciones + 1))
  }))
  res[, p_adj := p.adjust(p, "BH")][, ligado := pct_brazo >= 50 & p_adj < 0.05]
  write_tsv(res, file.path(cfg$salida, "R7_grupos_ligados_cerevisiae.tsv"))
  logmsg("Linked groups: ", sum(res$ligado), " of ", nrow(res), " tested, with ", sum(res[ligado == TRUE, orfs]), " ORFs")
  list(res = res, genes = g)
}

# R7
etapa_R7 <- function(B, lig, cfg = CONFIG, cfg2 = CONFIG2) {
  G <- leer_js(file.path(cfg$app_data, "cerevisiae", "grupos.js")); enr <- as.data.table(G$enriquecimiento[, c("cluster", "base", "termino", "descripcion", "k", "n", "K", "N", "fdr")])
  mejores <- enr[fdr < 0.05][order(fdr), .SD[1L], by = cluster]
  mejores <- merge(mejores, lig$res[, .(cluster, ligado, brazo)], by = "cluster")[ligado == TRUE]
  g <- lig$genes[order(chr, inicio)]; g[, idx := .I]
  # Annotation read from the SQLite file of the Bioconductor package org.Sc.sgd.db (GO terms with their descendants, KEGG pathways)
  f_sql <- if (nzchar(cfg2$sgd_sqlite) && file.exists(cfg2$sgd_sqlite)) cfg2$sgd_sqlite else system.file("extdata", "org.Sc.sgd.sqlite", package = "org.Sc.sgd.db")
  if (!nzchar(f_sql) || !file.exists(f_sql)) stop("org.Sc.sgd.sqlite not found: install org.Sc.sgd.db or set CONFIG2$sgd_sqlite")
  db <- DBI::dbConnect(RSQLite::SQLite(), f_sql); on.exit(DBI::dbDisconnect(db))
  go_all <- rbindlist(lapply(c("BP", "MF", "CC"), function(o) as.data.table(DBI::dbGetQuery(db, sprintf("select distinct s.systematic_name as orf, g.go_id as termino from go_%s_all g join sgd s using (_id)", tolower(o))))[, ont := o]))
  kegg <- as.data.table(DBI::dbGetQuery(db, "select distinct s.systematic_name as orf, k.path_id as termino from kegg k join sgd s using (_id)"))[, termino := paste0("sce", termino)]
  meta <- as.data.table(DBI::dbGetQuery(db, "select * from metadata"))
  logmsg("Annotation: org.Sc.sgd.db, GO of ", meta[name == "GOSOURCEDATE", value], ", SGD of ", meta[name == "YGSOURCEDATE", value])
  filas <- list()
  for (q in seq_len(nrow(mejores))) {
    m <- mejores[q]; onto <- sub("^GO[ _]", "", m$base)
    ann <- if (m$base == "KEGG") unique(kegg$orf) else unique(go_all[ont == onto, orf])
    con <- if (m$base == "KEGG") unique(kegg[termino == m$termino, orf]) else unique(go_all[termino == m$termino, orf])
    u <- g[orf %in% ann]                                         # annotated forest ORFs (universe of the database)
    miembros <- g[cluster == m$cluster & paste0(chr, "-", brazo) == m$brazo]
    seg <- g[idx >= min(miembros$idx) - cfg2$flanco_orfs & idx <= max(miembros$idx) + cfg2$flanco_orfs & chr == miembros$chr[1L]]
    su <- seg[orf %in% ann]; k <- sum(su$cluster == m$cluster & su$orf %in% con); n <- sum(su$cluster == m$cluster); K <- sum(su$orf %in% con); N <- nrow(su)
    p_local <- stats::phyper(k - 1, K, N - K, n, lower.tail = FALSE)
    # windows of consecutive annotated ORFs with the size of the annotated group, on every chromosome
    ng <- sum(u$cluster == m$cluster); kg <- sum(u$cluster == m$cluster & u$orf %in% con)
    u[, es := orf %in% con]
    w <- u[, if (.N >= ng) { cs <- c(0, cumsum(es)); .(v = cs[(ng + 1L):(.N + 1L)] - cs[1L:(.N - ng + 1L)]) }, by = chr]$v
    filas[[q]] <- data.table(cluster = m$cluster, base = m$base, termino = m$termino, descripcion = m$descripcion, brazo = m$brazo,
      k_global = m$k, n_global = m$n, K_global = m$K, N_global = m$N, fdr_global = m$fdr,
      K_recalculado = sum(u$es), N_recalculado = nrow(u), k_recalculado = kg, n_recalculado = ng,
      orfs_segmento = nrow(seg), k_local = k, n_local = n, K_local = K, N_local = N, p_local = p_local,
      genes_termino_fuera_del_grupo_en_segmento = K - k,
      ventanas = length(w), ventanas_con_k_o_mas = sum(w >= kg), p_ventanas = (1 + sum(w >= kg)) / (length(w) + 1), max_en_ventana = max(c(w, 0L)))
  }
  t <- rbindlist(filas); t[, p_local_adj := p.adjust(p_local, "BH")]
  # The GO counts recomputed here must equal those stored with the groups (Table 2). They do with org.Sc.sgd.db 3.17.0 and 3.18.0,
  # the release used by clusters_SCerevisiae.R for the manuscript; later releases change them by one or two genes.
  dif <- t[base != "KEGG" & (k_recalculado != k_global | n_recalculado != n_global | K_recalculado != K_global | N_recalculado != N_global)]
  if (nrow(dif)) logmsg("WARNING: the installed org.Sc.sgd.db differs from the release used for the enrichment of the groups (groups ", paste(dif$cluster, collapse = ", "), "); use version 3.18.0 to reproduce the manuscript")
  else logmsg("GO counts equal to those of the enrichment of the groups")
  write_tsv(t, file.path(cfg$salida, "R7_enriquecimiento_local_cerevisiae.tsv")); t
}

# Compiles the two C programs and makes the single pass over the VCF (skipped if the files already exist).
preparar_dosis <- function(cfg2 = CONFIG2) {
  d <- cfg2$dosis; dir.create(d, showWarnings = FALSE, recursive = TRUE)
  for (p in c("vcf2dos", "ldpairs")) if (!file.exists(file.path(d, p))) {
    st <- system2("gcc", c("-O3", "-o", shQuote(file.path(d, p)), shQuote(file.path(aqui, paste0(p, ".c"))), "-lm")); if (st != 0) stop("gcc could not compile ", p, ".c") }
  if (!file.exists(file.path(d, "dos.bin")) || !file.exists(file.path(d, "vcf2dos.log"))) {
    if (!file.exists(cfg2$vcf)) stop("VCF not found: ", cfg2$vcf)
    logmsg("Reading the VCF once (about 10 minutes)")
    st <- system(sprintf("cd %s && zcat %s | ./vcf2dos 2> vcf2dos.tmp && mv vcf2dos.tmp vcf2dos.log", shQuote(d), shQuote(cfg2$vcf))); if (st != 0) stop("vcf2dos failed")
  }
  logmsg("VCF | ", readLines(file.path(d, "vcf2dos.log"))[1L])
}

# R8
# Linkage disequilibrium (r2 of allele dosages) between SNPs of different ORFs at up to dist_max bp, within each
# lineage of at least linajes_min isolates (mosaic and mixed-origin groups are not lineages and are left out).
# ORF pairs are classified by the MST-kNN groups: both ORFs in the same concentrated group and on its arm; both in
# concentrated groups, but different ones; both outside concentrated groups; one of each.
etapa_R8 <- function(B, lig, f_cepas, cfg = CONFIG, cfg2 = CONFIG2) {
  d <- cfg2$dosis
  sitios <- fread(file.path(d, "sites.tsv"), header = FALSE, col.names = c("chr", "pos")); muestras <- readLines(file.path(d, "samples.txt"))
  sitios[, chr_n := as.integer(sub("^chromosome", "", chr))]; stopifnot(!anyNA(sitios$chr_n), !is.unsorted(sitios$chr_n))
  logmsg("Dosage matrix: ", nrow(sitios), " SNPs, ", length(muestras), " isolates (reference tree of the forest: ", B$tab[tree_id == "REF_TOTAL", n_snps], " SNPs)")
  if (nrow(sitios) != B$tab[tree_id == "REF_TOTAL", n_snps] || !setequal(muestras, B$labels)) stop("The dosage matrix does not have the SNPs or the isolates of the forest")
  # ORF limits from org.Sc.sgd.db (gene limits, introns included)
  f_sql <- if (nzchar(cfg2$sgd_sqlite) && file.exists(cfg2$sgd_sqlite)) cfg2$sgd_sqlite else system.file("extdata", "org.Sc.sgd.sqlite", package = "org.Sc.sgd.db")
  db <- DBI::dbConnect(RSQLite::SQLite(), f_sql); on.exit(DBI::dbDisconnect(db))
  cf <- as.data.table(DBI::dbGetQuery(db, "select s.systematic_name as orf, c.chromosome, c.start, c.stop from chromosome_features c join sgd s using (_id)"))
  g <- merge(lig$genes[, .(orf, cluster, arm)], cf, by = "orf"); g[, `:=`(chr_n = as.integer(chromosome), ini = pmin(abs(start), abs(stop)), fin = pmax(abs(start), abs(stop)))]
  g <- g[order(chr_n, ini)]; g[, id := .I - 1L]
  conc <- lig$res[ligado == TRUE, .(cluster, brazo)]; g[, concentrado := paste(cluster, arm) %in% paste(conc$cluster, conc$brazo)]
  # each SNP goes to the first ORF (in genome order) that contains it
  setkey(g, chr_n, ini, fin); s2 <- sitios[, .(chr_n, ini = pos, fin = pos, fila = .I)]; setkey(s2, chr_n, ini, fin)
  ov <- foverlaps(s2, g[, .(chr_n, ini, fin, id)], type = "within", mult = "first", nomatch = NA)
  sitios[, orf_id := -1L]; sitios[ov$fila, orf_id := fifelse(is.na(ov$id), -1L, ov$id)]
  n_orf <- sitios[orf_id >= 0, .N, by = orf_id]; chk <- merge(g[, .(orf, id)], n_orf, by.x = "id", by.y = "orf_id", all.x = TRUE)[is.na(N), N := 0L]
  chk <- merge(chk, B$tab[tree_id != "REF_TOTAL", .(orf, n_snps)], by = "orf")
  logmsg("SNPs inside ORFs with a tree: ", sum(sitios$orf_id >= 0), " | ORFs with the same number of SNPs as in the forest: ", sum(chk$N == chk$n_snps), " of ", nrow(chk),
         " | Spearman correlation ", round(cor(chk$N, chk$n_snps, method = "spearman"), 4))
  write_tsv(chk[, .(orf, snps_ld = N, snps_bosque = n_snps)], file.path(cfg$salida, "R8_control_snps_por_orf.tsv"))
  fwrite(sitios[, .(chr_n, pos, orf_id)], file.path(d, "snps.tsv"), sep = " ", col.names = FALSE)
  cepas <- fread(f_cepas); setnames(cepas, 1:2, c("isolate", "pop"))
  lin <- cepas[isolate %in% muestras & !grepl("Mosaic|Mixed", pop), .N, by = pop][N >= cfg2$linajes_min][order(-N)]
  logmsg("Lineages with at least ", cfg2$linajes_min, " isolates: ", nrow(lin))
  gi <- g[, .(id, cluster, concentrado)]; res <- list()
  for (q in seq_len(nrow(lin))) {
    f_iso <- file.path(d, "isolates.txt"); f_out <- file.path(d, sprintf("pairs_%02d.tsv", q))
    writeLines(as.character(match(cepas[pop == lin$pop[q] & isolate %in% muestras, isolate], muestras) - 1L), f_iso)
    msg <- system2(file.path(d, "ldpairs"), c(file.path(d, "dos.bin"), length(muestras), file.path(d, "snps.tsv"), f_iso, cfg2$maf, cfg2$tasa_llamado, format(cfg2$dist_max, scientific = FALSE), f_out), stdout = TRUE, stderr = TRUE)
    logmsg(lin$pop[q], " | ", paste(msg, collapse = " "))
    p <- fread(f_out); p <- cbind(p, gi[p$orf_a + 1L, .(ca = cluster, xa = concentrado)], gi[p$orf_b + 1L, .(cb = cluster, xb = concentrado)])
    p[, clase := fifelse(xa & xb & ca == cb, "same concentrated group", fifelse(xa & xb, "different concentrated groups", fifelse(!xa & !xb, "outside concentrated groups", "one inside, one outside")))]
    p[, `:=`(r2 = sum_r2 / pairs, kb = sum_dist / pairs / 1000)][, tramo := cut(kb, cfg2$cortes_kb, include.lowest = TRUE)]
    res[[q]] <- p[, .(pares_orf = .N, pares_snp = sum(pairs), r2_medio = mean(r2), kb_medio = mean(kb)), by = .(clase, tramo)][, `:=`(linaje = lin$pop[q], aislados = lin$N[q])]
  }
  r <- rbindlist(res)[order(linaje, tramo, clase)]; setcolorder(r, c("linaje", "aislados", "tramo", "clase"))
  write_tsv(r, file.path(cfg$salida, "R8_ld_por_linaje.tsv"))
  # summary across lineages (the lineage is the unit): paired Wilcoxon signed-rank test against the ORF pairs outside concentrated groups
  w <- dcast(r, linaje + tramo ~ clase, value.var = "r2_medio"); base <- "outside concentrated groups"
  resumen <- rbindlist(lapply(setdiff(unique(r$clase), base), function(k) w[, {
    ok <- !is.na(get(k)) & !is.na(get(base)); x <- get(k)[ok]; y <- get(base)[ok]
    .(clase = k, linajes = sum(ok), r2_mediana = median(x), r2_mediana_fuera = median(y), diferencia_mediana = median(x - y), linajes_con_r2_mayor = sum(x > y),
      p_wilcoxon = if (sum(ok) >= 6) suppressWarnings(stats::wilcox.test(x, y, paired = TRUE, exact = FALSE)$p.value) else NA_real_) }, by = tramo]))
  resumen[, p_adj := p.adjust(p_wilcoxon, "BH")]
  # one value per lineage: mean over the distance bins present in both classes (each bin with the same weight)
  global <- rbindlist(lapply(setdiff(unique(r$clase), base), function(k) { z <- w[!is.na(get(k)) & !is.na(get(base)), .(x = mean(get(k)), y = mean(get(base))), by = linaje]
    data.table(tramo = "all", clase = k, linajes = nrow(z), r2_mediana = median(z$x), r2_mediana_fuera = median(z$y), diferencia_mediana = median(z$x - z$y), linajes_con_r2_mayor = sum(z$x > z$y),
               p_wilcoxon = suppressWarnings(stats::wilcox.test(z$x, z$y, paired = TRUE, exact = FALSE)$p.value)) }))
  global[, p_adj := p.adjust(p_wilcoxon, "BH")]
  resumen <- rbind(resumen, global); write_tsv(resumen, file.path(cfg$salida, "R8_ld_resumen.tsv"))
  list(por_linaje = r, resumen = resumen, control = chk)
}

revision_b <- function(cfg = CONFIG, cfg2 = CONFIG2) {
  B <- cargar_bosque("cerevisiae", cfg); lig <- grupos_ligados(B, cfg, cfg2)
  etapa_R7(B, lig, cfg, cfg2)
  preparar_dosis(cfg2); etapa_R8(B, lig, cfg$cepas$cerevisiae, cfg, cfg2)
  logmsg("Done")
}
if (Sys.getenv("REVISION_B_LIBRARY_ONLY") != "1") revision_b()
