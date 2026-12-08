# dea.R
# DEA orientado a la producción con rendimientos variables a escala (modelo BCC).
# Para cada hospital o busca el mayor factor phi tal que una combinación convexa
# de hospitales del mismo año use a lo más sus recursos y produzca al menos
# phi veces su producción. La eficiencia es 1/phi (1 = en la frontera).
#   X: matriz n x m de recursos; Y: matriz n x s de producción (sin NA, X > 0).
# Devuelve la eficiencia, phi y los pesos lambda (hospitales de referencia).
dea_bcc_salida <- function(X, Y) {
  stopifnot(requireNamespace("lpSolve", quietly = TRUE))
  X <- as.matrix(X); Y <- as.matrix(Y); n <- nrow(X); m <- ncol(X); s <- ncol(Y)
  phi <- numeric(n); L <- matrix(0, n, n)
  for (o in seq_len(n)) {
    # variables: phi, lambda_1..lambda_n
    obj <- c(1, rep(0, n))
    A_x <- cbind(0, t(X))                      # sum lambda x <= x_o
    A_y <- cbind(-Y[o, ], t(Y))                # sum lambda y - phi y_o >= 0
    A_c <- c(0, rep(1, n))                     # sum lambda = 1
    r <- lpSolve::lp("max", obj, rbind(A_x, A_y, A_c),
                     c(rep("<=", m), rep(">=", s), "="), c(X[o, ], rep(0, s), 1))
    if (r$status != 0) { phi[o] <- NA; next }
    phi[o] <- r$solution[1]; L[o, ] <- r$solution[-1]
  }
  list(eficiencia = 1 / phi, phi = phi, lambda = L)
}
