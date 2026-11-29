# =============================================================================
# data/external/build_municipal_indicators.R
#
# Builds data/external/municipal_indicators.csv, the tidy file that step 4
# links to the discharge records, from the two municipal tabulations prepared
# for the study:
#
#   metricas_con_porcentajes.csv            CASEN 2022, one row per comuna.
#       Unweighted percentages of survey respondents: medical treatment in the
#       last 12 months for hypertension, diabetes, acute myocardial infarction,
#       cataracts and ischaemic stroke (question s28, options 1, 3, 5, 6 and
#       17) and health insurance (questions s13 and s13_fonasa).
#   CENSO_2024_METRICAS_COMUNALES.parquet   2024 Population and Housing Census,
#       one row per comuna. Proportions of persons, households and dwellings.
#
# Usage
#   Rscript data/external/build_municipal_indicators.R <folder with both files>
#
# Nothing is recalculated here: each value is copied, the Census proportions
# are multiplied by 100 so every indicator is a percentage, and the columns are
# renamed to the labels used in the manuscript. The script also writes
# data/external/municipal_population.csv with the Census population of each
# comuna, used only as the denominator of the rates of Figure 3.
# =============================================================================

args <- commandArgs(trailingOnly = TRUE)
src <- if (length(args) >= 1L) args[1] else "."

casen <- utils::read.csv(file.path(src, "metricas_con_porcentajes.csv"),
                         check.names = FALSE, fileEncoding = "UTF-8")
censo <- as.data.frame(arrow::read_parquet(
  file.path(src, "CENSO_2024_METRICAS_COMUNALES.parquet")))

casen_map <- c(
  prop_fonasa                    = "Public health system coverage",
  prop_isapre                    = "Private insurance (Isapre) coverage",
  prop_fonasa_A                  = "Public insurance, group A",
  prop_fonasa_B                  = "Public insurance, group B",
  prop_fonasa_C                  = "Public insurance, group C",
  prop_fonasa_D                  = "Public insurance, group D",
  prev_s28_1_HIPERTENSION        = "Treatment for hypertension",
  prev_s28_3_DIABETES            = "Treatment for diabetes mellitus",
  prev_s28_5_IBFARTO_AG_MIOCARDIO = "Treatment for acute myocardial infarction",
  prev_s28_6_CATARATAS           = "Treatment for cataracts",
  prev_s28_17_ACV_ISQUEMICO      = "Treatment for ischaemic stroke"
)

censo_map <- c(
  censo_2024_pct_mayores_65           = "Population aged 65 or older",
  censo_2024_pct_mujeres              = "Women",
  censo_2024_pct_baja_escolaridad     = "Low schooling",
  censo_2024_pct_analfabetismo        = "Illiteracy",
  censo_2024_pct_discapacidad         = "Disability",
  censo_2024_pct_hog_arriendo         = "Rented households",
  censo_2024_pct_hog_con_internet     = "Households with internet access",
  censo_2024_pct_viv_hacinada         = "Overcrowded dwellings",
  censo_2024_pct_viv_precaria         = "Substandard housing",
  censo_2024_pct_viv_sin_agua         = "Dwellings without piped water",
  censo_2024_pct_viv_sin_saneamiento  = "Dwellings without sanitation",
  censo_2024_pct_viv_sin_electricidad = "Dwellings without electricity"
)

stopifnot(all(names(casen_map) %in% names(casen)),
          all(names(censo_map) %in% names(censo)))

# The Census spells one comuna differently from CASEN and from the discharge
# records (Paihuano and Paiguano). Without this line its Census indicators and
# its population stay under a name that no discharge carries.
censo$comuna_nombre[censo$comuna_nombre %in% "Paihuano"] <- "Paiguano"

tidy <- function(d, name_col, map, scale, source) {
  do.call(rbind, lapply(names(map), function(cl) {
    data.frame(comuna = as.character(d[[name_col]]),
               indicator = unname(map[cl]),
               value_pct = round(as.numeric(d[[cl]]) * scale, 2),
               source = source, stringsAsFactors = FALSE)
  }))
}

out <- rbind(
  tidy(casen, "comuna", casen_map, 1, "CASEN 2022"),
  tidy(censo[!is.na(censo$comuna_nombre), ], "comuna_nombre", censo_map, 100, "Census 2024")
)
out <- out[order(out$comuna, out$source, out$indicator), ]

dest <- file.path("data", "external", "municipal_indicators.csv")
utils::write.csv(out, dest, row.names = FALSE, fileEncoding = "UTF-8")

# Census population of each comuna, the denominator of the crude stroke rates of
# Figure 3 (step 9). It is a count, not a percentage, so it goes in its own file
# and never enters the 23 indicators of step 4.
pop <- censo[!is.na(censo$comuna_nombre), c("comuna_nombre", "censo_2024_pob_total")]
names(pop) <- c("comuna", "population")
pop$source <- "Census 2024"
pop <- pop[order(pop$comuna), ]
utils::write.csv(pop, file.path("data", "external", "municipal_population.csv"),
                 row.names = FALSE, fileEncoding = "UTF-8")
cat(sprintf("%s: %d rows, %d comunas, %d indicators\n", dest, nrow(out),
            length(unique(out$comuna)), length(unique(out$indicator))))
