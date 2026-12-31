"""Fichas del SNIFA que se leen y cómo se nombran sus documentos (#163). Sin dependencias: lo usa la calibración."""
from __future__ import annotations

from pathlib import Path

# Fichas de medida provisional del SNIFA que se leen, en orden cronológico (#163). La 536 (MP-016-2026) tuvo las
# medidas urgentes hasta el 28-12 (Res. Ex. N°3563); la 538 (MP-018-2026) sigue con el control y monitoreo diario
# desde la Res. Ex. N°3562. Un documento se nombra por (ficha, número): el número solo es único dentro de su ficha.
FICHAS = (536, 538)
FICHA_INICIAL = FICHAS[0]


def rutas(raiz: Path, ficha: int) -> tuple[Path, Path]:
    """(índice, carpeta de archivos) de una ficha. La 536 conserva las rutas de siempre."""
    sma = Path(raiz) / "data" / "sma"
    if int(ficha) == FICHA_INICIAL:
        return sma / "documentos.json", sma / "descargas"
    return sma / f"documentos_{int(ficha)}.json", sma / f"descargas_{int(ficha)}"


def ficha_de(fila: dict) -> int:
    """La ficha de una fila de mediciones.csv o descargas.csv; las filas sin columna `ficha` son de la 536."""
    return int(fila.get("ficha") or FICHA_INICIAL)


def orden_doc(ficha, n) -> tuple[int, int]:
    """Orden cronológico de un documento entre fichas: primero la ficha, después su número."""
    return FICHAS.index(int(ficha)), int(n)


def clave_doc(ficha, n) -> str:
    """Cómo se cita un documento: «64» en la 536, «538-16» en otra ficha."""
    return str(int(n)) if int(ficha) == FICHA_INICIAL else f"{int(ficha)}-{int(n)}"
