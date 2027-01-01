# UI-01 Clean View
Amit requested clean by default after FIX-01 accepted, baseline 8cca878. Main coordinates.
Only public/index.html, explorer.css, explorer.js, EXPLORER.md and this task's tests/evidence, handoff in PROGRESS.md. No publication, scientific, coordinate, data or renderer changes. All numerical limits and references unchanged.
- [x] No initial controls or flash. C and double-tap toggle, discoverable temporary hint, preserve selection, orbit, zoom, layers, messages, typing and restored layout. Keep scene annotations.
- [ ] Desktop and mobile Chrome evidence, Safari, physical phone and owner walkthrough.
- [x] Full FIX-01 v3/test/RUN.md suite via isolated UI-01 copy of parallel.sh, preserve thresholds and all jobs, reveal UI before testing controls. Focused browser checks too.
[Candidate v3](v3/candidate.txt) 27f85e96. Tester PASS on automated gates. Reviewer confirmed [evidence and commands](v3/test/README.md), no open code defects. BLOCKED on Safari, physical phone and owner walkthrough. Owner decision pending. Restore controls to see scale and accuracy notes. Single touch selection waits 320 ms. No deployment.

v1 0edafd14 failed the weeks verifier's synthetic pointer release. Repair 1 restores non-touch picking and includes public/verify-earth-playback.js in scope to reveal controls before its standalone layout hit tests. Assertions unchanged. See v1/test/browser/weeks.txt.

v2 7cd92eaa failed the weeks distance assertion because hidden text is empty. See v2/test/browser/weeks.txt. Repair 2 includes public/verify-tools.js to reveal controls via the shared clock fixture. No scientific assertions changed.
