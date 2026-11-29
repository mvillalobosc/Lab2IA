# =============================================================================
# R/lib_final_model.R
#
# The consensus index, the final class-weighted Lasso and its evaluation in the
# reserved subset, behind functions shared by the steps that need them:
#
#   step 8   consensus and final model of the main analysis
#   step 10  evaluation of the final models in the reserved subset
#   step 12  consensus under the alternative limits of the sensitivity analysis
#   step 13  the same fit and the same evaluation for those alternative limits
#
# Keeping one definition means that the sensitivity analysis cannot drift away
# from the main analysis: both call exactly the same code.
# =============================================================================


# -----------------------------------------------------------------------------
# Consensus index
# -----------------------------------------------------------------------------

#' Consensus table for one scenario.
#'
#' The consensus index is the plain mean of the per-model selection frequencies.
#' A feature that a model never saw (because the near-zero-variance filter
#' removed it from every resample) contributes a frequency of zero, not a missing
#' value: it was available to the workflow and was not selected.
build_consensus <- function(freq, models_expected) {
  wide <- stats::reshape(
    freq[, c("feature", "model", "selection_frequency")],
    idvar = "feature", timevar = "model", direction = "wide"
  )
  names(wide) <- sub("^selection_frequency\\.", "freq_", names(wide))

  for (m in models_expected) {
    cl <- paste0("freq_", m)
    if (!cl %in% names(wide)) wide[[cl]] <- 0
    wide[[cl]][is.na(wide[[cl]])] <- 0
  }

  freq_cols <- paste0("freq_", models_expected)
  wide$consensus_index <- rowMeans(wide[, freq_cols, drop = FALSE])
  wide$n_models_selecting <- rowSums(wide[, freq_cols, drop = FALSE] > 0)

  # Ties are broken by name with the radix method, which compares byte by byte
  # and does not depend on the locale of the session.
  wide <- wide[order(-wide$consensus_index, wide$feature, method = "radix"), ]
  wide$rank <- seq_len(nrow(wide))
  rownames(wide) <- NULL
  wide
}


# -----------------------------------------------------------------------------
# Final class-weighted Lasso
# -----------------------------------------------------------------------------

#' Fetch the development subset restricted to a set of feature columns.
#'
#' Large scenarios are subsampled in a stratified way so the fit stays within
#' final_fit_max_rows. The subsample is deterministic: records are ranked by
#' HASH(RECORD_ID, seed) inside each class, exactly like the 70/30 partition.
#'
#' The records come back ordered by RECORD_ID. The order matters: cv.glmnet
#' assigns the cross-validation folds by row position, so without a fixed order
#' the same records could give a different penalty, and different coefficients,
#' from one run to the next.
fetch_development <- function(con, outcome, features, max_rows, seed) {
  n_avail <- as.numeric(db_scalar(con, sprintf("
    SELECT COUNT(*) FROM model_matrix
    WHERE SPLIT = 'development' AND %s IS NOT NULL
  ", sql_id(outcome))))

  cols <- paste(c("RECORD_ID", sprintf("CAST(%s AS INTEGER) AS Y", sql_id(outcome)),
                  sql_id(features)), collapse = ", ")

  if (n_avail <= max_rows) {
    return(db_get(con, sprintf("
      SELECT %s FROM model_matrix
      WHERE SPLIT = 'development' AND %s IS NOT NULL
      ORDER BY RECORD_ID
    ", cols, sql_id(outcome))))
  }

  # Keep every case and take a deterministic share of the controls, so that the
  # rare class is never thinned.
  db_get(con, sprintf("
    WITH pool AS (
      SELECT %s,
             HASH(CAST(RECORD_ID AS VARCHAR) || '_' || CAST(%d AS VARCHAR)) AS H
      FROM model_matrix
      WHERE SPLIT = 'development' AND %s IS NOT NULL
    ),
    ranked AS (
      SELECT *, ROW_NUMBER() OVER (PARTITION BY Y ORDER BY H, RECORD_ID) AS RN,
                COUNT(*)     OVER (PARTITION BY Y)                       AS N_CLASS
      FROM pool
    )
    SELECT * EXCLUDE (H, RN, N_CLASS)
    FROM ranked
    WHERE Y = 1 OR RN <= CAST(FLOOR(N_CLASS * %.10f) AS BIGINT)
    ORDER BY RECORD_ID
  ", cols, seed, sql_id(outcome), min(1, max_rows / n_avail)))
}


#' Final class-weighted Lasso restricted to a set of features.
#'
#' @param dev development records as returned by fetch_development(): RECORD_ID,
#'   Y and one column per feature.
#' @param top_features names of the features offered to the model.
#' @param cfg configuration list.
#' @return NULL when one of the classes has fewer than two records. Otherwise a
#'   list with the records used (dev), the design matrix (X), the 0/1 outcome
#'   (y_int), the class sizes (n_case, n_ctrl), the coefficients at the chosen
#'   penalty (cf, one-column matrix with the intercept) and the penalty itself
#'   (lambda_used, lambda_criterion).
fit_final_lasso <- function(dev, top_features, cfg) {
  lambda_criterion <- cfg$models$lasso$lambda_criterion %||% "lambda.1se"

  # Records with a missing value in a retained feature are left out of the final
  # fit. Only SEXO_BINARIO can be missing at this point (EDAD and
  # DURACION_HOSPITAL were imputed in step 6, the indicators are never missing),
  # and without this filter its standard deviation is NA and the whole column
  # would be discarded as if it were constant.
  complete <- stats::complete.cases(dev[, top_features, drop = FALSE])
  if (any(!complete)) {
    log_info("  ", sum(!complete), " record(s) with a missing value in a retained ",
             "feature left out of the final fit")
    dev <- dev[complete, , drop = FALSE]
  }
  y_int <- as.integer(dev$Y)
  X <- as.matrix(dev[, top_features, drop = FALSE])
  storage.mode(X) <- "double"

  # Columns that are constant in the development subset carry no information and
  # break the standardisation inside glmnet.
  sds <- apply(X, 2, stats::sd)
  keep <- is.finite(sds) & sds > 0
  if (any(!keep)) {
    log_warn("  dropping ", sum(!keep), " constant column(s) from the final fit: ",
             paste(colnames(X)[!keep], collapse = ", "))
    X <- X[, keep, drop = FALSE]
  }

  n_case <- sum(y_int == 1L)
  n_ctrl <- sum(y_int == 0L)
  log_info("  final fit on ", format(nrow(X), big.mark = " "), " records (",
           format(n_case, big.mark = " "), " cases / ",
           format(n_ctrl, big.mark = " "), " controls), ",
           ncol(X), " features")

  if (n_case < 2L || n_ctrl < 2L) {
    log_warn("  not enough records in one class; final fit skipped")
    return(NULL)
  }

  # Class weights: each class receives half of the total weight, so neither side
  # dominates the likelihood.
  w <- ifelse(y_int == 1L, nrow(X) / (2 * n_case), nrow(X) / (2 * n_ctrl))
  y_fac <- factor(ifelse(y_int == 1L, "case", "control"), levels = c("control", "case"))

  set.seed(as.integer(cfg$resampling$seed))
  fit <- glmnet::cv.glmnet(
    x = X, y = y_fac, family = "binomial", alpha = 1,
    weights = w,
    nfolds = as.integer(cfg$resampling$cv_folds),
    type.measure = "deviance"
  )

  cf <- as.matrix(stats::coef(fit, s = lambda_criterion))
  lambda_used <- if (identical(lambda_criterion, "lambda.min")) fit$lambda.min else fit$lambda.1se

  list(dev = dev, X = X, y_int = y_int, n_case = n_case, n_ctrl = n_ctrl,
       cf = cf, lambda_used = lambda_used, lambda_criterion = lambda_criterion)
}


# -----------------------------------------------------------------------------
# Evaluation of a linear model in the reserved subset
# -----------------------------------------------------------------------------

#' Apply the coefficients of a final model to the reserved subset.
#'
#' The linear predictor is intercept + sum(beta_j * x_j), computed inside DuckDB,
#' and a record is classified as a case when the predicted probability is above
#' 0.5, that is, when the linear predictor is above zero. Records with a missing
#' value in a feature of the model are left out, as in the fit.
#'
#' @param con DuckDB connection with the view model_matrix.
#' @param outcome scenario name (column of the model matrix).
#' @param cf data frame with the columns feature and coefficient, including the
#'   row "(Intercept)".
#' @return one-row data frame: n_features (non-zero coefficients),
#'   n_reserved_cases (cases of the scenario before leaving out incomplete
#'   records), n_cases, n_controls, tp, fn, fp, tn, sensitivity, specificity,
#'   precision, balanced_precision, f1 and auc.
evaluate_linear_reserved <- function(con, outcome, cf) {
  intercept <- cf$coefficient[cf$feature == "(Intercept)"]
  cf <- cf[cf$feature != "(Intercept)" & cf$coefficient != 0, ]

  lp <- paste(c(sprintf("%.15g", intercept),
                sprintf("(%.15g) * CAST(%s AS DOUBLE)", cf$coefficient, sql_id(cf$feature))),
              collapse = " + ")
  # A model with no feature left has nothing that can be missing.
  complete <- if (nrow(cf) > 0L) {
    paste(sprintf("%s IS NOT NULL", sql_id(cf$feature)), collapse = " AND ")
  } else {
    "TRUE"
  }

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

  data.frame(
    n_features = nrow(cf), n_reserved_cases = n_reserved_cases,
    n_cases = n1, n_controls = n0,
    tp = tp, fn = fn, fp = fp, tn = tn,
    sensitivity = round(sens, 4), specificity = round(spec, 4),
    precision = round(prec, 4),
    balanced_precision = round(sens / (sens + 1 - spec), 4),
    f1 = round(2 * prec * sens / (prec + sens), 4),
    auc = round(auc, 4), stringsAsFactors = FALSE
  )
}
