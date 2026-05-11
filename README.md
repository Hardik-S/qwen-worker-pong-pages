# qwen-worker-pong-pages

A small, dependency-free Pong game that can be served directly from the GitHub Pages root.

## Features

- Canvas-based Pong gameplay
- Player paddle controls with keyboard, mouse, or touch
- Simple AI opponent
- Live score display
- Start, pause, and restart controls
- Responsive page layout

## Controls

- `W` / `S` or `ArrowUp` / `ArrowDown`: move the player paddle
- Mouse or touch: drag/move over the canvas to position the paddle
- `Space`: pause or resume

The first side to reach 7 points wins.

## Local preview

No build step is required. Open `index.html` in a browser, or serve the folder with any static file server.

## Verification

```sh
node --check app.js
git diff --check
```
