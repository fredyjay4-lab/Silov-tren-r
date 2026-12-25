# IRON COACH — Coach Engine

> **Current product scope (V51):** strength training, performance tracking, autoregulation and recovery. Nutrition screens and runtime assets were removed in V49. The V42–V48 sections below are retained as historical engineering notes only; they do not describe the current shipped app.

See `docs/ARCHITECTURE.md` for the current runtime design and `docs/QA.md` for release checks.

# IRON COACH — engine notes

## Goal
Hypertrophy first, strength alongside it. Local-first, deterministic JavaScript; no cloud AI or local LLM required.

## Decision modules (V2+ / app V36)
- **Smart progression:** double progression inside each exercise rep range. Load increases only after all completed working sets reach the top of the range and logged RIR is not too close to failure. Missing RIR falls back to rep performance; weak readiness blocks aggressive progression.
- **Assisted pull-ups:** assistance is treated inversely to normal load. Successful top-range sets reduce assistance by the smallest step; repeated missed minimum reps increase assistance. Values are not snapped to the wrong plate increment.
- **Readiness:** sleep, energy and pain check-in modify recommendations. Significant pain blocks heavy progression; this is a training signal, not a diagnosis.
- **Muscle workload:** completed sets are compared across rolling 7-day windows and the preceding 7 days. The engine reports logged workload/trend, not a fabricated biological recovery percentage.
- **Volume manager:** suggests considering a small volume reduction only when a clear workload jump coincides with poor readiness/fatigue. It does not impose a universal weekly-set target.
- **Strength analytics:** tracks estimated 1RM trends per exercise over up to 12 weeks using completed sets and a conservative 12-rep ceiling. Assisted pull-ups are excluded from e1RM because assistance makes the external load incomparable.
- **Plateau detector:** flags only after at least four recorded exposures with a near-flat estimated strength trend. It is a prompt to review technique/recovery, not an automatic program change.
- **Deload manager:** suggestion only; requires multiple fatigue/performance signals. Pain is handled separately and does not automatically trigger a deload.
- **Upper A/B plan:** alternates six upper-body movements, prioritizing classic barbell bench press, assisted pull-ups, and cable/isolation work. Automatic plans continue to avoid direct leg loading.

- **Exercise-specific increments:** per-exercise load steps replace the old blanket 5 kg jump; bench defaults to 2.5 kg, cable lateral raises to 1 kg, and common cable isolation movements to 2 kg. Values remain configurable in the engine map and must match the gym's real stack.
- **Secondary muscle workload:** primary muscles receive full set credit; mapped secondary muscles receive fractional credit. Unknown movements fall back to their recorded target muscle. This is a workload estimate, not physiology or recovery diagnosis.
- **RIR-adjusted strength trend:** optional estimated 1RM adds logged reps-in-reserve to completed reps, with the same conservative 12-rep ceiling. It is an analysis trend, not an automatic load prescription.
- **Advanced sets:** working sets can be tagged as straight, drop or superset; a superset group can link adjacent exercises. Session RPE remains editable in history. Drop/superset tags do not inflate set counts.
- **History correction:** existing history editor recalculates PRs and tonnage; V36 adds editing of session RPE while preserving existing set metadata.

## Data and safety constraints
- Existing localStorage keys, JSON export/import, training history, PRs and active-workout storage remain unchanged.
- Dashboard set count includes completed working sets only.
- No automatic changes to the workout in progress; recommendations are advisory.
- Do not interpret workload counts as a medical recovery diagnosis.

## Validation
Run `npm install` once, then `npm test` for the engine unit tests and JSDOM UI smoke test. Also run `node --check coach-engine.js` and `git diff --check`. The UI smoke covers workout generation, drop sets, superset pairing, finish/save, history metadata/editor and progress panels.


## V37 exercise media, technique and rest timer

- Exercise information modal embeds eight curated YouTube demonstrations (bench press, cable row, face pull, squat, deadlift and seated dumbbell shoulder press) using privacy-enhanced embeds. Other movements show a search link rather than an unverified or unrelated clip. `exercise-media.js` stores the checked video IDs and titles.
- The exercise info modal keeps Czech step-by-step cues and adds focused overrides for bench alternatives, pulldown, assisted pull-up, cable row, face pull, lateral raise, triceps rope, cable curl and cable pullover.
- Rest is computed per movement and goal: strength compounds receive at least 180 s; hypertrophy compounds 105–180 s; isolation work 45–105 s. Superset transition from the first movement is 15 s, then the second movement receives its full rest. Users can still adjust the active timer by ±30 s.
- The rest timer uses the existing synthesized gong/bell sound, adds a dedicated preview control, and preserves sound preference. Browser audio may require an initial user tap.
\n\n## V38 – zvuky konce pauzy\n- Čtyři zvukové profily: boxerský úder (výchozí), hluboký bass, prémiový tón a sportovní dvoutónový signál; možnost vypnutí.\n- Zvuky generuje Web Audio API lokálně, bez externích souborů a bez síťových požadavků.\n- Jemnější haptická odezva; výběr se ukládá do localStorage.\n
\n## V39 – osmitýdenní periodizace a autoregulace
- Uživatel může spustit osobní 8týdenní blok; datum začátku a cíl se ukládají do stávajícího state/localStorage bez změny formátu historie.
- Fáze: základ/technika (1), budování objemu (2), progresivní zatížení (3), odlehčení (4), nový růstový blok (5), intenzifikace (6), kontrolovaný vrchol (7), vyhodnocení/reset (8).
- Fáze mění cílové RIR v doporučení progresu; týden 4 automaticky snižuje počet pracovních sérií přibližně o 40 %, týden 7 mírně snižuje objem.
- Týden 8 je submaximální vyhodnocení, nikoli test 1RM. Žádné automatické maximální pokusy ani série do selhání.
- Program je volitelný; bez aktivního bloku zůstává standardní progres. Historie, PR a aktivní trénink se nemažou.
- Limitation: jde o konzervativní deterministickou periodizaci, nikoli individuální lékařský nebo trenérský dohled. Zatím neprovádí automatické změny rozpisu cviků podle biomechaniky ani kontroly techniky.


## V40 – směnový trenér 2D/2N/4V
- Směnový cyklus je ukotvený na 3. 1. 2027 jako první denní směna a opakuje se po 8 dnech: denní, denní, noční, noční, volno × 4.
- Doporučená okna: den první noční (přes den před 19:00), druhé volno po nočních a čtvrté volno. První volno po nočních je regenerace.
- Trenér upravuje doporučení podle check-in spánku, energie a bolesti. Slabá připravenost sníží objem nebo zablokuje trénink.
- Uživatel může změnit kotvící datum, pokud se rozpis posune. Cyklus je lokální/offline.
- Generování tréninku bere v potaz směnovou připravenost; ruční spuštění zůstává možné.
- Omezení: směnový kalendář je vypočtený z pravidelného cyklu, ne synchronizovaný se zaměstnavatelem. Noční směna je přiřazena kalendářnímu dni nástupu.


## V41 – vánoční přechod do směnového režimu
- 27. 12. 2026: návratový Upper A, přibližně 2 série/cvik, cílové RIR 3.
- 28.–29. 12.: regenerace a volno.
- 30. 12.: Upper B, snížený objem a cílové RIR 2–3.
- 31. 12. a 1. 1.: regenerace/volno.
- 2. 1.: volitelný lehčí Upper A; při horším spánku/energii se doporučí vynechat.
- Od 3. 1. 2027 se použije pravidelný cyklus 2 denní, 2 noční, 4 volna.
- Přechodový plán je explicitní pro tato data, nezasahuje do historie ani do osmítýdenního bloku.


## V42 — IRON NUTRITION integration

- IRON NUTRITION is a fifth app screen and shares the existing state.profile and localStorage state with IRON COACH. Training history, PRs and active-workout storage are not changed.
- Goal is set to body recomposition. A starting estimate is calculated from profile age, height and weight using Mifflin-St Jeor BMR, a 1.4 activity multiplier and a near-maintenance energy target; protein starts at 1.8 g/kg and fat at 0.8 g/kg. This is explicitly an estimate, not a medical prescription or a measured maintenance requirement. The user can set manual targets.
- Food diary stores dated entries in state.nutrition.logs; quantities are grams and macros are scaled from per-100-g values. Seed foods are generic estimates and must not be treated as brand-specific label values.
- Combined logging includes local food search, user-defined foods/label entry, manual barcode lookup through Open Food Facts API, and daily food log. Barcode lookup requires internet; ordinary diary, profile, targets and locally saved foods remain local-first.
- Supplement tracking stores the user's own product name and label dose only. It does not recommend dosing or imply product approval.
- Bodyweight entries update the shared state.profile.weight, so the coach and nutrition estimate use the same current weight. Weight log remains available separately.
- JSON export/import and automatic local backup include the nutrition state because it is stored inside the existing app state.
- The current starter catalog is intentionally small. It is not a complete Czech food registry. Product values from Open Food Facts are crowd-sourced and should be checked against the package label; a licensed Czech dataset import is a separate follow-up task.


## V43 — AI food recognition and expanded catalogue

- Bundled the public kCalori foods-ext.json snapshot (9,359 records) for local search by Czech product name, brand, aliases and EAN.
- Added kCalori + Open Food Facts attribution and ODbL 1.0 notice in the nutrition UI and data/README.md. Only the public export is bundled; the wider private/non-redistributable kCalori catalogue is not included.
- Open Food Facts lookup migrated from API v2 to API v3; local kCalori EAN matches are checked first. Branded values remain community data and must be checked against the package label.
- Added the NutriLens offline food-photo PWA as a separate embedded screen under nutrition-ai/, based on its MIT-licensed source. Confirmed photo items are transferred by same-origin postMessage into the shared IRON NUTRITION diary; the parent validates the iframe source and incoming fields.
- NutriLens models are fetched from their upstream Hugging Face repositories on first use and cached locally by Cache Storage. First analysis requires internet and approximately 180 MB of model downloads; later analysis can work offline after successful caching. The app shell, nutrition data and ONNX runtime are bundled locally.
- Model weights are not covered by NutriLens MIT code licence: Swin-Food101 is Apache-2.0, MobileCLIP-S2 weights use Apple's ML research licence, and SlimSAM uses MIT/Apache-2.0. Review model terms before any commercial distribution.
- NutriLens portion estimates are approximate and must be reviewed/adjusted by the user. No image is uploaded to an AI API by this local inference pipeline.
- The NutriLens reference source and copied implementation are retained in nutrition-ai-src/, including its licence notice.
- Tests: nutrition UI smoke covers local brand search, local EAN lookup, same-origin photo bridge and rejection of cross-origin messages; engine/UI suite 31/31.
- Local preview endpoints: /nutrition-ai/, /data/kcalori-foods.json.
- No Git commit or push performed.


## V44 — IRON NUTRITION daily coach redesign

- Reworked the nutrition screen into a daily food diary inspired by the usability patterns of calorie trackers, with original styling rather than copying proprietary UI assets.
- Added daily remaining-calorie summary, macro progress, meal groups (breakfast/lunch/dinner/snack), date selection, and clear add-food flow.
- Food entries can be assigned to meal slots; AI photo results enter the selected meal slot.
- Added a Czech nutrition coach that responds to remaining energy and protein and avoids guilt/shaming language.
- Added practical meal inspiration that matches stated preferences: protein pancakes with banana, chicken-and-cheese tortilla, beef with roast potatoes, skyr with banana/muesli, and ham-cheese toast. Recipes are estimates, not verified nutrition labels.
- Moved barcode/manual entry, target settings, weight and supplements into collapsible advanced sections to keep the daily diary uncluttered.
- Preference-aware copy: fruit welcome, cucumber optional, no forced vegetable-heavy menus.
- UI smoke now verifies meal assignment, meal groups, recipe insertion and nutrition-coach content.

## V45 — adaptivní nutriční trenér

- Přidán samostatný offline deterministický modul `nutrition-engine.js`.
- Vyhodnocuje posledních 14 dní, deduplikuje vážení podle data a porovnává průměr první a druhé části období.
- Pro rozhodnutí vyžaduje alespoň 6 vážení, nejméně 2 v každé části období, alespoň 10 dnů se zapsaným jídlem a průměrný příjem v toleranci ±15 % od cíle.
- Při růstu trendu nad +0,15 % týdně navrhne −100 kcal; při poklesu rychlejším než −0,5 % týdně navrhne +100 kcal; jinak doporučí držet cíl.
- Při nedostatečných datech nebo nízké shodě evidence s cílem žádnou úpravu nenavrhuje.
- Změna se nikdy neaplikuje automaticky: uživatel ji musí potvrdit. Historie vážení se při zápisu stejného data aktualizuje, nikoli duplikuje.
- Adaptivní engine je heuristika pro sledování trendu, nikoli lékařská diagnóza. Pro rekompozici je třeba sledovat také obvod pasu, výkon, regeneraci a hlad.
- Testy pokrývají nedostatek dat, stabilní trend, nárůst, rychlý pokles a nekonzistentní evidenci.

## Android distribuce a aktualizace — plán

- README popisuje cílovou Android distribuci a realistické možnosti aktualizací.
- APK bude muset být podepsáno stabilním soukromým klíčem; klíč nesmí být commitnut do repozitáře.
- GitHub Releases může hostovat podepsané APK a metadata verze. Instalace aktualizace mimo Play Store vždy vyžaduje systémové potvrzení uživatele; tichá instalace není běžné oprávnění aplikace.
- Před veřejným vydáním ověřit migrace lokálních dat, zálohování, offline režim a kompatibilitu Android balení.


## V46 — PWA instalace a aktualizace

- Přidán manifest.webmanifest a ikony 192/512 px včetně maskable varianty.
- Přidán root sw.js s verzovanou cache aplikačního shellu, offline fallbackem pro navigaci a úklidem starých cache.
- V Nastavení je instalace na plochu, kontrola aktualizací a explicitní potvrzení čekající aktualizace; aplikace ji nenasazuje automaticky během tréninku.
- Aktualizace webových souborů zachovává aplikační data v localStorage.
- V této verzi šlo pouze o PWA; nativní Android balení je popsáno v části V47 níže.
- QA hardening: root service worker instaluje shell atomicky (cache.addAll), takže při chybějícím souboru nepřepíše funkční offline verzi; NutriLens shell cache má samostatnou verzi V47, zatímco stažené modely zůstávají v oddělené cache.
- Adaptivní výživa po použití návrhu čeká nejméně 7 dní a na nové vážení; tím se zabrání opakovanému snižování/zvyšování cíle ze stejných dat. Datum deníku se počítá v lokálním čase zařízení.
- Aktualizovány počáteční štítky verze, odstraněna duplicitní theme-color metadata. Testy rozšířeny o tyto regresní scénáře.
- Testovací závislost jsdom aktualizována na 31.3.0; npm audit bez zranitelností.


## V47 – Android packaging and dietary preferences
- Added a dedicated Capacitor 7 Android project (cz.ironcoach.app) with a staged web bundle that excludes source control, backups, and development dependencies.
- Android build uses SDK platform 35, minSdk 23, targetSdk 35; versionCode 47 / versionName 47.0.0.
- Dietary preferences are enforced in the starter catalogue, food search, and meal ideas: no fish/seafood; no vegetables except cucumber. Added semolina pasta and couscous entries and recipe ideas.
- Added regression tests for exclusions and preferred side dishes.
- Debug APK passes Gradle build and package/signature inspection. Real-device installation, lifecycle, persistence and offline AI checks remain pending because no physical Android device is attached and the local AVD cannot start without KVM acceleration.


## V48 – oprava izolace NutriLens iframe

- Příčina duplicitního zobrazení: kořenový service worker IRON COACH měl scope `/` a zachytával také požadavky pod `/nutrition-ai/`, které patří samostatné aplikaci NutriLens. V Android WebView tak mohl iframe dostat shell hlavní aplikace místo vlastní stránky NutriLens.
- Root `sw.js` nyní před `respondWith()` propouští všechny požadavky pod `nutrition-ai/` bez zásahu; obsluhu stránky, skriptů, stylů a vlastního service workeru přenechá NutriLens.
- Kořenová cache IRON COACH byla navýšena na `v48`, aby se oprava bezpečně aktivovala i na instalovaných zařízeních. NutriLens shell/model cache zůstávají beze změny, takže se nemají znovu stahovat modely (~180 MB).
- Android `versionCode 48`, `versionName 48.0.0`; debug APK znovu sestaveno.
- QA: 47/47 testů, `npm audit` 0 vulnerabilities, `git diff --check`, `aapt` metadata a `apksigner verify` úspěšné.
- Fyzické ověření iframe na telefonu po instalaci V48 je stále nutné; nedeklarovat jako hotové před uživatelským testem.


## V49 — odstranění IRON NUTRITION

- IRON COACH se znovu zaměřuje výhradně na silový trénink.
- Z hlavního UI byla odstraněna výživová obrazovka, navigační položka a dashboard karta.
- Z aplikace a Android web bundlu byly odstraněny nutriční skripty, food katalog, NutriLens PWA a její zdrojové podklady.
- Service worker již necachuje výživové soubory; cache verze je `v49`.
- Profilová hmotnost zůstává součástí tréninkového profilu. Případná historická `state.nutrition` data se při migraci nemažou automaticky; zůstávají pouze jako nevyužitá legacy data v lokálním úložišti, dokud uživatel nepoužije reset/export.
- Před úpravou byla vytvořena a ověřena záloha `iron-coach-v48-before-nutrition-removal-20261225-193328.zip` včetně SHA-256 sidecaru.


## V50 — audit autoregulace a směnového režimu

- Check-in bolesti 4/10 a více blokuje progresi zátěže; bolest 7/10 a více blokuje vytvoření automatického tréninku.
- Nízký spánek (pod 5 h) nebo energie (3/10 a méně) v plánovaný tréninkový den nastaví poloviční objem a cílové RIR 4.
- Mírně horší připravenost (spánek pod 6 h nebo energie do 5/10) sníží objem na 75 % a cílové RIR 3.
- Bolest 4–6/10 v plánovaný tréninkový den nastaví poloviční objem a RIR 4; bolestivý pohyb se nemá provádět.
- Ve dnech určených ke směnové regeneraci aplikace nabídne pouze potvrzený lehký trénink (50 % objemu, RIR 4), nikoli automatické plné cvičení.
- Zachován je plný výběr cviků; autoregulace snižuje pracovní série místo nahodilého ořezávání počtu cviků.
- Automatické testy doplněny o bolest, připravenost a směnové objemové multiplikátory.
