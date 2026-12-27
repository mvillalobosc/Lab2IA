# Genera el bloque LaTeX de los apéndices 1 a 4 del manuscrito de PaleoForest a partir de
# paper/app1.csv, app2.csv, app3.csv y app4.txt (salida de paper/reproducir_paper.cjs).
# Salida: /tmp/appendices.tex, que se pega al final del main.tex (antes de \end{document}).
import csv, re, sys
D = __import__('os').path.dirname(__import__('os').path.abspath(__file__)) + '/'

def esc(s):
    return (str(s).replace('\\', '\\textbackslash{}').replace('_', '\\_').replace('%', '\\%')
            .replace('&', '\\&').replace('#', '\\#'))

def num(s, nd=4):
    try:
        f = float(s)
    except ValueError:
        return esc(s)
    if f == int(f) and abs(f) < 1e9 and '.' not in s:
        return str(int(f))
    return ('%.' + str(nd) + 'f') % f

def table(path, cols, heads, align, nd=4, caption_key='', renames=None):
    rows = list(csv.DictReader(open(D + path, encoding='utf-8')))
    out = []
    out.append('\\begin{longtable}{' + align + '}')
    out.append('\\toprule')
    out.append(' & '.join(heads) + ' \\\\')
    out.append('\\midrule')
    out.append('\\endfirsthead')
    out.append('\\toprule')
    out.append(' & '.join(heads) + ' \\\\')
    out.append('\\midrule')
    out.append('\\endhead')
    out.append('\\midrule \\multicolumn{%d}{r}{\\textit{continued on next page}} \\\\' % len(cols))
    out.append('\\endfoot')
    out.append('\\bottomrule')
    out.append('\\endlastfoot')
    for r in rows:
        cells = []
        for c in cols:
            v = r[c]
            if renames and c in renames:
                v = renames[c].get(v, v)
            cells.append(num(v, nd) if c not in ('dataset', 'method', 'optimal', 'cluster_medoid', 'global_medoid') else esc(v))
        out.append(' & '.join(cells) + ' \\\\')
    out.append('\\end{longtable}')
    return '\n'.join(out)

short = {'Stegouros (Riguetti et al. 2022 matrix)': 'Stegouros (R)', 'Stegouros (Frauenfelder et al. 2022 matrix)': 'Stegouros (F)'}
parts = []
parts.append('% =====================================================================')
parts.append('% F) Appendices (generated from paper/app1.csv ... app4.txt by make_appendices.py)')
parts.append('% =====================================================================')
parts.append('\\clearpage')
parts.append('\\section{APPENDICES}')
parts.append('\\singlespacing\\scriptsize\\setlength{\\tabcolsep}{3pt}')
parts.append('\\noindent Stegouros (R) and Stegouros (F) denote the matrices of Riguetti et al. (2022) and Frauenfelder et al. (2022). Distances and indices are rounded to four decimals; the files with full precision are distributed in the \\texttt{paper} folder of the repository.')
parts.append('')
parts.append('\\subsection*{Appendix 1. Parsimony score of every input topology}')
parts.append('\\noindent Columns: dataset; tree number in the distributed or retained file; score reported with the file; score under the \\texttt{ccode} block numbered from one; score under the \\texttt{ccode} block numbered from zero; score with all characters unordered; whether the tree belongs to the optimal subset used in the main analysis. For \\textit{Burkesuchus}, \\textit{Gonkoken} and Stegouros (F) no \\texttt{ccode} block applies and the three scores coincide.')
parts.append(table('app1.csv', ['dataset', 'tree', 'L_reported', 'L_ccode_from_one', 'L_ccode_from_zero', 'L_unordered', 'optimal'],
                   ['Dataset', 'Tree', 'Reported', 'ccode from one', 'ccode from zero', 'Unordered', 'Optimal'], 'lrrrrrl', renames={'dataset': short}))
parts.append('')
parts.append('\\subsection*{Appendix 2. Ranking of every candidate partition}')
parts.append('\\noindent Candidate partitions of each dataset ordered by hypervolume, with method, number of clusters and the three validity indices. The first row of each dataset is the partition selected in Table 4.')
parts.append(table('app2.csv', ['dataset', 'rank', 'method', 'k', 'Dunn', 'Connectivity', 'Silhouette', 'hypervolume'],
                   ['Dataset', 'Rank', 'Method', '$k$', 'Dunn', 'Connectivity', 'Silhouette', 'Hypervolume'], 'lrlrrrrr', renames={'dataset': short}))
parts.append('')
parts.append('\\subsection*{Appendix 3. Cluster assignment and tie status of every tree}')
parts.append('\\noindent For each tree of the analysed set: cluster in the selected partition, mean distance to the trees of its cluster, mean distance to all trees, and whether it is a cluster medoid or the global medoid; tied medoids are all marked.')
parts.append(table('app3.csv', ['dataset', 'tree', 'cluster', 'mean_within_cluster', 'mean_to_all', 'cluster_medoid', 'global_medoid'],
                   ['Dataset', 'Tree', 'Cluster', 'Mean within cluster', 'Mean to all', 'Cluster medoid', 'Global medoid'], 'lrrrrll', renames={'dataset': short}))
parts.append('')
parts.append('\\subsection*{Appendix 4. Newick strings of the global and cluster medoids}')
parts.append('\\noindent Each tree is annotated with the bipartition frequency (\\%) across its tree set as the label of each internal node.')
parts.append('\\begin{sloppypar}')
for line in open(D + 'app4.txt', encoding='utf-8'):
    line = line.rstrip('\n')
    if not line.strip():
        continue
    if line.startswith('#'):
        parts.append('\\vspace{0.6em}\\noindent\\textbf{' + esc(line[1:].strip()).replace(' · ', ' \\textperiodcentered{} ') + '}\\par')
    else:
        s = esc(line).replace(',', ',\\allowbreak{}').replace(')', ')\\allowbreak{}')
        parts.append('\\noindent\\texttt{\\raggedright ' + s + '}\\par')
parts.append('\\end{sloppypar}')
parts.append('\\normalsize\\doublespacing')
open(D + 'appendices.tex', 'w', encoding='utf-8').write('\n'.join(parts) + '\n')
print(len('\n'.join(parts)), 'chars')
