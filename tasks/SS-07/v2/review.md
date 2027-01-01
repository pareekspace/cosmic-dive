# Independent SS-07 v2 review

**BLOCKED pending evidence** for `ab635c0695cd39878ea973501c1bc19841089ad0664999330d6b40bec5d784fc`. No outstanding source defect from the [first review](../v1/review.md).

Recomputed `ruby tasks/SS-07/candidate.rb | shasum -a 256` and compared both [candidate lists](candidate.txt). Only public/explorer.js, public/index.html and public/explorer.css changed since v1. Scientific sources, renderer, tests, data, licenses, tolerances and the known same-source Earth check after 27 March are unchanged.

- [CSS lines 23 and 107](../../../public/explorer.css#L107) give the tools and secondary controls 44 px targets. The previous 35 px and short dock rules no longer override them. [Framing](../../../public/explorer.js#L228) now measures the toolbar in addition to the playback panel, adjusting camera distance without changing physical scale. Dock buttons retain their text width.
- [Moon restoration](../../../public/explorer.js#L282) uses a separate 3.2 s live region, cancelling earlier timers. The clock retains its own message. [Keyboard handling](../../../public/explorer.js#L191) advances native selects by a bounded index and emits the usual input and change events, leaving modified shortcuts intact.
- Recheck all changed hit boxes, framing, keyboard controls, and both notices under held and failed seeks against v2 browser evidence. The pre-existing short-window layout hides the footer including Sources at heights ≤580 px. Layers explains the display modes at these heights. Safari, physical touch and the owner walkthrough remain separate gates.
