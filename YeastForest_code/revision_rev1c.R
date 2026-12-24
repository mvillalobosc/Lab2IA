# =============================================================================
# REVISION ANALYSES, PART 3: GENE FUNCTION AND TREE TOPOLOGY
#   R9   functional enrichment of the S. eubayanus MST-kNN groups with the GO terms
#        and KEGG pathways of the S. cerevisiae orthologues (same hypergeometric
#        test as clusters_SCerevisiae.R)
#   R10  topological similarity (1 - RF) between the trees of the genes of each
#        functional term. It does not use the groups: only pairs of genes on
#        different chromosomes are compared, and the null distribution uses random
#        sets with the same size and the same distribution of resolution
#   R10b clades that produce the similarity of the sporulation genes of S. eubayanus
#   R11  relationships among NR1-NR8, C12 and yHAB576 (SoAm1 group of S. eubayanus), the
#        isolates of the only recurrent bipartition absent from the reference: number of trees
#        with each of the three resolutions, and block jackknife by chromosome of the
#        difference between the two resolutions absent from the reference
# Run: Rscript revision_rev1c.R, in the folder of revision_rev1.R (its functions and
# CONFIG are used). It needs a C compiler (funcpairs.c, compiled with R CMD SHLIB) and
# the SQLite file of the Bioconductor package org.Sc.sgd.db version 3.18.0.
# Orthologues: the S. eubayanus genes of the forest have the S. cerevisiae standard name
# in the NCBI annotation (Symbol); each name is searched in SGD, first as standard name
# and then as alias, and names that correspond to more than one ORF are discarded.
# Tables are written to CONFIG$salida with the prefixes R9_, R10_, R10b_ and R11_.
# =============================================================================
Sys.setenv(REVISION_LIBRARY_ONLY = "1")
aqui <- local({ a <- commandArgs(FALSE); f <- sub("^--file=", "", a[grepl("^--file=", a)]); if (length(f)) return(dirname(normalizePath(f)))
  for (i in rev(seq_len(sys.nframe()))) { o <- sys.frame(i)$ofile; if (!is.null(o)) return(dirname(normalizePath(o))) }; getwd() })
source(file.path(aqui, "revision_rev1.R"))
suppressPackageStartupMessages({ library(data.table) })
CONFIG3 <- list(
  sgd_sqlite = "",                          # org.Sc.sgd.sqlite; empty = the one of the installed org.Sc.sgd.db
  min_termino = 5L, max_termino = 500L,     # term size, as in clusters_SCerevisiae.R
  estratos = 20L,                           # R10: strata of number of internal branches
  permutaciones = c(2000L, 200000L),        # R10: random sets for all the terms, and for those with p < p_segunda
  p_segunda = 0.02
)
if (nzchar(Sys.getenv("REVISION_CONFIG3"))) source(Sys.getenv("REVISION_CONFIG3"))   # optional file that redefines CONFIG3 (tests)
dir.create(CONFIG$salida, showWarnings = FALSE, recursive = TRUE)

# GO terms with their descendants, KEGG pathways and names of SGD
leer_sgd <- function(cfg3 = CONFIG3) {
  f <- if (nzchar(cfg3$sgd_sqlite) && file.exists(cfg3$sgd_sqlite)) cfg3$sgd_sqlite else system.file("extdata", "org.Sc.sgd.sqlite", package = "org.Sc.sgd.db")
  if (!nzchar(f) || !file.exists(f)) stop("org.Sc.sgd.sqlite not found: install org.Sc.sgd.db or set CONFIG3$sgd_sqlite")
  db <- DBI::dbConnect(RSQLite::SQLite(), f); on.exit(DBI::dbDisconnect(db)); q <- function(s) as.data.table(DBI::dbGetQuery(db, s))
  go <- rbindlist(lapply(c("BP", "MF", "CC"), function(o) q(sprintf("select distinct s.systematic_name as sgd, g.go_id as termino from go_%s_all g join sgd s using (_id) where s.systematic_name is not null", tolower(o)))[, base := paste0("GO_", o)]))
  kegg <- q("select distinct s.systematic_name as sgd, k.path_id as termino from kegg k join sgd s using (_id) where s.systematic_name is not null")[, `:=`(termino = paste0("sce", termino), base = "KEGG")]
  meta <- q("select * from metadata"); logmsg("Annotation: GO of ", meta[name == "GOSOURCEDATE", value], ", SGD of ", meta[name == "YGSOURCEDATE", value])
  nom <- q("select distinct upper(gene_name) as nombre, systematic_name as sgd from sgd where gene_name is not null and systematic_name is not null")
  ali <- q("select distinct upper(a.alias) as nombre, s.systematic_name as sgd from gene2alias a join sgd s using (_id) where s.systematic_name is not null")
  uno <- function(x) x[, if (.N == 1L) .SD, by = nombre]
  list(ann = rbind(go, kegg), nombres = uno(nom), alias = uno(ali[!nombre %in% nom$nombre]))
}
# ORF of S. cerevisiae of each gene of the forest
a_sgd <- function(B, A) {
  o <- B$tab[tree_id != "REF_TOTAL", .(tree_id, orf, cluster, n_splits)]
  if (B$especie == "cerevisiae") o[, `:=`(sgd = orf, via = "systematic name")] else {
    k <- toupper(o$orf); o[, `:=`(sgd = A$nombres$sgd[match(k, A$nombres$nombre)], via = "standard name")]
    s <- which(is.na(o$sgd)); o[s, `:=`(sgd = A$alias$sgd[match(k[s], A$alias$nombre)], via = "alias")][is.na(sgd), via := "without orthologue"]
  }
  logmsg("  ", B$especie, ": ", paste(names(table(o$via)), table(o$via), sep = " ", collapse = " | "))
  o
}

# R9. Enrichment of the groups: same test as enrich_clusters() of clusters_SCerevisiae.R
etapa_R9 <- function(G, A, cfg = CONFIG, cfg3 = CONFIG3) {
  out <- list(); m0 <- G[!is.na(sgd)]
  for (b in unique(A$ann$base)) {
    a <- unique(merge(m0[, .(tree_id, sgd)], A$ann[base == b, .(sgd, termino)], by = "sgd", allow.cartesian = TRUE)[, .(tree_id, termino)])
    anot <- unique(a$tree_id); N <- length(anot); K <- a[, .(K = .N), by = termino][K >= cfg3$min_termino & K <= cfg3$max_termino]
    m <- m0[tree_id %in% anot]; n <- m[, .(n = .N), by = cluster][n >= 2L]
    h <- merge(a[termino %in% K$termino], m[cluster %in% n$cluster, .(tree_id, orf, cluster)], by = "tree_id")[, .(k = .N, genes = paste(sort(orf), collapse = ";")), by = .(cluster, termino)]
    h <- merge(merge(h, K, by = "termino"), n, by = "cluster"); h[, `:=`(N = N, base = b, p = stats::phyper(k - 1L, K, N - K, n, lower.tail = FALSE))][, fdr := p.adjust(p, "BH")]
    logmsg("  R9 ", b, ": ", N, " annotated genes, ", nrow(n), " groups with at least two of them, ", nrow(K), " terms, ", nrow(h), " tests, ", sum(h$fdr < 0.05), " with FDR < 0.05")
    out[[b]] <- h
  }
  t <- rbindlist(out)[order(fdr, p), .(cluster, base, termino, k, n, K, N, p, fdr, genes)]
  write_tsv(t, file.path(cfg$salida, "R9_enriquecimiento_eubayanus.tsv")); t
}

# R10. Similarity between the trees of the genes of each term
etapa_R10 <- function(B, G, A, cfg = CONFIG, cfg3 = CONFIG3) {
  rf <- rf_bosque(B); pos <- posiciones(B, cfg)
  g <- merge(G[!is.na(sgd) & n_splits > 0L], pos[, .(orf, chr)], by = "orf")[order(tree_id)]
  M <- 1 - rf[g$tree_id, g$tree_id]; diag(M) <- 0; g[, i := .I - 1L]
  est <- as.integer(cut(rank(g$n_splits, ties.method = "average"), cfg3$estratos)) - 1L; est <- match(est, sort(unique(est))) - 1L
  chr <- match(g$chr, unique(g$chr)) - 1L; M <- as.single(M)
  terminos <- unique(merge(g[, .(i, sgd)], A$ann, by = "sgd", allow.cartesian = TRUE)[, .(base, termino, i)])
  terminos <- terminos[, if (.N >= cfg3$min_termino && .N <= cfg3$max_termino && uniqueN(chr[i + 1L]) > 1L) .SD, by = .(base, termino)][order(base, termino, i)]
  l <- terminos[, .(genes = .N), by = .(base, termino)]
  correr <- function(sub, B_, semilla) {
    x <- terminos[l[sub], on = .(base, termino)]; tam <- l$genes[sub]
    r <- .C("funcpairs", M, nrow(g), chr, est, length(sub), as.integer(c(0L, cumsum(tam))), as.integer(x$i), as.integer(B_), as.integer(semilla),
            obs = double(length(sub)), pares = integer(length(sub)), mu = double(length(sub)), sd = double(length(sub)), ge = integer(length(sub)))
    data.table(pares = r$pares, similitud = r$obs, similitud_azar = r$mu, de_azar = r$sd, p = (1 + r$ge) / (B_ + 1), permutaciones = B_)
  }
  # two halves in parallel; each row keeps the index of its term
  partes <- function(ids, B_, s) {
    mitad <- split(ids, rep_len(1:2, length(ids)))
    r <- rbindlist(parallel::mclapply(seq_along(mitad), function(q) data.table(fila = mitad[[q]], correr(mitad[[q]], B_, s + q)), mc.cores = 2L))
    setorder(r, fila); stopifnot(identical(r$fila, as.integer(ids))); r[, fila := NULL][]
  }
  t <- cbind(l, partes(seq_len(nrow(l)), cfg3$permutaciones[1L], cfg$semilla))
  s <- which(t$p < cfg3$p_segunda)
  if (length(s)) { z <- partes(s, cfg3$permutaciones[2L], cfg$semilla + 100L); t[s, `:=`(p = z$p, similitud_azar = z$similitud_azar, de_azar = z$de_azar, permutaciones = z$permutaciones)] }
  # Check: the similarity of three terms, computed directly from the matrix of RF distances
  for (f in unique(round(seq(1, nrow(l), length.out = 3L)))) {
    v <- terminos[base == l$base[f] & termino == l$termino[f], i] + 1L; m <- 1 - rf[g$tree_id[v], g$tree_id[v]]; k <- outer(chr[v], chr[v], "!=") & lower.tri(m)
    if (abs(mean(m[k]) - t$similitud[f]) > 1e-6 || sum(k) != t$pares[f]) stop("R10: the similarity of ", l$termino[f], " does not match")
  }
  t[, z := (similitud - similitud_azar) / de_azar][, fdr := p.adjust(p, "BH"), by = base]
  gg <- terminos[, .(orfs = paste(g$orf[i + 1L], collapse = ";")), by = .(base, termino)]; t <- merge(t, gg, by = c("base", "termino"))[order(fdr, p)]
  for (b in unique(t$base)) logmsg("  R10 ", B$especie, " ", b, ": ", nrow(g), " genes, ", nrow(t[base == b]), " terms, ", sum(t[base == b, fdr] < 0.05), " with FDR < 0.05")
  write_tsv(t, file.path(cfg$salida, paste0("R10_similitud_funcional_", B$especie, ".tsv"))); t
}

# R10b. Clades that produce the similarity of one term: number of trees of the term with each bipartition, number
# expected from the resolution of the trees, and the test repeated without the bipartition with the largest excess
etapa_R10b <- function(B, G, A, termino, cfg = CONFIG, cfg3 = CONFIG3) {
  tr <- termino; g <- merge(G[!is.na(sgd) & n_splits > 0L], posiciones(B, cfg)[, .(orf, chr)], by = "orf")[order(tree_id)]
  v <- which(g$sgd %in% A$ann[termino == tr, sgd]); chr <- match(g$chr, unique(g$chr)) - 1L
  est <- as.integer(cut(rank(g$n_splits, ties.method = "average"), cfg3$estratos)) - 1L; est <- match(est, sort(unique(est))) - 1L
  S <- B$S[g$tree_id, ]; j <- which(Matrix::colSums(S[v, ]) >= 2); X <- as.matrix(S[, j]); m <- rowsum(X, est) / as.vector(table(est))
  esp <- colSums(m * as.vector(table(factor(est[v], levels = as.integer(rownames(m)))))); obs <- colSums(X[v, ]); o <- order(-(obs^2 - esp^2))
  prueba <- function(S) { s <- Matrix::rowSums(S); M <- 2 * as.matrix(Matrix::tcrossprod(S)) / outer(s, s, "+"); M[!is.finite(M)] <- 0; diag(M) <- 0; n <- cfg3$permutaciones[2L]
    r <- .C("funcpairs", as.single(M), nrow(g), chr, est, 1L, c(0L, length(v)), v - 1L, n, cfg$semilla, obs = double(1), pares = integer(1), mu = double(1), sd = double(1), ge = integer(1))
    data.table(similitud = r$obs, similitud_azar = r$mu, z = (r$obs - r$mu) / r$sd, p = (1 + r$ge) / (n + 1)) }
  S2 <- S; S2[, j[o[1L]]] <- 0
  cl <- data.table(termino = tr, arboles_termino = length(v), aislados = vapply(B$lados[j[o]], function(x) paste(B$labels[x], collapse = ";"), ""), arboles_con_clado = obs[o], esperado = esp[o], arboles_bosque = colSums(X)[o])[seq_len(min(10L, length(o)))]
  t <- rbind(cbind(caso = "all the bipartitions", prueba(S)), cbind(caso = paste("without", cl$aislados[1L]), prueba(S2)))[, termino := tr]
  logmsg("  R10b ", tr, ": ", cl$aislados[1L], " in ", cl$arboles_con_clado[1L], " of ", length(v), " trees, ", sprintf("%.1f", cl$esperado[1L]), " expected | p = ", paste(signif(t$p, 2), collapse = "; without it "))
  id <- sub(":", "", tr); write_tsv(cl, file.path(cfg$salida, paste0("R10b_clados_", id, "_", B$especie, ".tsv"))); write_tsv(t, file.path(cfg$salida, paste0("R10b_prueba_", id, "_", B$especie, ".tsv"))); list(clados = cl, prueba = t)
}

# R11. The three resolutions of a group of isolates with two single isolates. Under incomplete lineage
# sorting alone, the two resolutions that differ from the reference are expected in similar numbers.
etapa_R11 <- function(B, base = paste0("NR", 1:8), a = "C12", b = "yHAB576", cfg = CONFIG) {
  g <- B$tab$tree_id != "REF_TOTAL"; clave <- function(x) match(paste(sort(match(x, B$labels)), collapse = ","), B$claves)
  j <- c(base_b = clave(c(base, b)), base_a = clave(c(base, a)), a_b = clave(c(a, b)))
  X <- as.data.table(as.matrix(B$S[g, j] > 0) * 1); names(X) <- names(j); X[, orf := B$tab$orf[g]]
  d <- merge(X, posiciones(B, cfg), by = "orf")[, lapply(.SD, sum), by = chr, .SDcols = names(j)]
  enref <- B$S["REF_TOTAL", j] > 0; alt <- names(j)[!enref]; D <- function(z) (sum(z[[alt[1L]]]) - sum(z[[alt[2L]]])) / (sum(z[[alt[1L]]]) + sum(z[[alt[2L]]]))
  v <- vapply(seq_len(nrow(d)), function(i) D(d[-i]), numeric(1)); m <- length(v); ee <- sqrt((m - 1) / m * sum((v - mean(v))^2))
  t <- data.table(resolucion = c(sprintf("(%s-%s,%s)", base[1L], base[length(base)], c(b, a)), sprintf("(%s,%s)", a, b)), en_referencia = enref, arboles = vapply(names(j), function(k) sum(X[[k]]), numeric(1)),
                  asimetria = D(d), ee_jackknife = ee, z = D(d) / ee, p = 2 * pnorm(-abs(D(d) / ee)), cromosomas_primera_mayor = sum(d[[alt[1L]]] > d[[alt[2L]]]), cromosomas_segunda_mayor = sum(d[[alt[1L]]] < d[[alt[2L]]]))
  logmsg("  R11: ", paste(t$resolucion, t$arboles, collapse = " | "), " | asymmetry ", sprintf("%.2f, Z = %.2f", t$asimetria[1L], t$z[1L]))
  write_tsv(t, file.path(cfg$salida, "R11_resoluciones_SoAm1_eubayanus.tsv")); write_tsv(d, file.path(cfg$salida, "R11_resoluciones_por_cromosoma_eubayanus.tsv")); t
}

revision_c <- function(cfg = CONFIG, cfg3 = CONFIG3, especies = "eubayanus") {   # R10 also accepts "cerevisiae"
  tmp <- file.path(tempdir(), "funcpairs.c"); file.copy(file.path(aqui, "funcpairs.c"), tmp, overwrite = TRUE)
  if (system2(file.path(R.home("bin"), "R"), c("CMD", "SHLIB", shQuote(tmp)), stdout = FALSE) != 0) stop("funcpairs.c could not be compiled")
  dyn.load(sub("\\.c$", .Platform$dynlib.ext, tmp)); A <- leer_sgd(cfg3)
  for (e in especies) { B <- cargar_bosque(e, cfg); G <- a_sgd(B, A); if (e == "eubayanus") { etapa_R9(G, A, cfg, cfg3); etapa_R11(B, cfg = cfg) }; etapa_R10(B, G, A, cfg, cfg3)
    if (e == "eubayanus") etapa_R10b(B, G, A, "GO:0030435", cfg, cfg3) }   # sporulation, the most specific of the significant terms
  logmsg("Done")
}
if (Sys.getenv("REVISION_C_LIBRARY_ONLY") != "1") revision_c()
