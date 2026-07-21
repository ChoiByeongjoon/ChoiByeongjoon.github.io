"use strict";

(() => {
  const canvas = document.querySelector("#game-board");
  const startButton = document.querySelector("#start-game");
  const pauseButton = document.querySelector("#pause-game");
  const restartButton = document.querySelector("#restart-game");
  const status = document.querySelector("#game-status");
  const scoreElement = document.querySelector("#score");
  const highScoreElement = document.querySelector("#high-score");
  if (!canvas || !startButton || !pauseButton || !restartButton) return;

  const context = canvas.getContext("2d");
  const columns = 20;
  const rows = 16;
  const cellSize = canvas.width / columns;
  const tickMs = 145;
  const enemyEventMs = 4000;
  const directions = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 }
  };
  const colors = { grid: "#0a2d1e", snake: "#53ff9a", head: "#d8ffe9", food: "#f3ff69", enemy: "#ff8a8a", explosion: "#ffb36b" };
  let snake;
  let food;
  let direction;
  let nextDirection;
  let enemy;
  let score = 0;
  let highScore = Number.parseInt(localStorage.getItem("worm-high-score") || "0", 10) || 0;
  let running = false;
  let paused = false;
  let gameOver = false;
  let gameTimer = null;
  let enemyTimer = null;
  let respawnTimer = null;

  const samePosition = (a, b) => a && b && a.x === b.x && a.y === b.y;
  const randomCell = () => ({ x: Math.floor(Math.random() * columns), y: Math.floor(Math.random() * rows) });
  const occupied = (position) => snake.some((segment) => samePosition(segment, position)) || (enemy.active && samePosition(enemy.position, position));

  function setStatus(message, state = "") {
    status.textContent = message;
    if (state) status.dataset.state = state;
    else delete status.dataset.state;
  }

  function updateScore() {
    scoreElement.textContent = String(score);
    highScoreElement.textContent = String(highScore);
  }

  function placeFood() {
    let candidate = randomCell();
    let attempts = 0;
    while (occupied(candidate) && attempts < 200) {
      candidate = randomCell();
      attempts += 1;
    }
    food = candidate;
  }

  function placeEnemy() {
    let candidate = randomCell();
    let attempts = 0;
    while (snake.some((segment) => samePosition(segment, candidate)) && attempts < 200) {
      candidate = randomCell();
      attempts += 1;
    }
    enemy = { position: candidate, direction: { ...directions.left }, active: true, exploding: false };
  }

  function resetState() {
    clearTimers();
    snake = [{ x: 9, y: 8 }, { x: 8, y: 8 }, { x: 7, y: 8 }];
    direction = { ...directions.right };
    nextDirection = { ...direction };
    score = 0;
    gameOver = false;
    paused = false;
    placeEnemy();
    placeFood();
    updateScore();
    setStatus("시작 버튼을 눌러 게임을 시작하세요.");
    render();
  }

  function clearTimers() {
    if (gameTimer !== null) clearInterval(gameTimer);
    if (enemyTimer !== null) clearTimeout(enemyTimer);
    if (respawnTimer !== null) clearTimeout(respawnTimer);
    gameTimer = null;
    enemyTimer = null;
    respawnTimer = null;
  }

  function drawCell(position, color, inset = 2) {
    context.fillStyle = color;
    context.fillRect(position.x * cellSize + inset, position.y * cellSize + inset, cellSize - inset * 2, cellSize - inset * 2);
  }

  function render() {
    context.fillStyle = "#020b07";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = colors.grid;
    context.lineWidth = 1;
    for (let x = 0; x <= columns; x += 1) {
      context.beginPath(); context.moveTo(x * cellSize, 0); context.lineTo(x * cellSize, canvas.height); context.stroke();
    }
    for (let y = 0; y <= rows; y += 1) {
      context.beginPath(); context.moveTo(0, y * cellSize); context.lineTo(canvas.width, y * cellSize); context.stroke();
    }
    drawCell(food, colors.food, 4);
    if (enemy.active) {
      drawCell(enemy.position, enemy.exploding ? colors.explosion : colors.enemy, enemy.exploding ? 1 : 3);
      if (enemy.exploding) { context.strokeStyle = colors.explosion; context.strokeRect(enemy.position.x * cellSize + 1, enemy.position.y * cellSize + 1, cellSize - 2, cellSize - 2); }
    }
    snake.forEach((segment, index) => drawCell(segment, index === 0 ? colors.head : colors.snake, 2));
  }

  function moveEnemy() {
    if (!enemy.active || enemy.exploding) return;
    const options = Object.values(directions).filter((candidate) => candidate.x + enemy.direction.x !== 0 || candidate.y + enemy.direction.y !== 0);
    const candidateDirection = options[Math.floor(Math.random() * options.length)];
    const next = { x: enemy.position.x + candidateDirection.x, y: enemy.position.y + candidateDirection.y };
    if (next.x >= 0 && next.x < columns && next.y >= 0 && next.y < rows) {
      enemy.direction = { ...candidateDirection };
      enemy.position = next;
    }
  }

  function scheduleEnemyExplosion() {
    if (!running || gameOver) return;
    enemyTimer = setTimeout(explodeEnemy, enemyEventMs);
  }

  function explodeEnemy() {
    enemyTimer = null;
    if (!running || gameOver) return;
    enemy.exploding = true;
    enemy.active = false;
    render();
    respawnTimer = setTimeout(respawnEnemy, enemyEventMs);
  }

  function respawnEnemy() {
    respawnTimer = null;
    if (!running || gameOver) return;
    placeEnemy();
    render();
    scheduleEnemyExplosion();
  }

  function endGame(message = "게임 오버") {
    running = false;
    paused = false;
    gameOver = true;
    clearTimers();
    pauseButton.disabled = true;
    startButton.disabled = false;
    setStatus(`${message} · 재시작 버튼을 눌러 다시 도전하세요.`, "over");
    render();
  }

  function step() {
    if (!running || paused || gameOver) return;
    direction = { ...nextDirection };
    let nextMove = { ...direction };
    let head = { x: snake[0].x + nextMove.x, y: snake[0].y + nextMove.y };
    const hitWall = head.x < 0 || head.x >= columns || head.y < 0 || head.y >= rows;
    if (hitWall) {
      nextMove = { x: -nextMove.x, y: -nextMove.y };
      direction = { ...nextMove };
      nextDirection = { ...nextMove };
      head = { x: snake[0].x + nextMove.x, y: snake[0].y + nextMove.y };
    }
    const hitSelf = snake.some((segment) => samePosition(segment, head));
    const hitEnemy = enemy.active && !enemy.exploding && samePosition(enemy.position, head);
    if (hitSelf || hitEnemy) { endGame(hitEnemy ? "적과 충돌했습니다" : "몸에 충돌했습니다"); return; }
    snake.unshift(head);
    if (samePosition(head, food)) { score += 10; highScore = Math.max(highScore, score); localStorage.setItem("worm-high-score", String(highScore)); placeFood(); }
    else snake.pop();
    moveEnemy();
    if (enemy.active && !enemy.exploding && snake.some((segment) => samePosition(segment, enemy.position))) { endGame("적과 충돌했습니다"); return; }
    render();
  }

  function changeDirection(name) {
    const candidate = directions[name];
    if (!candidate || (candidate.x + direction.x === 0 && candidate.y + direction.y === 0)) return;
    nextDirection = { ...candidate };
  }

  function startGame() {
    if (gameOver) resetState();
    if (running && !paused) return;
    running = true;
    paused = false;
    startButton.disabled = true;
    pauseButton.disabled = false;
    pauseButton.textContent = "일시정지";
    setStatus("게임 진행 중");
    if (gameTimer === null) gameTimer = setInterval(step, tickMs);
    if (enemyTimer === null && respawnTimer === null) scheduleEnemyExplosion();
  }

  function togglePause() {
    if (!running || gameOver) return;
    paused = !paused;
    pauseButton.textContent = paused ? "계속하기" : "일시정지";
    setStatus(paused ? "일시정지됨" : "게임 진행 중");
  }

  document.addEventListener("keydown", (event) => {
    const keyMap = { ArrowUp: "up", w: "up", W: "up", ArrowDown: "down", s: "down", S: "down", ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right" };
    if (keyMap[event.key]) { event.preventDefault(); changeDirection(keyMap[event.key]); }
    if (event.key === " " && running) { event.preventDefault(); togglePause(); }
  });
  document.querySelectorAll("[data-direction]").forEach((button) => button.addEventListener("click", () => changeDirection(button.dataset.direction)));
  startButton.addEventListener("click", startGame);
  pauseButton.addEventListener("click", togglePause);
  restartButton.addEventListener("click", () => { resetState(); startGame(); });

  window.__wormGame = { getState: () => ({ running, paused, gameOver, score, highScore, snakeLength: snake.length, enemyActive: enemy.active }) };
  highScoreElement.textContent = String(highScore);
  resetState();
})();
