# =============================================================================
# R/lib_resampling.R
#
# Balanced resamples of the development subset, behind functions shared by the
# steps that need them:
#
#   step 7   multimodel feature selection on 500 balanced resamples
#   step 11  balanced fitting sample of the complementary models
#   step 12  replay of the same 500 resamples for the sensitivity analysis
#
# Keeping one definition means that step 12 draws exactly the resamples of
# step 7: the same query, the same seeds, the same order.
# =============================================================================


#' Record identifiers and labels of one scenario, restricted to the development
#' subset. Records whose outcome is NULL are excluded: for the
#' haemorrhagic-versus-ischaemic contrast they are the discharges that are
#' neither, and they are not comparable.
#'
#' The identifiers come back in the row order of the model matrix file, and
#' draw_replicates() samples by position. With the same file, the same seed
#' gives the same resamples (step 12 checks it against step 7). Step 6 does not
#' fix the row order of the file, so a matrix written again can give other
#' resamples with the same seed. The query is left without an ORDER BY because
#' adding one would change the resamples of the published run.
scenario_ids <- function(con, outcome) {
  db_get(con, sprintf("
    SELECT RECORD_ID, CAST(%s AS INTEGER) AS Y
    FROM model_matrix
    WHERE SPLIT = 'development' AND %s IS NOT NULL
  ", sql_id(outcome), sql_id(outcome)))
}


#' Draw the identifiers of all replicates up front.
#'
#' @return list of length n_reps, each element an integer vector of
#'   2 * n_per_class record identifiers.
draw_replicates <- function(case_ids, control_ids, n_reps, n_per_class, base_seed) {
  lapply(seq_len(n_reps), function(rep) {
    set.seed(base_seed + rep)
    c(sample(case_ids, min(n_per_class, length(case_ids))),
      sample(control_ids, min(n_per_class, length(control_ids))))
  })
}


#' Fetch a set of records from the model matrix in one query.
#'
#' @return list(X = numeric matrix of feature columns, ids = record identifiers)
fetch_rows <- function(con, ids, feature_cols) {
  # Dropping first is more portable than combining temporary and overwrite in a
  # single dbWriteTable call.
  db_exec(con, "DROP TABLE IF EXISTS sample_ids")
  DBI::dbWriteTable(
    con, "sample_ids",
    data.frame(RECORD_ID = as.integer(ids)),
    temporary = TRUE
  )
  cols <- paste(c("m.RECORD_ID", sprintf("m.%s", sql_id(feature_cols))), collapse = ", ")
  df <- db_get(con, sprintf("
    SELECT %s
    FROM model_matrix AS m
    JOIN sample_ids AS s ON s.RECORD_ID = m.RECORD_ID
  ", cols))

  ids_out <- as.integer(df$RECORD_ID)
  X <- as.matrix(df[, feature_cols, drop = FALSE])
  storage.mode(X) <- "double"
  rownames(X) <- as.character(ids_out)
  rm(df)
  invisible(gc(verbose = FALSE))
  list(X = X, ids = ids_out)
}


#' Prepare the design of one resample: drop unusable columns.
#'
#' Columns with any missing value are dropped, then near-zero-variance columns,
#' both inside the resample.
prepare_design <- function(X_rows, drop_nzv) {
  keep <- colSums(is.na(X_rows)) == 0
  X_rows <- X_rows[, keep, drop = FALSE]
  if (ncol(X_rows) < 2L) return(NULL)

  if (drop_nzv) {
    nzv <- caret::nearZeroVar(X_rows)
    if (length(nzv) > 0L) X_rows <- X_rows[, -nzv, drop = FALSE]
  }
  if (ncol(X_rows) < 2L) return(NULL)
  X_rows
}
