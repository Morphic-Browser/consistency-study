# Browser fingerprint consistency: an open measurement

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.24940228.svg)](https://doi.org/10.5281/zenodo.24940228)

Code and data for the open study by **Morphic Browser** ([morphicbrowser.com](https://morphicbrowser.com)):
**[How consistent are common browser fingerprint setups? An open measurement](https://morphicbrowser.com/now/consistency-study)**
(Russian: [Насколько согласованы типовые конфигурации браузера](https://morphicbrowser.com/ru/now/issledovanie-soglasovannosti)).

Eleven consistency checks, 14 setups, 30 runs each: plain Chrome, a modelled foreign place, JavaScript overrides and
canvas noise. A check asks whether two values a browser reports describe one plausible device (time zone against IP
country, WebRTC address against IP, window against screen, and so on). It does not score uniqueness.

The instrument is the public [Consistency check](https://morphicbrowser.com/check) page. Its checks script was frozen
before the first production run (tag and SHA-256 in `check-version.json`); the expectations were written down before
that run (`expectations.md`).

## Reproduce

    node run.mjs --url https://morphicbrowser.com/check --runs 30

Needs Node 22 or newer and Google Chrome (set `CHROME=<path>` if it is not in the usual place). Nothing to install.
Options: `--runs N`, `--only C0,C2a` (setups or `setup:variant`), `--out <folder>`, `--os-scale 2` (pixel ratio
variants: set the display scale in the operating system first; only plain Chrome runs), `--headless` (only for testing
the script: a headless window has no real screen).

## Contents

- `run.mjs`: the runner.
- `spoofs/`: reference implementations of JavaScript overrides (C2a, C2b, C2c) and canvas noise (C3). They model the
  general techniques; no specific extension or product was tested.
- `expectations.md`: what we expected, written before the production run.
- `methodology.md`: setups, runs and limits.
- `check-version.json`: tag and SHA-256 of the checks script and zones table used.
- `results/`: `results.csv`, `results.json` (verdicts only, no raw browser values).

A re-run is planned before 2027-02-20; it will be a new tagged release here and on the study page.

## Licence and citation

Code: MIT (`LICENSE-code`). Data: CC BY 4.0 (`LICENSE-data`).
Cite as: Morphic Browser (2026). *Browser fingerprint consistency: an open measurement* (v1.0).
https://morphicbrowser.com/now/consistency-study — see `CITATION.cff`.
DOI: [10.5281/zenodo.24940229](https://doi.org/10.5281/zenodo.24940229) (this version); all versions: [10.5281/zenodo.24940228](https://doi.org/10.5281/zenodo.24940228).
