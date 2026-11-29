# =============================================================================
# R/11_reserved_other_models.R
#
# STEP 11 - Random Forest and KNN with the consensus features, evaluated in the
# reserved 30 per cent subset.
#
# Input : results/tables/consensus_<scenario>.csv     (step 8)
#         results/tables/knn_k_by_scenario.csv        (step 7)
#         data/processed/model_matrix.parquet         (step 6)
# Output: results/tables/reserved_validation_models.csv
#
# Usage
#   Rscript R/11_reserved_other_models.R                    all scenarios
#   Rscript R/11_reserved_other_models.R D1_ACV_GENERAL     one scenario
#
# Step 10 evaluates the final Lasso, which is the model the manuscript
# interprets. This step asks a different question: do the consensus features
# keep their capacity to separate the categories when another classifier uses
# them? The other two models of the selection, Random Forest and KNN, are
# fitted with the consensus features of each scenario and applied to the whole
# reserved subset.
#
# Fitting sample
#   Both models are fitted on a balanced sample of the development subset:
#   reserved_models$n_per_class cases and the same number of controls, or every
#   case and as many controls when the scenario has fewer cases. The models, their
#   settings and the k of KNN are the ones of step 7 (R/lib_learners.R).
#
# Evaluation
#   The reserved subset has fewer distinct combinations of feature values than
#   records, so the records are grouped by combination inside DuckDB, each
#   combination is predicted once and the counts of cases and controls it
#   carries are used as weights. The result is the same as predicting record by
#   record. The combinations stay in a temporary DuckDB table and are read in
#   blocks of reserved_models$predict_chunk, so the step needs little memory.
#   A record is classified as a case when the predicted probability is above
#   0.5, as in step 10, and the AUC is the Mann-Whitney statistic with ties.
#
# Records with a missing value in a consensus feature (only SEXO_BINARIO can be
# missing) are left out of the fitting sample and of the evaluation.
# =============================================================================

source("R/utils.R")
source("R/lib_learners.R")
source("R/lib_resampling.R")

cfg <- load_config()
require_pkgs(c("ranger", "caret"), attach = FALSE)

log_start(cfg, "11_reserved_other_models")

con <- db_connect(cfg)
# The connection is closed explicitly at the end of the script: run_all.R
# runs each step with sys.source(), where a top-level on.exit() would fire
# right after this line and close the connection before it is used.

matrix_path <- cfg_path(cfg, "processed", "model_matrix.parquet")
k_path <- cfg_path(cfg, "tables", "knn_k_by_scenario.csv")
for (p in c(matrix_path, k_path)) {
  if (!file.exists(p)) fail("Missing input: ", p, "\nRun steps 6 and 7 first.")
}
db_exec(con, sprintf("CREATE OR REPLACE VIEW model_matrix AS SELECT * FROM read_parquet('%s')",
                     sql_path(matrix_path)))
k_table <- read_csv_utf8(k_path)

scen <- scenario_table(cfg)
args <- commandArgs(trailingOnly = TRUE)
# Flags meant for run_all.R (--from 5, --only 7, ...) reach this script too
# when it runs inside the runner; they are not scenario names.
args <- args[!grepl("^--", args) & !grepl("^[0-9]+$", args)]
if (length(args) > 0L) {
  keep <- scen$name %in% args
  if (!any(keep)) fail("Unknown scenario(s): ", paste(args, collapse = ", "))
  scen <- scen[keep, , drop = FALSE]
}

top_n <- as.integer(cfg$consensus$top_n_features)
n_per_class <- as.integer(cfg$reserved_models$n_per_class %||% 5000L)
fit_seed <- as.integer(cfg$reserved_models$seed %||% cfg$resampling$seed)
chunk <- as.integer(cfg$reserved_models$predict_chunk %||% 50000L)


# -----------------------------------------------------------------------------
# Helpers
# -----------------------------------------------------------------------------

#' Build the temporary table reserved_patterns: the distinct combinations of
#' feature values in the reserved subset, with the number of cases and controls
#' that share each one and a consecutive row number.
#'
#' @return number of combinations.
build_reserved_patterns <- function(con, outcome, features) {
  cols <- paste(sprintf("CAST(%s AS DOUBLE) AS %s", sql_id(features), sql_id(features)),
                collapse = ", ")
  complete <- paste(sprintf("%s IS NOT NULL", sql_id(features)), collapse = " AND ")
  db_exec(con, "DROP TABLE IF EXISTS reserved_patterns")
  db_exec(con, sprintf("
    CREATE TEMPORARY TABLE reserved_patterns AS
    SELECT ROW_NUMBER() OVER () AS PATTERN_ID, g.*
    FROM (
      SELECT %s,
             SUM(CASE WHEN CAST(%s AS INTEGER) = 1 THEN 1 ELSE 0 END) AS N_CASES,
             SUM(CASE WHEN CAST(%s AS INTEGER) = 0 THEN 1 ELSE 0 END) AS N_CONTROLS
      FROM model_matrix
      WHERE SPLIT = 'reserved' AND %s IS NOT NULL AND %s
      GROUP BY ALL
    ) AS g
  ", cols, sql_id(outcome), sql_id(outcome), sql_id(outcome), complete))
  as.numeric(db_scalar(con, "SELECT COUNT(*) FROM reserved_patterns"))
}


#' Sensitivity, specificity, balanced precision and AUC from predictions made
#' once per combination of feature values.
#'
#' @param prob predicted probability of being a case, one per combination.
#' @param n1,n0 cases and controls of the reserved subset in each combination.
pattern_metrics <- function(prob, n1, n0) {
  n1 <- as.numeric(n1)
  n0 <- as.numeric(n0)
  positive <- prob > 0.5
  tp <- sum(n1[positive]); fn <- sum(n1[!positive])
  fp <- sum(n0[positive]); tn <- sum(n0[!positive])

  # Mann-Whitney statistic: a case counts one for every control with a lower
  # probability and one half for every control with the same probability.
  ord <- order(prob)
  group <- cumsum(c(TRUE, diff(prob[ord]) != 0))
  g1 <- as.numeric(rowsum(n1[ord], group))
  g0 <- as.numeric(rowsum(n0[ord], group))
  controls_below <- cumsum(g0) - g0
  auc <- sum(g1 * (controls_below + g0 / 2)) / (sum(g1) * sum(g0))

  sens <- tp / (tp + fn)
  spec <- tn / (tn + fp)
  list(n_cases = tp + fn, n_controls = fp + tn, tp = tp, fn = fn, fp = fp, tn = tn,
       sensitivity = sens, specificity = spec,
       balanced_precision = sens / (sens + 1 - spec), auc = auc)
}


# -----------------------------------------------------------------------------
# Main loop
# -----------------------------------------------------------------------------

out <- list()

for (s in seq_len(nrow(scen))) {
  outcome <- scen$name[s]
  label <- scen$label[s]

  log_info(strrep("-", 78))
  log_info("Scenario ", s, "/", nrow(scen), ": ", outcome)

  cons_path <- cfg_path(cfg, "tables", paste0("consensus_", outcome, ".csv"))
  if (!file.exists(cons_path)) {
    log_warn("  no step 8 output for this scenario; skipped (", basename(cons_path), ")")
    next
  }
  cons <- read_csv_utf8(cons_path)
  features <- cons$feature[cons$rank <= top_n]

  k <- k_table$k[k_table$scenario == outcome]
  if (length(k) != 1L || is.na(k)) {
    fail("No k recorded for ", outcome, " in ", basename(k_path))
  }

  # --- balanced fitting sample from the development subset -------------------
  # Sorting the identifiers first makes the draw independent of the order in
  # which the database returns them.
  ids_df <- scenario_ids(con, outcome)
  case_ids <- sort(ids_df$RECORD_ID[ids_df$Y == 1L])
  control_ids <- sort(ids_df$RECORD_ID[ids_df$Y == 0L])
  n_take <- min(n_per_class, length(case_ids), length(control_ids))
  if (n_take < 2L) {
    log_warn("  not enough records in one of the classes; scenario skipped")
    next
  }
  set.seed(fit_seed)
  ids <- c(sample(case_ids, n_take), sample(control_ids, n_take))
  y <- factor(rep(c("case", "control"), c(n_take, n_take)), levels = c("control", "case"))

  rows <- fetch_rows(con, ids, features)
  X <- rows$X[match(ids, rows$ids), , drop = FALSE]
  complete <- stats::complete.cases(X)
  X <- X[complete, , drop = FALSE]
  y <- y[complete]
  log_info("  fitting sample: ", sum(y == "case"), " cases / ", sum(y == "control"),
           " controls, ", ncol(X), " consensus features")

  # --- the two models ---------------------------------------------------------
  learners <- list(learner_rf(cfg), learner_knn(cfg, as.integer(k)))
  models <- list()
  fit_secs <- list()
  for (l in learners) {
    t0 <- Sys.time()
    models[[l$name]] <- l$fit(X, y, fit_seed)
    fit_secs[[l$name]] <- as.numeric(difftime(Sys.time(), t0, units = "secs"))
    if (is.null(models[[l$name]])) log_warn("  ", l$name, ": the fit failed; model skipped")
  }
  learners <- learners[vapply(learners, function(l) !is.null(models[[l$name]]), logical(1))]

  # --- reserved subset, one row per combination of feature values ------------
  n_pat <- build_reserved_patterns(con, outcome, features)
  prob <- lapply(learners, function(l) rep(NA_real_, n_pat))
  names(prob) <- vapply(learners, function(l) l$name, character(1))
  pred_secs <- lapply(prob, function(x) 0)
  n1 <- numeric(n_pat)
  n0 <- numeric(n_pat)

  set.seed(fit_seed)
  for (a in seq(1, n_pat, by = chunk)) {
    b <- min(a + chunk - 1, n_pat)
    blk <- db_get(con, sprintf("
      SELECT * FROM reserved_patterns
      WHERE PATTERN_ID BETWEEN %.0f AND %.0f
      ORDER BY PATTERN_ID
    ", a, b))
    idx <- blk$PATTERN_ID
    n1[idx] <- as.numeric(blk$N_CASES)
    n0[idx] <- as.numeric(blk$N_CONTROLS)
    P <- as.matrix(blk[, features, drop = FALSE])
    storage.mode(P) <- "double"
    rm(blk)
    for (l in learners) {
      t0 <- Sys.time()
      prob[[l$name]][idx] <- l$predict(models[[l$name]], P)
      pred_secs[[l$name]] <- pred_secs[[l$name]] +
        as.numeric(difftime(Sys.time(), t0, units = "secs"))
    }
  }
  db_exec(con, "DROP TABLE IF EXISTS reserved_patterns")
  log_info("  reserved subset: ", format(sum(n1), big.mark = " "), " cases / ",
           format(sum(n0), big.mark = " "), " controls in ",
           format(n_pat, big.mark = " "), " combinations of feature values")

  for (l in learners) {
    if (anyNA(prob[[l$name]])) {
      fail(l$name, " returned missing predictions for ", outcome)
    }
    m <- pattern_metrics(prob[[l$name]], n1, n0)
    secs <- fit_secs[[l$name]] + pred_secs[[l$name]]

    out[[paste(outcome, l$name)]] <- data.frame(
      scenario = outcome, label = label, model = l$name,
      k = if (identical(l$name, "knn")) as.integer(k) else NA_integer_,
      n_features = ncol(X),
      n_fit_cases = sum(y == "case"), n_fit_controls = sum(y == "control"),
      n_cases = m$n_cases, n_controls = m$n_controls,
      tp = m$tp, fn = m$fn, fp = m$fp, tn = m$tn,
      sensitivity = round(m$sensitivity, 4), specificity = round(m$specificity, 4),
      balanced_precision = round(m$balanced_precision, 4),
      auc = round(m$auc, 4),
      seconds = round(secs, 1),
      stringsAsFactors = FALSE
    )
    log_info("  ", l$name, ": sensitivity ", round(m$sensitivity, 4),
             " | specificity ", round(m$specificity, 4),
             " | AUC ", round(m$auc, 4), " (", round(secs / 60, 1), " min)")
  }

  rm(rows, X, P, models, prob)
  invisible(gc(verbose = FALSE))
}

if (length(out) > 0L) {
  combined <- do.call(rbind, out)
  rownames(combined) <- NULL

  # A run restricted to some scenarios keeps the rows of the others.
  out_path <- cfg_path(cfg, "tables", "reserved_validation_models.csv")
  if (file.exists(out_path)) {
    prev <- read_csv_utf8(out_path)
    prev <- prev[!prev$scenario %in% unique(combined$scenario), ]
    if (nrow(prev) > 0L && identical(sort(names(prev)), sort(names(combined)))) {
      combined <- rbind(prev[, names(combined)], combined)
    }
  }
  order_scen <- match(combined$scenario, scenario_table(cfg)$name)
  combined <- combined[order(order_scen, match(combined$model, c("random_forest", "knn"))), ]
  rownames(combined) <- NULL
  write_csv_utf8(combined, out_path)
  log_info("Wrote reserved_validation_models.csv with ", nrow(combined), " rows across ",
           length(unique(combined$scenario)), " scenarios")
}

db_close(con)
save_run_metadata(cfg, "11_reserved_other_models", c("ranger", "caret"))
log_end()
