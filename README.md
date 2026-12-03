# slipstream-gp

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/liu08015991235-maker/slipstream-gp/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/liu08015991235-maker/slipstream-gp/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

Slipstream GP is an original neon wireframe racing game: drive a top-down scrolling circuit, ride a rival's slipstream to charge your BOOST meter, and burn it with Space to slingshot past. Close passes build your multiplier, crashes cost speed and hull, and three laps decide the race — score, lap counter, speedometer and a finish line that means something. It runs fully offline as plain static files — no build step, no libraries, no network requests. All sounds are synthesized live with WebAudio.

## Run it

```sh
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080 in a desktop browser. Drive with the arrow keys or WASD (up accelerates, down brakes, left/right steer), steer with the mouse, and press Space to boost once the meter is charged. Press P to pause, M to mute, R for an instant restart.

To produce the entry dossier exactly as the grader does:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=f80g0mf5&utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000) · AI agents build software for cash rewards</sub>
