# Expectations, written before the production run

Consistency study, Morphic. Data CC BY 4.0. Recorded 2026-12-07, before any production run; checks script hash in
`check-version.json`.

Checks, as numbered on the Consistency check page:

1. Time zone agrees with itself
2. Time zone matches the IP's country
3. Language matches the request header
4. WebRTC shows the same IP
5. The window fits the screen
6. Pixel ratio and screen add up
7. Platform matches Client Hints
8. Functions are native
9. A new frame sees the same values
10. A worker sees the same values
11. Canvas draws the same twice

`C` = Consistent, `N` = Not consistent, `U` = Could not check. `C/U` = Consistent, or Could not check where the browser
gives no data. Could not check is never counted as Consistent.

| Setup | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| C0 plain Chrome, all variants (zoom 90/110/125/150 %, pixel ratio 1/1.5/2, IPv6, small window) | C | C | C | C/U | C | C | C | C | C | C | C |
| C1 foreign place (modelled: time zone and languages of another country than the connection) | C | **N** | C | C/U | C | C | C | C | C | C | C |
| C2a replaced getters | C/N | C | C | C/U | C | C | C | **N** | **N** | **N** | C |
| C2b `Proxy` wrappers | C/N | C | C | C/U | C | C | C | **N** | **N** | **N** | C |
| C2c main window only | C/N | C | C | C/U | C | C | C | **N** | **N** | **N** | C |
| C3 canvas noise | C | C | C | C/U | C | C | C | C | C | C | **N** |
| C4 C1 + C2a | C/N | **N** | C | C/U | C | C | C | **N** | **N** | **N** | C |

Notes written with the expectations:

- Check 1 under C2/C4: the reference overrides change the time zone name Intl reports and leave the clock. It turns
  Not consistent only when the name's offsets differ from the clock's (a different offset), so `C/N`.
- Check 4: Not consistent only if WebRTC reveals a public address the server doesn't see. With no foreign exit available
  (C1 is modelled), no setup here is expected to show it.
- C2b and the main-window-only variant may differ from C2a in checks 8 and 9; that difference is what they are in the
  matrix for, and it is recorded either way.
- C3: the reference noise wraps two built-in functions in JavaScript, so check 8 may also turn Not consistent. Recorded,
  not tuned away.
- Any Not consistent in C0 is a defect of the instrument: it is reported as such, never hidden.

## Amendment, 2026-12-07, before the production run

After one live smoke run (N=1, not part of the data) and before the production run:

- Check 2 under C2a, C2b, C2c and C4 is `C/N`, not `C`: the reference overrides set the time zone name to
  Europe/Berlin, which is Not consistent wherever the connection's country doesn't use that clock. The table above keeps
  its original cells; this line amends them.
- The zones table behind check 2 was corrected the same day (a link counts as its target's clock everywhere that clock
  belongs); the control had flagged a neighbouring country's name for the same clock. Its hash is in `check-version.json`.
