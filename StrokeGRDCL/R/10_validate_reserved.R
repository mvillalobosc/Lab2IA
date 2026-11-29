# =============================================================================
# R/10_validate_reserved.R
#
# STEP 10 - Evaluation of the final models in the reserved 30 per cent subset.
#
# Input : results/final_model/<scenario>_coefficients.csv  (step 8)
#         data/processed/model_matrix.parquet              (step 6)
# Output: results/tables/reserved_validation.csv
#
# The reserved subset takes no part in the screening (step 5), in the feature
# selection (step 7) or in the fit of the final class-weighted Lasso (step 8).
# Here each final model is applied to it as it is: the linear predictor is
# intercept + sum(beta_j * x_j) and a record is classified as a case when the
# predicted probability is above 0.5, that is, when the linear predictor is
# above zero.
#
# Reported for every scenario:
#   sensitivity (recall)   TP / (TP + FN)
#   specificity            TN / (TN + FP)
#   precision              TP / (TP + FP), at the prevalence of the subset
#   balanced_precision     sensitivity / (sensitivity + 1 - specificity), the
#                          precision the model would have with as many cases as
#                          controls, comparable with the balanced resamples
#   f1                     harmonic mean of precision and sensitivity
#   auc                    area under the ROC curve (Mann-Whitney statistic)
#
# Records with a missing value in a feature of the model (only SEXO_BINARIO can
# be missing) are left out, as in the final fit. n_reserved_cases keeps the
# number of cases of the scenario before that exclusion.
# =============================================================================

source("R/utils.R")
source("R/lib_final_model.R")

cfg <- load_config()
log_start(cfg, "10_validate_reserved")

con <- db_connect(cfg)
matrix_path <- cfg_path(cfg, "processed", "model_matrix.parquet")
if (!file.exists(matrix_path)) {
  fail("Missing step 6 output: ", matrix_path)
}
db_exec(con, sprintf("CREATE OR REPLACE VIEW model_matrix AS SELECT * FROM read_parquet('%s')",
                     sql_path(matrix_path)))

scen <- scenario_table(cfg)
out <- list()

for (i in seq_len(nrow(scen))) {
  outcome <- scen$name[i]
  coef_path <- cfg_path(cfg, "final_model", paste0(outcome, "_coefficients.csv"))
  if (!file.exists(coef_path)) {
    log_warn("  ", outcome, ": no final model; skipped")
    next
  }
  cf <- read_csv_utf8(coef_path)
  res <- evaluate_linear_reserved(con, outcome, cf)

  out[[outcome]] <- cbind(
    data.frame(scenario = outcome, label = scen$label[i], stringsAsFactors = FALSE),
    res
  )
  log_info("  ", outcome, ": ", format(res$n_cases, big.mark = " "), " cases / ",
           format(res$n_controls, big.mark = " "), " controls | sensitivity ", res$sensitivity,
           " | specificity ", res$specificity, " | AUC ", res$auc)
}

if (length(out) > 0L) {
  res_all <- do.call(rbind, out)
  rownames(res_all) <- NULL
  write_csv_utf8(res_all, cfg_path(cfg, "tables", "reserved_validation.csv"))
  log_info("Wrote reserved_validation.csv with ", nrow(res_all), " scenarios")
}

db_close(con)
save_run_metadata(cfg, "10_validate_reserved", character(0))
log_end()
