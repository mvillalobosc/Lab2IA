# =============================================================================
# REVISION ANALYSES OF THE PHYLOGENETIC FORESTS (manuscript revision 1, Yeast)
# Reads the forests from the data files of the YeastForest viewer (one Newick
# per ORF tree plus the reference tree, with the MST-kNN group of each tree) and
# computes the analyses requested by the reviewers:
#   R0  rebuilds bipartitions, RF, forest support and checks them against the
#       values stored by the forest scripts (control of the reconstruction)
#   R1  adjusted Rand index of the MST-kNN partition on a finer grid of minimum
#       resolution and minimum number of SNPs (Figure 3C-D)
#   R2  distribution of the recurrent reference-absent bipartitions across the
#       MST-kNN groups (supplementary table)
#   R1b pairs of ORFs shared with the original groups and chromosomal adjacency of
#       the partitions obtained with the stricter filters (S. cerevisiae)
#   R3  forest support (gene support frequency) without physically linked ORFs:
#       support computed with the ORFs of the other chromosomes only, and after
#       excluding the ORFs within a window of neighbouring ORFs
#   R4  alignment-based trees with their zero-length branches collapsed, against
#       the VCF-based trees (S. cerevisiae; Figure 5A)
#   R5  RF to the reference with random subsets of isolates, without the mosaic
#       isolates and without the Wine/European isolates (S. cerevisiae)
#   R6  branches found in a single ORF tree and RF to the reference without them
# Run: Rscript revision_rev1.R (about one hour with two cores; R1 takes most of it
# and resumes from R1_ari_<species>.tsv if the run is interrupted). The tables are
# written to CONFIG$salida. With REVISION_LIBRARY_ONLY=1 only the functions load.
# Definitions are those of bosque_*.R and publicar_bosque.R: RF(A,B) =
# (sA+sB-2c)/(sA+sB); forest support of a branch = % of the OTHER ORF trees with
# the same bipartition; resolution = internal branches/(n-3).
# Nothing here reads the VCF or rebuilds a tree.
# =============================================================================

CONFIG <- list(
  app_data = "../YeastForest/data",            # data/ folder of the YeastForest viewer (relative to this script)
  salida = "rev1_out",                         # output folder, created next to this script
  cepas = list(cerevisiae = "cepas_cerevisiae.tsv", eubayanus = "cepas_eubayanus.tsv"),   # isolate and population or lineage
  bosque_anterior = "Bosque_cerevisiae/Arboles",   # R4: one <ORF>.nwk per gene of the alignment-based forest
  semilla = 2026L,
  # R1: thresholds (0 = the full partition)
  umbrales_resolucion = c(0, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.40, 0.50),
  umbrales_snps = list(cerevisiae = c(0L, 10L, 20L, 30L, 50L, 75L, 100L, 150L, 200L),
                       eubayanus = c(0L, 5L, 10L, 15L, 20L, 30L)),
  # R1b: stricter filters whose partitions are compared with the original groups (S. cerevisiae)
  r1b = list(filtro = c("resolution", "resolution", "resolution", "resolution", "resolution", "snps", "snps", "snps"),
             umbral = c(0, 0.25, 0.30, 0.40, 0.50, 100, 150, 200)),
  # R2 and R3: same criteria as stage D of publicar_bosque.R
  conflicto_min_respaldo = 5, conflicto_min_cepas = 5L,
  ventanas_orf = c(10L, 25L, 50L),             # R3: neighbouring ORFs excluded on each side
  submuestra_cepas = 471L, submuestra_repeticiones = 10L   # R5
)
# Paths are resolved from the folder of this script.
script_dir <- function() {
  a <- commandArgs(FALSE); f <- sub("^--file=", "", a[grepl("^--file=", a)])
  if (length(f)) return(dirname(normalizePath(f)))
  for (i in rev(seq_len(sys.nframe()))) { o <- sys.frame(i)$ofile; if (!is.null(o)) return(dirname(normalizePath(o))) }
  getwd()
}
if (nzchar(Sys.getenv("REVISION_CONFIG"))) source(Sys.getenv("REVISION_CONFIG"))   # optional file that redefines CONFIG (tests)
BASE <- script_dir()
ruta <- function(x) if (grepl("^(~|/|[A-Za-z]:)", x)) path.expand(x) else file.path(BASE, x)
CONFIG$app_data <- ruta(CONFIG$app_data); CONFIG$salida <- ruta(CONFIG$salida); CONFIG$bosque_anterior <- ruta(CONFIG$bosque_anterior)
CONFIG$cepas <- lapply(CONFIG$cepas, ruta)

suppressPackageStartupMessages({ library(ape); library(data.table); library(Matrix); library(jsonlite) })
logmsg <- function(...) { cat(format(Sys.time(), "[%H:%M:%S] "), ..., "\n", sep = ""); flush.console() }
write_tsv <- function(x, file) { data.table::fwrite(x, file, sep = "\t", na = "NA"); logmsg("  Saved ", basename(file)) }
leer_js <- function(f) {
  x <- paste(readLines(f, warn = FALSE, encoding = "UTF-8"), collapse = "\n")
  x <- sub('^BF\\.load\\("[^"]*",', "", x); x <- sub("\\);\\s*$", "", x)
  jsonlite::fromJSON(x, simplifyVector = TRUE)
}
rand_ajustado <- function(a, b) {   # as in publicar_bosque.R
  tab <- table(a, b); n <- sum(tab)
  comb2 <- function(x) x * (x - 1) / 2
  sij <- sum(comb2(tab)); si <- sum(comb2(rowSums(tab))); sj <- sum(comb2(colSums(tab)))
  esperado <- si * sj / comb2(n); maximo <- (si + sj) / 2
  if (maximo == esperado) return(1)
  (sij - esperado) / (maximo - esperado)
}

# -----------------------------------------------------------------------------
# R0. FOREST FROM THE VIEWER DATA
# -----------------------------------------------------------------------------
# Bipartitions of an unrooted tree (polytomies allowed). Each side is identified by
# the sorted indices of its tips; the key is the smaller side (the side without tip 1
# when both sides have n/2 tips), as in tree_splits() of the forest scripts.
splits_arbol <- function(tree, labels) {
  n <- length(labels)
  t <- ape::reorder.phylo(tree, "postorder")
  idx <- match(t$tip.label, labels)
  if (anyNA(idx) || length(idx) != n) stop("The tree does not have the same isolates as the forest")
  desc <- vector("list", n + t$Nnode)
  for (i in seq_len(n)) desc[[i]] <- idx[i]
  for (e in seq_len(nrow(t$edge))) { p <- t$edge[e, 1L]; h <- t$edge[e, 2L]; desc[[p]] <- c(desc[[p]], desc[[h]]) }
  nodes <- n + seq_len(t$Nnode); size <- lengths(desc[nodes])
  keep <- size >= 2L & size <= n - 2L
  nodes <- nodes[keep]
  if (!length(nodes)) return(list(key = character(), lado = list(), respaldo = numeric()))
  lado <- lapply(nodes, function(nd) {
    s <- sort(desc[[nd]])
    if (length(s) > n / 2 || (length(s) == n / 2 && 1L %in% s)) s <- setdiff(seq_len(n), s)
    s
  })
  key <- vapply(lado, function(s) paste(s, collapse = ","), character(1))
  resp <- if (is.null(t$node.label)) rep(NA_real_, length(nodes)) else suppressWarnings(as.numeric(t$node.label[nodes - n]))
  dup <- duplicated(key)
  list(key = key[!dup], lado = lado[!dup], respaldo = resp[!dup])
}

cargar_bosque <- function(especie, cfg = CONFIG) {
  dir <- file.path(cfg$app_data, especie)
  a <- leer_js(file.path(dir, "arboles.js"))
  tab <- data.table::data.table(tree_id = a$id, orf = a$orf, n_snps = a$n_snps, n_splits = a$n_splits,
    resolution = a$resolucion, respaldo_medio = a$respaldo_medio, rf_media = a$rf_media, rf_ref = a$rf_ref,
    propios_en_ref = a$propios_en_ref, cluster = a$cluster)
  logmsg(especie, ": reading ", nrow(tab), " trees")
  arboles <- vector("list", nrow(tab)); names(arboles) <- tab$tree_id
  for (i in seq_len(nrow(tab))) {
    nw <- leer_js(file.path(dir, "arboles", paste0(tab$tree_id[i], ".js")))
    arboles[[i]] <- ape::read.tree(text = nw)
  }
  labels <- sort(arboles[[1L]]$tip.label)
  logmsg(especie, ": bipartitions of ", length(labels), " isolates")
  sp <- parallel::mclapply(arboles, splits_arbol, labels = labels, mc.cores = 2L)
  todas <- unique(unlist(lapply(sp, `[[`, "key"), use.names = FALSE))
  ii <- rep(seq_along(sp), lengths(lapply(sp, `[[`, "key")))
  jj <- match(unlist(lapply(sp, `[[`, "key"), use.names = FALSE), todas)
  S <- Matrix::sparseMatrix(i = ii, j = jj, x = 1, dims = c(length(sp), length(todas)), dimnames = list(tab$tree_id, NULL))
  # one representative side per bipartition (tip indices)
  primero <- !duplicated(jj)
  lados <- vector("list", length(todas)); lados[jj[primero]] <- unlist(lapply(sp, `[[`, "lado"), recursive = FALSE)[primero]
  jl <- split(jj, factor(ii, levels = seq_along(sp)))
  for (k in seq_along(sp)) { sp[[k]]$j <- jl[[k]]; sp[[k]]$lado <- NULL }
  list(especie = especie, tab = tab, labels = labels, S = S, claves = todas, lados = lados, sp = sp, arboles = arboles)
}

# RF all against all (dense) from the incidence matrix
rf_bosque <- function(B) {
  s <- Matrix::rowSums(B$S); C <- as.matrix(Matrix::tcrossprod(B$S))
  div <- outer(s, s, "+"); rf <- (div - 2 * C) / div; rf[div == 0] <- NA_real_
  dimnames(rf) <- list(B$tab$tree_id, B$tab$tree_id); rf
}

# Checks the reconstruction against the values stored by the forest scripts
control_reconstruccion <- function(B, rf) {
  t <- B$tab; g <- t$tree_id != "REF_TOTAL"
  s <- as.integer(Matrix::rowSums(B$S))
  Nb <- Matrix::colSums(B$S[g, , drop = FALSE]); N <- sum(g)
  resp <- vapply(seq_len(nrow(t)), function(i) { j <- B$sp[[i]]$j; if (!length(j)) NA_real_ else mean(100 * (Nb[j] - as.integer(g[i])) / (N - as.integer(g[i]))) }, numeric(1))
  data.table::data.table(especie = B$especie,
    arboles = nrow(t), biparticiones_distintas = ncol(B$S),
    n_splits_iguales = sum(s == t$n_splits), n_splits_max_dif = max(abs(s - t$n_splits)),
    rf_ref_max_dif = max(abs(rf[, "REF_TOTAL"] - t$rf_ref), na.rm = TRUE),
    respaldo_medio_max_dif = max(abs(resp - t$respaldo_medio), na.rm = TRUE),
    respaldo_nodo_max_dif = max(unlist(lapply(which(g), function(i) {   # node labels of the Newick (2 decimals) against the recomputed support
      if (!length(B$sp[[i]]$key)) return(0)
      j <- B$sp[[i]]$j; max(abs(B$sp[[i]]$respaldo - 100 * (Nb[j] - 1) / (N - 1)))
    })), na.rm = TRUE))
}

# -----------------------------------------------------------------------------
# R1. ADJUSTED RAND INDEX ON A FINER GRID (Figure 3C-D)
# Same procedure as stage B of publicar_bosque.R: MST-kNN on the retained trees
# (trees that mst.knn leaves alone return as one-tree groups) and ARI against the
# full partition restricted to the retained trees.
# -----------------------------------------------------------------------------
mstknn_subconjunto <- function(rf, ids) {
  D <- rf[ids, ids, drop = FALSE]; diag(D) <- 0
  if (anyNA(D)) stop("Undefined RF values in the subset")
  msgs <- utils::capture.output(r <- mstknnclust::mst.knn(D))
  cl <- if (any(grepl("Only singletons", msgs))) integer() else r$cluster
  member <- data.table::data.table(tree_id = names(cl), cluster = as.integer(cl))
  solos <- setdiff(ids, member$tree_id)
  if (length(solos)) member <- rbind(member, data.table::data.table(tree_id = solos, cluster = max(c(0L, member$cluster)) + seq_along(solos)))
  member
}
etapa_R1 <- function(B, rf, cfg = CONFIG) {
  genes <- B$tab[tree_id != "REF_TOTAL"]
  completo <- genes$cluster; names(completo) <- genes$tree_id
  combos <- rbind(data.table::data.table(filtro = "resolution", umbral = cfg$umbrales_resolucion),
                  data.table::data.table(filtro = "snps", umbral = as.numeric(cfg$umbrales_snps[[B$especie]])))
  combos <- combos[!(filtro == "snps" & umbral == 0)]
  f_out <- file.path(cfg$salida, paste0("R1_ari_", B$especie, ".tsv"))
  hechos <- if (file.exists(f_out)) data.table::fread(f_out) else NULL
  for (q in seq_len(nrow(combos))) {
    fl <- combos$filtro[q]; u <- combos$umbral[q]
    if (!is.null(hechos) && nrow(hechos[filtro == fl & umbral == u])) next
    ids <- if (fl == "resolution") genes[resolution >= u, tree_id] else genes[n_snps >= u, tree_id]
    con <- ids[genes$n_splits[match(ids, genes$tree_id)] > 0L]      # trees without internal branches have no RF among them: one-tree groups
    started <- Sys.time()
    m <- if (u == 0) data.table::data.table(tree_id = ids, cluster = completo[ids]) else {
      mm <- mstknn_subconjunto(rf, con); sin <- setdiff(ids, con)
      if (length(sin)) mm <- rbind(mm, data.table::data.table(tree_id = sin, cluster = max(mm$cluster) + seq_along(sin))); mm }
    tam <- m[, .N, by = cluster]
    g1 <- names(completo)[completo == 1L]; g1r <- m[tree_id %in% g1]
    fila <- data.table::data.table(especie = B$especie, filtro = fl, umbral = u, orfs = length(ids), pct_orfs = 100 * length(ids) / nrow(genes),
      grupos = nrow(tam), grupos_2mas = sum(tam$N >= 2L), grupo_mayor = max(tam$N),
      ari_vs_completo = rand_ajustado(m$cluster, completo[m$tree_id]),
      g1_retenidos = nrow(g1r), g1_pct_en_un_grupo = if (nrow(g1r)) 100 * max(table(g1r$cluster)) / nrow(g1r) else NA_real_,
      minutos = as.numeric(difftime(Sys.time(), started, units = "mins")))
    hechos <- rbind(hechos, fila, fill = TRUE); data.table::fwrite(hechos, f_out, sep = "\t")
    logmsg("  R1 ", B$especie, " ", fl, " >= ", u, ": ", length(ids), " ORFs, ARI = ", sprintf("%.3f", fila$ari_vs_completo), " (", sprintf("%.1f", fila$minutos), " min)")
  }
  hechos[order(filtro, umbral)]
}

# -----------------------------------------------------------------------------
# Positions of the ORFs (as posiciones_orfs() of publicar_bosque.R): systematic name
# in S. cerevisiae, coordinates of gene_result_eubayanus.txt in S. eubayanus.
# -----------------------------------------------------------------------------
posiciones <- function(B, cfg = CONFIG) {
  orfs <- B$tab[tree_id != "REF_TOTAL", orf]
  if (B$especie == "cerevisiae") {
    m <- regmatches(orfs, regexec("^Y([A-P])([LR])([0-9]{3})[WC]", orfs)); ok <- lengths(m) == 4L
    chr <- vapply(m[ok], `[`, "", 2L); brazo <- vapply(m[ok], `[`, "", 3L); num <- as.integer(vapply(m[ok], `[`, "", 4L))
    pos <- data.table::data.table(orf = orfs[ok], chr = paste0("chr", as.roman(match(chr, LETTERS[1:16]))), brazo = brazo, inicio = ifelse(brazo == "L", -num, num))
  } else {
    x <- data.table::fread(file.path(cfg$app_data, "gene_result_eubayanus.txt"), quote = "\"", colClasses = "character")
    ini <- suppressWarnings(as.numeric(x$start_position_on_the_genomic_accession))
    a <- rbind(data.table::data.table(orf = x$Symbol, chr = x$chromosome, inicio = ini), data.table::data.table(orf = x$Aliases, chr = x$chromosome, inicio = ini))
    pos <- unique(a[orf %in% orfs & !is.na(inicio) & nzchar(chr)], by = "orf"); pos[, brazo := ""]
  }
  pos <- pos[order(chr, inicio)]; pos[, orden := seq_len(.N), by = chr]
  logmsg("  Positions: ", nrow(pos), " of ", length(orfs), " ORFs on ", data.table::uniqueN(pos$chr), " chromosomes")
  pos
}
safe_names <- function(x) make.unique(gsub("[^A-Za-z0-9_.-]", "_", x), sep = "__")

# Recurrent bipartitions absent from the reference (criteria of stage D)
biparticiones_recurrentes <- function(B, cfg = CONFIG) {
  g <- B$tab$tree_id != "REF_TOTAL"; N <- sum(g)
  Nb <- Matrix::colSums(B$S[g, , drop = FALSE])
  en_ref <- B$S["REF_TOTAL", ] > 0
  tam <- lengths(B$lados)
  respaldo <- 100 * (Nb - 1) / (N - 1)
  sel <- which(!en_ref & Nb >= 1 & respaldo >= cfg$conflicto_min_respaldo & tam >= cfg$conflicto_min_cepas)
  sel <- sel[order(-Nb[sel])]
  list(idx = sel, Nb = Nb[sel], respaldo = respaldo[sel], N = N)
}

# -----------------------------------------------------------------------------
# R2. RECURRENT REFERENCE-ABSENT BIPARTITIONS ACROSS THE MST-kNN GROUPS
# -----------------------------------------------------------------------------
etapa_R2 <- function(B, cfg = CONFIG, f_cepas) {
  rec <- biparticiones_recurrentes(B, cfg)
  genes <- B$tab[tree_id != "REF_TOTAL"]
  cep <- data.table::fread(f_cepas, colClasses = "character", encoding = "UTF-8")
  grupo_de <- cep[[2L]][match(B$labels, safe_names(trimws(cep[[1L]])))]; grupo_de[!nzchar(grupo_de)] <- NA
  tam_grupo <- genes[, .N, by = cluster]
  det <- list(); res <- list()
  for (k in seq_along(rec$idx)) {
    j <- rec$idx[k]; port <- B$tab$tree_id[B$S[, j] > 0]; port <- setdiff(port, "REF_TOTAL")
    lado <- B$lados[[j]]; comp <- table(grupo_de[lado], useNA = "no")
    cl <- genes[tree_id %in% port, .(portadores = .N), by = cluster]
    cl <- merge(cl, tam_grupo, by = "cluster"); cl[, pct_del_grupo := 100 * portadores / N]
    cl <- cl[order(-portadores)]
    det[[k]] <- data.table::data.table(biparticion = paste0("B", k), cluster = cl$cluster, orfs_del_grupo = cl$N, portadores = cl$portadores, pct_del_grupo = cl$pct_del_grupo)
    res[[k]] <- data.table::data.table(biparticion = paste0("B", k), cepas_lado_menor = length(lado),
      grupo_dominante = if (length(comp)) names(which.max(comp)) else NA_character_, cepas_grupo_dominante = if (length(comp)) max(comp) else NA_integer_,
      sin_etiqueta = sum(is.na(grupo_de[lado])),
      portadores = length(port), respaldo = rec$respaldo[k], grupos_con_portadores = nrow(cl), grupos_total = nrow(tam_grupo),
      grupo_principal = cl$cluster[1L], portadores_grupo_principal = cl$portadores[1L], pct_portadores_en_grupo_principal = 100 * cl$portadores[1L] / length(port),
      grupos_para_50pct = which(cumsum(cl$portadores) >= 0.5 * length(port))[1L],
      cepas = paste(B$labels[lado], collapse = ";"))
  }
  det <- data.table::rbindlist(det); res <- data.table::rbindlist(res)
  write_tsv(det, file.path(cfg$salida, paste0("R2_biparticion_por_grupo_", B$especie, ".tsv")))
  write_tsv(res, file.path(cfg$salida, paste0("R2_biparticion_resumen_", B$especie, ".tsv")))
  orfs_con <- sum(Matrix::rowSums(B$S[B$tab$tree_id != "REF_TOTAL", rec$idx, drop = FALSE]) > 0)
  logmsg("R2 ", B$especie, ": ", length(rec$idx), " bipartitions, ", sum(rec$Nb), " occurrences in ", orfs_con, " ORFs")
  list(det = det, res = res, orfs_con = orfs_con, ocurrencias = sum(rec$Nb))
}

# -----------------------------------------------------------------------------
# R3. FOREST SUPPORT WITHOUT PHYSICALLY LINKED ORFs
# (a) every branch: support computed with the ORFs of the other chromosomes only;
# (b) recurrent reference-absent bipartitions: frequency leaving out one chromosome
#     at a time, frequency within each chromosome, support of each carrier after
#     excluding the ORFs within +-W neighbouring ORFs, and number of separate runs.
# -----------------------------------------------------------------------------
etapa_R3 <- function(B, cfg = CONFIG) {
  pos <- posiciones(B, cfg)
  genes <- merge(B$tab[tree_id != "REF_TOTAL"], pos, by = "orf", sort = FALSE)
  chrs <- sort(unique(genes$chr)); N <- nrow(genes)
  S <- B$S[genes$tree_id, , drop = FALSE]
  Z <- Matrix::sparseMatrix(i = seq_len(N), j = match(genes$chr, chrs), x = 1, dims = c(N, length(chrs)))
  nbc <- as.matrix(Matrix::crossprod(S, Z)); Nb <- rowSums(nbc); Nc <- as.numeric(Matrix::colSums(Z))
  # (a) mean support of the branches of each tree: all other ORFs / ORFs of the other chromosomes
  s <- Matrix::rowSums(S); med_todos <- med_otros <- rep(NA_real_, N)
  for (c in seq_along(chrs)) {
    r <- which(genes$chr == chrs[c]); if (!length(r)) next
    med_todos[r] <- as.numeric(S[r, , drop = FALSE] %*% (100 * (Nb - 1) / (N - 1))) / s[r]
    med_otros[r] <- as.numeric(S[r, , drop = FALSE] %*% (100 * (Nb - nbc[, c]) / (N - Nc[c]))) / s[r]
  }
  ok <- s > 0
  a <- data.table::data.table(especie = B$especie, orfs_ubicados = N, cromosomas = length(chrs),
    respaldo_medio_mediana_todos = median(med_todos[ok]), respaldo_medio_mediana_otros_chr = median(med_otros[ok]),
    rho_spearman = stats::cor(med_todos[ok], med_otros[ok], method = "spearman"),
    dif_abs_mediana = median(abs(med_todos[ok] - med_otros[ok])))
  # branches with support >= 5%: how many keep it with the other chromosomes only (pairs branch-tree)
  tr <- Matrix::summary(S); sup_t <- 100 * (Nb[tr$j] - 1) / (N - 1); cc <- match(genes$chr[tr$i], chrs)
  sup_o <- 100 * (Nb[tr$j] - nbc[cbind(tr$j, cc)]) / (N - Nc[cc])
  a[, `:=`(ramas_respaldo5 = sum(sup_t >= cfg$conflicto_min_respaldo), ramas_respaldo5_otros_chr = sum(sup_t >= cfg$conflicto_min_respaldo & sup_o >= cfg$conflicto_min_respaldo),
           rho_ramas = stats::cor(sup_t, sup_o, method = "spearman"))]
  write_tsv(a, file.path(cfg$salida, paste0("R3a_respaldo_otros_cromosomas_", B$especie, ".tsv")))
  # (b) recurrent reference-absent bipartitions
  rec <- biparticiones_recurrentes(B, cfg); filas <- list()
  data.table::setorder(genes, chr, inicio)
  S <- B$S[genes$tree_id, , drop = FALSE]
  for (k in seq_along(rec$idx)) {
    flag <- as.numeric(S[, rec$idx[k]]) > 0
    porc <- genes[, .(n = .N, port = sum(flag[.I])), by = chr]
    loo <- 100 * (sum(flag) - porc$port) / (N - porc$n)
    tramos <- sum(vapply(split(flag, genes$chr), function(v) sum(rle(v)$values), numeric(1)))
    fila <- data.table::data.table(biparticion = paste0("B", k), portadores = rec$Nb[k], portadores_ubicados = sum(flag),
      pct_bosque = 100 * sum(flag) / N, cromosomas_con_portadores = sum(porc$port > 0),
      pct_sin_un_cromosoma_min = min(loo), pct_sin_un_cromosoma_max = max(loo),
      pct_por_cromosoma_min = min(100 * porc$port / porc$n), pct_por_cromosoma_mediana = median(100 * porc$port / porc$n), pct_por_cromosoma_max = max(100 * porc$port / porc$n),
      tramos_separados = tramos)
    for (w in cfg$ventanas_orf) {
      v <- unlist(lapply(split(seq_len(N), genes$chr), function(ix) {
        f <- flag[ix]; n <- length(ix); cs <- c(0, cumsum(f)); lo <- pmax(1L, seq_len(n) - w); hi <- pmin(n, seq_len(n) + w)
        dentro <- cs[hi + 1L] - cs[lo]; tamv <- hi - lo + 1L
        (100 * (sum(flag) - dentro) / (N - tamv))[f]
      }))
      fila[[paste0("respaldo_sin_ventana", w, "_mediana")]] <- median(v); fila[[paste0("respaldo_sin_ventana", w, "_min")]] <- min(v)
    }
    filas[[k]] <- fila
  }
  b <- data.table::rbindlist(filas)
  write_tsv(b, file.path(cfg$salida, paste0("R3b_biparticiones_ligamiento_", B$especie, ".tsv")))
  list(a = a, b = b)
}

# -----------------------------------------------------------------------------
# R4. ALIGNMENT-BASED FOREST WITH COLLAPSED ZERO-LENGTH BRANCHES (Figure 5A)
# Stage F of publicar_bosque.R compares the VCF-based tree of each ORF (internal
# branches <= 1e-10 collapsed) with the alignment-based tree as it was built (fully
# bifurcating). Here the same tolerance is applied to the alignment-based trees.
# -----------------------------------------------------------------------------
splits_con_largo <- function(tree, labels) {
  n <- length(labels); t <- ape::reorder.phylo(ape::unroot(tree), "postorder")
  idx <- match(t$tip.label, labels); desc <- vector("list", n + t$Nnode)
  for (i in seq_len(n)) desc[[i]] <- idx[i]
  for (e in seq_len(nrow(t$edge))) { p <- t$edge[e, 1L]; h <- t$edge[e, 2L]; desc[[p]] <- c(desc[[p]], desc[[h]]) }
  int <- which(t$edge[, 2L] > n); nodes <- t$edge[int, 2L]; size <- lengths(desc[nodes]); keep <- size >= 2L & size <= n - 2L
  nodes <- nodes[keep]; largo <- if (is.null(t$edge.length)) rep(NA_real_, length(nodes)) else t$edge.length[int][keep]
  key <- vapply(nodes, function(nd) { s <- sort(desc[[nd]]); if (length(s) > n / 2 || (length(s) == n / 2 && 1L %in% s)) s <- setdiff(seq_len(n), s); paste(s, collapse = ",") }, character(1))
  dup <- duplicated(key); list(key = key[!dup], largo = largo[!dup])
}
etapa_R4 <- function(B, dir_old, cfg = CONFIG, tol = 1e-10) {
  viejos <- sub("\\.nwk$", "", list.files(dir_old, pattern = "\\.nwk$"))
  genes <- B$tab[tree_id != "REF_TOTAL" & orf %in% viejos]
  logmsg("R4: ", length(viejos), " alignment-based trees, ", nrow(genes), " ORFs shared with the VCF-based forest")
  ref <- B$sp[["REF_TOTAL"]]$key
  uno <- function(i) {
    o <- genes$orf[i]; told <- tryCatch(ape::read.tree(file.path(dir_old, paste0(o, ".nwk"))), error = function(e) NULL)
    if (is.null(told) || !setequal(told$tip.label, B$labels)) return(data.table::data.table(orf = o, motivo = "different strains or unreadable file"))
    so <- splits_con_largo(told, B$labels); sn <- B$sp[[genes$tree_id[i]]]$key
    rf <- function(a, b) if (length(a) + length(b)) (length(a) + length(b) - 2 * sum(a %in% b)) / (length(a) + length(b)) else NA_real_
    sc <- so$key[is.na(so$largo) | so$largo > tol]
    data.table::data.table(orf = o, motivo = "", n_snps = genes$n_snps[i], ramas_vcf = length(sn), ramas_alineamiento = length(so$key), ramas_alineamiento_colapsado = length(sc),
      ramas_largo_cero = sum(!is.na(so$largo) & so$largo <= tol), ramas_largo_negativo = sum(!is.na(so$largo) & so$largo < 0),
      rf_sin_colapsar = rf(so$key, sn), rf_colapsado = rf(sc, sn),
      pct_vcf_en_alineamiento = if (length(sn)) 100 * sum(sn %in% so$key) / length(sn) else NA_real_,
      pct_vcf_en_alineamiento_colapsado = if (length(sn)) 100 * sum(sn %in% sc) / length(sn) else NA_real_,
      compartidas_sin_colapsar = sum(so$key %in% sn), compartidas_colapsado = sum(sc %in% sn),
      rf_alineamiento_vs_referencia = rf(so$key, ref), rf_alineamiento_colapsado_vs_referencia = rf(sc, ref), rf_vcf_vs_referencia = genes$rf_ref[i])
  }
  tabla <- data.table::rbindlist(parallel::mclapply(seq_len(nrow(genes)), uno, mc.cores = 2L), fill = TRUE)
  write_tsv(tabla, file.path(cfg$salida, "R4_alineamiento_colapsado_por_orf.tsv"))
  ok <- tabla[motivo == ""]
  q <- function(x) sprintf("%.3f (%.3f-%.3f)", median(x, na.rm = TRUE), quantile(x, .25, na.rm = TRUE), quantile(x, .75, na.rm = TRUE))
  estr <- function(d, nombre) data.table::data.table(estrato = nombre, orfs = nrow(d), rf_sin_colapsar = q(d$rf_sin_colapsar), rf_colapsado = q(d$rf_colapsado),
    pct_vcf_en_alineamiento = median(d$pct_vcf_en_alineamiento, na.rm = TRUE), pct_vcf_en_alineamiento_colapsado = median(d$pct_vcf_en_alineamiento_colapsado, na.rm = TRUE),
    resolucion_alineamiento_colapsado = median(d$ramas_alineamiento_colapsado / (length(B$labels) - 3)), resolucion_vcf = median(d$ramas_vcf / (length(B$labels) - 3)),
    rho_rf_snps_sin_colapsar = suppressWarnings(stats::cor(d$rf_sin_colapsar, d$n_snps, method = "spearman", use = "complete.obs")),
    rho_rf_snps_colapsado = suppressWarnings(stats::cor(d$rf_colapsado, d$n_snps, method = "spearman", use = "complete.obs")),
    rho_rf_ref_sin_colapsar = suppressWarnings(stats::cor(d$rf_alineamiento_vs_referencia, d$rf_vcf_vs_referencia, method = "spearman", use = "complete.obs")),
    rho_rf_ref_colapsado = suppressWarnings(stats::cor(d$rf_alineamiento_colapsado_vs_referencia, d$rf_vcf_vs_referencia, method = "spearman", use = "complete.obs")))
  similar <- ok[abs(ramas_alineamiento_colapsado - ramas_vcf) <= 0.10 * pmax(ramas_alineamiento_colapsado, ramas_vcf)]
  resumen <- rbind(estr(ok, "all"), estr(ok[n_snps < 50], "snps<50"), estr(ok[n_snps >= 50 & n_snps < 200], "snps 50-199"),
                   estr(ok[n_snps >= 200 & n_snps < 500], "snps 200-499"), estr(ok[n_snps >= 500], "snps>=500"),
                   estr(similar, "similar number of resolved branches (within 10%)"))
  write_tsv(resumen, file.path(cfg$salida, "R4_alineamiento_colapsado_resumen.tsv"))
  list(tabla = tabla, resumen = resumen)
}

# -----------------------------------------------------------------------------
# R5. EFFECT OF THE NUMBER OF ISOLATES ON THE RF TO THE REFERENCE
# The ORF trees and the reference tree are restricted to random subsets of m isolates
# (induced bipartitions; no tree is rebuilt) and the normalised RF is recomputed.
# -----------------------------------------------------------------------------
etapa_R5 <- function(B, m = CONFIG$submuestra_cepas, repeticiones = CONFIG$submuestra_repeticiones, cfg = CONFIG) {
  set.seed(cfg$semilla); n <- length(B$labels)
  tr <- Matrix::summary(B$S)                                   # tree i, bipartition j
  Tm <- Matrix::sparseMatrix(i = rep(seq_along(B$lados), lengths(B$lados)), j = unlist(B$lados), x = 1, dims = c(length(B$lados), n))
  iref <- match("REF_TOTAL", B$tab$tree_id); filas <- list()
  for (r in seq_len(repeticiones)) {
    sub <- sort(sample.int(n, m)); w1 <- runif(n); w2 <- runif(n); w1[-sub] <- 0; w2[-sub] <- 0
    k <- as.numeric(Matrix::rowSums(Tm[, sub, drop = FALSE])); a <- as.numeric(Tm %*% w1); b <- as.numeric(Tm %*% w2)
    primero <- as.numeric(Tm[, sub[1L]]) > 0
    voltear <- k > m / 2 | (k == m / 2 & primero)
    a[voltear] <- sum(w1) - a[voltear]; b[voltear] <- sum(w2) - b[voltear]; k[voltear] <- m - k[voltear]
    valida <- k >= 2 & k <= m - 2
    clave <- paste(k, signif(a, 12), signif(b, 12))
    d <- data.table::data.table(arbol = tr$i, clave = clave[tr$j])[valida[tr$j]]
    d <- unique(d); enref <- d[arbol == iref, clave]
    por <- d[, .(s = .N, c = sum(clave %in% enref)), by = arbol]
    por <- merge(data.table::data.table(arbol = seq_len(nrow(B$tab))), por, by = "arbol", all.x = TRUE); por[is.na(s), `:=`(s = 0L, c = 0L)]
    sr <- por[arbol == iref, s]; g <- por[arbol != iref]
    rfv <- (g$s + sr - 2 * g$c) / (g$s + sr)
    filas[[r]] <- data.table::data.table(especie = B$especie, repeticion = r, cepas = m, ramas_referencia = sr, rf_mediana = median(rfv),
      resolucion_mediana = median(g$s / (m - 3)), pct_propias_en_ref_mediana = median(ifelse(g$s > 0, 100 * g$c / g$s, NA), na.rm = TRUE), arboles_sin_ramas = sum(g$s == 0))
  }
  t <- data.table::rbindlist(filas); write_tsv(t, file.path(cfg$salida, paste0("R5_submuestra_", B$especie, "_", m, ".tsv"))); t
}

# RF of every ORF tree to the reference restricted to a subset of isolates (induced
# bipartitions): used by R5 for subsets defined by the population labels.
rf_subconjunto <- function(B, sub, Tm = NULL, tr = NULL) {
  n <- length(B$labels); m <- length(sub)
  if (is.null(tr)) tr <- Matrix::summary(B$S)
  if (is.null(Tm)) Tm <- Matrix::sparseMatrix(i = rep(seq_along(B$lados), lengths(B$lados)), j = unlist(B$lados), x = 1, dims = c(length(B$lados), n))
  w1 <- runif(n); w2 <- runif(n); w1[-sub] <- 0; w2[-sub] <- 0
  k <- as.numeric(Matrix::rowSums(Tm[, sub, drop = FALSE])); a <- as.numeric(Tm %*% w1); b <- as.numeric(Tm %*% w2)
  voltear <- k > m / 2 | (k == m / 2 & as.numeric(Tm[, sub[1L]]) > 0)
  a[voltear] <- sum(w1) - a[voltear]; b[voltear] <- sum(w2) - b[voltear]; k[voltear] <- m - k[voltear]
  valida <- k >= 2 & k <= m - 2; clave <- paste(k, signif(a, 12), signif(b, 12))
  iref <- match("REF_TOTAL", B$tab$tree_id)
  d <- unique(data.table::data.table(arbol = tr$i, clave = clave[tr$j])[valida[tr$j]]); enref <- d[arbol == iref, clave]
  por <- d[, .(s = .N, c = sum(clave %in% enref)), by = arbol]
  por <- merge(data.table::data.table(arbol = seq_len(nrow(B$tab))), por, by = "arbol", all.x = TRUE); por[is.na(s), `:=`(s = 0L, c = 0L)]
  sr <- por[arbol == iref, s]; g <- por[arbol != iref]
  data.table::data.table(cepas = m, ramas_referencia = sr, rf_mediana = median((g$s + sr - 2 * g$c) / (g$s + sr)), resolucion_mediana = median(g$s / (m - 3)),
    pct_propias_en_ref_mediana = median(ifelse(g$s > 0, 100 * g$c / g$s, NA), na.rm = TRUE))
}
# R5b: subsets without the mosaic isolates and without the Wine/European isolates, each one
# against random subsets of the same size.
etapa_R5b <- function(B, f_cepas, repeticiones = CONFIG$submuestra_repeticiones, cfg = CONFIG) {
  set.seed(cfg$semilla); n <- length(B$labels)
  cep <- data.table::fread(f_cepas, colClasses = "character", encoding = "UTF-8")
  pob <- cep[[2L]][match(B$labels, safe_names(trimws(cep[[1L]])))]
  tr <- Matrix::summary(B$S); Tm <- Matrix::sparseMatrix(i = rep(seq_along(B$lados), lengths(B$lados)), j = unlist(B$lados), x = 1, dims = c(length(B$lados), n))
  conj <- list(sin_mosaicos = which(is.na(pob) | !grepl("mosaic", pob, ignore.case = TRUE)), sin_wine_european = which(is.na(pob) | !grepl("^Wine/European", pob)))
  filas <- list()
  for (nm in names(conj)) {
    filas[[length(filas) + 1L]] <- cbind(data.table::data.table(conjunto = nm, tipo = "subset"), rf_subconjunto(B, conj[[nm]], Tm, tr))
    for (r in seq_len(repeticiones)) filas[[length(filas) + 1L]] <- cbind(data.table::data.table(conjunto = nm, tipo = "random subset of the same size"), rf_subconjunto(B, sort(sample.int(n, length(conj[[nm]]))), Tm, tr))
  }
  t <- data.table::rbindlist(filas); write_tsv(t, file.path(cfg$salida, paste0("R5b_subconjuntos_", B$especie, ".tsv")))
  print(table(pob, useNA = "ifany")[order(-table(pob, useNA = "ifany"))][1:12])
  t[, .(cepas = cepas[1L], rf_mediana = mean(rf_mediana), rf_min = min(rf_mediana), rf_max = max(rf_mediana), resolucion = mean(resolucion_mediana), n = .N), by = .(conjunto, tipo)]
}

# -----------------------------------------------------------------------------
# R6. BRANCHES FOUND IN A SINGLE ORF TREE (placement of a few isolates)
# Share of the branches of the ORF trees that no other ORF tree contains, size of
# their smaller side, and RF to the reference after removing them.
# -----------------------------------------------------------------------------
etapa_R6 <- function(B, cfg = CONFIG) {
  g <- which(B$tab$tree_id != "REF_TOTAL"); iref <- match("REF_TOTAL", B$tab$tree_id)
  S <- B$S[g, , drop = FALSE]; Nb <- Matrix::colSums(S); tam <- lengths(B$lados); enref <- B$S[iref, ] > 0
  tr <- Matrix::summary(S); unico <- Nb[tr$j] == 1
  s <- Matrix::rowSums(S); s1 <- as.numeric(S %*% as.numeric(Nb > 1)); c0 <- as.numeric(S %*% as.numeric(enref)); sr <- sum(enref)
  rf0 <- (s + sr - 2 * c0) / (s + sr); rf1 <- (s1 + sr - 2 * c0) / (s1 + sr)     # a branch of a single ORF tree is never in the reference count c0 unless the reference has it
  t <- data.table::data.table(especie = B$especie, ramas_total = length(unico), ramas_unicas = sum(unico), pct_ramas_unicas = 100 * mean(unico),
    pct_unicas_por_arbol_mediana = median(100 * (s - s1) / s), lado_menor_unicas_mediana = median(tam[tr$j][unico]),
    pct_unicas_lado_2a3 = 100 * mean(tam[tr$j][unico] <= 3), pct_unicas_lado_hasta5 = 100 * mean(tam[tr$j][unico] <= 5),
    rf_ref_mediana = median(rf0), rf_ref_mediana_sin_unicas = median(rf1, na.rm = TRUE),
    pct_propias_en_ref_mediana = median(100 * c0 / s), pct_propias_en_ref_sin_unicas_mediana = median(100 * c0 / s1, na.rm = TRUE))
  write_tsv(t, file.path(cfg$salida, paste0("R6_ramas_unicas_", B$especie, ".tsv"))); t
}

# -----------------------------------------------------------------------------
# R1b. WHAT CHANGES IN THE FILTERED PARTITIONS
# For the stricter filters: pairs of ORFs of the same filtered group that were in the
# same original group (and the reverse), and chromosomal adjacency of the filtered
# groups (consecutive retained ORFs in the same group against permuted labels), as in
# the first permutation test of the groups.
# -----------------------------------------------------------------------------
etapa_R1b <- function(B, rf, combos, cfg = CONFIG, permutaciones = 1000L) {
  set.seed(cfg$semilla); genes <- B$tab[tree_id != "REF_TOTAL"]; pos <- posiciones(B, cfg)
  completo <- genes$cluster; names(completo) <- genes$tree_id
  comb2 <- function(x) x * (x - 1) / 2
  adyacencia <- function(m) {      # m: tree_id, cluster; consecutive retained ORFs within each chromosome
    d <- merge(merge(m, genes[, .(tree_id, orf)], by = "tree_id"), pos, by = "orf")[order(chr, inicio)]
    misma <- function(cl) { i <- which(d$chr[-1L] == d$chr[-nrow(d)]); mean(cl[i] == cl[i + 1L]) }
    obs <- misma(d$cluster); nulo <- vapply(seq_len(permutaciones), function(b) misma(sample(d$cluster)), numeric(1))
    c(obs = 100 * obs, nulo = 100 * mean(nulo), p = (1 + sum(nulo >= obs)) / (permutaciones + 1))
  }
  filas <- list()
  for (q in seq_len(nrow(combos))) {
    fl <- combos$filtro[q]; u <- combos$umbral[q]
    ids <- if (fl == "resolution") genes[resolution >= u, tree_id] else genes[n_snps >= u, tree_id]
    m <- if (u == 0) data.table::data.table(tree_id = ids, cluster = completo[ids]) else mstknn_subconjunto(rf, ids[genes$n_splits[match(ids, genes$tree_id)] > 0L])
    tab <- table(m$cluster, completo[m$tree_id]); sij <- sum(comb2(tab))
    ad <- adyacencia(m)
    filas[[q]] <- data.table::data.table(especie = B$especie, filtro = fl, umbral = u, orfs = nrow(m), grupos = data.table::uniqueN(m$cluster),
      ari_vs_completo = rand_ajustado(m$cluster, completo[m$tree_id]),
      pct_pares_filtrado_en_original = 100 * sij / sum(comb2(rowSums(tab))), pct_pares_original_en_filtrado = 100 * sij / sum(comb2(colSums(tab))),
      consecutivos_mismo_grupo = ad[["obs"]], consecutivos_permutado = ad[["nulo"]], veces = ad[["obs"]] / ad[["nulo"]], p = ad[["p"]])
    data.table::fwrite(m, file.path(cfg$salida, sprintf("R1b_miembros_%s_%s_%s.tsv", B$especie, fl, u)), sep = "\t")
    logmsg("  R1b ", B$especie, " ", fl, " >= ", u, ": ARI ", sprintf("%.2f", filas[[q]]$ari_vs_completo), " | consecutive ", sprintf("%.1f%% vs %.1f%%", ad[["obs"]], ad[["nulo"]]))
  }
  t <- data.table::rbindlist(filas); write_tsv(t, file.path(cfg$salida, paste0("R1b_particiones_filtradas_", B$especie, ".tsv"))); t
}

# -----------------------------------------------------------------------------
# RUN
# -----------------------------------------------------------------------------
revision <- function(cfg = CONFIG) {
  dir.create(cfg$salida, showWarnings = FALSE, recursive = TRUE)
  for (esp in c("cerevisiae", "eubayanus")) {
    B <- cargar_bosque(esp, cfg); rf <- rf_bosque(B)
    ctl <- control_reconstruccion(B, rf); write_tsv(ctl, file.path(cfg$salida, paste0("R0_control_", esp, ".tsv")))
    if (ctl$n_splits_iguales != ctl$arboles) stop("R0: the rebuilt bipartitions do not match the stored counts in ", esp)
    etapa_R2(B, cfg, cfg$cepas[[esp]]); etapa_R3(B, cfg); etapa_R6(B, cfg)
    if (esp == "cerevisiae") {
      if (dir.exists(cfg$bosque_anterior)) etapa_R4(B, cfg$bosque_anterior, cfg) else logmsg("R4: folder not found (", cfg$bosque_anterior, "), skipped")
      etapa_R5(B, cfg = cfg); etapa_R5b(B, cfg$cepas[[esp]], cfg = cfg)
      etapa_R1b(B, rf, data.table::as.data.table(cfg$r1b), cfg)
    }
    etapa_R1(B, rf, cfg)
    rm(B, rf); invisible(gc())
  }
  logmsg("Done. Tables in ", cfg$salida)
}
if (Sys.getenv("REVISION_LIBRARY_ONLY") != "1") revision(CONFIG)
