# Fish Growth & Tank Upgrade Planner — Project Spec

*Working title. Last updated: 2026-12-17.*

---

## 1. Background & context

**Who's building it:** Prana, a UBC Sauder MBAN student who keeps predatory/"monster" fish (e.g. red tail catfish, *Polypterus endlicheri* bichir, Florida gar). Comfortable with data/analytics; building this as a vibe-coded web app (passion + portfolio project).

**How we got here:** We brainstormed aquarium web app ideas. Ruled out as already well covered:
- Stocking / compatibility calculators (e.g. AqAdvisor-style tools, plus many mobile apps)
- Fertilizer dosing calculators (e.g. Rotala Butterfly)
- Filter media / generic parameter loggers (lots of apps log water tests and maintenance)

Other ideas considered (parked, could become features later):
- Tank running-cost calculator (heater/light/pump wattage × electricity rate)
- Power outage survival estimator
- RO/tap remineralization mixer
- Nitrogen cycle coach / parameter journal with trend alerts
- "What can I keep with my tap water?" (e.g. Metro Vancouver's soft, low-KH water)
- Test strip photo reader, 2D aquascape planner, paludarium planner

**Chosen idea:** a growth tracker + tank upgrade planner for fish that grow large.

---

## 2. The problem

Many fish are sold at ~1 inch, small and cute, but grow fast when young and then slow down as they approach adult size. Keepers can't keep up with the growth because bigger tanks are expensive, leading to stunting, rehoming or dumping.

- Applies to **monster fish** (RTC, bichirs, gars, arowana) **and common "tank busters"** sold everywhere, including big-box stores: clown loach, common pleco, black ghost knifefish (BGK), oscar, bala shark, iridescent shark, tinfoil barb.
- Existing apps list **adult size**, but none show **when** the fish gets there or when the current tank stops being adequate.
- Clown loaches are a good example: they grow slowly over years, so people assume they stay small.

### Competitive check (done Dec 2026)
- Many aquarium apps (App-aquatic, AquaLog, Aquarium Tracker, TankSync, AquaAtlas, My Aquarium Guide, Aquabuildr) do logging, compatibility, ID and reminders.
- **JoyFish** lets users record fish growth, but only logs after the fact — no projection, no tank-size link.
- **No app found that predicts growth and tells you when to upgrade.** This is the gap.

---

## 3. Target users (priority order)

1. **Beginners about to buy a cute baby fish** — highest impact; the "before you buy" check.
2. **Owners already stuck with a growing fish** — how long until they must upgrade or rehome.
3. **Experienced/monster fish keepers** — growth tracking and early stunting detection. Engaged community (e.g. r/MonsterFishKeepers) that shares measurements.

---

## 4. Core features

### MVP
1. **"Before you buy" mode (headline feature)**
   - Pick a species + starting size → see the predicted growth curve, adult size, and full tank upgrade timeline (e.g. "fine in a 40 gal for ~6 months, 125 gal by mid-2027, 300 gal / pond by 2028").
   - Rough cost of each upgrade.
   - Blunt messaging when a fish has no realistic home tank (e.g. RTC → custom tank or indoor pond).
2. **Measurement log + fitted growth curve**
   - User logs length (and date) every few weeks.
   - App refits the curve to *their* fish and updates the upgrade date.
   - Chart: logged points vs. predicted curve.
3. **Upgrade alert**
   - "Your current tank stops being adequate around month X."

### Later
- **Stunting warning** — flag when growth flattens far earlier than the species should (possible undersized tank or poor water quality).
- **Tankmates** — add other fish; increases required volume (see section 6).
- **Photo measuring** — photo with a ruler or known object in frame to make logging easier.
- **Reminders** to measure every 4–6 weeks.
- **Community data** — pool user logs into captivity-specific growth curves (better than wild data).
- Possibly merge in the parked ideas (running cost, cycle coach).

---

## 5. Growth model

Use the **von Bertalanffy growth function** (standard in fisheries science):

$$L(t) = L_\infty \left(1 - e^{-k(t - t_0)}\right)$$

- $L(t)$ = length at age $t$
- $L_\infty$ = asymptotic (maximum) length
- $k$ = growth rate coefficient (higher = reaches adult size sooner)
- $t_0$ = theoretical age at length zero (offset)

**Where parameters come from:**
1. **Species defaults** — FishBase has $L_\infty$ and $k$ for many species. These are mostly **wild** values, so treat them as priors.
2. **User measurements** — refit $k$ and $L_\infty$ per fish as data comes in (e.g. nonlinear least squares, or a Bayesian update anchored on the species prior when data is sparse).
3. **Feeding** — food type/amount/frequency as a modifier on $k$, but it's fuzzy; prefer letting real measurements calibrate the curve rather than claiming precise food effects.

### Adaptive fitting (per-fish)

The species curve is only a starting guess. Each logged measurement should pull that fish's curve toward its own data:

- **0 measurements:** use the species prior (L∞, k) and show a wide range.
- **1–3 measurements:** keep L∞ at the species prior and fit only k (and the age offset), with the prior k as a soft anchor. Range narrows a little.
- **4+ measurements spread over time:** let L∞ move too, but limit it to a plausible band around the species value. Weight the prior by roughly the number of points, so data dominates as it accumulates (a Bayesian update or penalized least squares).
- **Always:** output a range (e.g. 10th–90th percentile band from the fit uncertainty), and recompute the "upgrade by" date from the fitted curve each time a measurement is added.
- **Show the user what changed:** "Your fish is growing faster than the species average, so your upgrade date moved from Aug 2027 to Mar 2027."
- **Guardrails:** ignore or flag implausible entries (a fish shrinking by more than measurement error), and treat flattening far below the prior as a possible stunting warning, not a new "true" L∞.
- **Later (community data):** pooled logs from many fish replace the wild FishBase prior with captive-specific priors per species.

**Present predictions as ranges**, not exact dates.

Note: if the user doesn't know the fish's age, estimate age from current length by inverting the curve:
$$t = t_0 - \frac{1}{k}\ln\left(1 - \frac{L}{L_\infty}\right)$$

---

## 6. Tank size recommendation logic

**Default:** one fish (or the minimum group, for social species) in a species-only tank. But size by **footprint, not gallons** — gallons alone mislead (a tall 75 and a long 75 hold the same water but very different floor space).

### Rules
1. **Base minimums on footprint**, as multiples of predicted fish length:
   - Tank length ≥ ~3–4× fish length
   - Tank width ≥ ~1.5× fish length (room to turn around)
2. **Species-specific multipliers:**

| Fish type | What matters most | Examples |
|---|---|---|
| Active swimmers | Extra length | BGK, bala shark, gar |
| Bottom dwellers | Floor space (width); height barely matters | Bichir, pleco, RTC |
| Social species | Room for the whole group | Clown loach |
| Surface-oriented | Surface area | Gar, arowana |

3. **Default group size** for social species (e.g. clown loach 5+). Users can change it, with a warning below the minimum.
4. **Tankmates (optional):** each added fish increases required **volume** (bioload/filtration); **footprint** stays set by the largest fish.
5. **Display:** one simple headline number plus footprint, e.g. "≈125 gal (6×2 ft footprint)".

---

## 7. Data model (draft)

**Species**
- name, scientific name
- L_inf, k, t0 (defaults + source)
- length_multiplier, width_multiplier
- min_group_size
- behavior_type (active / bottom / social / surface)
- notes (e.g. "needs pond as adult")

**Tank**
- name, length, width, height, volume

**Fish**
- species, nickname, tank, acquired date, starting length, estimated age

**Measurement**
- fish, date, length, optional photo

**Upgrade option / price table** (for cost estimates)
- tank size, approximate cost

---

## 8. Honest limitations & risks

- **Captive growth data is scarce** — wild FishBase values won't always match tanks; early predictions are rough.
- **Feeding effects are fuzzy** — don't overclaim.
- **Logging drop-off** — fish are hard to measure; habits fade. Mitigate with photo measuring and reminders.
- **"Before you buy" is one-time use** — tracking gives a reason to return.
- **Monetization is hard** — stores profit from impulse sales, so they're unlikely partners. Treat as portfolio/passion project; possible allies are rescue groups and forums.

---

## 9. Build plan

1. **Spec & species data** — finalize this doc; build a starter species table (5–10 species: RTC, endlicheri, Florida gar, clown loach, common pleco, BGK, oscar, bala shark).
2. **Prototype** — single-page "before you buy" calculator with growth curve chart and tank timeline.
3. **Real build (Claude Code)** — measurement log, curve fitting, saved data, charts; deploy (e.g. Vercel or Netlify).
4. **Later features** — stunting warning, tankmates, photo measuring, community data.

**Tooling:** Claude Project for planning/spec; Claude Code for building the actual app.

---

## 10. Open questions

- Web stack (plain HTML/JS vs. React/Next.js)?
- Units: metric, imperial, or toggle?
- Accounts/login, or local storage only for v1?
- Which species for launch, and where to source captive growth data?
- How to price tank upgrades (Canadian prices? generic ranges?)
