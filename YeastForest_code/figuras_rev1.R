# =============================================================================
# FIGURES OF THE REVISED MANUSCRIPT (revision 1): Fig1 to Fig5
# Same drawing code as figuras_MER.R, with (1) the term gene support frequency
# (GSF) in Figures 1 and 4, (2) the proportion of consecutive ORFs in the same
# group as panel B of Figure 2 and the S. eubayanus map as panel C, (3) the finer
# grid of filters in Figure 3C-D and (4) the alignment-based trees with collapsed
# zero-length branches in Figure 5A.
# Reads the viewer data (YeastForest/data) and the tables of revision_rev1.R.
# Figure 6 shows screenshots of YeastForest and is not produced here.
# =============================================================================
# Run after revision_rev1.R, from the same folder: Rscript figuras_rev1.R
Sys.setenv(REVISION_LIBRARY_ONLY = "1")
AQUI <- local({
  a <- commandArgs(FALSE); f <- sub("^--file=", "", a[grepl("^--file=", a)])
  if (length(f)) return(dirname(normalizePath(f)))
  for (i in rev(seq_len(sys.nframe()))) { o <- sys.frame(i)$ofile; if (!is.null(o)) return(dirname(normalizePath(o))) }
  getwd()
})
source(file.path(AQUI, "revision_rev1.R"))
OUT <- file.path(BASE, "figs_rev1"); dir.create(OUT, showWarnings = FALSE)
res <- function(f) data.table::fread(file.path(CONFIG$salida, f))
COL <- list(cer = "#ea7600", eub = "#2e6fb0", teal = "#00a499", rojo = "#c8102e", gris = "#9aa5af", oro = "#eaaa00", verde = "#2e8b3d", purp = "#7e5ea8")
pdfpng <- function(nombre, w, h, fn) { for (dev in c("pdf", "png")) { f <- file.path(OUT, paste0(nombre, ".", dev)); if (dev == "pdf") cairo_pdf(f, width = w, height = h) else png(f, width = w, height = h, units = "in", res = 300); par(family = "sans"); fn(); dev.off() } }
panel <- function(l, x = 0.02, y = 0.98) mtext(l, side = 3, adj = -0.12, line = 0.6, font = 2, cex = 1.1)
genes <- list(); ref_sup <- list()
for (k in c("cer", "eub")) {
  esp <- c(cer = "cerevisiae", eub = "eubayanus")[[k]]
  a <- leer_js(file.path(CONFIG$app_data, esp, "arboles.js"))
  genes[[k]] <- data.table::data.table(tree_id = a$id, n_snps = a$n_snps, resolucion = a$resolucion, rf_ref = a$rf_ref, cluster = a$cluster, orf = a$orf)[tree_id != "REF_TOTAL"]
  tr <- ape::read.tree(text = leer_js(file.path(CONFIG$app_data, esp, "arboles", "REF_TOTAL.js")))
  s <- suppressWarnings(as.numeric(tr$node.label)); ref_sup[[k]] <- s[!is.na(s)]
}

# ---- Fig 1: scheme of the method
pdfpng("Fig1", 7.2, 3.6, function() {
  par(mar = c(0, 0, 0, 0)); plot(0, 0, type = "n", xlim = c(0, 100), ylim = c(0, 50), axes = FALSE, xlab = "", ylab = "")
  caja <- function(x, y, w, h, t, col = "#f6f7f9", bord = "#8a929b", cex = 0.72) { rect(x, y, x + w, y + h, col = col, border = bord, lwd = 1.2); text(x + w / 2, y + h / 2, t, cex = cex) }
  flecha <- function(x0, y0, x1, y1) arrows(x0, y0, x1, y1, length = 0.07, lwd = 1.2, col = "#555d66")
  caja(1, 30, 17, 16, "VCF of the panel\n(biallelic SNPs,\nsame strains)\n+ ORF annotation", "#fff1e3", COL$cer)
  flecha(18, 38, 23, 38)
  caja(23, 30, 18, 16, "Genetic distance\nper ORF and\ngenome-wide\n(allele-dose IBS)")
  flecha(41, 38, 46, 38)
  caja(46, 30, 18, 16, "Neighbour-joining\ntrees: one per ORF\n+ one reference\n(all SNPs)", "#e0f5f3", COL$teal)
  flecha(64, 38, 69, 38)
  caja(69, 30, 30, 16, "Bipartitions of every tree\nGSF of each branch,\nRF and directional concordance\nfor all pairs (incl. reference)", "#e5eef8", COL$eub)
  flecha(84, 30, 84, 24)
  caja(1, 4, 31, 16, "Position along the genome:\nSNPs, resolution, GSF, agreement\nwith the reference, conflict per ORF", cex = 0.68)
  caja(35, 4, 29, 16, "Topological groups (MST-kNN)\nwith resolution controls;\nGO/KEGG enrichment; linkage test", cex = 0.68)
  caja(68, 4, 31, 16, "YeastForest: web application\nforest projection, trees with GSF,\npairwise comparison, groups, strains", "#fff5d6", COL$oro, cex = 0.68)
  segments(16, 24, 84, 24, lwd = 1.2, col = "#555d66"); flecha(84, 24, 84, 20.3); flecha(49, 24, 49, 20.3); flecha(16, 24, 16, 20.3)
})

# ---- Fig 2: genomic map of the groups in both species and adjacency statistic
# positions: arm and order of the systematic name in S. cerevisiae, NCBI start coordinate in S. eubayanus
pos_cer <- { o <- genes$cer$orf; w <- regmatches(o, regexec("^Y([A-P])([LR])([0-9]{3})[WC]", o)); ok <- lengths(w) == 4L
  data.table::data.table(orf = o[ok], chr = match(vapply(w[ok], `[`, "", 2L), LETTERS[1:16]), brazo = vapply(w[ok], `[`, "", 3L), num = as.integer(vapply(w[ok], `[`, "", 4L)))[, pos := ifelse(brazo == "L", -num, num)][order(chr, pos)] }
pos_eub <- { x <- data.table::fread(file.path(CONFIG$app_data, "gene_result_eubayanus.txt"), quote = "\"", colClasses = "character")
  id <- ifelse(is.na(x$Symbol) | !nzchar(x$Symbol), x$GeneID, x$Symbol); dup <- id %in% id[duplicated(id)]; id[dup] <- paste0(id[dup], "_", x$GeneID[dup])
  data.table::data.table(orf = id, chr = match(x$chromosome, as.character(as.roman(1:16))), pos = suppressWarnings(as.numeric(x$start_position_on_the_genomic_accession)))[!is.na(chr) & !is.na(pos) & orf %in% genes$eub$orf][order(chr, pos)] }
# consecutive ORFs in the same group against 1,000 permutations of the group labels
ligamiento_adyacente <- function(pos, genes, B = 1000L, semilla = 2026L) {
  set.seed(semilla)
  d <- merge(pos, genes[, .(orf, cluster)], by = "orf")[order(chr, pos)]
  pares <- d[, .(a = cluster[-.N], b = cluster[-1L]), by = chr]
  obs <- mean(pares$a == pares$b)
  nulo <- replicate(B, { d2 <- copy(d); d2[, cluster := sample(cluster)]; p <- d2[, .(a = cluster[-.N], b = cluster[-1L]), by = chr]; mean(p$a == p$b) })
  list(obs = obs, esperado = mean(nulo), razon = obs / mean(nulo), p = (1 + sum(nulo >= obs)) / (B + 1), pares = nrow(pares))
}
lig <- list(cer = ligamiento_adyacente(pos_cer, genes$cer), eub = ligamiento_adyacente(pos_eub, genes$eub))
# groups with at least ten ORFs concentrated on one arm (chromosome in S. eubayanus), 2,000 random samples, BH
ligamiento_grupos <- function(pos, genes, B = 2000L, semilla = 2026L) {
  set.seed(semilla)
  d <- merge(pos, genes[, .(orf, cluster)], by = "orf")
  d[, brazo_id := if ("brazo" %in% names(d)) paste0(chr, brazo) else as.character(chr)]
  tam <- d[, .N, by = cluster][N >= 10L]
  out <- lapply(tam$cluster, function(k) {
    g <- d[cluster == k]; n <- nrow(g); tb <- table(g$brazo_id); fmax <- max(tb) / n; dom <- names(which.max(tb))
    nulo <- replicate(B, { s <- d[sample.int(nrow(d), n)]; max(table(s$brazo_id)) / n })
    rango <- g[brazo_id == dom, range(pos)]
    data.table(cluster = k, orfs = n, brazo_dominante = dom, pct_brazo = round(100 * fmax, 1), pct_esperado = round(100 * mean(nulo), 1),
               p_perm = (1 + sum(nulo >= fmax)) / (B + 1), desde = rango[1], hasta = rango[2])
  })
  rbindlist(out)[order(-pct_brazo)]
}
ligg <- list(cer = ligamiento_grupos(pos_cer, genes$cer), eub = ligamiento_grupos(pos_eub, genes$eub))
for (k in c("cer", "eub")) ligg[[k]][, ligado := p.adjust(p_perm, "BH") < 0.05 & pct_brazo >= 50]
logmsg("Fig 2 | consecutive ORFs in the same group, observed/permuted: ", sprintf("%.1f/%.1f and %.1f/%.1f", 100 * lig$cer$obs, 100 * lig$cer$esperado, 100 * lig$eub$obs, 100 * lig$eub$esperado),
       " | concentrated groups: ", sum(ligg$cer$ligado), " of ", nrow(ligg$cer), " and ", sum(ligg$eub$ligado), " of ", nrow(ligg$eub))
mapa_genoma <- function(pos, genes, ligg, titulo, etiquetar = 10L) {
  d <- merge(pos, genes[, .(orf, cluster)], by = "orf")[order(chr, pos)]; d[, idx := seq_len(.N), by = chr]
  pal <- c("#c8102e", "#2e6fb0", "#2e8b3d", "#7e5ea8", "#ea7600", "#00a499", "#eaaa00", "#8a2043", "#59a8d2", "#5e7a46", "#b35a00", "#a06ab4", "#159c88", "#c56a6e", "#4a5fa6", "#8a9a34", "#e39a00", "#35673b", "#d98ba0", "#6e82be")
  ids <- sort(unique(na.omit(d$cluster))); set.seed(7); colc <- setNames(pal[(sample(seq_along(ids)) - 1L) %% length(pal) + 1L], ids)
  maxn <- max(d$idx); nchr <- max(d$chr)
  plot(0, 0, type = "n", xlim = c(0, maxn * 1.02), ylim = c(0.5, nchr + 0.5), axes = FALSE, xlab = "", ylab = "")
  axis(2, at = nchr:1, labels = as.roman(1:nchr), las = 1, tick = FALSE, cex.axis = 0.62, line = -0.4)
  axis(1, at = pretty(c(0, maxn)), cex.axis = 0.62); mtext("ORFs in chromosomal order", 1, line = 1.2, cex = 0.68)
  for (ch in 1:nchr) {
    t <- d[chr == ch]; y <- nchr + 1 - ch
    rect(t$idx - 1, y - 0.38, t$idx, y + 0.38, col = ifelse(is.na(t$cluster), "#e4e7ea", colc[as.character(t$cluster)]), border = NA)
    # centromere (first ORF of the right arm); the right arm of XVI has no trees
    if ("brazo" %in% names(t) && any(t$brazo == "R")) { cen <- t[brazo == "R", min(idx)]; points(cen - 0.5, y, pch = 21, bg = "white", col = "#1b2127", cex = 0.55, lwd = 0.7) }
  }
  # label of the largest linked blocks, at the centre of their dominant run
  lg <- ligg[ligado == TRUE][order(-orfs)][seq_len(min(etiquetar, sum(ligg$ligado)))]
  for (i in seq_len(nrow(lg))) {
    k <- lg$cluster[i]; t <- d[cluster == k]; ch <- as.integer(names(which.max(table(t$chr)))); tt <- t[chr == ch]
    text(median(tt$idx), nchr + 1 - ch + 0.66, paste0("G", k), cex = 0.48, col = "#1b2127", font = 2)
  }
  title(main = titulo, cex.main = 0.75, font.main = 3, adj = 0.04)
  invisible(colc)
}
pdfpng("Fig2", 7.2, 7.6, function() {
  layout(matrix(c(1, 1, 2, 3), 2, byrow = TRUE), heights = c(1.45, 1))
  par(mar = c(2.3, 2.6, 1.6, 0.6), mgp = c(1.4, 0.35, 0))
  mapa_genoma(pos_cer, genes$cer, ligg$cer, "S. cerevisiae: 1,011 strains, 5,903 ORF trees, 210 MST-kNN groups", 14L); mtext("A", side = 3, line = 0.3, adj = -0.03, font = 2, cex = 1.1)
  par(mar = c(3.2, 3.4, 1.6, 0.6), cex.axis = 0.68, cex.lab = 0.76)
  v <- rbind(c(lig$cer$esperado, lig$cer$obs), c(lig$eub$esperado, lig$eub$obs)) * 100
  bp <- barplot(v, beside = TRUE, col = c(adjustcolor(COL$cer, .45), COL$cer, adjustcolor(COL$eub, .45), COL$eub)[c(1, 3, 2, 4)], border = NA,
    names.arg = c("random assignment", "observed"), ylab = "Adjacent ORFs in the same group (%)", ylim = c(0, 70))
  legend("topleft", bty = "n", cex = 0.68, fill = c(COL$cer, COL$eub), border = NA, legend = c("S. cerevisiae", "S. eubayanus"))
  text(bp, v, sprintf("%.1f", v), pos = 3, cex = 0.6); panel("B")
  par(mar = c(2.3, 2.6, 1.6, 0.6))
  mapa_genoma(pos_eub, genes$eub, ligg$eub, "S. eubayanus: 471 strains, 3,589 ORF trees, 114 groups", 2L); mtext("C", side = 3, line = 0.3, adj = -0.06, font = 2, cex = 1.1)
})

# ---- Fig 3: resolution and groups
B1 <- list(cer = res("R1_ari_cerevisiae.tsv"), eub = res("R1_ari_eubayanus.tsv"))
pdfpng("Fig3", 7.2, 5.6, function() {
  layout(matrix(1:4, 2, byrow = TRUE)); par(mar = c(3.2, 3.4, 1.6, 0.6), mgp = c(1.7, 0.4, 0), cex.axis = 0.7, cex.lab = 0.78)
  g <- genes$cer
  plot(g$n_snps, g$rf_ref, log = "x", pch = 16, cex = 0.25, col = adjustcolor("#9aa5af", 0.5), xlab = "SNPs within the ORF", ylab = "RF distance to the reference tree")
  points(g[cluster == 1, n_snps], g[cluster == 1, rf_ref], pch = 16, cex = 0.3, col = adjustcolor(COL$rojo, 0.6))
  legend("bottomleft", bty = "n", cex = 0.65, pch = 16, col = c(COL$rojo, "#9aa5af"), legend = c(sprintf("G1 (%d ORFs, ribosome-enriched)", sum(g$cluster == 1)), "other ORFs"))
  legend("topright", bty = "n", cex = 0.65, legend = sprintf("Spearman rho = %.2f", stats::cor(g$n_snps, g$rf_ref, method = "spearman"))); panel("A")
  tam <- g[, .N, by = cluster][order(-N, cluster)]; top <- tam$cluster[1:12]
  bx <- g[cluster %in% top]; bx[, cluster := factor(cluster, levels = top)]
  boxplot(resolucion ~ cluster, bx, outline = FALSE, col = ifelse(top == 1, adjustcolor(COL$rojo, 0.5), "#eceff2"), border = "#555d66", xlab = "MST-kNN group (12 largest, S. cerevisiae)", ylab = "Tree resolution (internal branches / max)", names = paste0("G", top), las = 2, cex.axis = 0.6)
  kw <- stats::kruskal.test(g$resolucion, factor(g$cluster)); eta <- max(0, (kw$statistic - data.table::uniqueN(g$cluster) + 1) / (nrow(g) - data.table::uniqueN(g$cluster)))
  text(par("usr")[2], par("usr")[4], sprintf("Kruskal-Wallis eta2 = %.2f", eta), adj = c(1.05, 1.6), cex = 0.65); panel("B")
  # C: ARI vs minimum resolution, both species
  plot(0, 0, type = "n", xlim = c(0, 0.5), ylim = c(0, 1), xlab = "Minimum resolution required to enter the clustering", ylab = "Adjusted Rand index vs. full clustering")
  for (k in c("cer", "eub")) { b <- B1[[k]][filtro == "resolution"][order(umbral)]; lines(b$umbral, b$ari_vs_completo, type = "b", pch = 16, col = COL[[k]], lwd = 1.6, cex = 0.8) }
  legend("topright", bty = "n", cex = 0.7, lwd = 1.6, pch = 16, col = c(COL$cer, COL$eub), legend = c("S. cerevisiae", "S. eubayanus")); panel("C")
  # D: ARI vs minimum number of SNPs
  plot(0, 0, type = "n", xlim = c(0, 200), ylim = c(0, 1), xlab = "Minimum SNPs per ORF required to enter the clustering", ylab = "Adjusted Rand index vs. full clustering")
  for (k in c("cer", "eub")) { b <- rbind(B1[[k]][filtro == "resolution" & umbral == 0], B1[[k]][filtro == "snps"])[order(umbral)]; lines(b$umbral, b$ari_vs_completo, type = "b", pch = 16, col = COL[[k]], lwd = 1.6, cex = 0.8) }
  legend("topright", bty = "n", cex = 0.7, lwd = 1.6, pch = 16, col = c(COL$cer, COL$eub), legend = c("S. cerevisiae", "S. eubayanus")); panel("D")
})

# ---- Fig 4: supported bipartitions absent from the reference and GSF of the reference branches
top_conf <- list(cer = res("R2_biparticion_resumen_cerevisiae.tsv"), eub = res("R2_biparticion_resumen_eubayanus.tsv"))
pdfpng("Fig4", 7.2, 5.4, function() {
  layout(matrix(c(1, 2, 3, 3), 2, byrow = TRUE), heights = c(1.15, 1)); par(mgp = c(1.7, 0.4, 0), cex.axis = 0.68, cex.lab = 0.76)
  for (k in c("cer", "eub")) {
    par(mar = c(3.4, 8.8, 2.2, 1.6))
    t <- head(top_conf[[k]][order(-portadores)], 8L)
    lab <- ifelse(is.na(t$grupo_dominante) | !nzchar(t$grupo_dominante), sprintf("mixed clade of %d strains", t$cepas_lado_menor), sprintf("%s %d/%d", t$grupo_dominante, t$cepas_grupo_dominante, t$cepas_lado_menor))
    b <- barplot(rev(t$portadores), horiz = TRUE, col = COL[[k]], border = NA, names.arg = rev(lab), las = 1, xlab = "ORF trees that contain the branch", cex.names = 0.62, xlim = c(0, max(t$portadores) * 1.25), ylim = c(0, 9.8), width = 0.85, space = 0.18)
    text(rev(t$portadores), b, sprintf("%.1f%%", rev(t$respaldo)), pos = 4, cex = 0.58, xpd = TRUE)
    mtext(if (k == "cer") "S. cerevisiae" else "S. eubayanus", side = 3, line = 0.9, cex = 0.72, font = 3, adj = 0)
    mtext("supported branches absent from the reference tree", side = 3, line = 0.15, cex = 0.55, adj = 0)
    mtext(if (k == "cer") "A" else "B", side = 3, line = 0.9, adj = -0.42, font = 2, cex = 1.1)
  }
  par(mar = c(3.4, 3.6, 2.2, 0.8))
  br <- c(-0.001, 0.0001, 1, 5, 25, 50, 100); h1 <- hist(ref_sup$cer, breaks = br, plot = FALSE)$counts / length(ref_sup$cer); h2 <- hist(ref_sup$eub, breaks = br, plot = FALSE)$counts / length(ref_sup$eub)
  barplot(rbind(h1, h2) * 100, beside = TRUE, col = c(COL$cer, COL$eub), border = NA, names.arg = c("0", "> 0 to 1", "1 to 5", "5 to 25", "25 to 50", "50 or more"), ylab = "Branches of the reference tree (%)", xlab = "GSF of the branch (% of ORF trees that contain it)")
  legend("topright", bty = "n", cex = 0.7, fill = c(COL$cer, COL$eub), border = NA, legend = c(sprintf("S. cerevisiae (%d branches)", length(ref_sup$cer)), sprintf("S. eubayanus (%d branches)", length(ref_sup$eub))))
  mtext("C", side = 3, line = 0.9, adj = -0.06, font = 2, cex = 1.1)
})

# ---- Fig 5: comparison with the alignment-based forest and between species
Fo <- res("R4_alineamiento_colapsado_por_orf.tsv"); Fo <- Fo[is.na(motivo) | motivo == ""]
pdfpng("Fig5", 7.2, 3.2, function() {
  layout(matrix(1:3, 1)); par(mar = c(3.4, 3.4, 2.4, 0.6), mgp = c(1.7, 0.4, 0), cex.axis = 0.7, cex.lab = 0.78)
  plot(Fo$n_snps, Fo$rf_sin_colapsar, log = "x", pch = 16, cex = 0.25, col = adjustcolor("#555d66", 0.35), ylim = range(c(Fo$rf_sin_colapsar, Fo$rf_colapsado), na.rm = TRUE), xlab = "SNPs within the ORF", ylab = "RF: alignment-based vs. VCF-based tree")
  points(Fo$n_snps, Fo$rf_colapsado, pch = 16, cex = 0.25, col = adjustcolor(COL$teal, 0.35))
  legend("bottomleft", bty = "n", cex = 0.62, pch = 16, col = c("#555d66", COL$teal),
    legend = c(sprintf("as built (median %.2f, rho = %.2f)", median(Fo$rf_sin_colapsar), stats::cor(Fo$rf_sin_colapsar, Fo$n_snps, method = "spearman")),
               sprintf("zero-length branches collapsed (%.2f, %.2f)", median(Fo$rf_colapsado), stats::cor(Fo$rf_colapsado, Fo$n_snps, method = "spearman")))); panel("A")
  plot(Fo$rf_alineamiento_vs_referencia, Fo$rf_vcf_vs_referencia, pch = 16, cex = 0.25, col = adjustcolor("#555d66", 0.35), xlab = "RF to reference, alignment-based tree", ylab = "RF to reference, VCF-based tree"); abline(0, 1, lty = 2, col = "#9aa5af")
  legend("topleft", bty = "n", cex = 0.65, legend = sprintf("rho = %.2f", stats::cor(Fo$rf_alineamiento_vs_referencia, Fo$rf_vcf_vs_referencia, method = "spearman"))); panel("B")
  d1 <- density(genes$cer$rf_ref, from = 0.7, to = 1); d2 <- density(genes$eub$rf_ref, from = 0.7, to = 1)
  plot(d1, col = COL$cer, lwd = 1.8, main = "", xlab = "RF distance of each ORF tree to its reference", ylab = "Density", ylim = c(0, max(d1$y, d2$y)))
  lines(d2, col = COL$eub, lwd = 1.8); legend("topleft", bty = "n", cex = 0.7, lwd = 1.8, col = c(COL$cer, COL$eub), legend = c("S. cerevisiae", "S. eubayanus")); panel("C")
})
logmsg("Figures written to ", OUT)
