# Owner checklist, about 15 minutes

Start a server from the project folder, then open http://127.0.0.1:8770/. (Port 8765 is in use by another program on this Mac.)

```sh
python3 -m http.server 8770 --bind 127.0.0.1 --directory public
```

Write down anything that looks wrong, with the date and time shown in the app.

## 1. Chrome
- [ ] Earth appears within a few seconds and looks right.
- [ ] **Solar system** → **Nearby stars** → search **Proxima Centauri** → the house button (Earth). Flights are smooth; the scale ruler changes from km to light years.
- [ ] Drag and scroll at Earth, Saturn and the stars. No stutter, no flicker.
- [ ] Search **Saturn**, press **Play**. Moons move along their trails. Try ×1, ×3,600 and ×86,400.
- [ ] Pause. Move the time slider, use ‹ and ›, choose **15 Feb 2027**, press **Now**.
- [ ] Choose **29 Mar 2027**, play to the end: the clock stops there.
- [ ] **Layers:** switch **Scale** to **True scale** and back; turn trails, labels and some moons off and on.
- [ ] **Object details** for a planet, a moon and a star: understandable, with sources.
- [ ] Search **Phobos** and zoom in fully while playing: it stays steady in the middle.

## 2. Safari
- [ ] Repeat the Earth, flight, Saturn playback and Layers steps.

## 3. Phone, on the same Wi-Fi
This server lets every device on your network open the app's files. Use it on a network you trust, and stop it afterwards with Control-C.

```sh
python3 -m http.server 8771 --bind 0.0.0.0 --directory public
```

Find the Mac's address with `ipconfig getifaddr en0`, then open `http://<address>:8771/` on the phone.
- [ ] It loads. Dragging turns the view, pinching zooms, tapping a label selects it.
- [ ] Playback, date and Layers can be used in portrait and landscape; nothing is cut off or covered.
- [ ] Phone model and browser: ____________

## Result
Date: ________ · Accepted / problems found: ____________
