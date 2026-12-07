# Methodology

Consistency study, Morphic. Data CC BY 4.0, code MIT.

## Instrument

The eleven checks of the Consistency check page (`https://morphicbrowser.com/check`). The checks script is frozen before
the first production run; its tag and SHA-256 are in `check-version.json`. The expectations were written down before
that run, in `expectations.md`.

## Setups

- **C0, plain Chrome.** No proxy, no changes: the control. Variants: page zoom 90, 110, 125 and 150 percent (Chrome's own
  zoom, set in the fresh profile), device pixel ratio 1, 1.5 and 2 (the display set to that scale in the operating
  system before the runs, `--os-scale`), a window smaller than the screen. Chrome's own `--force-device-scale-factor`
  is not used: under it Chrome reports a screen smaller than its available area, which no real display does. IPv6 is on in the network of the run; the run records nothing about the address.
- **C1, a foreign place.** Exit country different from the computer's time zone and languages. No proxy with a foreign
  exit was available, so this setup is **modelled**: Chrome runs with the time zone and languages of another country than
  the connection (the time zone through the DevTools protocol, the languages through Chrome's own language flags, so
  workers see the same). Cells of C1 and C4 are marked modelled.
- **C2, JavaScript overrides.** Our reference implementations, injected as init scripts before page code:
  replaced getters (C2a), `Proxy` wrappers around the browser's own functions (C2b), replaced getters in the main window
  only (C2c). Each changes the number of cores, the screen size and the time zone name Intl reports.
- **C3, canvas noise.** Our reference implementation: pixel reads (`getImageData`, `toDataURL`) return the real pixels with
  a few channels nudged at random, fresh on every call.
- **C4, C1 + C2a.**

The overrides and the noise are reference implementations of the general techniques, published with the code. No specific
extension or product was tested; real ones may behave differently.

## Runs

- Every run starts Chrome with a fresh profile, opens the page, waits until the check reports it is done and reads the
  eleven verdicts from the page's report (`#check-report`). Then Chrome closes and the profile is deleted.
- Chrome: the current stable release on the run date, in a window with its interface (headed).
- N runs per cell (see the files); the run script is `run.mjs`.
- One machine, one operating system (recorded in each row as `os`). This is a limitation: other systems may differ.

## What the files hold

`results.csv` and `results.json`: setup, variant, check id, verdict, run number, date, environment class (OS, headed or
headless). Verdicts only: no IP addresses, no raw values, no fingerprints, no browser version.

## Limitations

- A lab matrix, not a sample of people: no figure here describes how people browse.
- One OS, one machine.
- The overrides and the noise are ours; real implementations may differ.
- C1 and C4 are modelled where no foreign exit was available.
- Headless runs are only for checking the script: a headless window has no real screen, which the window check sees.

## The production run

- Date: 2026-12-07. Chrome: the current stable release on that date, headed, a fresh profile per run.
- 14 cells × 30 runs = 420 runs; no run failed. The check reported its result 123 ms after the page's content loaded
  (median; the slowest run 215 ms).
- One machine on Windows. Linux was not available; results on other systems may differ.
- Pixel ratio variants: the display (3840 × 2160) was set to 100 % and 200 % in Windows for 30 runs each (`--os-scale`);
  the other cells ran at its own 150 %, which is pixel ratio 1.5.
- C1 and C4 are modelled (no proxy with a foreign exit was available).
- In 21 of the 420 runs (0 to 3 of 30 per cell), checks 2, 3 and 4 said Could not check together: 63 of 4,620
  verdicts. In those runs the page got no answer from
  the address endpoint, most likely its rate limit (30 requests a minute from one address), since the whole matrix ran
  from one address. These cells are Could not check in the data, not Consistent.

The author's own product is not part of this data set.
