const canvas = document.querySelector("#pong");
const ctx = canvas.getContext("2d");
const playerScoreEl = document.querySelector("#player-score");
const aiScoreEl = document.querySelector("#ai-score");
const statusEl = document.querySelector("#status-message");
const pauseButton = document.querySelector("#pause-button");
const restartButton = document.querySelector("#restart-button");

const court = {
  width: canvas.width,
  height: canvas.height,
  winningScore: 7,
};

const paddle = {
  width: 16,
  height: 104,
  speed: 560,
  inset: 32,
};

const state = {
  running: true,
  winner: null,
  playerScore: 0,
  aiScore: 0,
  lastTime: 0,
  keys: new Set(),
  player: makePaddle(paddle.inset),
  ai: makePaddle(court.width - paddle.inset - paddle.width),
  ball: makeBall(),
};

function makePaddle(x) {
  return {
    x,
    y: court.height / 2 - paddle.height / 2,
    width: paddle.width,
    height: paddle.height,
  };
}

function makeBall(direction = Math.random() > 0.5 ? 1 : -1) {
  const angle = (Math.random() * 0.7 - 0.35);

  return {
    x: court.width / 2,
    y: court.height / 2,
    radius: 9,
    speed: 420,
    vx: direction * 420 * Math.cos(angle),
    vy: 420 * Math.sin(angle),
  };
}

function resetBall(direction) {
  state.ball = makeBall(direction);
}

function restartGame() {
  state.playerScore = 0;
  state.aiScore = 0;
  state.winner = null;
  state.running = true;
  state.player.y = court.height / 2 - paddle.height / 2;
  state.ai.y = court.height / 2 - paddle.height / 2;
  resetBall(Math.random() > 0.5 ? 1 : -1);
  updateScoreboard();
}

function togglePause() {
  if (state.winner) {
    return;
  }

  state.running = !state.running;
  updateScoreboard();
}

function updateScoreboard() {
  playerScoreEl.textContent = state.playerScore;
  aiScoreEl.textContent = state.aiScore;
  pauseButton.textContent = state.running ? "Pause" : "Resume";

  if (state.winner) {
    statusEl.textContent = state.winner === "player" ? "You win! Restart for another match." : "AI wins! Restart to try again.";
    return;
  }

  statusEl.textContent = state.running ? "First to 7 wins. Press Space to pause." : "Paused. Press Space or Resume to continue.";
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function movePlayer(dt) {
  let direction = 0;

  if (state.keys.has("arrowup") || state.keys.has("w")) {
    direction -= 1;
  }

  if (state.keys.has("arrowdown") || state.keys.has("s")) {
    direction += 1;
  }

  state.player.y = clamp(state.player.y + direction * paddle.speed * dt, 0, court.height - paddle.height);
}

function moveAi(dt) {
  const center = state.ai.y + state.ai.height / 2;
  const target = state.ball.y - state.ai.height / 2;
  const reactionSpeed = state.ball.vx > 0 ? 455 : 300;
  const distance = target + state.ai.height / 2 - center;

  state.ai.y = clamp(state.ai.y + clamp(distance, -reactionSpeed * dt, reactionSpeed * dt), 0, court.height - state.ai.height);
}

function updateBall(dt) {
  const ball = state.ball;

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  if (ball.y - ball.radius <= 0 || ball.y + ball.radius >= court.height) {
    ball.y = clamp(ball.y, ball.radius, court.height - ball.radius);
    ball.vy *= -1;
  }

  collideWithPaddle(state.player, 1);
  collideWithPaddle(state.ai, -1);

  if (ball.x + ball.radius < 0) {
    state.aiScore += 1;
    afterPoint(-1);
  }

  if (ball.x - ball.radius > court.width) {
    state.playerScore += 1;
    afterPoint(1);
  }
}

function collideWithPaddle(racket, direction) {
  const ball = state.ball;
  const ballLeft = ball.x - ball.radius;
  const ballRight = ball.x + ball.radius;
  const ballTop = ball.y - ball.radius;
  const ballBottom = ball.y + ball.radius;
  const paddleLeft = racket.x;
  const paddleRight = racket.x + racket.width;
  const paddleTop = racket.y;
  const paddleBottom = racket.y + racket.height;

  const isOverlapping = ballRight >= paddleLeft && ballLeft <= paddleRight && ballBottom >= paddleTop && ballTop <= paddleBottom;
  const isMovingTowardPaddle = direction > 0 ? ball.vx < 0 : ball.vx > 0;

  if (!isOverlapping || !isMovingTowardPaddle) {
    return;
  }

  const hitPoint = (ball.y - (racket.y + racket.height / 2)) / (racket.height / 2);
  const bounceAngle = hitPoint * 0.9;
  ball.speed = Math.min(ball.speed + 22, 720);
  ball.vx = direction * ball.speed * Math.cos(bounceAngle);
  ball.vy = ball.speed * Math.sin(bounceAngle);
  ball.x = direction > 0 ? paddleRight + ball.radius : paddleLeft - ball.radius;
}

function afterPoint(direction) {
  if (state.playerScore >= court.winningScore || state.aiScore >= court.winningScore) {
    state.winner = state.playerScore > state.aiScore ? "player" : "ai";
    state.running = false;
  } else {
    resetBall(direction);
  }

  updateScoreboard();
}

function draw() {
  ctx.clearRect(0, 0, court.width, court.height);

  const gradient = ctx.createLinearGradient(0, 0, court.width, court.height);
  gradient.addColorStop(0, "#07101f");
  gradient.addColorStop(1, "#0d1d31");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, court.width, court.height);

  drawNet();
  drawPaddle(state.player, "#75f0c1");
  drawPaddle(state.ai, "#7ab8ff");
  drawBall();

  if (!state.running) {
    drawOverlay();
  }
}

function drawNet() {
  ctx.strokeStyle = "rgba(245, 251, 255, 0.28)";
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 18]);
  ctx.beginPath();
  ctx.moveTo(court.width / 2, 24);
  ctx.lineTo(court.width / 2, court.height - 24);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawPaddle(racket, color) {
  ctx.fillStyle = color;
  roundRect(racket.x, racket.y, racket.width, racket.height, 8);
  ctx.fill();
}

function drawBall() {
  ctx.fillStyle = "#f5fbff";
  ctx.beginPath();
  ctx.arc(state.ball.x, state.ball.y, state.ball.radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawOverlay() {
  ctx.fillStyle = "rgba(2, 7, 18, 0.58)";
  ctx.fillRect(0, 0, court.width, court.height);
  ctx.fillStyle = "#f5fbff";
  ctx.font = "700 36px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(state.winner ? "Game Over" : "Paused", court.width / 2, court.height / 2 - 20);
  ctx.font = "500 18px system-ui, sans-serif";
  ctx.fillText(state.winner ? "Press Restart to play again" : "Press Space to resume", court.width / 2, court.height / 2 + 24);
}

function roundRect(x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function gameLoop(time) {
  const dt = Math.min((time - state.lastTime) / 1000 || 0, 0.03);
  state.lastTime = time;

  if (state.running) {
    movePlayer(dt);
    moveAi(dt);
    updateBall(dt);
  }

  draw();
  requestAnimationFrame(gameLoop);
}

function movePlayerToClientY(clientY) {
  const rect = canvas.getBoundingClientRect();
  const y = (clientY - rect.top) * (court.height / rect.height);
  state.player.y = clamp(y - state.player.height / 2, 0, court.height - state.player.height);
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();

  if (["arrowup", "arrowdown", " "].includes(key)) {
    event.preventDefault();
  }

  if (key === " ") {
    togglePause();
    return;
  }

  state.keys.add(key);
});

window.addEventListener("keyup", (event) => {
  state.keys.delete(event.key.toLowerCase());
});

canvas.addEventListener("pointerdown", (event) => {
  canvas.setPointerCapture(event.pointerId);
  movePlayerToClientY(event.clientY);
});

canvas.addEventListener("pointermove", (event) => {
  if (event.buttons === 1 || event.pointerType === "touch") {
    movePlayerToClientY(event.clientY);
  }
});

pauseButton.addEventListener("click", togglePause);
restartButton.addEventListener("click", restartGame);

updateScoreboard();
requestAnimationFrame(gameLoop);
