# TankGrowth

Fish growth and tank upgrade planner.

A small web app that predicts how big a fish will get, how fast, and when its tank stops being big enough. Pick a species and the size you'd buy it at to see the growth curve and tank upgrade timeline, or log your own fish's lengths and let the prediction adapt to it.

**Live app:** https://illustrious-mousse-72ef52.netlify.app

## Why

Many fish are sold at about an inch, then outgrow home tanks within a year or two. Existing aquarium apps list adult size but not *when* a fish gets there. This one projects the growth curve and the upgrade date.

## Features

- **Before you buy:** growth curve, adult size, and a tank upgrade timeline with rough costs.
- **My fish:** a measurement log. Each entry refits the curve to your fish and updates the upgrade date (as a range).
- Searchable species picker: fish show by English name, and typing a scientific name (e.g. "astronotus") finds them too.
- Inches/cm and gallons/litres.
- Works on phones: tables turn into stacked cards and the charts keep readable text.
- Data is stored in your own browser (local storage). Use "Export data" to keep a copy.

## How it works

Growth uses the von Bertalanffy function, `L(t) = Linf * (1 - exp(-k (t - t0)))`. Species values are priors. With your measurements, the app fits the growth rate (and, with 4+ measurements, adult size) and shows a likely range, not a single date. Tanks are sized by footprint (length and width as multiples of fish length), plus a rough volume rule.

## Data quality

The species values in `species.json` are mostly estimates. FishBase has growth parameters for very few of these species, and none from aquariums. Each species has a confidence flag and source links. Treat the output as a rough guide.

## Files

| File | What it is |
|---|---|
| `index.html` | The app (single file, data embedded). This is what gets deployed. |
| `template.html` | Editable source for the app. |
| `species.json` | Species data. |
| `myfish.js`, `care.json` | The My fish screens and the care notes (with sources). |
| `breeding.js`, `breeding.css`, `breeders.json` | The Breeding tab: pregnancy, spawn and fry tracker. |
| `theme.css` | The look shared by every tab. |
| `build.ps1` | Rebuilds `index.html` from the files above (PowerShell). |
| `Fish Growth App - Project Spec.md` | Project spec and plans. |

## Editing

1. Edit `template.html` or any of the files above.
2. Run `./build.ps1` to regenerate `index.html`.
3. Open `index.html` in a browser.

No dependencies or server needed.
