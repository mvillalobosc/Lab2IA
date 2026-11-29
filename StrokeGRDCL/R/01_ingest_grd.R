# =============================================================================
# R/01_ingest_grd.R
#
# STEP 1 - Ingestion of the raw FONASA DRG files.
#
# Input : data/raw/grd/GRD_PUBLICO_YYYY.txt  (pipe-delimited, one file per year)
# Output: data/interim/grd_<year>.parquet     (one parquet per year, zstd)
#
# What this step does
#   1. Reads each year with encoding auto-detection. The published files are not
#      consistent: some years are UTF-8, some Latin-1, some UTF-16.
#   2. Harmonises column names.
#   3. Parses dates and the few genuinely numeric columns; every other column is
#      kept as trimmed upper-case text. This guarantees an identical schema
#      across years, which is what allows step 2 to concatenate them.
#   4. Adds SOURCE_YEAR and ROW_IN_FILE, which together give every discharge a
#      deterministic identity. Step 2 turns them into a compact RECORD_ID.
#
# Why one file per year instead of a single in-memory table
#   The six files total roughly 4 GB of text. Reading them all into a single
#   data.table before writing needs far more RAM than most machines have. Converting year by year keeps peak memory at the
#   size of the largest single year.
#
# Procedure codes
#   ICD-9-CM procedure codes are not numbers: 99.10 (injection of thrombolytic
#   agent) would become 99.1 and 89.50 would become 89.5 after a round trip
#   through double precision. Procedure codes are kept as character everywhere.
# =============================================================================

source("R/utils.R")

cfg <- load_config()
# data.table is attached because the script uses := and .N; arrow is only needed
# through its namespace.
require_pkgs(c("data.table", "lubridate"), attach = TRUE)
require_pkgs("arrow", attach = FALSE)

log_start(cfg, "01_ingest_grd")


# -----------------------------------------------------------------------------
# Reader
#
# The published files differ in encoding (UTF-8, UTF-8 with a byte order mark,
# UTF-16 and Windows-1252), and in at least one year a number of lines carry a
# literal "|" inside HOSPPROCEDENCIA, which gives them one field more than the
# header. Reading such a file directly with fread or read_delim either stops at
# the first long line or silently shifts every later column of that line one
# position to the right, so the diagnoses of the line end up in the wrong
# columns. The reader below therefore works in two passes: it converts the file
# to clean UTF-8 line by line, repairing the long lines, and only then parses it.
# -----------------------------------------------------------------------------

#' Encoding of a raw file, decided from its first bytes.
#'
#' A byte order mark settles the question. Without one, a large share of NUL
#' bytes means UTF-16, and otherwise the sample is tested for valid UTF-8, with
#' Windows-1252 (a superset of Latin-1) as the fallback.
detect_encoding <- function(path, n_bytes = 4e6) {
  con <- file(path, "rb")
  on.exit(close(con), add = TRUE)
  b <- readBin(con, "raw", n = n_bytes)
  if (length(b) >= 2 && b[1] == as.raw(0xFF) && b[2] == as.raw(0xFE)) return("UTF-16LE")
  if (length(b) >= 2 && b[1] == as.raw(0xFE) && b[2] == as.raw(0xFF)) return("UTF-16BE")
  if (length(b) >= 3 && all(b[1:3] == as.raw(c(0xEF, 0xBB, 0xBF)))) return("UTF-8-BOM")
  if (mean(b == as.raw(0)) > 0.2) {
    return(if (b[1] == as.raw(0)) "UTF-16BE" else "UTF-16LE")
  }
  # Cut the sample at its last newline so that a multibyte character split by
  # the sample boundary is not mistaken for invalid UTF-8.
  nl <- which(b == as.raw(0x0A))
  if (length(nl) > 0) b <- b[seq_len(max(nl))]
  if (validUTF8(rawToChar(b))) "UTF-8" else "CP1252"
}


#' Connection that decodes a file with the detected encoding.
#'
#' A UTF-16 file with a byte order mark is opened as "UTF-16", which lets iconv
#' read and drop the mark; without one, the byte order found above is used.
open_decoded <- function(path, encoding) {
  if (encoding %in% c("UTF-16LE", "UTF-16BE")) {
    b <- readBin(path, "raw", n = 2L)
    has_bom <- identical(b, as.raw(c(0xFF, 0xFE))) || identical(b, as.raw(c(0xFE, 0xFF)))
    return(file(path, open = "r", encoding = if (has_bom) "UTF-16" else encoding))
  }
  file(path, open = "r", encoding = encoding)
}


#' Convert one raw file to a clean UTF-8 file with exactly one field per header
#' column on every line.
#'
#' Lines with one field too many are repaired by joining the field named in
#' repair_column with the next one (the "|" inside the value becomes "/"). Lines
#' with any other field count cannot be repaired safely: they are dropped and
#' counted. Returns the path of the clean file and the counts.
to_clean_utf8 <- function(path, encoding, delim, repair_column, chunk = 200000L) {
  out_path <- tempfile(fileext = ".txt")
  out <- file(out_path, open = "w", encoding = "UTF-8")
  inp <- open_decoded(path, encoding)
  on.exit({ close(inp); close(out) }, add = TRUE)

  header <- readLines(inp, n = 1L, warn = FALSE)
  header <- sub("^\ufeff", "", header)
  header_fields <- strsplit(header, delim, fixed = TRUE)[[1]]
  n_delim <- length(header_fields) - 1L
  repair_pos <- match(toupper(trimws(repair_column)), toupper(trimws(header_fields)))
  writeLines(header, out, useBytes = FALSE)

  n_lines <- 0; n_repaired <- 0; n_dropped <- 0
  repeat {
    x <- readLines(inp, n = chunk, warn = FALSE)
    if (length(x) == 0L) break
    x <- x[nzchar(x)]
    n_lines <- n_lines + length(x)
    k <- nchar(x, type = "bytes") - nchar(gsub(delim, "", x, fixed = TRUE), type = "bytes")
    long <- which(k == n_delim + 1L)
    if (length(long) > 0L && !is.na(repair_pos)) {
      x[long] <- vapply(x[long], function(line) {
        pos <- gregexpr(delim, line, fixed = TRUE)[[1]]
        cut <- pos[repair_pos]
        paste0(substr(line, 1L, cut - 1L), "/", substr(line, cut + 1L, nchar(line)))
      }, character(1), USE.NAMES = FALSE)
      k[long] <- n_delim
      n_repaired <- n_repaired + length(long)
    }
    bad <- k != n_delim
    n_dropped <- n_dropped + sum(bad)
    writeLines(x[!bad], out)
  }
  list(path = out_path, n_lines = n_lines, n_repaired = n_repaired,
       n_dropped = n_dropped, n_columns = length(header_fields))
}


#' Read one GRD text file: detect the encoding, repair, parse as text.
read_grd_file <- function(path, cfg) {
  delim <- cfg$ingest$delimiter
  enc <- detect_encoding(path)
  clean <- to_clean_utf8(path, enc, delim, cfg$ingest$repair_extra_delimiter_in)
  on.exit(unlink(clean$path), add = TRUE)

  log_info("  encoding ", enc, ": ", clean$n_columns, " columns, ",
           format(clean$n_lines, big.mark = " "), " data lines, ",
           format(clean$n_repaired, big.mark = " "), " repaired (extra '", delim,
           "' in ", cfg$ingest$repair_extra_delimiter_in, "), ",
           format(clean$n_dropped, big.mark = " "), " dropped")

  max_drop <- as.numeric(cfg$ingest$max_dropped_line_share %||% 0.001)
  if (clean$n_dropped > max_drop * clean$n_lines) {
    fail(basename(path), ": ", clean$n_dropped, " lines have a field count that ",
         "cannot be repaired. Inspect the file before going on.")
  }

  dt <- data.table::fread(
    clean$path,
    sep = delim,
    quote = "",
    header = TRUE,
    colClasses = "character",
    encoding = "UTF-8",
    showProgress = FALSE,
    na.strings = c("", "NA", "NULL")
  )
  attr(dt, "ingest") <- list(encoding = enc, n_lines = clean$n_lines,
                             n_repaired = clean$n_repaired, n_dropped = clean$n_dropped)
  dt
}


# -----------------------------------------------------------------------------
# Column-level cleaning
# -----------------------------------------------------------------------------

#' Normalise header names: strip a UTF-8 BOM, trim, upper case.
clean_column_names <- function(dt) {
  nm <- names(dt)
  nm[1] <- sub("^\ufeff", "", nm[1])
  nm <- toupper(trimws(nm))
  data.table::setnames(dt, nm)
  dt
}


#' Parse the configured date columns as Date.
#'
#' The published files do not share one date format: most years write
#' YYYY-MM-DD, but in at least one year the admission, discharge, transfer and
#' surgery dates are written DD-MM-YYYY while the birth date keeps YYYY-MM-DD.
#' Each value is therefore parsed by the pattern it actually has (a time part,
#' if present, is ignored). Anything that matches neither pattern becomes NA,
#' and the counts per column and format are returned for the ingest summary.
clean_dates <- function(dt, cfg) {
  cols <- intersect(unlist(cfg$ingest$date_columns), names(dt))
  counts <- list()
  for (cl in cols) {
    x <- substr(trimws(dt[[cl]]), 1L, 10L)
    ymd_ok <- !is.na(x) & grepl("^[0-9]{4}[-/][0-9]{2}[-/][0-9]{2}$", x)
    dmy_ok <- !is.na(x) & grepl("^[0-9]{2}[-/][0-9]{2}[-/][0-9]{4}$", x)
    out <- rep(as.Date(NA), length(x))
    out[ymd_ok] <- as.Date(gsub("/", "-", x[ymd_ok]), format = "%Y-%m-%d")
    out[dmy_ok] <- as.Date(gsub("/", "-", x[dmy_ok]), format = "%d-%m-%Y")
    counts[[cl]] <- c(ymd = sum(ymd_ok), dmy = sum(dmy_ok),
                      unparsed = sum(!is.na(x) & nzchar(x) & is.na(out)))
    data.table::set(dt, j = cl, value = out)
  }
  attr(dt, "date_formats") <- counts
  dt
}


#' Placeholder text in code fields becomes NA.
#'
#' Diagnosis and procedure cells sometimes hold "DESCONOCIDO" or a similar word
#' instead of a code. Left as they are, they would be screened as if they were
#' codes.
clean_code_placeholders <- function(dt, cfg) {
  code_cols <- grep("^(DIAGNOSTICO|PROCEDIMIENTO)[0-9]+$", names(dt), value = TRUE)
  ph <- toupper(unlist(cfg$ingest$code_placeholders))
  n <- 0
  for (cl in code_cols) {
    x <- dt[[cl]]
    hit <- !is.na(x) & toupper(trimws(x)) %in% ph
    n <- n + sum(hit)
    if (any(hit)) {
      x[hit] <- NA_character_
      data.table::set(dt, j = cl, value = x)
    }
  }
  attr(dt, "n_code_placeholders") <- n
  dt
}


#' Same column name for the same content in every year. The patient identifier,
#' for instance, is CIP_ENCRIPTADO up to 2023 and ID_BENEFICIARIO in 2024.
harmonise_column_names <- function(dt, cfg) {
  ren <- cfg$ingest$rename_columns
  for (old in names(ren)) {
    if (old %in% names(dt) && !(ren[[old]] %in% names(dt))) {
      data.table::setnames(dt, old, ren[[old]])
    }
  }
  dt
}


#' Parse the configured numeric columns, tolerating thousands separators and
#' comma decimal marks.
#'
#' Note that no diagnosis or procedure column is ever passed through here.
clean_numerics <- function(dt, cfg) {
  cols <- intersect(unlist(cfg$ingest$numeric_columns), names(dt))
  for (cl in cols) {
    x <- dt[[cl]]
    x[x %in% c("", " ")] <- NA_character_
    x <- gsub("[^0-9,.-]", "", x)
    x <- gsub(",", ".", x, fixed = TRUE)
    dt[[cl]] <- suppressWarnings(as.numeric(x))
  }
  dt
}


#' Repair invalid UTF-8, trim and upper-case every remaining character column.
clean_text <- function(dt) {
  char_cols <- names(dt)[vapply(dt, is.character, logical(1))]
  for (cl in char_cols) {
    x <- dt[[cl]]
    bad <- !validUTF8(x)
    bad[is.na(bad)] <- FALSE
    if (any(bad)) {
      x[bad] <- iconv(x[bad], from = "latin1", to = "UTF-8", sub = "byte")
    }
    dt[[cl]] <- toupper(trimws(x))
  }
  dt
}


# -----------------------------------------------------------------------------
# Main loop
# -----------------------------------------------------------------------------

years <- unlist(cfg$ingest$years)
flow <- data.frame()

#' Raw file of one year: the names listed in config.yml are tried in order, then
#' any .txt in the raw folder whose name contains the year.
resolve_year_file <- function(cfg, year) {
  cands <- unlist(cfg$ingest$files[[as.character(year)]])
  for (f in cands) {
    p <- cfg_path(cfg, "raw_grd", f)
    if (file.exists(p)) return(p)
  }
  hits <- list.files(cfg$paths$raw_grd, pattern = paste0(year, ".*\\.txt$"),
                     full.names = TRUE, ignore.case = TRUE)
  if (length(hits) == 1L) return(hits)
  if (length(hits) > 1L) fail("More than one raw file matches ", year, ": ",
                              paste(basename(hits), collapse = ", "))
  fail("Missing raw file for ", year, " in ", cfg$paths$raw_grd, "\n",
       "Download the yearly DRG files from https://datosabiertos.fonasa.cl ",
       "and place them there, uncompressed.")
}

file_sha256 <- function(path) {
  if (requireNamespace("openssl", quietly = TRUE)) {
    con <- file(path, "rb")
    on.exit(close(con), add = TRUE)
    return(as.character(openssl::sha256(con)))
  }
  out <- tryCatch(system2("sha256sum", shQuote(path), stdout = TRUE, stderr = FALSE),
                  error = function(e) character(0))
  if (length(out) == 1L) sub(" .*$", "", out) else NA_character_
}

for (year in years) {
  path <- resolve_year_file(cfg, year)
  fname <- basename(path)

  log_info("Reading ", fname, " (",
           round(file.info(path)$size / 1024^3, 2), " GB)")

  dt <- read_grd_file(path, cfg)
  ing <- attr(dt, "ingest")
  dt <- clean_column_names(dt)
  dt <- harmonise_column_names(dt, cfg)
  dt <- clean_dates(dt, cfg)
  fmt <- attr(dt, "date_formats")
  dt <- clean_numerics(dt, cfg)
  dt <- clean_text(dt)
  dt <- clean_code_placeholders(dt, cfg)

  for (cl in names(fmt)) {
    if (sum(fmt[[cl]][c("ymd", "dmy")]) > 0) {
      log_info("  ", cl, ": ", fmt[[cl]][["ymd"]], " YYYY-MM-DD, ",
               fmt[[cl]][["dmy"]], " DD-MM-YYYY, ", fmt[[cl]][["unparsed"]], " unparsed")
    }
  }
  log_info("  placeholder text removed from code fields: ",
           attr(dt, "n_code_placeholders"))

  # Deterministic identity of every discharge: the year plus its position in the
  # source file. Step 2 collapses this into a single integer RECORD_ID.
  data.table::set(dt, j = "SOURCE_YEAR", value = as.integer(year))
  data.table::set(dt, j = "ROW_IN_FILE", value = seq_len(nrow(dt)))

  out_path <- cfg_path(cfg, "interim", sprintf("grd_%d.parquet", year))
  arrow::write_parquet(dt, out_path, compression = "zstd")

  log_info("  wrote ", basename(out_path), ": ",
           format(nrow(dt), big.mark = " "), " rows x ", ncol(dt), " columns")

  dmy_cols <- names(fmt)[vapply(fmt, function(v) v[["dmy"]] > 0, logical(1))]
  flow <- rbind(flow, data.frame(
    year = as.integer(year),
    file = fname,
    sha256 = file_sha256(path),
    encoding = ing$encoding,
    n_lines = ing$n_lines,
    n_lines_repaired = ing$n_repaired,
    n_lines_dropped = ing$n_dropped,
    n_rows = nrow(dt),
    n_cols = ncol(dt),
    dmy_date_columns = paste(dmy_cols, collapse = " "),
    n_code_placeholders = attr(dt, "n_code_placeholders"),
    stringsAsFactors = FALSE
  ))

  rm(dt)
  invisible(gc())
}

write_csv_utf8(flow, cfg_path(cfg, "tables", "ingest_summary.csv"))

record_flow_append(
  cfg, "01_raw_ingested", sum(flow$n_rows),
  paste0("union of ", nrow(flow), " yearly files, before cleaning; ",
         sum(flow$n_lines_repaired), " lines repaired, ",
         sum(flow$n_lines_dropped), " dropped")
)

log_info("Total rows ingested: ", format(sum(flow$n_rows), big.mark = " "))
save_run_metadata(cfg, "01_ingest_grd", c("data.table", "lubridate", "arrow"))
log_end()
