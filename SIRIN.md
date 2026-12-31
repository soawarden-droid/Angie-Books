# Sirin Universe — roadmap and source ledger

Sirin is the real-sky explorer inside Angi chat. Rule for every stage:
**most accurate, beautiful, modern, real pictures and real data, simple words.**
No fake pictures presented as real. Every claim carries its source and date.
A stage is done only when the exact tap is proven at phone size.

## Stages

- **Stage 1 (v84, done)** — Solar System with real NASA/JPL Kepler positions,
  Milky Way, near stars, both-phones shine sync.
  Proof: positions computed from JPL elements; tap a world to fly close.
- **Stage 2 (v85–v86, done)** — Fly-close Sun, stars, Sagittarius A* black
  hole, planets; theory panels; accuracy fixes (opens paused on today,
  2026 moon counts: Jupiter 115, Saturn 293, Uranus 29).
- **Stage 3 (v87, this stage)** — Earth Deep Zoom + real Moon/Saturn +
  secret GPS dots.
  - Earth globe: NASA Blue Marble day + NASA VIIRS night lights, blended by
    the real Sun position for this minute (real terminator, real night).
  - Pinch past the globe → real map: Esri satellite + names/roads,
    OpenStreetMap streets, Esri night map. Country → sea → city → streets →
    buildings. Search a place; tap a place for name, local time, live weather.
  - Live layers: ISS position (wheretheiss.at), earthquakes (USGS).
  - Moon close: NASA LRO WAC mosaic, today's real phase, rocks + temperature.
  - Saturn and all planets: real picture maps (Solar System Scope, CC BY 4.0,
    made from NASA photos); Saturn rings with Cassini Division and shadows.
  - Secret GPS dots: off by default, each phone taps Share and allows GPS
    itself (nobody can turn it on hiddenly — browsers do not allow it, and we
    would not). Independent per person: whoever shares, the other sees that
    dot; distance shows when both are fresh. Coordinates are encrypted on the
    phone (AES-GCM; key derived by PBKDF2 from the shared secret code already
    on that phone) — the server stores only locked text, latest dot only,
    deleted on Stop and after 5 minutes of silence. No history, no logs of
    coordinates, visible only inside Sirin after PIN unlock; lock/background
    hides dots and pauses sharing. Sharing wish is remembered per phone and
    auto-resumes when Sirin opens if browser permission was already granted.
    Honest limit: web GPS works while Angi is open; a closed app's dot goes
    stale and is deleted within 5 minutes. No background tracking.
  - Proof: unit tests (Sun/Moon math, map math, crypto: server payload has no
    readable coordinates, wrong code cannot decrypt), phone-size screenshots
    of every screen, live version + books + chat-lock checks after publish.
- **Stage 3.5 (v89, done)** — Live vector map engine: MapLibre GL JS
  (GPU, lazy-loaded only when the map opens) rendering OpenFreeMap vector
  tiles (OpenMapTiles schema, OpenStreetMap data) — sharp street/shop/POI
  names at every zoom, 3D buildings with real heights (tilt with two
  fingers or the 3D button), compass, scale bar. Satellite = Esri World
  Imagery under the same vector names with glass 3D buildings; Night =
  same vector map recoloured dark. Live overlays: ISS + trail
  (wheretheiss.at), earthquakes (USGS), rain radar (RainViewer, new every
  10 minutes, time shown). Tap a shop/place name to learn it. Canvas tile
  map remains as honest fallback if the library or WebGL fails.
  Switch words are secret hints only: 🍎 Apple = on, 🍊 Orange = off —
  no On/Off/location/share/name labels anywhere.
  Proof: Node harness on the real code (style build from live liberty
  style, layer switching, night paint + restore, overlays, secret dots
  removed on close, Apple/Orange panel) 29/29, MapLibre style-spec
  validation clean, syntax clean. No headless browser in the build VM
  (Chrome policy-blocked), so phone screenshots are Zain's tap.
- **v96 mutual-dot fix** — Apple heartbeats the newest encrypted dot every
  20 seconds while Angi is open in front, even when the phone is perfectly
  still (a still phone may send no new GPS tick, and the dot used to expire
  after 5 minutes while Apple still showed). A failed send retries on the
  next heartbeat instead of waiting out the throttle. The other phone's dot
  is also polled in Solar/Galaxy view, not Earth view only. Privacy rules
  unchanged: latest dot only, no history, Orange/background deletes it,
  each phone must tap Apple and allow itself.
- **Stage 4 (next)** — Real stars deep: spectra and HR diagram in simple
  words, star sizes compared honestly, exoplanets from the NASA Exoplanet
  Archive (real list, real distances), Mars close with NASA Mars Trek tiles
  (same road as Moon Trek), Jupiter's moons. Proof: archive query returns
  real rows; Mars tiles load; counts shown match the archive on that date.
- **Stage 5** — Deep sky: real telescope pictures (NASA/ESA Hubble, JWST)
  with honest scale, nebulae and galaxies near us, cosmic distance ladder.
  Proof: each picture credited with telescope + date; no AI pictures.
- **Stage 6** — Earth deeper: 3D buildings where open data exists, live
  clouds from NASA GIBS daily imagery with the picture date shown (only if a
  fresh daily layer verifies), aurora forecast, tide/sunrise for a tapped
  place. Proof: date label matches the imagery date; never call it "live"
  unless it is.
- **Later, only if Zain orders** — anything that shares more between the two
  phones. GPS sharing already follows his exact rule; nothing new is shared
  without a new order.

## Source ledger (verified live 2026-12-20, each URL actually loaded)

| Source | Used for | Verified | Terms / credit shown in app |
|---|---|---|---|
| NASA GIBS BlueMarble_NextGeneration tiles | Earth day globe | 200, CORS `*`, 512px tiles, grid z2=5×3 span 72° | NASA; "NASA Blue Marble" |
| NASA GIBS VIIRS_CityLights_2012 tiles | Earth night lights | 200, CORS `*` | NASA; "NASA VIIRS (2012)" |
| NASA Moon Trek LRO_WAC_Mosaic_Global_303ppd_v02 | Moon close | 200, CORS `*`, 256px tiles, z2=8×4 | NASA LRO / Moon Trek |
| Esri World_Imagery + World_Boundaries_and_Places + World_Transportation | Satellite map to buildings | 200, CORS `*`, z18 tile loads | "Esri, Maxar, Earthstar Geographics" + not-live label |
| OpenStreetMap tiles | Streets map | 200, CORS `*` | "© OpenStreetMap contributors" |
| Esri Canvas World_Dark_Gray_Base/Reference | Night map | 200, CORS `*` | "Esri, HERE, Garmin, OpenStreetMap contributors" |
| Open-Meteo geocoding | Place search | 200, CORS `*` | Named in place panel |
| Open-Meteo forecast | Live weather (first try) | 429 from the build VM's shared IP; graceful fallback | Named when used |
| MET Norway locationforecast | Live weather (fallback; already used by Angi books) | 200, CORS `*` | Named when used |
| Nominatim reverse | Tap-place name | 200 | "Name: OpenStreetMap" |
| wheretheiss.at | ISS live position | 200, CORS `*` | Named in panel |
| USGS earthquake feed 2.5_day | Earthquakes | 200, CORS `*` | Named in panel |
| MapLibre GL JS 4.7.1 (unpkg, jsdelivr fallback) | Live vector map engine | 200, CORS `*` | BSD-3; loaded only when map opens |
| OpenFreeMap liberty style + planet vector tiles | Streets/night, 3D buildings, POI names | 200, CORS `*`, tile z14 loads, style-spec valid | "OpenFreeMap © OpenMapTiles, data © OpenStreetMap contributors" |
| RainViewer weather-maps API + radar tiles | Live rain radar | 200, CORS `*`, tile loads | Named in rain panel with radar time |
| Solar System Scope textures via Wikimedia Commons | Planet picture maps + Saturn ring | All 11 files downloaded, resized to 1024px, kept in `/assets` | CC BY 4.0; credited in planet panels |

Dropped after checking (never faked):
- NASA GIBS daily MODIS true-color: recent dates returned 404 from here, so
  no "today's clouds" claim is made. Revisit in Stage 6.
- VIIRS_Black_Marble layer name: 400 in EPSG:4326; the verified night layer
  is VIIRS_CityLights_2012, labelled with its year.
- OpenFreeMap: loads, but vector rendering needs a heavy library; raster
  OSM/Esri tiles keep the app light and offline-friendly.
- BigDataCloud reverse geocode: 400; Nominatim used instead.
- Solar System Scope direct download: bot-wall (202) from the build VM;
  same CC BY 4.0 files fetched from Wikimedia Commons instead.

## Honest limits (shown in the app in simple words)

- Satellite photos are **not live** — usually a few years old; some places
  newer, some older. Streets/buildings appear where photos and map data exist.
- Night lights picture is from 2012; the day/night line is real for now.
- Moon phase math is accurate; the Moon picture is a mosaic map, and we
  always see the same face.
- Planet picture maps are made from real NASA photos; small unmapped gaps in
  some maps are filled by the texture maker (their own note). Colours are a
  little stronger than true colour.
- GPS: only while Angi is open, only after that phone's own tap + permission,
  latest dot only, deleted on Stop / after 5 silent minutes.

- **v90 fix (2026-12-20)** — Apple/Orange pill could not be found / did not
  start: pill no longer hides in full-screen, sits big at bottom-left clear
  of the info card (map + globe); Apple shows only when really asking/live
  (a saved wish alone shows Orange, so a tap starts instead of stopping);
  tapping Apple asks GPS at once (permission + first dot), flies to the live
  dot on the streets map, Orange stops and deletes. Labels stay only
  🍎 Apple / 🍊 Orange.
- **v91 fix (2026-12-20)** — Information panel took half the screen: now
  hidden by default in Solar System / Milky Way / Near Stars / Earth globe /
  Map / Moon, so the whole screen is sky or map with zoom. Small **i**
  button in the side tools shows it, tap i again (or ✕, or tap empty
  sky/map) hides it. Tapping a planet/star/place still shows its
  information. View recentres to true screen centre when info is hidden.
- **v92 Sun's journey (2026-12-20)** — Zain: the Sun is not stationary.
  New 🌀 Sun's journey toggle in Sirin: Sun flies forward, planets chase it
  and draw helical (corkscrew) trails from real NASA/JPL positions; arrow
  toward Vega (solar apex) labelled 828,000 km/h. Info in simple words:
  230 km/s around the Milky Way, one galactic year ≈230M years, ~20 orbits
  in the Sun's life, bobbing through the disc; honest note that galactic
  travel is roughly toward Cygnus, apex near Vega, and the helix pitch is
  compressed (real ≈48 AU per Earth year). Respectful Surah Ya-Sin 36:38
  note: the Sun runs toward its appointed term. Sun-close panel links here.
  Proof: Node harness on real code 12/12 (flat/trail draw, helix segments,
  Vega label, toggle/mode behaviour, speed math), inline scripts parse.
- **v93 Qur'an parallels (2026-12-20, Zain's permission)** — science + Qur'an
  side by side wherever related in Sirin, respectful, Saheeh International
  translation of the meaning, honest where scholars differ: Solar 21:33
  (orbits swimming), Galaxy 51:47 (expanding heaven + Hubble), Stars/Map
  16:16 (landmarks + star guidance), Sun journey 36:38 + 36:40, Sun close
  10:5 (diya shining vs nur derived light), Moon 36:39 (phases, old date
  stalk) + 10:5, Earth 21:30 (water every living thing), planets 21:33,
  Sirius 53:49 (named in Qur'an), Black hole 81:15–16 with honest note
  (classical tafsir: stars/planets that run and disappear; black-hole
  reading not claimed as definite). Proof: harness 11/11 panels.
- v94: Apple/Orange pill moved out of Earth page to a fixed body-level
  button (z-1700, big, bottom-left) — visible in every Sirin view
  (Solar, Galaxy, Near Stars, Earth, Moon, full-screen), including after
  closing Earth back to the solar system; hides only when Sirin closes.
  Tapping Apple from Solar/Galaxy opens the Earth map and flies to the
  live dot. Info panels sit above the pill. Proof: harness 8/8.

- **v95 place details (2026-12-20)** — Zain: details general to smallest.
  Tapping any place, the pin, the 🍎 Apple dot (also right after tapping
  Apple), or the 💗 dot now shows the whole hierarchy from Nominatim
  reverse geocode at zoom 18: continent → country → province/state →
  region → state district → county/district → municipality →
  city/town/village/hamlet → city district → suburb → neighbourhood →
  residential area → street → place/building → house number → postcode
  (only levels that exist, duplicates removed), exact coordinates
  (6-decimal + degrees/minutes/seconds, copy button), accuracy/height/
  speed for the live dot, and 📖 History & about from the nearest
  Wikipedia article (settlement article preferred, distance shown,
  honest label). Panel grows taller (62%) for details, still hides with
  ✕/i/tap-away. Results cached per ~11 m cell; lookups only on tap.
  Switch labels stay only 🍎 Apple / 🍊 Orange. Proof: harness 10/10
  (hierarchy order, street/house, history pick, DMS, dedupe, cache).

- **v146 worldwide deep-zoom fix + Earth Today (2026-12-26)** — Zain: zooming
  Germany to ~100 m froze/crushed, slow open. Root causes in code: auto-pitch
  `easeTo` inside the map `move` handler restarted tilt on every move event
  and fought the fingers at high zoom; terrain + hillshade always on;
  antialias + uncapped DPR (3M px/frame with 3D buildings); 30 fps canvas
  loop running behind MapLibre; map engine preload competing with globe
  textures on open; no load timeout/watchdog (stuck loading possible);
  version tags skewed (footer v139 / app v142 / sw v145). Fixes: pitch once
  on moveend, DPR cap 1.5, antialias off, terrain/hillshade/3D pruned by
  zoom+layer+pitch, no RAF burn in map mode, idle-deferred preload, instant
  local Earth picture then NASA upgrade, 9 s CDN/style timeouts + 15 s
  watchdog to canvas fallback with one-tap retry, versions synced v146.
  Germany close photos: Berlin Geoportal TrueDOP summer 2025 20 cm
  (dl-de/zero-2.0) + Bavaria DOP20 20 cm (CC BY 4.0) WMS layers inside
  bounds at close zoom, date credited on screen; Esri World Imagery z18/19
  verified worldwide (Berlin, Munich, Kabul, Tehran, New York, Dubai,
  Tokyo, Sydney; ocean/jungle tiles honestly near-blank). EOX Sentinel-2
  cloudless rejected for close zoom: 10 m, max ~z14, 2018+ CC BY-NC-SA.
  **🌍 Earth Today** (info hidden until tap, auto-fetch, no manual update):
  NASA EPIC/DSCOVR newest full-Earth picture + real date/age (red if old),
  NASA EONET open fires/storms/volcanoes (tap flies map there), NASA GIBS
  VIIRS NOAA-20 yesterday true-colour clouds layer (☁️ Yesterday; MODIS
  Terra/SNPP daily tiles 404 from here, NOAA-20 + Aqua verified 200).
  Cached by date on phone, last-good fallback with age. No new cron:
  in-app auto-fetch; existing angi-health-watch can check the door.
  Proof: sirin-earth harness 32/32 + earth-today checks, sirin-age 12/12,
  chat-core 33/33, contracts 46 pass (1 pre-existing fail: daily pause set
  has 2 books, test expects 4). No headless Chrome in VM (policy-blocked),
  so no phone screenshots — Zain's real-phone verdict owed.

- **v147 newest pictures (2026-12-26, Zain: be so new, big companies/AI
  data centres, recent month of 2026)** — verified live that night:
  Clouds now = five weather satellites every 10–15 min (~1 km):
  GOES-East/West GeoColor + Himawari IR via NASA GIBS (actual picture
  2026-12-26T17:50Z, ~48 min old, layer-time-actual header read for
  honest age), Meteosat MTG GeoColour + Indian Ocean natural colour via
  EUMETView WMS (CC BY 4.0, CORS *; Kabul/Tehran = Indian Ocean sat),
  over NASA VIIRS today (default time = 2026-12-26, no longer
  yesterday). Recent = Copernicus Sentinel-2 10 m, clearest scene of
  last 30 days, keyless mosaic via Microsoft Planetary Computer
  (register POST CORS * verified; newest Kabul scene 2026-12-23).
  Night lights: daily Black Marble gap-filled (actual 2026-11-02)
  replaces 2012 City Lights (fallback only), labelled Nov 2026.
  Esri Wayback newest release 2026-12-17 (release date ≠ photo date;
  per-place capture dates vary, often years) — satellite layer stays
  Esri current. Paid-only roads (no signup/spend without Zain):
  Planet from $110/mo (3 m daily, 50 cm tasking $6–12/km²), Vantor/
  Maxar + Airbus 30 cm ~$10–25/km², SkyFi single images from $15,
  Umbra/ICEYE/Capella radar ~$675+/scene, Google Earth Engine free
  noncommercial + AlphaEarth embeddings (account + code, annual 10 m
  AI vectors, not pictures). Truth kept: no free Dec-2026 street
  photos exist; clouds minutes/1 km, Sentinel days/10 m, streets
  sharpest/oldest. Daily hunt cron `sirin-source-hunt-daily` checks
  for newer free roads + broken layers, quiet unless real change.

- **v148 speed (2026-12-26, Zain phone screenshots)** — grey "Map data
  not yet available" tiles were Esri z19 placeholder tiles where no
  photo exists (measured: rural Afghanistan z19 = 2.5 KB placeholder,
  z18 = real photo). Satellite source capped z18 + overzoom stretch,
  DOP z19, Recent z14, canvas caps matched, canvas streets/night back
  to 256px tiles. Service-worker tile cache (photo/vector/label hosts,
  cache-first 7 days, bounded ~900, survives version updates; live
  clouds/rain never cached). Idle low-priority prefetch of next zoom
  ring (satellite 3x3 + vector 2x2, skipped on save-data/2G).
  Adaptive pixels: fps watch during pinch, drop to DPR 1.0 if <24fps,
  restore when idle. 3D buildings hidden mid-pinch, rise on settle.
  Label diet: tiny POI/street names only when close. Eye becomes
  "👁 Tools" pill when tools hidden. Measured tile bytes: Esri photo
  16-28 KB, OpenFreeMap vector Berlin z14 238 KB / Kabul 112 KB
  (the real bottleneck — tile bytes, not language; MapLibre is GPU).
  No API key used or stolen; a free MapTiler key Zain creates himself
  and pastes inside Angi remains an option, not done.

- **v149 (2026-12-26)** — Smooth continuous Earth zoom: damped finger target + inertia, focal point under fingers, globe crossfades into map (hard 2.35x jump removed), pinch-out reverses same road, double-tap smooth step, transition watchdog. Jagged stepped night edge fixed: lower-zoom NASA picture underlay under sharp tiles + polar row stretch + wider terminator blend. Black Hole practical lab: throw rock/star/light/ship by slingshot drag or buttons, gravity integration (orbit/slingshot/spaghettification/tidal stream/disk heating), light bends/loops photon ring and cannot escape horizon, escape cone, two clocks with rate sqrt(1-Rs/r) + redshift. Wormhole fly-through tunnel, honest theory-only panel (Einstein-Rosen, exotic matter, none seen). Simulation labelled, EHT 2022 credited. Phone verdict owed.

- **v150 source-hunt repair (2026-12-27)** — Daily hunt health check
  03:00Z: GOES-East picture 02:00Z, GOES-West 02:10Z, Himawari IR
  02:20Z (all 200, CORS *), EUMETView MTG + Indian Ocean 200,
  Planetary Computer Sentinel-2 register + Kabul tile 200 (newest
  Kabul scene 2026-12-26, clearest 2026-12-23), Esri World Imagery
  Kabul z14/z18 200, OpenFreeMap liberty 200. Two faults found and
  repaired: (1) NASA VIIRS "today/default" rolls at midnight UTC
  before overflight — Kabul tile was a blank placeholder at 03:00Z
  while 2026-12-26 was real; VIIRS underlay now pinned to yesterday
  UTC (newest complete day, ~375 m) and labelled yesterday, weather
  satellites (minutes, ~1 km) stay on top. (2) Night lights: SNPP
  Black Marble stopped at 2026-11-02; switched to NOAA-21 gap-filled
  daily Black Marble, actual picture 2026-12-25 (200, CORS *, brighter
  than NOAA-20 same-day), SNPP/2012 fallbacks kept, label "newest
  daily (about 2 days old)". Hunt: Esri Dec 2026 Nearmap 20 cm (50 US
  cities) + Airbus 30 cm (350+ cities) are flowing into the current
  World Imagery road already used — no new road needed; NISAR /
  Sentinel-1 radar are not keyless picture tiles; no newer free
  legal road found. Truth kept: no free Dec-2026 street photos;
  clouds minutes/1 km, Sentinel days/10 m, streets sharpest/oldest.

- **v155 real star depth (2026-12-27, Zain order after SpecCLIP card)** —
  SpecCLIP Catalog II (Deng et al., arXiv:2612.41001, 24 Dec 2026):
  Bayesian distances for 1.37B Gaia DR4 stars, clean sample
  364,026,465; catalog at nadc.china-vo.org/data/specclip (Table/ADQL/
  download, authentication may be required) — no small public sample
  was practically reachable without NADC access, so NO SpecCLIP data
  is claimed in-app. Shipped sample `data/real-stars.json` (1,400
  stars, ~64 KB, lazy-loaded only when Galaxy opens): ESA Gaia DR3
  TAP (gaiadr3.gaia_source, bright G<5.0 + near parallax>80 mas by RA
  chunks, parallax_over_error>3, dist_ly=3261.563776/parallax_mas;
  794 stars) + HYG Database v4.1 (Hipparcos/Yale/Gliese) filling
  bright/near sky Gaia rate-limit missed (606 stars, incl. Proxima
  4.227 ly, Barnard's 5.948 ly; Sirius 8.601, Vega 25.04). Per-star
  source flag g/h shown in tap card; names from HYG proper names.
  Directions true (RA/Dec -> galactic J2000 rotation), radial depth
  soft-log compressed (order/direction true, spacing compressed,
  said in info). Pinch galaxy->home: real stars fade in around Sun,
  near drift past faster (parallax), tap bright star -> name,
  distance, light-travel years, source. Fake near-star labels removed.
  Proof: sirin-stars.test.js (data, known stars, transform, draw
  harness phone-size hits), sirin-earth/age, chat-core, contracts
  46 pass / 1 known pause fail. No headless Chrome in VM — Zain
  phone pinch/tap verdict owed.

- **v156 Sirin Knowledge Stage 1 (2026-12-27, Zain order: frontier, thrilling,
  realistic)** — 📚 Knowledge chip inside Sirin: whole-screen cosmic shelf
  (Physics / Universe / Chemistry / Mathematics / New Research / Lecturers),
  search, honest counts. 16 open books: OpenStax Astronomy 2e, University
  Physics 1–3, College Physics 2e, Chemistry 2e, Atoms First 2e, Calculus
  1–3, Algebra & Trigonometry 2e (CC BY-NC-SA, credit on card), LibreTexts
  phys/chem/math libraries (CC BY-NC-SA), Feynman Lectures link-only (free to
  read at Caltech, nothing copied). 14 lecturers, YouTube channel IDs verified
  by web search 2026-12-27 (3Blue1Brown, PBS Space Time, Veritasium,
  Kurzgesagt, Numberphile, Sixty Symbols, Anton Petrov, Professor Dave,
  Organic Chemistry Tutor, Khan Academy, Royal Institution, World Science
  Festival — latest lecture by YouTube RSS, youtube-nocookie embed + YouTube
  fallback; MIT OpenCourseWare + Periodic Videos handle-verified, link-only
  because channel ID not confirmed). Live strip: NASA APOD today
  (science.nasa.gov apod-basic, credit shown). New Research: newest arXiv
  astro-ph/quant-ph/math, preprint warning on every card.
  ✨ 🔭 Sources ON/OFF (default OFF, per phone): topic words only go to
  Wikipedia / OpenAlex / arXiv / PubChem (element+compound) / NASA APOD /
  Exoplanet Archive via api/knowledge.js (secret-code auth, cached,
  fail-soft per source); AI answers simple words citing source names, source
  links under the answer, never invents paper/date. Private chat never goes
  to sources; Summarize-today excluded. Works on local/shared/Vaaya/TensorNet.
  Live proof 2026-12-27: "dark matter" 4 sources (Wikipedia + 3 arXiv),
  "gold" 5 (incl. PubChem Au 79), panel 12/12 lecturer RSS latest, 6 arXiv
  research, APOD Geminid Meteors 2026-12-27 with image+credit. OpenAlex
  returned 429 from the build VM shared IP (honest fail-soft; may work from
  Vercel). Tests knowledge 13/13 + ai suites + chat-core 33/33 + sirin
  stars/earth/age; contracts 47 pass / 1 known pause fail (daily n=2).
  Next stage proposal: daily research card + chapter reader inside Angi.

- **v157 Physics Lab (2026-12-27, Zain order: models based on physics,
  mathematics, recent data/research)** — ⚛️ Physics Lab chip inside Sirin,
  whole-screen, info hidden until tap, 4 real models: (1) Gravity &
  Orbits — N-body leapfrog (kick-drift-kick, G=1, softening 0.02),
  presets Sun·Earth·Moon (scaled masses/distances, labelled), binary
  stars, Chenciner–Montgomery figure-8; drag-throw a star with velocity
  arrow, trails, energy-drift readout as proof. (2) Spacetime Fabric —
  3D wireframe embedding z=-Σ1.9m/√(r²+1.1), rotate/pinch, draggable
  masses (max 3), ball rolls on curve; Gμν=8πTμν, approximation labelled.
  (3) Hydrogen Atom — 2,400 points rejection-sampled from analytic
  |ψ|² for 1s/2s/2p/3d, phase-sign colours, ⟨r⟩ theory shown
  (1.5/6/5/10.5 a₀). (4) Molecule 3D — real PubChem 3D SDF coordinates
  fetched 2026-12-27 (water CID 962, caffeine 2519, glucose 5793,
  aspirin 2244; `data/molecules.json` ~4.3 KB, lazy), CPK colours,
  tap atom → element + PubChem link. Play/pause/reset/speed/i on every
  model, reduced-motion respected, DPR capped. Proof:
  physics-lab.test.js 61/61 (energy drift <1%, figure-8 period return,
  momentum, fabric monotonic, seeded ⟨r⟩ within 6%, 2p node, molecule
  counts/bonds/water angle 104.5°), phone-size draw harness all models,
  contracts 48 pass / 1 known pause fail. Phone verdict owed.
  Next frontier proposal: wave/double-slit + pendulum chaos, or
  exoplanet systems from NASA archive as playable N-body.
- v158 🥊 Zain Boxing (2026-12-27, Zain order: boxing Sun/Tue/Thu,
  54 kg / 1.68 m, BMI 19.1, name in this section by his explicit order):
  home + Sirin chip, whole-screen dark gym-cosmic panel. Today card
  (Kabul weekday: Sun Technique & Footwork, Tue Power & Engine, Thu
  Defense & Ring Craft, other days Recovery + next session), session
  plans, round timer 3:00/2:00 + 1:00 rest + bell/vibration, punch
  physics kinetic-chain model (p=mv, E=½mv², jab/cross/hook effective-
  mass assumptions labelled), footwork ring model (step-drag/pivot/
  L-step/pendulum), defense timing game (parry/slip/roll/block),
  champions (Inoue first — undisputed bantam 2022 + super-bantam 2023,
  33–0/27 KO checked 2026-12-27; Lomachenko, Mayweather, Ali, Tyson,
  Usyk, Pacquiao, Rigondeaux), history timeline 688 BC→2024, 9 books
  (Liebling/Oates/Kimball/Mailer/Remnick/Ward/Dempsey/Boddy/Boxing
  Science, link-only), 9 YouTube coaches (IDs verified by handle
  browseId + RSS title; latest via api/knowledge action boxing, cached
  6h, nocookie embed), private localStorage log (done/weight/notes,
  never sent). Weight class honest: pro bantam 53.5 kg, super-bantam
  55.3, super-fly 52.2 (WBC/Britannica checked 2026-12-27); no cutting
  advice, coach/doctor decide. Safety card always: coach supervision,
  medical check before sparring, headgear/mouthguard/wraps, no hard
  sparring early, stop on dizziness/headache, sleep/food, no extreme
  cuts. Data `data/boxing.json` lazy with sources/dates. Proof:
  boxing.test.js 47/47 (all-7-day plan, timer machine, punch math,
  defense scoring, footwork bounds, log shape, data/coach-ID validity),
  knowledge 13/13, physics-lab 61/61, chat-core 33/33, ai suites pass,
  contracts 49 pass / 1 known pause fail. Phone verdict owed.
  Nightly boxing research cron handled by parent separately.
- v159 (2026-12-27): 🌙 Noor Quran — whole-screen moonlit panel (home +
  Sirin chip). Read 114 surahs (static `data/noor-surahs.json` from
  AlQuran Cloud /v1/surah, 114/6236 verified), Arabic Uthmani + English
  Pickthall + Persian fa.makarem fetched verbatim per surah, font/theme,
  bookmark/continue, khatm % manual mark. Listen ayah-by-ayah
  (Alafasy/Husary/Minshawi CDN 128k, repeat ×1/3/5, speed, highlight).
  Memorize hide-ayah + first-words hint. Dua (2:201, 2:255, 3:8, 14:40,
  20:25-28, 25:74, 40:60 + last 3 surahs) fetched by ayah endpoint;
  tasbih 33-count + streak, local only. Prayer Kabul (AlAdhan method 1
  Karachi, Hanafi school=1) / Tehran (method 7) manual city only, NO
  GPS, Hijri + next-prayer countdown, method labelled, day cache.
  🌸 Gentle days optional toggle: duas/dhikr/listening/meanings, rest
  message, no ruling stated, private per phone, never sent/shown in
  chat. ✨ Ask Noor AI prefill with sources ON. Last surah cached
  on-phone for offline reading; audio/prayer need internet (honest
  note). Proof: noor.test.js 51/51, contracts 50 pass / 1 known pause
  fail, spot suites pass. Phone verdict owed.
- v160 (2026-12-27): 🌱 Angi TRX — whole-screen rose/gold panel (home +
  Sirin chip), parallel to Zain Boxing (his words: "I am doing boxing
  angi is doing TRX"). English Angi only, no Zain/ADIN name inside, her
  body/health never assumed, no calorie/weight-loss promises. 3-day
  gentle full-body rotation A strength / B legs+core / C flow, any days
  she chooses, 25–35 min, warm-up/cooldown, exercise checks + mark done
  + streak, all localStorage per phone only. 11-exercise library (row,
  chest press, squat, split lunge, hamstring curl, plank, pike, biceps
  curl, triceps press, Y-fly, atomic progression) with animated ribbon
  figure per pattern, muscles/cues/strap length/beginner→harder/common
  mistake. ⚛️ Angle Physics: body-angle slider → % bodyweight model
  88·cos(θ)^1.3 labelled teaching estimate (research: angle sets load,
  no validated % prescription — SciELO), gravity arrow, walk-feet rule.
  Principles vector/stability/pendulum (TRX official). ⏱ interval timer
  40/20 beginner (+30/30, 45/15), bell/vibration. 🎓 8 YouTube coaches
  (TRXtraining official, Andrea Toth, BodyFit By Amy, Larie Midkiff,
  FDMX, Shana Verstegen, Private GYM, FitnessFAQs) IDs verified
  2026-12-27 handle browseId + RSS author/title, latest via
  api/knowledge action trx cached 6h, nocookie embed. 📈 log: sessions,
  checks, feel 🌸/💪/🔥, notes — private. Safety card always: anchor +
  door check every time, strap inspection, warm-up, pain/dizziness =
  stop, doctor/physio general note, beginner angle, form over reps.
  Data `data/trx.json` lazy with sources/dates. Proof: trx.test.js
  50/50, draw harness 11 exercises ×3 phases + angles, contracts 51
  pass / 1 known pause fail, spot suites pass. Phone verdict owed.
- v161 (2026-12-27): 🌱 Angi TRX emoji — Zain ordered "Put this emoji
  for angi trx 🌱"; section identity 💪→🌱 (home + Sirin chips, panel
  header, hero, loading). 💪 kept only for strength/feel meanings
  (💪 Working / Work / Session done / 💪 Good). Version pins v161.
- v164 (2026-12-28): 🌱 Angi TRX realistic rebuild — Zain screenshot showed
  floating head/bent arm stick figure. Researched TRX official exercise
  guide + 12-week plan; new skeleton engine (proportioned joints, IK
  elbows, straight plank line head-hips-heels, arms straight to handles,
  straps to anchor), angle zones 🌱65-75/🌿45-60/🔥30-45, level tabs per
  exercise (13 moves incl. fallout+bridge), schedule Mon/Wed/Fri default
  (changeable in app), rest days 🌙, A/B/C disjoint exercises, week-2
  variation B. Geometry tests + PIL pose proof inspected.
- v165 (2026-12-28): 🌍 Angi Feed — Zain: feed section, world/about
  everything; name Angi Feed. api/feed.js secret-code auth, RSS
  server-side 30-min cache: BBC News/World/Science/Tech/Health/Culture/
  Sport/Persian (RTL), Al Jazeera, NASA + NASA Science, ScienceDaily —
  all verified live 2026-12-28 (148 items, 120 images). Categories
  ✨For You mixed / World / Science / Space / Technology / Health /
  Culture / Sport / Saved. Immersive crystal hero (BBC 1280px), glass
  cards (800px), published clock + minutes-ago + fetched time, ●Just in
  <15m / ●Fresh <60m (never LIVE), future stamps clamped, >14d dropped,
  dedupe link+title. Search, 🔄, 🔖 save + read marks local, ✨Explain
  simple sources ON, 🌸Gentle keyword filter default OFF, offline saved
  copy with honest time. Back/GPS/seen audit rules, SW precache.

- **v197 source-hunt repair (2026-12-31)** — Daily hunt health check
  ~03:00Z: GOES-East picture 02:20Z, GOES-West 02:00Z, Himawari IR
  02:30Z (all 200, CORS *, real pixels inside their disks), VIIRS
  NOAA-20 yesterday 2026-12-30 real, Black Marble NOAA-21 actual
  2026-12-29, Planetary Computer Sentinel-2 register + Kabul tiles
  z10/12/14 200 (newest Kabul scene 2026-12-28 06:02Z, clearest
  2026-12-23, 10 m), Esri World Imagery Kabul z14/z18 real,
  OpenFreeMap liberty + planet build 2026-12-27, Kabul z14 vector
  200. Esri Wayback newest release still 2026-12-17 (Nearmap 20 cm /
  Airbus 30 cm already flowing into current World Imagery).
  Two faults found and repaired: (1) EUMETView WMS **without TIME
  does not serve the newest picture** — proof at night: MTG
  true-colour Berlin returned a daylight picture while explicit
  TIME=2026-12-31T02:40Z was correctly transparent, and IODC
  natural Kabul was transparent while explicit 02:30Z showed dawn.
  MTG/IODC tiles now pin TIME explicitly (newest complete slot,
  ~35 min behind now; MTG 10-min, IODC 15-min cadence, verified
  200/CORS */real pixels). (2) IODC natural colour is transparent
  at night, so Kabul/Tehran clouds were blank before sunrise;
  `msg_iodc:rgb_eview` (same satellite, HRV day + blue IR night,
  verified full coverage Kabul/Tehran night and day) now sits
  under natural colour — day keeps natural colours, night shows
  real clouds. Hunt: satellitedata.net (Sentinel/Landsat/Sentinel-1,
  Dec 2026) needs a free API key for tiles and is the same 10 m
  Sentinel already served keyless by Planetary Computer — no gain,
  no signup. No newer free legal road found. Truth kept: no free
  Dec-2026 street photos; clouds minutes/~1 km, Sentinel days/10 m,
  streets sharpest/oldest.

- **v198 Roman Telescope (2026-12-31)** — Zain: add Roman to Sirin.
  New 🔭 Roman Telescope · Jan 1 chip in Sirin opens a simple-words panel:
  arrived L2 8 Dec 2026 (6-second burn, <1 kg fuel), full science by
  1 Jan 2027 with live countdown, fuel at least 22 years vs 10 planned
  (fuel bar; honest note fuel ≠ guaranteed mission), why (precise launch,
  18 kg vs 200 kg first correction, 8,056 vs 9,800 kg), 2.4 m mirror,
  300 MP Wide Field, ≥100× Hubble view, billion galaxies, microlensing
  ~2,500 planets expected, coronagraph, dark energy, refuelling door but
  no L2 servicing yet. Sources linked in panel: NASA Roman blog
  2026-09-14 + 2026-12-11, NASA About Roman / Roman and Webb.
