const canvas = document.querySelector("#gameCanvas");
const ctx = canvas.getContext("2d");
const playerScoreEl = document.querySelector("#playerScore");
const aiScoreEl = document.querySelector("#aiScore");
const statusText = document.querySelector("#statusText");
const startButton = document.querySelector("#startButton");
const pauseButton = document.querySelector("#pauseButton");
const restartButton = document.querySelector("#restartButton");

const winningScore = 7;
const keys = new Set();
let animationId = null;
let lastTime = 0;
let running = false;
let paused = false;

const game = {
  width: canvas.width,
  height: canvas.height,
  playerScore: 0,
  aiScore: 0,
  paddleWidth: 14,
  paddleHeight: 104,
  paddleMargin: 28,
  paddleSpeed: 560,
  aiSpeed: 415,
  playerY: 0,
  aiY: 0,
  ball: {
    x: 0,
    y: 0,
    radius: 10,
    speed: 420,
    vx: 0,
    vy: 0
  }
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function resetPaddles() {
  game.playerY = (game.height - game.paddleHeight) / 2;
  game.aiY = game.playerY;
}

function resetBall(direction = Math.random() > 0.5 ? 1 : -1) {
  const angle = (Math.random() * 0.8 - 0.4);
  game.ball.x = game.width / 2;
  game.ball.y = game.height / 2;
  game.ball.vx = Math.cos(angle) * game.ball.speed * direction;
  game.ball.vy = Math.sin(angle) * game.ball.speed;
}

function updateScoreboard(message) {
  playerScoreEl.textContent = String(game.playerScore);
  aiScoreEl.textContent = String(game.aiScore);
  statusText.textContent = message;
}

function newGame() {
  game.playerScore = 0;
  game.aiScore = 0;
  resetPaddles();
  resetBall();
  updateScoreboard("Ready");
  paused = false;
}

function drawCourt() {
  ctx.clearRect(0, 0, game.width, game.height);

  const gradient = ctx.createLinearGradient(0, 0, game.width, game.height);
  gradient.addColorStop(0, "#06111f");
  gradient.addColorStop(1, "#090d1c");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, game.width, game.height);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 18]);
  ctx.beginPath();
  ctx.moveTo(game.width / 2, 20);
  ctx.lineTo(game.width / 2, game.height - 20);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = "rgba(114, 247, 212, 0.22)";
  ctx.strokeRect(12, 12, game.width - 24, game.height - 24);
}

function drawPaddle(x, y, color) {
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.fillRect(x, y, game.paddleWidth, game.paddleHeight);
  ctx.shadowBlur = 0;
}

function drawBall() {
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "#72f7d4";
  ctx.shadowBlur = 20;
  ctx.beginPath();
  ctx.arc(game.ball.x, game.ball.y, game.ball.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}

function draw() {
  drawCourt();
  drawPaddle(game.paddleMargin, game.playerY, "#72f7d4");
  drawPaddle(game.width - game.paddleMargin - game.paddleWidth, game.aiY, "#7aa8ff");
  drawBall();
}

function movePlayer(delta) {
  let direction = 0;
  if (keys.has("w") || keys.has("arrowup")) {
    direction -= 1;
  }
  if (keys.has("s") || keys.has("arrowdown")) {
    direction += 1;
  }

  game.playerY = clamp(
    game.playerY + direction * game.paddleSpeed * delta,
    0,
    game.height - game.paddleHeight
  );
}

function moveAi(delta) {
  const aiCenter = game.aiY + game.paddleHeight / 2;
  const target = game.ball.y - game.paddleHeight / 2;
  const difficultyOffset = game.ball.vx > 0 ? 0 : Math.sin(performance.now() / 450) * 28;
  const desired = target + difficultyOffset;
  const distance = desired + game.paddleHeight / 2 - aiCenter;
  const step = clamp(distance, -game.aiSpeed * delta, game.aiSpeed * delta);

  game.aiY = clamp(game.aiY + step, 0, game.height - game.paddleHeight);
}

function hitPaddle(paddleX, paddleY, isPlayer) {
  const ball = game.ball;
  const withinX = isPlayer
    ? ball.x - ball.radius <= paddleX + game.paddleWidth && ball.x >= paddleX
    : ball.x + ball.radius >= paddleX && ball.x <= paddleX + game.paddleWidth;
  const withinY = ball.y + ball.radius >= paddleY && ball.y - ball.radius <= paddleY + game.paddleHeight;

  if (!withinX || !withinY) {
    return false;
  }

  const paddleCenter = paddleY + game.paddleHeight / 2;
  const impact = (ball.y - paddleCenter) / (game.paddleHeight / 2);
  const speed = Math.hypot(ball.vx, ball.vy) * 1.04;
  const direction = isPlayer ? 1 : -1;

  ball.vx = direction * Math.max(game.ball.speed, speed) * 0.92;
  ball.vy = impact * Math.max(game.ball.speed, speed) * 0.72;
  ball.x = isPlayer
    ? paddleX + game.paddleWidth + ball.radius
    : paddleX - ball.radius;
  return true;
}

function awardPoint(playerWonPoint) {
  if (playerWonPoint) {
    game.playerScore += 1;
  } else {
    game.aiScore += 1;
  }

  const winner = game.playerScore >= winningScore ? "You win!" : game.aiScore >= winningScore ? "AI wins" : null;
  if (winner) {
    running = false;
    paused = false;
    updateScoreboard(winner);
    draw();
    return;
  }

  updateScoreboard(playerWonPoint ? "Point to you" : "Point to AI");
  resetBall(playerWonPoint ? -1 : 1);
}

function update(delta) {
  movePlayer(delta);
  moveAi(delta);

  const ball = game.ball;
  ball.x += ball.vx * delta;
  ball.y += ball.vy * delta;

  if (ball.y - ball.radius <= 0 || ball.y + ball.radius >= game.height) {
    ball.y = clamp(ball.y, ball.radius, game.height - ball.radius);
    ball.vy *= -1;
  }

  const playerX = game.paddleMargin;
  const aiX = game.width - game.paddleMargin - game.paddleWidth;
  hitPaddle(playerX, game.playerY, true);
  hitPaddle(aiX, game.aiY, false);

  if (ball.x + ball.radius < 0) {
    awardPoint(false);
  } else if (ball.x - ball.radius > game.width) {
    awardPoint(true);
  }
}

function loop(timestamp) {
  if (!running || paused) {
    return;
  }

  const delta = Math.min((timestamp - lastTime) / 1000 || 0, 0.03);
  lastTime = timestamp;
  update(delta);
  draw();
  animationId = requestAnimationFrame(loop);
}

function startGame() {
  if (game.playerScore >= winningScore || game.aiScore >= winningScore) {
    newGame();
  }

  if (!running) {
    running = true;
  }
  paused = false;
  lastTime = performance.now();
  updateScoreboard("Playing");
  cancelAnimationFrame(animationId);
  animationId = requestAnimationFrame(loop);
}

function togglePause() {
  if (!running) {
    return;
  }

  paused = !paused;
  updateScoreboard(paused ? "Paused" : "Playing");
  if (!paused) {
    lastTime = performance.now();
    animationId = requestAnimationFrame(loop);
  }
}

function restartGame() {
  running = false;
  paused = false;
  cancelAnimationFrame(animationId);
  newGame();
  draw();
}

function setPlayerFromPointer(event) {
  const rect = canvas.getBoundingClientRect();
  const scaleY = game.height / rect.height;
  const pointerY = (event.clientY - rect.top) * scaleY;
  game.playerY = clamp(pointerY - game.paddleHeight / 2, 0, game.height - game.paddleHeight);
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["w", "s", "arrowup", "arrowdown", " "].includes(key)) {
    event.preventDefault();
  }
  if (key === " ") {
    togglePause();
  } else {
    keys.add(key);
  }
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.key.toLowerCase());
});

canvas.addEventListener("pointermove", setPlayerFromPointer);
canvas.addEventListener("pointerdown", (event) => {
  setPlayerFromPointer(event);
  canvas.setPointerCapture(event.pointerId);
  if (!running) {
    startGame();
  }
});

startButton.addEventListener("click", startGame);
pauseButton.addEventListener("click", togglePause);
restartButton.addEventListener("click", restartGame);

newGame();
draw();
