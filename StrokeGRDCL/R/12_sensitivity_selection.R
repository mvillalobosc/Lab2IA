# =============================================================================
# R/12_sensitivity_selection.R
#
# STEP 12 - Sensitivity of the consensus to the number of features retained.
#
# Input : data/processed/model_matrix.parquet            (step 6)
#         results/tables/model_matrix_columns.csv        (step 6)
#         results/selection/frequency_<scenario>.csv     (step 7)
#         results/tables/knn_k_by_scenario.csv           (step 7)
#         results/tables/consensus_<scenario>.csv        (step 8)
# Output: results/sensitivity/frequency_<scenario>.csv
#         results/sensitivity/consensus_<scenario>.csv
#         results/tables/sensitivity_consensus.csv
#
# Usage
#   Rscript R/12_sensitivity_selection.R                    all scenarios
#   Rscript R/12_sensitivity_selection.R D1_ACV_GENERAL     one scenario
#
# In the main analysis a feature counts as selected by Random Forest or by KNN
# in a resample when it is among the first consensus$top_n_features of the
# importance ranking of that model, and the consensus retains the same number of
# features. This step repeats the selection with the alternative limits listed
# in sensitivity$top_n_alternatives, so that the choice of the limit can be
# judged by its effect and not only by its justification.
#
# How it works
#   The importance ranking of a model in a resample does not depend on the
#   limit: the limit only decides how far down the ranking a feature still
#   counts as selected. So the resamples of step 7 are drawn again (same query,
#   same seeds), Random Forest and the univariate ROC filter of KNN are computed
#   again on each whole resample, with the same code and the same seeds as in
#   step 7, and each ranking is cut at every limit. The cross-validated metrics
#   of step 7 are not recomputed because they do not depend on the limit. The
#   Lasso is not refitted either: its rule (non-zero coefficient) has no limit,
#   and its selection frequencies are read from step 7.
#
# Built-in checks
#   Cutting the rankings at the limit of the main analysis must give back the
#   selection counts that step 7 wrote, feature by feature, and the consensus
#   built from them must be the consensus that step 8 wrote. The step stops if
#   either fails, so a replay that drifted from the main analysis is never
#   reported.
#
# Reported for every scenario and limit (sensitivity_consensus.csv)
#   n_retained          features retained in the consensus, the limit itself
#   shared_with_main    features in common with the consensus set of the main
#                       analysis
#   shared_same_size    the same count when the consensus keeps the size of the
#                       main analysis and only the limit of the two models moves
# =============================================================================

source("R/utils.R")
source("R/lib_learners.R")
source("R/lib_resampling.R")
source("R/lib_final_model.R")

cfg <- load_config()
require_pkgs("caret", attach = FALSE)

log_start(cfg, "12_sensitivity_selection")

main_n <- as.integer(cfg$consensus$top_n_features)
alternatives <- as.integer(unlist(cfg$sensitivity$top_n_alternatives))
alternatives <- sort(unique(alternatives[!is.na(alternatives) & alternatives > 0L &
                                           alternatives != main_n]))
if (length(alternatives) == 0L) {
  fail("No alternative limit to evaluate. Set sensitivity$top_n_alternatives in ",
       "the configuration, for example [20, 40].")
}
limits <- sort(unique(c(alternatives, main_n)))

# The limit only exists for the rank rule, and the analysis assumes that both
# models and the consensus share it, as in the published configuration.
for (m in c("random_forest", "knn")) {
  rule <- cfg$models[[m]]$selection_rule %||% "top_k"
  if (!identical(rule, "top_k")) {
    fail("The sensitivity analysis applies to the rank rule; models$", m,
         "$selection_rule is '", rule, "'.")
  }
  if (resolve_top_k(cfg, cfg$models[[m]]) != main_n) {
    fail("models$", m, "$top_k differs from consensus$top_n_features; the ",
         "sensitivity analysis assumes a single limit.")
  }
}
log_info("Limit of the main analysis: ", main_n, " | alternatives: ",
         paste(alternatives, collapse = ", "))

con <- db_connect(cfg)
# The connection is closed explicitly at the end of the script: run_all.R
# runs each step with sys.source(), where a top-level on.exit() would fire
# right after this line and close the connection before it is used.

matrix_path <- cfg_path(cfg, "processed", "model_matrix.parquet")
inventory_path <- cfg_path(cfg, "tables", "model_matrix_columns.csv")
k_path <- cfg_path(cfg, "tables", "knn_k_by_scenario.csv")
for (p in c(matrix_path, inventory_path, k_path)) {
  if (!file.exists(p)) fail("Missing input: ", p, "\nRun steps 6 and 7 first.")
}

db_exec(con, sprintf("CREATE OR REPLACE VIEW model_matrix AS SELECT * FROM read_parquet('%s')",
                     sql_path(matrix_path)))

inventory <- read_csv_utf8(inventory_path)
feature_cols <- inventory$column[inventory$type %in%
                                   c("derived", "code_indicator", "comuna_dummy")]
k_table <- read_csv_utf8(k_path)

# Optional scenario filter from the command line.
args <- commandArgs(trailingOnly = TRUE)
# Flags meant for run_all.R (--from 5, --only 7, ...) reach this script too
# when it runs inside the runner; they are not scenario names.
args <- args[!grepl("^--", args) & !grepl("^[0-9]+$", args)]
scen <- scenario_table(cfg)
if (length(args) > 0L) {
  keep <- scen$name %in% args
  if (!any(keep)) {
    fail("Unknown scenario(s): ", paste(args, collapse = ", "),
         "\nAvailable: ", paste(scen$name, collapse = ", "))
  }
  scen <- scen[keep, , drop = FALSE]
}
log_info("Scenarios to run: ", nrow(scen))

n_reps <- as.integer(cfg$resampling$n_replicates)
n_per_class <- as.integer(cfg$resampling$n_per_class)
base_seed <- as.integer(cfg$resampling$seed)
drop_nzv <- isTRUE(cfg$resampling$drop_near_zero_variance)
replay_batch <- as.integer(cfg$sensitivity$replay_batch %||% 50L)
replayed <- c("random_forest", "knn")

ensure_dir(cfg$paths$sensitivity)
summary_all <- list()

for (s in seq_len(nrow(scen))) {
  outcome <- scen$name[s]
  label <- scen$label[s]

  log_info(strrep("-", 78))
  log_info("Scenario ", s, "/", nrow(scen), ": ", outcome, "  (", label, ")")

  freq7_path <- cfg_path(cfg, "selection", paste0("frequency_", outcome, ".csv"))
  cons8_path <- cfg_path(cfg, "tables", paste0("consensus_", outcome, ".csv"))
  if (!file.exists(freq7_path) || !file.exists(cons8_path)) {
    log_warn("  no step 7 or step 8 output for this scenario; skipped")
    next
  }
  freq7 <- read_csv_utf8(freq7_path)
  cons8 <- read_csv_utf8(cons8_path)
  models_present <- sort(unique(freq7$model))

  k <- k_table$k[k_table$scenario == outcome]
  if (length(k) != 1L || is.na(k)) {
    fail("No k recorded for ", outcome, " in ", basename(k_path))
  }

  ids_df <- scenario_ids(con, outcome)
  case_ids <- ids_df$RECORD_ID[ids_df$Y == 1L]
  control_ids <- ids_df$RECORD_ID[ids_df$Y == 0L]

  # --- the resamples of step 7 ----------------------------------------------
  reps <- draw_replicates(case_ids, control_ids, n_reps, n_per_class, base_seed)

  y_rep <- factor(
    rep(c("case", "control"),
        c(min(n_per_class, length(case_ids)), min(n_per_class, length(control_ids)))),
    levels = c("control", "case")
  )

  # The fit of a learner does not depend on its limit. Asking for the largest
  # limit returns the head of the ranking in order, and the selection under a
  # smaller limit is a prefix of it (see top_k_names in lib_learners.R).
  cfg_max <- cfg
  for (m in replayed) cfg_max$models[[m]]$top_k <- max(limits)
  learners <- list(learner_rf(cfg_max), learner_knn(cfg_max, as.integer(k)))

  counts <- lapply(replayed, function(m) {
    matrix(0L, nrow = length(feature_cols), ncol = length(limits),
           dimnames = list(feature_cols, as.character(limits)))
  })
  names(counts) <- replayed
  n_used <- 0L
  t0 <- Sys.time()

  # The records are read from the database in batches of resamples, so the
  # step needs a fraction of the memory that step 7 uses for the same data.
  batches <- split(seq_len(n_reps), ceiling(seq_len(n_reps) / replay_batch))

  for (batch in batches) {
    rows <- fetch_rows(con, sort(unique(unlist(reps[batch]))), feature_cols)
    row_index <- stats::setNames(seq_along(rows$ids), as.character(rows$ids))

    for (rep in batch) {
      X_rep <- prepare_design(rows$X[row_index[as.character(reps[[rep]])], , drop = FALSE],
                              drop_nzv)
      if (is.null(X_rep) || length(unique(y_rep)) < 2L) next
      n_used <- n_used + 1L
      seed_rep <- base_seed + rep * 1000L

      for (l in learners) {
        full <- l$fit(X_rep, y_rep, seed_rep)
        ranked <- if (is.null(full)) character(0) else l$selected(full, X_rep, y_rep)
        for (L in limits) {
          hit <- intersect(utils::head(ranked, L), feature_cols)
          if (length(hit) > 0L) {
            counts[[l$name]][hit, as.character(L)] <- counts[[l$name]][hit, as.character(L)] + 1L
          }
        }
      }

      if (rep %% 100L == 0L) {
        log_info("  replicate ", rep, "/", n_reps, " - ",
                 round(as.numeric(difftime(Sys.time(), t0, units = "mins")), 1), " min elapsed")
      }
    }

    rm(rows, row_index)
    invisible(gc(verbose = FALSE))
  }

  # --- check 1: the main limit reproduces the counts of step 7 ---------------
  for (m in intersect(replayed, models_present)) {
    f7 <- freq7[freq7$model == m, ]
    mine <- counts[[m]][, as.character(main_n)]
    same_reps <- all(f7$n_replicates == n_used)
    same_counts <- all(mine[f7$feature] == f7$n_selected) &&
      sum(mine) == sum(f7$n_selected)
    if (!same_reps || !same_counts) {
      fail("The replay does not reproduce step 7 for ", outcome, " (", m, "): ",
           sum(mine[f7$feature] != f7$n_selected), " feature(s) with a different ",
           "selection count. Nothing was written for this scenario.")
    }
  }
  log_info("  replay of ", n_used, " resamples reproduces the selection counts of step 7")

  # --- consensus under each limit --------------------------------------------
  main_set <- cons8$feature[cons8$rank <= main_n]

  freq_out <- list()
  cons_out <- list()
  for (L in limits) {
    parts <- lapply(models_present, function(m) {
      f7 <- freq7[freq7$model == m, c("feature", "model", "selection_frequency")]
      if (m %in% replayed) {
        f7$selection_frequency <- as.numeric(counts[[m]][f7$feature, as.character(L)]) /
          max(n_used, 1L)
      }
      f7
    })
    cons <- build_consensus(do.call(rbind, parts), models_present)

    # --- check 2: the main limit reproduces the consensus of step 8 ----------
    if (L == main_n) {
      mine <- cons$feature[cons$rank <= main_n]
      idx8 <- cons8$consensus_index[match(mine, cons8$feature)]
      if (!identical(mine, main_set) ||
          any(abs(idx8 - cons$consensus_index[cons$rank <= main_n]) > 1e-12)) {
        fail("The consensus rebuilt for ", outcome, " differs from the one of step 8.")
      }
    }

    set_L <- cons$feature[cons$rank <= L]
    summary_all[[paste(outcome, L)]] <- data.frame(
      scenario = outcome, label = label, limit = L,
      main_analysis = L == main_n,
      n_retained = length(set_L),
      shared_with_main = length(intersect(set_L, main_set)),
      shared_same_size = length(intersect(cons$feature[cons$rank <= main_n], main_set)),
      stringsAsFactors = FALSE
    )

    keep_rows <- cons$rank <= max(L, main_n)
    cons_out[[as.character(L)]] <- cbind(
      data.frame(scenario = outcome, label = label, limit = L, stringsAsFactors = FALSE),
      cons[keep_rows, c("rank", "feature", "consensus_index",
                        grep("^freq_", names(cons), value = TRUE))],
      data.frame(retained = cons$rank[keep_rows] <= L)
    )

    for (m in intersect(replayed, models_present)) {
      n_sel <- counts[[m]][, as.character(L)]
      n_sel <- n_sel[n_sel > 0L]
      freq_out[[paste(m, L)]] <- data.frame(
        scenario = outcome, model = m, limit = L, feature = names(n_sel),
        n_selected = as.integer(n_sel), n_replicates = n_used,
        selection_frequency = as.numeric(n_sel) / max(n_used, 1L),
        stringsAsFactors = FALSE
      )
    }
  }

  freq_out <- do.call(rbind, freq_out)
  cons_out <- do.call(rbind, cons_out)
  rownames(freq_out) <- NULL
  rownames(cons_out) <- NULL
  write_csv_utf8(freq_out, cfg_path(cfg, "sensitivity", paste0("frequency_", outcome, ".csv")))
  write_csv_utf8(cons_out, cfg_path(cfg, "sensitivity", paste0("consensus_", outcome, ".csv")))

  for (L in alternatives) {
    r <- summary_all[[paste(outcome, L)]]
    log_info("  limit ", L, ": ", r$shared_with_main, " of ", min(L, main_n),
             " features shared with the main consensus (", r$shared_same_size, " of ",
             main_n, " when the consensus keeps its size)")
  }
  log_info("  finished in ",
           round(as.numeric(difftime(Sys.time(), t0, units = "mins")), 1), " minutes")

  rm(reps)
  invisible(gc(verbose = FALSE))
}


# -----------------------------------------------------------------------------
# Combined table
# -----------------------------------------------------------------------------

if (length(summary_all) > 0L) {
  combined <- do.call(rbind, summary_all)
  rownames(combined) <- NULL

  # A run restricted to some scenarios keeps the rows of the others.
  out_path <- cfg_path(cfg, "tables", "sensitivity_consensus.csv")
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
  log_info("Wrote sensitivity_consensus.csv with ", nrow(combined), " rows across ",
           length(unique(combined$scenario)), " scenarios")
}

db_close(con)
save_run_metadata(cfg, "12_sensitivity_selection", c("ranger", "caret"))
log_end()
