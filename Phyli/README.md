# Phyli

<p align="center">
  <img src="assets/screenshot-main.png" alt="Phyli displaying the embedded tree of life" width="96%">
</p>

<p align="center">
  <strong>Interactive visualisation of phylogenetic trees and networks in the browser</strong><br>
  <strong>Visualización interactiva de árboles y redes filogenéticas en el navegador</strong>
</p>

<p align="center">
  <a href="https://mvillalobosc.diinf.usach.cl/Phyli/">Live application / Aplicación en línea</a>
  ·
  <a href="#english">English</a>
  ·
  <a href="#español">Español</a>
  ·
  <a href="#screenshots--capturas">Screenshots / Capturas</a>
</p>

---

## Screenshots / Capturas

| Rectangular phylogram / Filograma rectangular | Radial tree / Árbol radial |
|---|---|
| ![Phyli main interface](assets/screenshot-main.png) | ![Phyli radial tree](assets/screenshot-radial.png) |

| Extended-Newick network / Red en Newick extendido | Taxon distance / Distancia entre taxones |
|---|---|
| ![Phyli phylogenetic network](assets/screenshot-network.png) | ![Phyli distance measurement](assets/screenshot-distance.png) |

| Export menu / Menú de exportación |
|---|
| ![Phyli export tools](assets/screenshot-export.png) |

---

<a id="english"></a>

# English

## 1. About Phyli

**Phyli** is a static, client-side web application for loading, exploring, editing and exporting **phylogenetic trees and phylogenetic networks**. It reads **Newick**, **extended Newick**, **NEXUS**, **PhyloXML** and **JSON**, including the annotations written by BEAST, MrBayes, IQ-TREE and NHX.

The whole application is a single `index.html` file that opens with a double click, with no server, installation or internet connection. Parsing, layout, editing, rooting, distances, network reconstruction and export run in the browser. The typeface (Atkinson Hyperlegible Next) is embedded in the page, so the application makes no request to third parties.

When the page opens without a tree in its address, it shows the embedded **Tree of Life** example (191 taxa) in radial layout, with the three domains coloured.

**Public deployment:** <https://mvillalobosc.diinf.usach.cl/Phyli/>

## 2. What changed in the December 2026 version

The application was rewritten from scratch. The most visible changes are:

1. **One way to open trees.** The **Open** button gathers the file picker, a drop area, a text box for pasting a tree or a link, the examples and the recent trees. While you paste, Phyli says which format it recognised and how many taxa it found; if the text has an error, it gives the line, the column and the fragment with a marker under the character that fails. Files can also be dropped anywhere on the window, and a tree can be pasted with Ctrl+V without opening anything.
2. **More formats.** NEXUS (with `TRANSLATE` and several trees), PhyloXML, nested JSON, files with several trees (with a selector in the top bar), NHX comments, BEAST and MrBayes annotations, and IQ-TREE support labels such as `98.5/100`.
3. **Editing with undo.** The node menu now rotates, reroots on that branch, shows only that clade, removes it, renames it, copies it in Newick and measures distances from it. Every edit can be undone and redone (up to 40 steps).
4. **Colour by data.** A CSV or TSV table colours the tips by a column (categorical or numeric), with the legend in the information card and in the exported figure.
5. **New layout and exports.** Unrooted layout (equal angle), NEXUS export, PNG at 1×, 2× or 4×, copy the image to the clipboard, and SVG figures with the embedded typeface, the scale bar and the data legend.
6. **Projects and links that keep everything.** The Phyli project (`.phyli.json`) and the share link keep collapsed clades, clade colours and the data table, which the previous version lost. Links made with the previous version still open.
7. **Readable first view.** Large rectangular trees open at a size where the names can be read; the view avoids the information card and the zoom controls.
8. **Fixes.** A zero-length branch no longer counts as a step in distances, the support value travels with its branch when rerooting, the colours of the clades that do not change are kept after rerooting, and the `htaccess` file no longer carries a directive that Apache rejects inside `.htaccess`.
9. **New interface.** USACH palette, legible typeface embedded in the page, three panels (View, Style, Analysis) with help on each option, and a layout that adapts to tablets and phones.

## 3. Current capabilities

| Area | Behaviour |
|---|---|
| Trees | Tip names, internal clade names, branch lengths, support as an internal label, between brackets or as the second field of a branch, quoted names, and underscores shown as spaces. |
| Networks | Extended Newick with hybrid tags `#H`, `#LGT` and `#R`, reticulation edges, hybrid nodes, support and inheritance probabilities `γ`. |
| Formats | Newick, extended Newick, NEXUS (`TREES` block with `TRANSLATE`), PhyloXML, JSON (Phyli projects, the earlier project format and nested trees), several trees per file. |
| Loading | **Open** dialog (file, drop area, pasted text or link, examples, recent trees), drop anywhere, Ctrl+V anywhere, remote links, trees in the address (`#`, `#nwk=`, `#z=`, `#src=`, query string and Apache path). |
| Errors | Message in plain language with line, column and the failing fragment. |
| Search | Ranked matches (exact name, names that start with the text, words that start with it, any match), every match marked on the tree, collapsed clades opened to show the result. |
| Node menu | Collapse or expand, focus, rotate, reroot here, show only this clade, remove from the tree, rename, copy in Newick, measure distance from here, clade colour (8 colours or any other) and remove colour. |
| Undo | Up to 40 steps with buttons or Ctrl+Z and Ctrl+Shift+Z. |
| Rooting | By outgroup taxon or by midpoint. Disabled for networks. |
| Distance | Between two tips, with branch lengths or counting branches when the tree has none; the path stays highlighted and the view frames it. |
| Layouts | Step, curved, straight, radial, radial step and unrooted. |
| Scale | Phylogram (with editable unit for the scale bar) or cladogram (with optional tips at the same level). |
| Order | Original, small clades first or large clades first; a manual rotation keeps its order. |
| Style | Branch width and colour, name size and colour, italics, names aligned with guide lines, clade names, branch lengths, internal node markers, support as dots, numbers, both or hidden, reticulation edges and `γ` labels. |
| Data | CSV or TSV table (comma, semicolon or tab), matched to the tips without regard to case, spaces or underscores; categorical or numeric colouring. |
| Summary | Taxa, internal nodes, maximum depth, total length, root-to-tip range, ultrametric, binary or number of polytomies, support range, reticulations, hybrid nodes, and warnings (negative lengths, several trees). |
| Export | SVG, PNG (1×, 2×, 4×), copy image, Newick or extended Newick, NEXUS, Phyli project and share link. |
| Interface | Spanish, English and Portuguese, help next to each option, guide, keyboard shortcuts, tablet and phone layout. |

## 4. Quick start

### 4.1 Open directly

Double-click `index.html`. Everything works from the local file, including the examples, editing and exports. The only functions that need a connection are the two remote examples and any link to a file published on the web.

### 4.2 Run with a local server (optional)

A server is only needed to try the trees written in the URL path (section 6) or to imitate the public deployment:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/`.

### 4.3 Repository contents

```text
Phyli/
├── index.html
├── htaccess
├── README.md
├── LICENSE.md
├── CITATION.cff
├── assets/
│   ├── README.md
│   ├── screenshot-main.png
│   ├── screenshot-radial.png
│   ├── screenshot-network.png
│   ├── screenshot-distance.png
│   ├── screenshot-export.png
│   ├── screenshot-home.png
│   └── flags/
│       ├── br.svg
│       ├── cl.svg
│       └── gb.svg
├── docs/
│   ├── README.md
│   └── index.md
└── examples/
    ├── README.md
    ├── 1011_REF.tree
    ├── simple.nwk
    ├── tree-of-life.nwk
    └── vertebrates.nwk
```

| Item | Purpose |
|---|---|
| `index.html` | Complete application: interface, styles, embedded typeface, parsers, layout, rendering, editing, translations and export. The code is readable and organised in commented sections. |
| `htaccess` | Apache rewrite rules supplied without the leading dot. Rename it to `.htaccess` when deploying under Apache (section 12). |
| `README.md` | This documentation. |
| `LICENSE.md` | Licence of the project, CC BY-SA 4.0. |
| `CITATION.cff` | Citation metadata of the web version. |
| [`assets/`](assets/README.md) | Screenshots used by this README. `screenshot-home.png` and `flags/` belong to earlier versions and are not used by the README or by the application. |
| [`docs/`](docs/README.md) | Short documentation page that points back to this README. |
| [`examples/`](examples/README.md) | Four example trees to open as local files. `vertebrates.nwk` is also one of the embedded examples. |

## 5. Input formats

Phyli recognises the format by the content, not by the extension. The file picker suggests `.nwk`, `.newick`, `.tre`, `.tree`, `.trees`, `.treefile`, `.new`, `.enwk`, `.enw`, `.net`, `.networks`, `.nex`, `.nexus`, `.nxs`, `.con`, `.xml`, `.phyloxml`, `.json`, `.txt`, `.ph`, `.phb` and `.dnd`, and files up to 60 MB.

### 5.1 Newick

```newick
((Homo_sapiens:0.10,Pan_troglodytes:0.10)95:0.20,
 (Mus_musculus:0.25,Rattus_norvegicus:0.25)88:0.15,
 Canis_lupus:0.30);
```

| Syntax | Meaning |
|---|---|
| `(A,B)` | Internal group or clade. |
| `Taxon_name` | Tip or internal label. Without quotes, underscores are shown as spaces. |
| `'Homo sapiens'` | Quoted name; it keeps spaces, underscores and symbols as written. |
| `:0.25` | Branch length. |
| `)95:0.1` | Numeric internal label read as support. |
| `)98.5/100:0.1` | IQ-TREE label with several supports; the last value is used for the colour and the full text is kept. |
| `[95]` | Support between brackets. |
| `[&&NHX:B=95:S=human]` | NHX comment; `B` is read as support and the other keys appear in the tooltip. |
| `[&posterior=0.98,height=1.2]` | BEAST or MrBayes annotation; `posterior`, `prob`, `support`, `bootstrap` or `confidence` are read as support. |
| `:0.1:85` | Support in the second field of a branch. |
| `tree name = (...);` | Name prefix written by PAUP or MrBayes; it becomes the tree name. |
| `[&R] (...);` | Comments before the tree are ignored. |
| `;` | End of a tree. A file can contain several trees, one per semicolon. |

Support values up to 1 are read as probabilities (thresholds 0.95 and 0.70); larger values as percentages (thresholds 95 and 70).

### 5.2 Extended Newick

A hybrid node is written once for each parent, with the same tag. The tag type can be `H` (hybridisation), `LGT` (lateral gene transfer) or `R` (recombination).

```newick
((A:1,(B:1)#H1:0.5::0.7)x:1,
 (#H1:0.5::0.3,C:1)y:1)root;
```

The branch fields are `:length:support:gamma`, and the empty ones can be skipped, so `:0.5::0.7` is a length of 0.5 with no support and `γ = 0.7`. Phyli draws a base tree in which each hybrid hangs from its parent with the largest `γ` (or from the occurrence that carries its subtree) and adds the other parents as dashed arrows. A `#` tag that appears only once is not a reticulation, so the node keeps its full name.

### 5.3 NEXUS

Phyli reads every `TREES` block, its `TRANSLATE` table and all the `TREE` lines; comments such as `[&R]`, `[&U]` or `[&lnP=...]` before a tree are accepted. Other blocks (taxa, characters, assumptions) are ignored.

```text
#NEXUS
BEGIN TREES;
  TRANSLATE 1 Homo_sapiens, 2 'Pan paniscus', 3 Gorilla;
  TREE t1 = [&R] ((1:0.1,2:0.2)[&posterior=0.93]:0.3,3:0.5);
END;
```

### 5.4 PhyloXML

Each `phylogeny` becomes a tree. Phyli reads the clade names (or `scientific_name`, `code` or `common_name` from `taxonomy`), the branch lengths (attribute or element) and the `confidence` values. Other PhyloXML annotations are not drawn.

### 5.5 JSON

| Structure | Reading |
|---|---|
| Phyli project (`"format": "phyli"`, with `newick`) | Tree, view, style, collapsed clades, clade colours and data table. |
| Earlier project format, with a `tree` object | Tree and the main view settings. |
| Nested tree with `name` and `children` (or `branchset`) | Lengths from `length`, `branch_length`, `len`, `distance` or `dist`; support from `support`, `bootstrap` or `confidence`. |
| Array of nested trees | One tree per element, with the selector in the top bar. |

## 6. Loading data

| Method | Behaviour |
|---|---|
| **Open** dialog | Choose a file, drop it on the area, paste text or a link, open an example (Tree of Life, *Saccharomyces* network, Vertebrates), one of the two remote examples from GitHub, or one of the last six trees opened. |
| Drop anywhere | A file dropped on any part of the window opens directly. |
| Paste anywhere | Ctrl+V with a tree (or a link) in the clipboard opens it, as long as the cursor is not in a text field. |
| Remote file | An `http://` or `https://` link. The server must allow CORS; GitHub "raw" links do. |
| Address | `#(A:1,B:1);`, `#nwk=...`, the compressed `#z=...` made by **Copy link**, or `#src=https://.../tree.nwk`. The same forms work after `?`. |
| Apache path | With the rewrite rules, `.../Phyli/(A:1,(B:1,C:1));`. In a network the `#` is written `%23`; names with `/` are accepted. |

Examples:

```text
https://example.org/Phyli/#(A:1,(B:1,C:1));
https://example.org/Phyli/#nwk=(A:1,(B:1,C:1));
https://example.org/Phyli/#src=https://example.org/data/network.enwk
https://example.org/Phyli/(A:1,(B:1,C:1));
```

When a file has several trees, the arrows and the list next to the tree name move from one to the other. The details window (click on the tree name) shows the format, the file, the origin and the counts, and lets you change the title and the description.

## 7. Working with trees

### 7.1 Navigation

| Action | Result |
|---|---|
| Mouse wheel, pinch or + and − | Zoom on the cursor or the centre. |
| Drag | Pan. On touch screens two fingers zoom and pan. |
| Fit button, F or 0 | Fit the whole tree in the view. |
| Hover | Name, branch length, distance to the root, depth, support and annotations. |
| Click on a tip or a node | Node menu. |
| / | Go to the search box. |
| Esc | Close menus and dialogs. |

When the window changes size, the tree is fitted again unless you have moved the view.

### 7.2 Node menu and undo

| Action | Effect |
|---|---|
| Collapse or expand | Shows the clade as a triangle with its colour. |
| Focus | Frames the clade. |
| Rotate | Reverses the order of the children; the order switches to "Original" so the rotation stays. |
| Reroot here | Places the root at the middle of the branch above the node. |
| Show only this clade | Keeps the subtree as a new tree (undo brings back the whole tree). |
| Remove from the tree | Removes a tip or a clade; a parent left with one child is suppressed and its two branches are added. |
| Rename | Changes the name of a tip or a node. |
| Copy in Newick | Copies the clade to the clipboard. |
| Measure distance from here | Opens Analysis with this tip as taxon A. |
| Colour | Colours the clade with one of 8 colours or any other. |

Every edit can be undone and redone, up to 40 steps.

### 7.3 Rooting

Rooting by outgroup places the root at the middle of the branch of the chosen tip. Midpoint rooting finds the two most distant tips and places the root halfway along the path between them. In both cases the support value travels with its branch (it describes a bipartition, not a node), an old root left with two branches is suppressed by joining them, and the colours and collapsed states of the clades that do not change are kept. Rooting is disabled for networks, because the reticulations already fix the root.

### 7.4 Distance between two tips

The distance adds the branch lengths along the path through the most recent common ancestor (as they come in the file), or counts branches when the tree has no lengths. The path and both tips stay highlighted; with **Dim the rest** the other elements fade. The view frames the clade of the common ancestor and the result appears under the **Measure** button. In a network the distance follows the base tree.

## 8. Working with phylogenetic networks

| Element | Drawing |
|---|---|
| Base tree | Solid branches. |
| Reticulation edge | Dashed purple arrow from a small circle on the donor lineage to the hybrid node; it is not drawn to scale. |
| Hybrid node | White diamond with a purple border. |
| Inheritance probability | `γ` label in a white box next to the arrow, placed where it does not cover other nodes. |

| Function | Behaviour in a network |
|---|---|
| Rooting, removing, showing only a clade | Disabled, to keep the reticulations valid. |
| Collapsing, rotating, renaming, colouring | Available. |
| Distance | Measured on the base tree. |
| Reticulations and `γ` | Each can be hidden from the Style panel. |
| Newick export | Extended Newick with the hybrid tags and the `:length:support:gamma` fields. |

## 9. Layout, style and colour by data

### 9.1 Layouts and scale

| Layout | Description |
|---|---|
| Step | Rectangular tree with right angles. |
| Curved | Smooth curves between parent and child. |
| Straight | Diagonal segments. |
| Radial | Circle or fan; the fan angle goes from 30° to 360°. |
| Radial step | Radial with arcs and radial segments. |
| Unrooted | Equal-angle layout, for trees without a defined root. |

In a **phylogram** the depth is proportional to the branch lengths and the scale bar shows a round value with the unit you write (by default subst./site). In a **cladogram** the lengths are ignored, and **Tips at the same level** ends all the leaves on one line. Trees without lengths are drawn as cladograms. **Taxon spacing** (10 to 48 px) and **Tree width** (200 to 2000 px) adjust the drawing.

### 9.2 Style

The Style panel sets the branch width (0.25 to 10) and colour, the name size (6 to 40) and colour, italics for species names, names aligned in a column with dotted guide lines, clade names, branch lengths on each branch, internal node markers, and the support display (dots, numbers, both or hidden). Support dots use three levels: teal from 95 (or 0.95), yellow from 70 to 94 and red below 70. **Reset style** returns these values to their defaults and keeps the clade colours.

### 9.3 Colour by data

Load a CSV or TSV table with one column of tip names and choose another column to colour. Phyli detects the separator, matches the names without regard to case, spaces or underscores, and looks for the name column on its own if the first one does not match. A column of numbers with more than 8 different values or with decimals is drawn with a teal ramp; any other column with up to 5 categorical colours, checked so that any two of them can be told apart, also with colour-vision deficiency, and "Others" for the rest. A small coloured square appears before each name, the legend appears in the information card and in the exported figure, and the table is saved in the Phyli project.

## 10. Export and reproducibility

| Export | Result |
|---|---|
| SVG image | Vector figure with the embedded typeface, the scale bar and the data legend, ready to edit in Inkscape, Illustrator or Figma. |
| PNG image | 1×, 2× or 4×. If the image exceeds the browser limits (16,000 px per side or 140 megapixels), Phyli reduces the scale and says so. |
| Copy image | PNG to the clipboard, where the browser allows it. |
| Newick | The tree as it is shown, with your edits; extended Newick for a network. |
| NEXUS | `TAXA` block and `TREES` block with `TRANSLATE` and annotations. |
| Phyli project | `.phyli.json` file with the tree in its own order, the view, the style, collapsed clades, colours and the data table (up to 20,000 rows). |
| Copy link | Puts the tree in the address: readable (`#nwk=`) when the style is the default one and the tree is short, compressed (`#z=`) otherwise, with style, colours and collapsed clades. Links from the previous version still open. |

SVG is the best format for manuscripts. The project file is safer than a link for large or private trees.

## 11. Software architecture

Phyli is a framework-free single page. The script inside `index.html` is organised in sections, in this order:

```mermaid
flowchart LR
    A[File, drop, paste, link, address, example] --> B[Format detection]
    B --> C[Newick, NEXUS, PhyloXML or JSON reader]
    C --> D{Repeated hybrid tags?}
    D -- No --> E[Tree]
    D -- Yes --> F[Base tree + reticulations]
    E --> G[Statistics and clade order]
    F --> G
    G --> H[Layout]
    H --> I[SVG drawing]
    I --> J[Search, menus, editing with undo]
    I --> K[SVG, PNG, Newick, NEXUS, project, link]
```

| Section | Responsibility |
|---|---|
| Utilities | DOM helpers, number format, safe storage, clipboard, icons. |
| Reader | Format detection, iterative Newick parser with error positions, annotations, NEXUS, PhyloXML and JSON. |
| Tree operations | Network folding, statistics, clade order, Newick and NEXUS writers, rerooting, midpoint, distances, removing, extracting, rotating and snapshots for undo. |
| Data table | CSV and TSV reader, name matching and colour scales. |
| Layout | Rectangular, radial and unrooted coordinates, collapsed clades and label placement. |
| Drawing | SVG layers (guides, branches, reticulations, collapsed clades, support, nodes, lengths, path, names, marks) and the scale bar. |
| View | Zoom, pan, fit (avoiding the card and the controls), focus and centring. |
| Application | State, opening, multiple trees, undo and redo, and the editing actions. |
| Interface | Panels, controls, card, tooltips, node menu, lists of taxa, search, dialogs, help, languages and shortcuts. |
| Export and address | SVG, PNG, Newick, NEXUS, project, share links and reading trees from the address, compatible with the previous version. |
| Translations | Spanish, English and Portuguese texts, including the guide. |

The page embeds LZString 1.4.4 (MIT licence) for compressed links and Atkinson Hyperlegible Next (SIL Open Font License 1.1).

## 12. Deployment

### 12.1 Static hosting

Copy `index.html` to any web folder. The trees in the address after `#` and the share links work without server rules.

### 12.2 GitHub Pages

GitHub Pages serves the page directly. Use the forms with `#`, because GitHub Pages does not apply the Apache rules. When the application is published from its own repository, add an empty `.nojekyll` file.

### 12.3 Apache under `/Phyli/`

The `htaccess` file sends any path that is not a real file to `index.html`, so a tree can be written in the path:

1. Rename `htaccess` to `.htaccess`.
2. Check that `mod_rewrite` is enabled and that the folder allows `AllowOverride FileInfo` (or `All`).
3. Keep `RewriteBase /Phyli/` if the application lives in `/Phyli/`; change it otherwise.
4. In a network written in the path, write `#` as `%23`.

`AllowEncodedSlashes NoDecode` is not valid inside `.htaccess` (Apache answers with an internal server error). Phyli does not need it; if a deployment ever needs encoded slashes, the directive goes in the virtual host configuration.

## 13. Privacy and data handling

Files are read in the browser and are not sent anywhere: there is no backend. The page makes no request to third parties; the only network requests are the remote files that the user opens. The browser keeps, in its local storage, the chosen language and the text of the last six trees opened (up to 400,000 characters each), which can be deleted from **Open** with **Clear list**. A share link carries the tree inside the address, so it should not be used for private trees.

## 14. Performance

Reading, statistics, layout and drawing are linear in the number of nodes, and the parser does not use recursion, so comb-shaped trees with thousands of levels do not exhaust the stack. In Chrome on a current computer, a tree with 5,000 tips opens in about one second and one with 20,000 tips in about two. Above 3,000 tips Phyli drops the invisible layer that widens the click targets, to keep the drawing light. Very large trees still produce many SVG elements, and their names are only readable when zooming in.

## 15. Browser compatibility

Phyli uses standard browser features (SVG, Canvas, Blob, File, Fetch, `dialog`, Clipboard where available and local storage). It is meant for current versions of Chrome, Edge, Firefox and Safari on computers, tablets and phones. This version was tested in Chrome.

## 16. Known limitations

1. Newick dialects vary; uncommon annotations may need cleaning before loading.
2. PhyloXML: only names, branch lengths and `confidence` values are read. NEXUS: only the `TREES` blocks.
3. Rooting, removing and showing only a clade are not available for networks, and distances follow the base tree.
4. Very large trees are heavy to draw and their names overlap until you zoom in.
5. Remote loading depends on the CORS policy of the server that publishes the file.
6. Share links have the practical length limits of browsers and servers.
7. Trees written in the path need the Apache rules; the forms with `#` do not.
8. The two remote examples come from third-party GitHub repositories (`veg/phylotree.js` and `JuliaPhylo/PhyloNetworks.jl`, branch `master`); they need a connection and stop working if those files move.
9. Copying the image to the clipboard depends on the browser.

## 17. Validation checklist

### Data

- [ ] Open the three embedded examples and the two remote ones.
- [ ] Open `.nwk`, `.nex`, `.xml` and `.json` files, by the dialog and by dropping them on the window.
- [ ] Paste a tree with Ctrl+V outside any text field.
- [ ] Paste a Newick with an error and check the line, column and fragment.
- [ ] Open a file with several trees and move between them.

### Trees

- [ ] Search a taxon inside a collapsed clade.
- [ ] Collapse, rotate, reroot, show only a clade, remove, rename, copy and colour from the node menu, and undo each step.
- [ ] Root by outgroup and by midpoint.
- [ ] Measure a distance with and without branch lengths.
- [ ] Colour the tips with a CSV table (categorical and numeric column).

### Networks

- [ ] Check reticulations, hybrid nodes and `γ` labels.
- [ ] Hide and show reticulations and `γ`.
- [ ] Export and reopen the extended Newick.

### Views and export

- [ ] Try the six layouts, phylogram and cladogram, the three orders and the size controls.
- [ ] Export SVG, PNG at 1×, 2× and 4×, Newick, NEXUS and the project, and reopen the project.
- [ ] Open a share link in another tab and a link made with the previous version.
- [ ] Switch between Spanish, English and Portuguese with a tree open.
- [ ] Open the page on a phone.

## 18. Citation, licence and credits

The application includes the following original-work citation:

> Mardones Aguilar, R. I. N., Villalobos Cid, M. J., & Universidad de Santiago de Chile, Facultad de Ingeniería, Departamento de Ingeniería Informática. (2006). *Desarrollo de aplicación en línea para la interacción y visualización de árboles filogenéticos*. Universidad de Santiago de Chile.

The About panel states that the project is distributed under **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)**. The repository states the same licence in [`LICENSE.md`](LICENSE.md), and [`CITATION.cff`](CITATION.cff) gives the citation metadata of the web version (Mardones Aguilar, Villalobos Cid and Kessi-Pérez, 2026), asking users to acknowledge the original 2006 work as well.

Current continuity, documentation and web-development credits:

| Contributor | Contact |
|---|---|
| Manuel Villalobos Cid | [manuel.villalobos@usach.cl](mailto:manuel.villalobos@usach.cl) |
| Rodrigo Mardones Aguilar | [rodrigo.mardones.a@usach.cl](mailto:rodrigo.mardones.a@usach.cl) |
| Eduardo Kessi-Pérez | Universidad de Santiago de Chile |

Institutional context: Universidad de Santiago de Chile, Facultad de Ingeniería, Departamento de Ingeniería Informática.

---

<a id="español"></a>

# Español

## 1. Acerca de Phyli

**Phyli** es una aplicación web estática, del lado del cliente, para cargar, explorar, editar y exportar **árboles y redes filogenéticas**. Lee **Newick**, **Newick extendido**, **NEXUS**, **PhyloXML** y **JSON**, incluidas las anotaciones que escriben BEAST, MrBayes, IQ-TREE y NHX.

Toda la aplicación es un solo archivo `index.html` que se abre con doble clic, sin servidor, instalación ni conexión a internet. La lectura, el trazado, la edición, el enraizamiento, las distancias, la reconstrucción de redes y las exportaciones se ejecutan en el navegador. La letra (Atkinson Hyperlegible Next) va incrustada en la página, así que la aplicación no hace pedidos a terceros.

Cuando la página se abre sin un árbol en la dirección, muestra el ejemplo integrado **Árbol de la vida** (191 taxones) en trazado radial, con los tres dominios coloreados.

**Despliegue público:** <https://mvillalobosc.diinf.usach.cl/Phyli/>

## 2. Qué cambió en la versión de diciembre de 2026

La aplicación se reescribió desde cero. Los cambios más visibles son:

1. **Una sola forma de abrir árboles.** El botón **Abrir** reúne el selector de archivos, un área para soltar, un cuadro para pegar un árbol o un enlace, los ejemplos y los árboles recientes. Mientras pegas, Phyli dice qué formato reconoció y cuántos taxones encontró; si el texto tiene un error, indica la línea, la columna y el fragmento con una marca bajo el carácter que falla. Los archivos también se pueden soltar en cualquier parte de la ventana y un árbol se puede pegar con Ctrl+V sin abrir nada.
2. **Más formatos.** NEXUS (con `TRANSLATE` y varios árboles), PhyloXML, JSON anidado, archivos con varios árboles (con un selector en la barra superior), comentarios NHX, anotaciones de BEAST y MrBayes, y etiquetas de soporte de IQ-TREE como `98.5/100`.
3. **Edición con deshacer.** El menú de un nodo ahora rota, enraíza en esa rama, muestra solo ese clado, lo quita, lo renombra, lo copia en Newick y mide distancias desde él. Cada cambio se puede deshacer y rehacer (hasta 40 pasos).
4. **Colorear por datos.** Una tabla CSV o TSV colorea las puntas según una columna (categórica o numérica), con la leyenda en la ficha y en la figura exportada.
5. **Nuevo trazado y nuevas exportaciones.** Trazado sin raíz (ángulos iguales), exportación NEXUS, PNG a 1×, 2× o 4×, copiar la imagen al portapapeles y figuras SVG con la letra incrustada, la barra de escala y la leyenda de los datos.
6. **Proyectos y enlaces que lo guardan todo.** El proyecto de Phyli (`.phyli.json`) y el enlace para compartir guardan los clados colapsados, los colores de los clados y la tabla de datos, que la versión anterior perdía. Los enlaces hechos con la versión anterior se siguen abriendo.
7. **Primera vista legible.** Los árboles rectangulares grandes se abren a un tamaño en que los nombres se leen; la vista esquiva la ficha y los controles de zoom.
8. **Correcciones.** Una rama de largo cero ya no cuenta como un paso en las distancias, el soporte viaja con su rama al enraizar, se conservan los colores de los clados que no cambian al enraizar y el archivo `htaccess` ya no trae una directiva que Apache rechaza dentro de `.htaccess`.
9. **Interfaz nueva.** Paleta USACH, letra legible incrustada en la página, tres paneles (Vista, Estilo y Análisis) con ayuda en cada opción y una disposición que se adapta a tabletas y teléfonos.

## 3. Funcionalidades actuales

| Área | Comportamiento |
|---|---|
| Árboles | Nombres de puntas, nombres de clados internos, largos de rama, soporte como etiqueta interna, entre corchetes o en el segundo campo de una rama, nombres entre comillas y guiones bajos mostrados como espacios. |
| Redes | Newick extendido con etiquetas híbridas `#H`, `#LGT` y `#R`, aristas reticuladas, nodos híbridos, soporte y probabilidades de herencia `γ`. |
| Formatos | Newick, Newick extendido, NEXUS (bloque `TREES` con `TRANSLATE`), PhyloXML, JSON (proyectos de Phyli, el formato de proyecto anterior y árboles anidados) y varios árboles por archivo. |
| Carga | Diálogo **Abrir** (archivo, área para soltar, texto o enlace pegado, ejemplos y árboles recientes), soltar en cualquier parte, Ctrl+V en cualquier parte, enlaces remotos y árboles en la dirección (`#`, `#nwk=`, `#z=`, `#src=`, consulta y ruta en Apache). |
| Errores | Mensaje en lenguaje simple con línea, columna y el fragmento que falla. |
| Búsqueda | Coincidencias ordenadas (nombre exacto, nombres que empiezan con lo escrito, palabras que empiezan así y cualquier coincidencia), todas marcadas en el árbol, y los clados colapsados se abren para mostrar el resultado. |
| Menú de nodo | Colapsar o expandir, enfocar, rotar, enraizar aquí, ver solo este clado, quitar del árbol, renombrar, copiar en Newick, medir distancia desde aquí, color del clado (8 colores u otro cualquiera) y quitar color. |
| Deshacer | Hasta 40 pasos con los botones o con Ctrl+Z y Ctrl+Shift+Z. |
| Enraizamiento | Por taxón como grupo externo o por punto medio. Desactivado en redes. |
| Distancia | Entre dos puntas, con largos de rama o contando ramas si el árbol no los trae; el camino queda resaltado y la vista lo encuadra. |
| Trazados | Escalón, curvo, recto, radial, radial escalonado y sin raíz. |
| Escala | Filograma (con unidad editable para la barra de escala) o cladograma (con la opción de dejar las puntas al mismo nivel). |
| Orden | Original, clados pequeños arriba o grandes arriba; una rotación manual conserva su orden. |
| Estilo | Grosor y color de las ramas, tamaño y color de los nombres, cursiva, nombres alineados con líneas guía, nombres de clado, largos de rama, marcas en los nodos internos, soporte en puntos, números, ambos u oculto, aristas reticuladas y etiquetas `γ`. |
| Datos | Tabla CSV o TSV (coma, punto y coma o tabulación), cruzada con las puntas sin distinguir mayúsculas, espacios ni guiones bajos; colores categóricos o numéricos. |
| Resumen | Taxones, nodos internos, profundidad máxima, largo total, rango de raíz a las puntas, ultramétrico, binario o número de politomías, rango del soporte, reticulaciones, nodos híbridos y avisos (largos negativos, varios árboles). |
| Exportar | SVG, PNG (1×, 2×, 4×), copiar imagen, Newick o Newick extendido, NEXUS, proyecto de Phyli y enlace para compartir. |
| Interfaz | Español, inglés y portugués, ayuda junto a cada opción, guía, atajos de teclado y disposición para tabletas y teléfonos. |

## 4. Inicio rápido

### 4.1 Abrir directamente

Haz doble clic en `index.html`. Todo funciona desde el archivo local, incluidos los ejemplos, la edición y las exportaciones. Solo necesitan conexión los dos ejemplos remotos y los enlaces a archivos publicados en la web.

### 4.2 Servidor local (opcional)

Un servidor solo hace falta para probar los árboles escritos en la ruta de la dirección (sección 6) o para imitar el despliegue público:

```bash
python -m http.server 8000
```

Luego abre `http://localhost:8000/`.

### 4.3 Contenido del repositorio

```text
Phyli/
├── index.html
├── htaccess
├── README.md
├── LICENSE.md
├── CITATION.cff
├── assets/
│   ├── README.md
│   ├── screenshot-main.png
│   ├── screenshot-radial.png
│   ├── screenshot-network.png
│   ├── screenshot-distance.png
│   ├── screenshot-export.png
│   ├── screenshot-home.png
│   └── flags/
│       ├── br.svg
│       ├── cl.svg
│       └── gb.svg
├── docs/
│   ├── README.md
│   └── index.md
└── examples/
    ├── README.md
    ├── 1011_REF.tree
    ├── simple.nwk
    ├── tree-of-life.nwk
    └── vertebrates.nwk
```

| Elemento | Propósito |
|---|---|
| `index.html` | Aplicación completa: interfaz, estilos, letra incrustada, lectores, trazado, dibujo, edición, traducciones y exportación. El código es legible y está ordenado en secciones comentadas. |
| `htaccess` | Reglas de reescritura de Apache entregadas sin el punto inicial. Se renombra como `.htaccess` al desplegar en Apache (sección 12). |
| `README.md` | Esta documentación. |
| `LICENSE.md` | Licencia del proyecto, CC BY-SA 4.0. |
| `CITATION.cff` | Metadatos de citación de la versión web. |
| [`assets/`](assets/README.md) | Capturas que usa este README. `screenshot-home.png` y `flags/` son de versiones anteriores y no los usan ni el README ni la aplicación. |
| [`docs/`](docs/README.md) | Página breve de documentación que remite a este README. |
| [`examples/`](examples/README.md) | Cuatro árboles de ejemplo para abrir como archivos locales. `vertebrates.nwk` también es uno de los ejemplos integrados. |

## 5. Formatos de entrada

Phyli reconoce el formato por el contenido, no por la extensión. El selector de archivos sugiere `.nwk`, `.newick`, `.tre`, `.tree`, `.trees`, `.treefile`, `.new`, `.enwk`, `.enw`, `.net`, `.networks`, `.nex`, `.nexus`, `.nxs`, `.con`, `.xml`, `.phyloxml`, `.json`, `.txt`, `.ph`, `.phb` y `.dnd`, y acepta archivos de hasta 60 MB.

### 5.1 Newick

```newick
((Homo_sapiens:0.10,Pan_troglodytes:0.10)95:0.20,
 (Mus_musculus:0.25,Rattus_norvegicus:0.25)88:0.15,
 Canis_lupus:0.30);
```

| Sintaxis | Significado |
|---|---|
| `(A,B)` | Grupo interno o clado. |
| `Nombre_taxon` | Etiqueta de una punta o de un nodo interno. Sin comillas, los guiones bajos se muestran como espacios. |
| `'Homo sapiens'` | Nombre entre comillas; conserva espacios, guiones bajos y símbolos tal como se escribieron. |
| `:0.25` | Largo de rama. |
| `)95:0.1` | Etiqueta interna numérica leída como soporte. |
| `)98.5/100:0.1` | Etiqueta de IQ-TREE con varios soportes; el último valor define el color y se guarda el texto completo. |
| `[95]` | Soporte entre corchetes. |
| `[&&NHX:B=95:S=human]` | Comentario NHX; `B` se lee como soporte y las demás claves aparecen en la descripción emergente. |
| `[&posterior=0.98,height=1.2]` | Anotación de BEAST o MrBayes; `posterior`, `prob`, `support`, `bootstrap` o `confidence` se leen como soporte. |
| `:0.1:85` | Soporte en el segundo campo de una rama. |
| `tree nombre = (...);` | Prefijo con nombre que escriben PAUP o MrBayes; pasa a ser el nombre del árbol. |
| `[&R] (...);` | Los comentarios antes del árbol se ignoran. |
| `;` | Fin de un árbol. Un archivo puede traer varios árboles, uno por cada punto y coma. |

Los soportes de hasta 1 se leen como probabilidades (umbrales 0,95 y 0,70); los mayores, como porcentajes (umbrales 95 y 70).

### 5.2 Newick extendido

Un nodo híbrido se escribe una vez por cada progenitor, con la misma etiqueta. El tipo de la etiqueta puede ser `H` (hibridación), `LGT` (transferencia horizontal) o `R` (recombinación).

```newick
((A:1,(B:1)#H1:0.5::0.7)x:1,
 (#H1:0.5::0.3,C:1)y:1)root;
```

Los campos de una rama son `:largo:soporte:gamma` y los vacíos se pueden saltar, así que `:0.5::0.7` es un largo de 0,5 sin soporte y con `γ = 0.7`. Phyli dibuja un árbol de base en que cada híbrido cuelga de su progenitor con mayor `γ` (o de la aparición que trae su subárbol) y agrega los demás progenitores como flechas punteadas. Una etiqueta `#` que aparece una sola vez no es una reticulación, así que el nodo conserva su nombre completo.

### 5.3 NEXUS

Phyli lee todos los bloques `TREES`, su tabla `TRANSLATE` y todas las líneas `TREE`; acepta comentarios como `[&R]`, `[&U]` o `[&lnP=...]` antes de un árbol. Los demás bloques (taxa, caracteres, supuestos) se ignoran.

```text
#NEXUS
BEGIN TREES;
  TRANSLATE 1 Homo_sapiens, 2 'Pan paniscus', 3 Gorilla;
  TREE t1 = [&R] ((1:0.1,2:0.2)[&posterior=0.93]:0.3,3:0.5);
END;
```

### 5.4 PhyloXML

Cada `phylogeny` es un árbol. Phyli lee los nombres de los clados (o `scientific_name`, `code` o `common_name` de `taxonomy`), los largos de rama (atributo o elemento) y los valores `confidence`. Las demás anotaciones de PhyloXML no se dibujan.

### 5.5 JSON

| Estructura | Lectura |
|---|---|
| Proyecto de Phyli (`"format": "phyli"`, con `newick`) | Árbol, vista, estilo, clados colapsados, colores de los clados y tabla de datos. |
| Formato de proyecto anterior, con un objeto `tree` | Árbol y los ajustes principales de la vista. |
| Árbol anidado con `name` y `children` (o `branchset`) | Largos desde `length`, `branch_length`, `len`, `distance` o `dist`; soporte desde `support`, `bootstrap` o `confidence`. |
| Lista de árboles anidados | Un árbol por elemento, con el selector en la barra superior. |

## 6. Cargar datos

| Método | Comportamiento |
|---|---|
| Diálogo **Abrir** | Elegir un archivo, soltarlo en el área, pegar texto o un enlace, abrir un ejemplo (Árbol de la vida, red de *Saccharomyces*, Vertebrados), uno de los dos ejemplos remotos de GitHub o uno de los seis últimos árboles abiertos. |
| Soltar en cualquier parte | Un archivo soltado en cualquier parte de la ventana se abre de inmediato. |
| Pegar en cualquier parte | Ctrl+V con un árbol (o un enlace) en el portapapeles lo abre, siempre que el cursor no esté en un campo de texto. |
| Archivo remoto | Un enlace `http://` o `https://`. El servidor debe permitir CORS; los enlaces «raw» de GitHub lo hacen. |
| Dirección | `#(A:1,B:1);`, `#nwk=...`, el `#z=...` comprimido que genera **Copiar enlace** o `#src=https://.../arbol.nwk`. Las mismas formas sirven después de `?`. |
| Ruta en Apache | Con las reglas de reescritura, `.../Phyli/(A:1,(B:1,C:1));`. En una red el `#` se escribe `%23`; se aceptan nombres con `/`. |

Ejemplos:

```text
https://example.org/Phyli/#(A:1,(B:1,C:1));
https://example.org/Phyli/#nwk=(A:1,(B:1,C:1));
https://example.org/Phyli/#src=https://example.org/data/network.enwk
https://example.org/Phyli/(A:1,(B:1,C:1));
```

Cuando un archivo trae varios árboles, las flechas y la lista junto al nombre del árbol pasan de uno a otro. La ventana de detalles (clic en el nombre del árbol) muestra el formato, el archivo, el origen y los conteos, y permite cambiar el título y la descripción.

## 7. Trabajar con árboles

### 7.1 Navegación

| Acción | Resultado |
|---|---|
| Rueda del mouse, pellizco o + y − | Acerca o aleja en el cursor o en el centro. |
| Arrastrar | Desplaza. En pantallas táctiles, dos dedos acercan y desplazan. |
| Botón de ajustar, F o 0 | Ajusta todo el árbol a la vista. |
| Pasar el cursor | Nombre, largo de rama, distancia a la raíz, profundidad, soporte y anotaciones. |
| Clic en una punta o en un nodo | Menú del nodo. |
| / | Va al cuadro de búsqueda. |
| Esc | Cierra menús y diálogos. |

Cuando la ventana cambia de tamaño, el árbol se vuelve a encuadrar, salvo que hayas movido la vista.

### 7.2 Menú de nodo y deshacer

| Acción | Efecto |
|---|---|
| Colapsar o expandir | Muestra el clado como un triángulo con su color. |
| Enfocar | Encuadra el clado. |
| Rotar | Invierte el orden de los hijos; el orden pasa a «Original» para que la rotación se mantenga. |
| Enraizar aquí | Ubica la raíz a la mitad de la rama que llega al nodo. |
| Ver solo este clado | Deja el subárbol como árbol nuevo (deshacer devuelve el árbol completo). |
| Quitar del árbol | Quita una punta o un clado; un padre que queda con un solo hijo se suprime y sus dos ramas se suman. |
| Renombrar | Cambia el nombre de una punta o de un nodo. |
| Copiar en Newick | Copia el clado al portapapeles. |
| Medir distancia desde aquí | Abre Análisis con esta punta como taxón A. |
| Color | Colorea el clado con uno de 8 colores u otro cualquiera. |

Cada cambio se puede deshacer y rehacer, hasta 40 pasos.

### 7.3 Enraizamiento

Enraizar por grupo externo ubica la raíz a la mitad de la rama de la punta elegida. Enraizar en el punto medio busca las dos puntas más distantes y ubica la raíz a medio camino entre ellas. En ambos casos el soporte viaja con su rama (describe una bipartición, no un nodo), una raíz antigua que queda con dos ramas se suprime uniéndolas y se conservan los colores y colapsos de los clados que no cambian. En las redes el enraizamiento está desactivado, porque las reticulaciones ya fijan la raíz.

### 7.4 Distancia entre dos puntas

La distancia suma los largos de rama del camino que pasa por el ancestro común más reciente (tal como vienen en el archivo), o cuenta ramas si el árbol no trae largos. El camino y las dos puntas quedan resaltados; con **Atenuar el resto** los demás elementos se aclaran. La vista encuadra el clado del ancestro común y el resultado aparece bajo el botón **Medir**. En una red la distancia sigue el árbol de base.

## 8. Trabajar con redes filogenéticas

| Elemento | Dibujo |
|---|---|
| Árbol de base | Ramas continuas. |
| Arista reticulada | Flecha morada punteada desde un pequeño círculo sobre el linaje donante hasta el nodo híbrido; no se dibuja a escala. |
| Nodo híbrido | Rombo blanco con borde morado. |
| Probabilidad de herencia | Etiqueta `γ` en un recuadro blanco junto a la flecha, ubicada donde no tapa otros nodos. |

| Función | Comportamiento en una red |
|---|---|
| Enraizar, quitar y ver solo un clado | Desactivados, para que las reticulaciones sigan siendo válidas. |
| Colapsar, rotar, renombrar y colorear | Disponibles. |
| Distancia | Se mide sobre el árbol de base. |
| Reticulaciones y `γ` | Cada una se puede ocultar desde el panel Estilo. |
| Exportar Newick | Newick extendido con las etiquetas híbridas y los campos `:largo:soporte:gamma`. |

## 9. Trazado, estilo y color por datos

### 9.1 Trazados y escala

| Trazado | Descripción |
|---|---|
| Escalón | Árbol rectangular con ángulos rectos. |
| Curvo | Curvas suaves entre padre e hijo. |
| Recto | Segmentos diagonales. |
| Radial | Círculo o abanico; el ángulo del abanico va de 30° a 360°. |
| Radial escalonado | Radial con arcos y tramos radiales. |
| Sin raíz | Trazado de ángulos iguales, para árboles sin raíz definida. |

En un **filograma** la profundidad es proporcional a los largos de rama y la barra de escala muestra un valor redondo con la unidad que escribas (por defecto sust./sitio). En un **cladograma** los largos se ignoran y **Puntas al mismo nivel** termina todas las hojas en una misma línea. Los árboles sin largos se dibujan como cladogramas. **Separación entre taxones** (10 a 48 px) y **Ancho del árbol** (200 a 2000 px) ajustan el dibujo.

### 9.2 Estilo

El panel Estilo fija el grosor (0,25 a 10) y el color de las ramas, el tamaño (6 a 40) y el color de los nombres, la cursiva para nombres de especies, los nombres alineados en una columna con líneas guía punteadas, los nombres de clado, los largos sobre cada rama, las marcas de los nodos internos y la forma de mostrar el soporte (puntos, números, ambos u oculto). Los puntos de soporte usan tres niveles: verde azulado desde 95 (o 0,95), amarillo de 70 a 94 y rojo bajo 70. **Restablecer estilo** devuelve estos valores a los de partida y conserva los colores de los clados.

### 9.3 Colorear por datos

Carga una tabla CSV o TSV con una columna de nombres de puntas y elige otra columna para colorear. Phyli detecta el separador, cruza los nombres sin distinguir mayúsculas, espacios ni guiones bajos, y busca sola la columna de nombres si la primera no coincide. Una columna de números con más de 8 valores distintos o con decimales se dibuja con una rampa verde azulada; cualquier otra, con hasta 5 colores categóricos, revisados para que cualquier par se distinga, también con distintos tipos de visión del color, y «Otros» para el resto. Antes de cada nombre aparece un cuadrado de color, la leyenda aparece en la ficha y en la figura exportada, y la tabla se guarda en el proyecto de Phyli.

## 10. Exportación y reproducibilidad

| Exportación | Resultado |
|---|---|
| Imagen SVG | Figura vectorial con la letra incrustada, la barra de escala y la leyenda de los datos, lista para editar en Inkscape, Illustrator o Figma. |
| Imagen PNG | 1×, 2× o 4×. Si la imagen supera los límites del navegador (16.000 px por lado o 140 megapíxeles), Phyli baja la escala y lo avisa. |
| Copiar imagen | PNG al portapapeles, donde el navegador lo permite. |
| Newick | El árbol como se ve, con tus cambios; Newick extendido si es una red. |
| NEXUS | Bloque `TAXA` y bloque `TREES` con `TRANSLATE` y anotaciones. |
| Proyecto de Phyli | Archivo `.phyli.json` con el árbol en su orden propio, la vista, el estilo, los clados colapsados, los colores y la tabla de datos (hasta 20.000 filas). |
| Copiar enlace | Pone el árbol en la dirección: legible (`#nwk=`) cuando el estilo es el de partida y el árbol es corto, comprimido (`#z=`) en los demás casos, con estilo, colores y clados colapsados. Los enlaces de la versión anterior se siguen abriendo. |

El SVG es el mejor formato para manuscritos. El proyecto es más seguro que un enlace para árboles grandes o privados.

## 11. Arquitectura del software

Phyli es una página única sin frameworks. El código dentro de `index.html` está ordenado en secciones, en este orden:

```mermaid
flowchart LR
    A[Archivo, soltar, pegar, enlace, dirección, ejemplo] --> B[Detección del formato]
    B --> C[Lector de Newick, NEXUS, PhyloXML o JSON]
    C --> D{¿Etiquetas híbridas repetidas?}
    D -- No --> E[Árbol]
    D -- Sí --> F[Árbol de base + reticulaciones]
    E --> G[Estadísticas y orden de los clados]
    F --> G
    G --> H[Trazado]
    H --> I[Dibujo SVG]
    I --> J[Búsqueda, menús y edición con deshacer]
    I --> K[SVG, PNG, Newick, NEXUS, proyecto y enlace]
```

| Sección | Responsabilidad |
|---|---|
| Utilidades | Funciones del DOM, formato de números, almacenamiento seguro, portapapeles e íconos. |
| Lectura | Detección del formato, lector de Newick sin recursión con la posición de los errores, anotaciones, NEXUS, PhyloXML y JSON. |
| Operaciones del árbol | Pliegue de redes, estadísticas, orden de los clados, escritura en Newick y NEXUS, enraizamiento, punto medio, distancias, quitar, extraer, rotar y copias para deshacer. |
| Tabla de datos | Lectura de CSV y TSV, cruce de nombres y escalas de color. |
| Trazado | Coordenadas rectangulares, radiales y sin raíz, clados colapsados y ubicación de las etiquetas. |
| Dibujo | Capas SVG (guías, ramas, reticulaciones, clados colapsados, soporte, nodos, largos, camino, nombres y marcas) y barra de escala. |
| Vista | Zoom, desplazamiento, ajuste (esquivando la ficha y los controles), enfoque y centrado. |
| Aplicación | Estado, apertura, varios árboles, deshacer y rehacer, y las acciones de edición. |
| Interfaz | Paneles, controles, ficha, descripciones emergentes, menú de nodo, listas de taxones, búsqueda, diálogos, ayudas, idiomas y atajos. |
| Exportación y dirección | SVG, PNG, Newick, NEXUS, proyecto, enlaces para compartir y lectura de árboles desde la dirección, compatible con la versión anterior. |
| Traducciones | Textos en español, inglés y portugués, incluida la guía. |

La página incluye LZString 1.4.4 (licencia MIT) para los enlaces comprimidos y Atkinson Hyperlegible Next (SIL Open Font License 1.1).

## 12. Despliegue

### 12.1 Alojamiento estático

Copia `index.html` en cualquier carpeta web. Los árboles en la dirección después de `#` y los enlaces para compartir funcionan sin reglas en el servidor.

### 12.2 GitHub Pages

GitHub Pages sirve la página directamente. Usa las formas con `#`, porque GitHub Pages no aplica las reglas de Apache. Si la aplicación se publica desde su propio repositorio, agrega un archivo vacío `.nojekyll`.

### 12.3 Apache bajo `/Phyli/`

El archivo `htaccess` envía a `index.html` toda ruta que no sea un archivo real, así un árbol se puede escribir en la ruta:

1. Renombra `htaccess` como `.htaccess`.
2. Revisa que `mod_rewrite` esté activo y que la carpeta permita `AllowOverride FileInfo` (o `All`).
3. Mantén `RewriteBase /Phyli/` si la aplicación vive en `/Phyli/`; si no, cámbialo.
4. En una red escrita en la ruta, escribe `#` como `%23`.

`AllowEncodedSlashes NoDecode` no es válida dentro de `.htaccess` (Apache responde con un error interno del servidor). Phyli no la necesita; si algún despliegue requiere barras codificadas, la directiva va en la configuración del servidor virtual.

## 13. Privacidad y manejo de datos

Los archivos se leen en el navegador y no se envían a ninguna parte: no hay backend. La página no hace pedidos a terceros; los únicos pedidos de red son los archivos remotos que la persona abre. El navegador guarda, en su almacenamiento local, el idioma elegido y el texto de los seis últimos árboles abiertos (hasta 400.000 caracteres cada uno), que se borran desde **Abrir** con **Borrar lista**. Un enlace para compartir lleva el árbol dentro de la dirección, así que no conviene usarlo con árboles privados.

## 14. Rendimiento

La lectura, las estadísticas, el trazado y el dibujo son lineales en el número de nodos, y el lector no usa recursión, así que los árboles en peine de miles de niveles no agotan la pila. En Chrome, en un computador actual, un árbol de 5.000 puntas se abre en cerca de un segundo y uno de 20.000 puntas en cerca de dos. Sobre 3.000 puntas, Phyli omite la capa invisible que agranda las zonas de clic, para aliviar el dibujo. Los árboles muy grandes igual generan muchos elementos SVG y sus nombres solo se leen al acercar.

## 15. Compatibilidad con navegadores

Phyli usa funciones estándar del navegador (SVG, Canvas, Blob, File, Fetch, `dialog`, portapapeles donde está disponible y almacenamiento local). Está pensada para versiones actuales de Chrome, Edge, Firefox y Safari en computadores, tabletas y teléfonos. Esta versión se probó en Chrome.

## 16. Limitaciones conocidas

1. Los dialectos de Newick varían; algunas anotaciones poco comunes pueden requerir limpieza antes de cargar.
2. PhyloXML: solo se leen nombres, largos de rama y valores `confidence`. NEXUS: solo los bloques `TREES`.
3. Enraizar, quitar y ver solo un clado no están disponibles en redes, y las distancias siguen el árbol de base.
4. Los árboles muy grandes son pesados de dibujar y sus nombres se superponen hasta acercar.
5. La carga remota depende de la política CORS del servidor que publica el archivo.
6. Los enlaces para compartir tienen los límites prácticos de largo de navegadores y servidores.
7. Los árboles escritos en la ruta necesitan las reglas de Apache; las formas con `#` no.
8. Los dos ejemplos remotos vienen de repositorios de GitHub de terceros (`veg/phylotree.js` y `JuliaPhylo/PhyloNetworks.jl`, rama `master`); necesitan conexión y dejan de funcionar si esos archivos se mueven.
9. Copiar la imagen al portapapeles depende del navegador.

## 17. Lista de validación

### Datos

- [ ] Abrir los tres ejemplos integrados y los dos remotos.
- [ ] Abrir archivos `.nwk`, `.nex`, `.xml` y `.json`, desde el diálogo y soltándolos en la ventana.
- [ ] Pegar un árbol con Ctrl+V fuera de cualquier campo de texto.
- [ ] Pegar un Newick con un error y revisar la línea, la columna y el fragmento.
- [ ] Abrir un archivo con varios árboles y pasar de uno a otro.

### Árboles

- [ ] Buscar un taxón dentro de un clado colapsado.
- [ ] Colapsar, rotar, enraizar, ver solo un clado, quitar, renombrar, copiar y colorear desde el menú de un nodo, y deshacer cada paso.
- [ ] Enraizar por grupo externo y por punto medio.
- [ ] Medir una distancia con y sin largos de rama.
- [ ] Colorear las puntas con una tabla CSV (columna categórica y numérica).

### Redes

- [ ] Revisar reticulaciones, nodos híbridos y etiquetas `γ`.
- [ ] Ocultar y mostrar reticulaciones y `γ`.
- [ ] Exportar y volver a abrir el Newick extendido.

### Vistas y exportación

- [ ] Probar los seis trazados, filograma y cladograma, los tres órdenes y los controles de tamaño.
- [ ] Exportar SVG, PNG a 1×, 2× y 4×, Newick, NEXUS y el proyecto, y volver a abrir el proyecto.
- [ ] Abrir un enlace para compartir en otra pestaña y un enlace hecho con la versión anterior.
- [ ] Cambiar entre español, inglés y portugués con un árbol abierto.
- [ ] Abrir la página en un teléfono.

## 18. Cita, licencia y créditos

La aplicación incluye la siguiente cita del trabajo original:

> Mardones Aguilar, R. I. N., Villalobos Cid, M. J., & Universidad de Santiago de Chile, Facultad de Ingeniería, Departamento de Ingeniería Informática. (2006). *Desarrollo de aplicación en línea para la interacción y visualización de árboles filogenéticos*. Universidad de Santiago de Chile.

El panel Acerca de indica que el proyecto se distribuye bajo **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)**. El repositorio declara la misma licencia en [`LICENSE.md`](LICENSE.md), y [`CITATION.cff`](CITATION.cff) entrega los metadatos de citación de la versión web (Mardones Aguilar, Villalobos Cid y Kessi-Pérez, 2026), y pide reconocer también el trabajo original de 2006.

Créditos actuales de continuidad, documentación y desarrollo web:

| Persona | Contacto |
|---|---|
| Manuel Villalobos Cid | [manuel.villalobos@usach.cl](mailto:manuel.villalobos@usach.cl) |
| Rodrigo Mardones Aguilar | [rodrigo.mardones.a@usach.cl](mailto:rodrigo.mardones.a@usach.cl) |
| Eduardo Kessi-Pérez | Universidad de Santiago de Chile |

Contexto institucional: Universidad de Santiago de Chile, Facultad de Ingeniería, Departamento de Ingeniería Informática.
