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
  intercept <- cf$coefficient[cf$feature == "(Intercept)"]
  cf <- cf[cf$feature != "(Intercept)" & cf$coefficient != 0, ]

  lp <- paste(c(sprintf("%.15g", intercept),
                sprintf("(%.15g) * CAST(%s AS DOUBLE)", cf$coefficient, sql_id(cf$feature))),
              collapse = " + ")
  complete <- paste(sprintf("%s IS NOT NULL", sql_id(cf$feature)), collapse = " AND ")

  res <- db_get(con, sprintf("
    WITH scored AS (
      SELECT CAST(%s AS INTEGER) AS Y, %s AS LP
      FROM model_matrix
      WHERE SPLIT = 'reserved' AND %s IS NOT NULL AND %s
    ),
    ranked AS (
      SELECT Y, LP, RANK() OVER (ORDER BY LP) AS R_MIN, COUNT(*) OVER (PARTITION BY LP) AS TIES
      FROM scored
    )
    SELECT
      SUM(CASE WHEN Y = 1 THEN 1 ELSE 0 END)              AS n_cases,
      SUM(CASE WHEN Y = 0 THEN 1 ELSE 0 END)              AS n_controls,
      SUM(CASE WHEN Y = 1 AND LP > 0 THEN 1 ELSE 0 END)   AS tp,
      SUM(CASE WHEN Y = 1 AND LP <= 0 THEN 1 ELSE 0 END)  AS fn,
      SUM(CASE WHEN Y = 0 AND LP > 0 THEN 1 ELSE 0 END)   AS fp,
      SUM(CASE WHEN Y = 0 AND LP <= 0 THEN 1 ELSE 0 END)  AS tn,
      SUM(CASE WHEN Y = 1 THEN R_MIN + (TIES - 1) / 2.0 ELSE 0 END) AS rank_sum_cases
    FROM ranked
  ", sql_id(outcome), lp, sql_id(outcome), complete))

  # Cases of the scenario in the whole reserved subset, before leaving out the
  # records with a missing value in a feature of the model.
  n_reserved_cases <- as.numeric(db_scalar(con, sprintf("
    SELECT SUM(CASE WHEN CAST(%s AS INTEGER) = 1 THEN 1 ELSE 0 END)
    FROM model_matrix WHERE SPLIT = 'reserved' AND %s IS NOT NULL
  ", sql_id(outcome), sql_id(outcome))))

  n1 <- as.numeric(res$n_cases); n0 <- as.numeric(res$n_controls)
  tp <- as.numeric(res$tp); fn <- as.numeric(res$fn)
  fp <- as.numeric(res$fp); tn <- as.numeric(res$tn)
  sens <- tp / (tp + fn)
  spec <- tn / (tn + fp)
  prec <- tp / (tp + fp)
  auc <- (as.numeric(res$rank_sum_cases) - n1 * (n1 + 1) / 2) / (n1 * n0)

  out[[outcome]] <- data.frame(
    scenario = outcome, label = scen$label[i],
    n_features = nrow(cf), n_reserved_cases = n_reserved_cases,
    n_cases = n1, n_controls = n0,
    tp = tp, fn = fn, fp = fp, tn = tn,
    sensitivity = round(sens, 4), specificity = round(spec, 4),
    precision = round(prec, 4),
    balanced_precision = round(sens / (sens + 1 - spec), 4),
    f1 = round(2 * prec * sens / (prec + sens), 4),
    auc = round(auc, 4), stringsAsFactors = FALSE
  )
  log_info("  ", outcome, ": ", format(n1, big.mark = " "), " cases / ",
           format(n0, big.mark = " "), " controls | sensitivity ", round(sens, 4),
           " | specificity ", round(spec, 4), " | AUC ", round(auc, 4))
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
