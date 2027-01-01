# FIX-01 v1 independent review

**CHANGES_REQUIRED**, for one new fault: Pause can start playback (finding 1). Everything else is minor.
Candidate `dbf92793484be820f7b305f6b37c07e7caf744ecaaab741205d8f40c09ccb405`, recomputed and matched. 1 Jan 2027. Source review; the test suite was still running and I did not judge its results.
I ran the date-field code of `explorer.js` with the real clock of `ephemeris.js` on stubs, in Node, for findings 1 and 2. No browser.

Both original faults are fixed in the code: the speed and the note are read from the controls, and digits no longer move the clock.

## Findings

1. **Should fix, new. Pause starts playback after a typed date.** `explorer.js:212` (the Play click) with the new `onblur` and `chooseDate`. Confidence: high for the logic (reproduced in Node), not run in a browser.
   - Scenario: while it plays, type 1 Feb 2027, then click **Pause**. Pressing the mouse leaves the field, which applies the date and pauses. The click then toggles again, so the clock plays from 1 Feb.
     The same happens with a refused date: the message shows and the clock runs on.
   - In SS-09 v2 the first digit already paused and the button said Play, so this is a regression. A second click does pause.
   - Possible fix: remember at `pointerdown` on the button whether the clock was playing, and let the click act on that. Add a check with a real mouse click and a planted fault.
2. **Minor, new. The reason for a refused date can be lost while a week loads.** `explorer.js:181`. Confidence: high (reproduced in Node).
   - Scenario: on a slow connection enter 5 Feb; while "Loading…" shows, type 1 May 2028 and press Tab. `showClock` clears the reason at once, because the field is left and a week is awaited.
     The field returns to the clock's date without an explanation, and the clock later goes to 5 Feb. The README promises the reason for 8 seconds.
3. **Minor, new. A repeated refusal can vanish early.** The timer in `chooseDate` compares only the text. Confidence: high, by reading.
   - Scenario: leave the field with 1 May 2028 twice, 6 seconds apart. The first timer clears the second message after 2 seconds. Clearing the old timer fixes it.
4. **Minor, new. Switching window or tab can apply a half-typed date.** `onblur`. Confidence: medium; browsers normally send blur to the field then.
   - Scenario: from 20 March type "2" and switch to a calendar application to look up a date. The clock goes to 2 March. It is "leaving the field" by the letter, but not by intent.
     Checking `document.activeElement` in `onblur` would tell the two apart.
5. **Minor, new. A slider move right after typing can drop the typed date.** `explorer.js:213`. Confidence: medium, by reading.
   - Scenario: type a date in a week that is not loaded, then drag the slider. Leaving the field asks for the week; the slider then seeks on the old day and replaces the request.

## State traced

| Path | Result |
|---|---|
| Digits, Backspace, Delete | Wait; playback goes on and does not write into the field |
| Enter | Applies, or refuses and keeps the field. Nothing waiting: left to the browser |
| Escape | Clears all states, shows the clock's date. The page-wide handler only closes menus |
| Tab, Shift+Tab, left, right | Typing continues between the parts of the field; leaving applies |
| Up, down, space, pointer, calendar | `typing` ends, a whole date applies at once. `pending` stays, so an earlier typed date still applies on leaving if the calendar is closed without a choice |
| Enter on the calendar icon after typing | Applies the typed date first; a second Enter reaches the icon |
| Phone pickers without key events | Apply at once, as before |
| Now, day buttons | Leaving applies the typed date first; Now then replaces it, a day button steps from it |
| End of coverage | Time of day is taken modulo one day, so it stays inside coverage |
| Clock messages | A refusal covers `waiting` or `problem` only while the field is held or for 8 seconds; a new wait clears a refusal that was left |

- **No stuck field found.** Every end of typing clears `typing` and `pending`, and leaving always clears `held`.
- **Speed and note:** read after the first files have loaded, and again on each change. They can still disagree only if a browser restores the choices later than that without a change event; I know of none that does.
- Page-wide shortcuts ignore keys typed in the field.

## Safari and Firefox
- If a browser sends one change only on leaving the field, the code still works: change sets `pending`, then blur applies it.
- The code needs the key event before the change that it causes. The standard does not promise this for date fields. If a browser does the opposite, the first digit applies at once, as in the old version.
- Digits that are not 0 to 9, such as Arabic ones, are not recognised as typing and apply at once.
- **Unverified:** key order, change timing, restoring of controls and focus on click in Safari and Firefox; every phone picker; the native calendar.

## Checks and faults
- **Nothing weaker.** `verify-clock.js` only gains statements; its count rises from 44 to 52, which equals the eight new cases.
- **Six faults: sound.** Each replaces one piece of code whose loss the named check observes. They cover speed, note, digits, overwriting, leaving and the calendar.
- **Gaps:** no check clicks Pause after typing (1), refuses a date while a week loads (2) or repeats a refusal (3). `controls.mjs` checks that the reason is gone after 8.3 seconds, not that it lasted.
  The refusal, Escape and arrow checks have no planted fault.
- `controls.mjs` uses real keys, compares with the clock's UTC text, and fails if the browser did not restore the choices. Good.

## Documents and scope
- EXPLORER.md, AGENTS.md and the field's title match the behaviour, apart from finding 2. The title does not mention that leaving the field also applies the date; EXPLORER.md does.
- "Four pinned kernels": hashes of all four are recorded, but `ephemeris.py` enforces only three. The Earth kernel, used for the check file, is not verified by the script.
- **Scope kept:** against SS-09 v2 only EXPLORER.md, AGENTS.md, `explorer.js`, `index.html` and `verify-clock.js` differ. Data, WASM, renderer and limits are identical.
- **Lost reference copies:** described honestly. The baseline files have the SS-09 v2 hashes, and `baseline.py` checks every file.
- **Day-one comparison NOT RUN:** does not matter here. The ephemeris, sampler, rotation, WASM and data files it reads equal SS-08 v1 by hash, where it passed.
  It should not be listed as passed for this candidate.

## Open
A new candidate with finding 1 fixed, and its complete suite. Findings 2 to 5 can go into the same change or be accepted by Amit. Safari, Firefox and a physical phone.
