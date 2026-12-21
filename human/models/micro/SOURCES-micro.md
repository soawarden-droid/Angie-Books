# Micro-scale assets — sources, licences, real vs reconstruction

Built 2026-12-21. All GLBs use vertex colours (`COLOR_0`, RGBA) with white
PBR base colour — enable `vertexColors` in three.js. Each GLB also carries
this provenance in `asset.extras` and per-mesh `extras` (`real: true/false`).
Rebuild script: `build_micro.py` in this folder (inputs were in
`/tmp/human-real/`; ribosome mmCIF re-downloadable from the URL below).

| File | Size | Triangles | Vertices | Bounds (units) | Real? |
|---|---|---|---|---|---|
| `dna.glb` | 1,389,788 B (1.33 MiB) | 47,584 | 29,116 | x ±0.559, y −1.022…1.023, z ±0.511 | **REAL coordinates** |
| `neuron.glb` | 1,874,540 B (1.79 MiB) | 51,116 | 44,802 | x ±0.921, y ±1.304, z ±0.121 | **REAL tracing** (radius exaggerated, see below) |
| `organelle.glb` | 1,726,240 B (1.65 MiB) | 66,376 | 33,113 | x ±1.051, y ±1.100, z ±1.054 | **REAL structure** (surface derived from atoms) |
| `cell.glb` | 304,804 B (0.29 MiB) | 11,520 | 5,766 | x −1.298…1.277, y −1.095…1.050, z −1.178…1.162 | **RECONSTRUCTION ONLY — not real data** |

Verified: all four parse with pygltflib and trimesh, finite vertices,
0 degenerate triangles. QA contact-sheet render checked visually
(DNA helix / neuron tree / two-subunit ribosome / translucent cell shell).

---

## dna.glb — REAL

- Source: RCSB PDB **1BNA**, "Structure of a B-DNA dodecamer",
  5′-d(CGCGAATTCGCG)-3′ duplex (12 base pairs), X-ray diffraction, 1.90 Å.
  Drew et al., *Proc. Natl. Acad. Sci. USA* 78:2179 (1981), PMID 6941276.
- URL: https://www.rcsb.org/structure/1BNA
- Licence: **CC0** (RCSB PDB data).
- Build: 486 atoms (80 waters removed), ball-and-stick. Atom spheres coloured
  by element (C slate, N blue, O red, P orange); 544 bond cylinders inferred
  by distance < 1.92 Å, coloured by base (A green, T red, G sky-blue,
  C yellow). Centred, PCA long axis rotated to +Y, scaled to 2.0 units tall
  (2.04 with atom radii). Coordinates otherwise untouched — real geometry.

## neuron.glb — REAL

- Source: Allen Institute **Cell Types** database, human neuron specimen
  **545612828**, name **H16.03.010.13.05.03**, middle temporal gyrus,
  layer 3, spiny dendrite type, apical intact, "full" reconstruction
  (donor H16.03.010, 48 yrs — see `allen-best.json` metadata from download).
- URL: https://celltypes.brain-map.org/experiment/electrophysiology/545612828
- Licence: **Allen Institute Terms of Use — noncommercial use with citation**
  (not CC BY). Keep attribution; do not use commercially without permission.
- Build: SWC 30,272 nodes (1 soma, 10,978 axon type 2, 10,558 basal
  dendrite type 3, 8,735 apical dendrite type 4). Centreline simplified with
  Ramer–Douglas–Peucker (ε = 1.2 µm) to 3,153 tube segments (6-sided),
  branch joint spheres, soma sphere (SWC radius 10.04 µm).
  Colours: axon amber, basal dendrite teal, apical dendrite indigo,
  soma pink. Original x-axis (apical direction) mapped to +Y so the apical
  dendrite points up; centred; longest extent (1,347 µm) scaled to 2.6 units.
  The tracing is naturally flat (z extent only 122 µm) — that is the real
  slice geometry, not a bug.
- Honest caveat: **centreline is real; tube radius is exaggerated** for
  visibility — display radius = (1.4 + 2.2·√r_µm) µm instead of the true
  sub-micron radii; soma display radius max(real×1.15, 0.042 units).

## organelle.glb — REAL (human 80S ribosome)

- Source: RCSB PDB **6QZP**, "High-resolution cryo-EM structure of the
  human 80S ribosome", *Homo sapiens*, cryo-EM 2.9 Å, EMDB-3883.
  Natchiar et al., *Nature* 551:472–477 (2017), doi:10.1038/nature24482.
- URLs: https://www.rcsb.org/structure/6QZP ·
  download used: https://files.rcsb.org/download/6QZP.cif.gz (4.8 MB)
- Licence: **CC0** (RCSB PDB / EMDB data).
- Build: all 219,527 atoms splatted into a 4.0 Å density grid, Gaussian
  blurred, surface extracted with surface nets (iso 0.55). Vertex colour by
  dominant nearby atom class: 60S rRNA orange, 60S protein amber,
  40S rRNA sky-blue, 40S protein violet (auth chains L* = 60S, S* = 40S).
  Centred, longest extent scaled to 2.2 units (real extent ≈ 284×300×285 Å).
  Surface is derived from real coordinates — smoothed, so fine atomic detail
  below ~4 Å is not represented. Mesh is not watertight (internal cavities /
  separate density islands), fine for rendering.

## cell.glb — RECONSTRUCTION ONLY (not real data)

- No real whole-cell mesh was used. Researched option: OpenOrganelle /
  CellMap (Janelia COSEM) FIB-SEM segmentations, e.g. `jrc_hela-2`, are
  **CC BY 4.0** (Xu et al., *Nature* 599:147–151, 2021;
  https://openorganelle.janelia.org) but are multi-GB zarr/N5 volumes;
  extracting one HeLa cell membrane mesh was not feasible in this pass.
  Allen Cell Explorer hiPSC segmentations are noncommercial-terms data.
- What this file is: an irregular translucent ellipsoid membrane shell +
  nucleus envelope + nucleolus, generated procedurally for scale/context
  only. Mesh/node names say `RECONSTRUCTION_not_real_data`, GLB extras say
  `real: false`. **Label it "reconstruction" wherever shown, or replace it**
  with an OpenOrganelle membrane extraction later. Alpha-blended,
  double-sided materials.
