# Pong Pages

A small, dependency-free Pong game designed to run directly from the GitHub Pages root.

## Play

Open `index.html` in a browser or publish the repository with GitHub Pages using the root directory.

## Controls

- Move your paddle with `W`/`S` or `Arrow Up`/`Arrow Down`.
- Press `Space` or the Pause button to pause and resume.
- Use Restart to reset the match.
- Mouse and touch input are supported by dragging or tapping inside the game court.

## Features

- Canvas-based Pong gameplay.
- Simple AI opponent with a reaction delay.
- Score display and first-to-7 win condition.
- Pause and restart controls.
- Responsive layout for desktop and mobile screens.

## Implementation notes

- In-page control labels use HTML entities for arrow keys so the static page remains readable when source files pass through conservative terminal, worker, or GitHub Pages encoding paths.

No external dependencies, build step, or CDN are required.
