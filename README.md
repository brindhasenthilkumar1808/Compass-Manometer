# Compass Manometer

A single-screen nautical pressure-balancing adventure built with HTML Canvas, CSS, and vanilla JavaScript. No build step, package installation, or third-party runtime library is required.

## Run locally

From the project directory, start a static server in PowerShell:

```powershell
python -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000) in a modern browser. If `python` is unavailable, try `py -m http.server 8000`.

## Play

- **Sail:** WASD or arrow keys; click a clear point on the chart to sail there.
- **Tune a manometer:** Q/E rotate the selected azimuth needle; drag its dial with the mouse.
- **Select a Level 2 rig:** Tab or 1/2. Both target rigs must reach equilibrium together.
- **Cross-link Level 2 tanks:** X or the Cross-link button opens/closes the pressure-sharing valve.
- **Pause/resume:** Escape or the Pause button.
- **Restart:** Restart voyage begins the selected passage again; Return to chart returns to level selection.
- **Mute:** Use the sound button to mute/unmute generated nautical ambience and mechanical cues.

Balance the linked pressure columns while the needle is aligned toward the higher-pressure tank. A clean pass adds 12 seconds and precision points. A wrong bearing can reverse the flow; sustained unsafe pressure causes a blowout. Declination storms shift across the chart and block navigation.

Level 1 is a guided three-passage introduction. Completing it unlocks Level 2, a tighter-tolerance, dual-target split-lane challenge.

## Tests

Start the local server as above, then open [http://localhost:8000/tests/logic.html](http://localhost:8000/tests/logic.html). The in-browser suite checks equalization and conservation, pressure bounds, stability and blowouts, storms, combos and timer rewards, progression, dual-target validation, audio mute state, pause/restart, and keyboard navigation.

## Project layout

- `index.html` and `styles.css` provide the responsive shell and controls.
- `src/engine.js` runs the responsive Canvas loop.
- `src/game.js` coordinates scenes, levels, input, and scoring.
- `src/` modules implement chart rendering, navigation, manometers, tank networks, storms, audio, effects, and tutorials.
- `tests/logic.html` runs the browser-based gameplay checks.
