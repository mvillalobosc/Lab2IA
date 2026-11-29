# =============================================================================
# R/13_sensitivity_final_models.R
#
# STEP 13 - Final model and reserved-subset evaluation under the alternative
# limits of the sensitivity analysis.
#
# Input : results/sensitivity/consensus_<scenario>.csv        (step 12)
#         results/final_model/<scenario>_coefficients.csv     (step 8)
#         results/tables/shap_summary_<scenario>.csv          (step 8)
#         data/processed/model_matrix.parquet                 (step 6)
# Output: results/sensitivity/<scenario>_top<limit>_coefficients.csv
#         results/tables/sensitivity_reserved.csv
#
# Usage
#   Rscript R/13_sensitivity_final_models.R                    all scenarios
#   Rscript R/13_sensitivity_final_models.R D1_ACV_GENERAL     one scenario
#
# For every scenario and every alternative limit, the consensus set that step 12
# built is given to the same final model as in the main analysis: the
# class-weighted Lasso of step 8, fitted on the same records of the development
# subset, with the same criterion for the penalty and the same seed. Each model
# is then applied to the reserved subset with the evaluation of step 10. Both
# steps and this one call the same functions (R/lib_final_model.R), so a
# difference between limits can only come from the features offered to the
# model.
#
# The row of the main limit is evaluated again from the coefficients that step 8
# wrote, without refitting, so the three limits appear side by side in
# sensitivity_reserved.csv and the row of the main analysis can be compared with
# reserved_validation.csv.
#
# sensitivity_reserved.csv also reports, for every limit, how many of the
# features displayed in the SHAP figure of the main analysis belong to the
# consensus set of that limit (shap_top_retained out of n_shap_top).
#
# Memory. A fit on a million records needs several gigabytes inside
# cv.glmnet, so the DuckDB connection is closed before each fit and the fits run
# one after another.
# =============================================================================

source("R/utils.R")
source("R/lib_final_model.R")

cfg <- load_config()
require_pkgs("glmnet", attach = FALSE)

log_start(cfg, "13_sensitivity_final_models")

matrix_path <- cfg_path(cfg, "processed", "model_matrix.parquet")
if (!file.exists(matrix_path)) {
  fail("Missing step 6 output: ", matrix_path)
}

#' Open a connection with the model matrix exposed as a view.
connect_matrix <- function() {
  con <- db_connect(cfg)
  db_exec(con, sprintf("CREATE OR REPLACE VIEW model_matrix AS SELECT * FROM read_parquet('%s')",
                       sql_path(matrix_path)))
  con
}

main_n <- as.integer(cfg$consensus$top_n_features)
max_rows <- as.numeric(cfg$consensus$final_fit_max_rows)
top_plot <- as.integer(cfg$consensus$top_n_plot %||% 10L)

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

#' Path of the coefficients of one scenario under one limit.
coef_path <- function(outcome, limit) {
  if (limit == main_n) {
    cfg_path(cfg, "final_model", paste0(outcome, "_coefficients.csv"))
  } else {
    cfg_path(cfg, "sensitivity", paste0(outcome, "_top", limit, "_coefficients.csv"))
  }
}


# -----------------------------------------------------------------------------
# Fits under the alternative limits
# -----------------------------------------------------------------------------

limits_by_scenario <- list()
sets_by_scenario <- list()

for (s in seq_len(nrow(scen))) {
  outcome <- scen$name[s]

  log_info(strrep("-", 78))
  log_info("Scenario ", s, "/", nrow(scen), ": ", outcome)

  cons_path <- cfg_path(cfg, "sensitivity", paste0("consensus_", outcome, ".csv"))
  if (!file.exists(cons_path)) {
    log_warn("  no step 12 output for this scenario; skipped (", basename(cons_path), ")")
    next
  }
  cons <- read_csv_utf8(cons_path)
  limits <- sort(unique(cons$limit))
  limits_by_scenario[[outcome]] <- limits
  sets_by_scenario[[outcome]] <- lapply(stats::setNames(limits, limits), function(L) {
    cons$feature[cons$limit == L & cons$rank <= L]
  })

  for (L in setdiff(limits, main_n)) {
    features <- cons$feature[cons$limit == L & cons$rank <= L]
    log_info("  limit ", L, ": ", length(features), " consensus features")

    con <- connect_matrix()
    dev <- fetch_development(con, outcome, features, max_rows, as.integer(cfg$split$seed))
    db_close(con)

    fm <- fit_final_lasso(dev, features, cfg)
    rm(dev)
    if (is.null(fm)) next

    coefs <- data.frame(
      scenario = outcome,
      limit = L,
      feature = rownames(fm$cf),
      coefficient = as.numeric(fm$cf[, 1]),
      lambda = fm$lambda_used,
      lambda_criterion = fm$lambda_criterion,
      n_features_offered = ncol(fm$X),
      n_records_fit = nrow(fm$X),
      n_cases_fit = fm$n_case,
      stringsAsFactors = FALSE
    )
    write_csv_utf8(coefs, coef_path(outcome, L))
    log_info("  lambda (", fm$lambda_criterion, ") = ", signif(fm$lambda_used, 4),
             ", non-zero coefficients: ",
             sum(coefs$coefficient != 0 & coefs$feature != "(Intercept)"), "/", ncol(fm$X))

    rm(fm)
    invisible(gc(verbose = FALSE))
  }
}


# -----------------------------------------------------------------------------
# Evaluation in the reserved subset
# -----------------------------------------------------------------------------

out <- list()
con <- connect_matrix()

for (outcome in names(limits_by_scenario)) {
  label <- scen$label[scen$name == outcome]

  # Features displayed in the SHAP figure of the main analysis.
  shap_path <- cfg_path(cfg, "tables", paste0("shap_summary_", outcome, ".csv"))
  shap_top <- character(0)
  if (file.exists(shap_path)) {
    shap <- read_csv_utf8(shap_path)
    shap_top <- utils::head(shap$feature[order(shap$rank)], top_plot)
  }

  for (L in limits_by_scenario[[outcome]]) {
    path <- coef_path(outcome, L)
    if (!file.exists(path)) {
      log_warn("  ", outcome, ", limit ", L, ": no coefficients; skipped")
      next
    }
    cf <- read_csv_utf8(path)
    res <- evaluate_linear_reserved(con, outcome, cf)
    set_L <- sets_by_scenario[[outcome]][[as.character(L)]]
    out[[paste(outcome, L)]] <- cbind(
      data.frame(scenario = outcome, label = label, limit = L,
                 main_analysis = L == main_n,
                 n_consensus = length(set_L),
                 shap_top_retained = length(intersect(shap_top, set_L)),
                 n_shap_top = length(shap_top),
                 stringsAsFactors = FALSE),
      res
    )
    log_info("  ", outcome, ", limit ", L, ": sensitivity ", res$sensitivity,
             " | specificity ", res$specificity, " | AUC ", res$auc)
  }
}
db_close(con)

if (length(out) > 0L) {
  combined <- do.call(rbind, out)
  rownames(combined) <- NULL

  # A run restricted to some scenarios keeps the rows of the others.
  out_path <- cfg_path(cfg, "tables", "sensitivity_reserved.csv")
  if (file.exists(out_path)) {
    prev <- read_csv_utf8(out_path)
    prev <- prev[!prev$scenario %in% unique(combined$scenario), ]
    if (nrow(prev) > 0L && identical(sort(names(prev)), sort(names(combined)))) {
      combined <- rbind(prev[, names(combined)], combined)
    }
  }
  order_scen <- match(combined$scenario, scenario_table(cfg)$name)
  combined <- combined[order(order_scen, combined$limit), ]
  rownames(combined) <- NULL
  write_csv_utf8(combined, out_path)
  log_info("Wrote sensitivity_reserved.csv with ", nrow(combined), " rows across ",
           length(unique(combined$scenario)), " scenarios")
}

save_run_metadata(cfg, "13_sensitivity_final_models", "glmnet")
log_end()
