"use strict";

(() => {
  const canvas = document.querySelector("#tetris-board");
  const startButton = document.querySelector("#tetris-start");
  const pauseButton = document.querySelector("#tetris-pause");
  const restartButton = document.querySelector("#tetris-restart");
  const status = document.querySelector("#tetris-status");
  const scoreElement = document.querySelector("#tetris-score");
  const highScoreElement = document.querySelector("#tetris-high-score");
  if (!canvas || !startButton || !pauseButton || !restartButton) return;
  const context = canvas.getContext("2d"); const columns = 10; const rows = 20; const cellSize = canvas.width / columns; const fallMs = 4000; const lockMs = 4000;
  const shapes = [["1111"], ["110", "011"], ["010", "111"], ["10", "111"], ["01", "111"], ["11", "11"]];
  const colors = ["#69a7ff", "#4cc9f0", "#f72585", "#ffb703", "#80ed99", "#c77dff", "#ffd166"];
  let board; let piece; let score = 0; let highScore = Number.parseInt(localStorage.getItem("tetris-high-score") || "0", 10) || 0; let running = false; let paused = false; let gameOver = false; let fallTimer = null; let lockTimer = null;
  const setStatus = (message, state = "") => { status.textContent = message; if (state) status.dataset.state = state; else delete status.dataset.state; };
  const updateScore = () => { scoreElement.textContent = String(score); highScoreElement.textContent = String(highScore); };
  const randomShape = () => { const source = shapes[Math.floor(Math.random() * shapes.length)]; return source.map((row) => row.split("").map((cell) => cell === "1" ? 1 : 0)); };
  const createPiece = () => ({ shape: randomShape(), x: 3, y: 0, color: Math.floor(Math.random() * colors.length) });
  const collides = (candidate) => candidate.shape.some((row, y) => row.some((cell, x) => cell && (candidate.x + x < 0 || candidate.x + x >= columns || candidate.y + y >= rows || (candidate.y + y >= 0 && board[candidate.y + y][candidate.x + x]))));
  const drawCell = (x, y, color) => { context.fillStyle = color; context.fillRect(x * cellSize + 1, y * cellSize + 1, cellSize - 2, cellSize - 2); };
  function render() { context.fillStyle = "#101828"; context.fillRect(0, 0, canvas.width, canvas.height); context.strokeStyle = "#263b5a"; for (let x = 0; x <= columns; x += 1) { context.beginPath(); context.moveTo(x * cellSize, 0); context.lineTo(x * cellSize, canvas.height); context.stroke(); } for (let y = 0; y <= rows; y += 1) { context.beginPath(); context.moveTo(0, y * cellSize); context.lineTo(canvas.width, y * cellSize); context.stroke(); } board.forEach((row, y) => row.forEach((cell, x) => { if (cell) drawCell(x, y, colors[cell - 1]); })); if (piece) piece.shape.forEach((row, y) => row.forEach((cell, x) => { if (cell && piece.y + y >= 0) drawCell(piece.x + x, piece.y + y, colors[piece.color]); })); }
  function clearTimers() { if (fallTimer !== null) clearInterval(fallTimer); if (lockTimer !== null) clearTimeout(lockTimer); fallTimer = null; lockTimer = null; }
  function resetState() { clearTimers(); board = Array.from({ length: rows }, () => Array(columns).fill(0)); piece = createPiece(); score = 0; paused = false; gameOver = false; updateScore(); setStatus("시작 버튼을 눌러 게임을 시작하세요."); render(); }
  function lockPiece() { piece.shape.forEach((row, y) => row.forEach((cell, x) => { if (cell && piece.y + y >= 0) board[piece.y + y][piece.x + x] = piece.color + 1; })); const cleared = board.filter((row) => row.every(Boolean)).length; if (cleared) { board = board.filter((row) => !row.every(Boolean)); while (board.length < rows) board.unshift(Array(columns).fill(0)); score += cleared * 10; highScore = Math.max(highScore, score); localStorage.setItem("tetris-high-score", String(highScore)); updateScore(); } piece = createPiece(); if (collides(piece)) endGame("게임 오버"); render(); }
  function tryFall() { if (!running || paused || gameOver) return; const next = { ...piece, y: piece.y + 1 }; if (!collides(next)) { piece.y += 1; render(); return; } if (lockTimer === null) lockTimer = setTimeout(() => { lockTimer = null; if (running && !paused && !gameOver) lockPiece(); }, lockMs); }
  function move(horizontal) { if (!running || paused || gameOver) return; const next = { ...piece, x: piece.x + horizontal }; if (!collides(next)) { piece.x += horizontal; render(); } }
  function endGame(message) { running = false; paused = false; gameOver = true; clearTimers(); startButton.disabled = false; pauseButton.disabled = true; setStatus(`${message} · 재시작 버튼으로 다시 시작하세요.`, "over"); render(); }
  function startGame() { if (gameOver) resetState(); if (running && !paused) return; running = true; paused = false; startButton.disabled = true; pauseButton.disabled = false; pauseButton.textContent = "일시정지"; setStatus("게임 진행 중"); if (fallTimer === null) fallTimer = setInterval(tryFall, fallMs); }
  function togglePause() { if (!running || gameOver) return; paused = !paused; pauseButton.textContent = paused ? "계속하기" : "일시정지"; setStatus(paused ? "일시정지" : "게임 진행 중"); }
  document.addEventListener("keydown", (event) => { if (event.key === "a" || event.key === "A") { event.preventDefault(); move(-1); } if (event.key === "d" || event.key === "D") { event.preventDefault(); move(1); } if (event.key === " " && running) { event.preventDefault(); togglePause(); } });
  document.querySelectorAll("[data-tetris-direction]").forEach((button) => button.addEventListener("click", () => move(button.dataset.tetrisDirection === "left" ? -1 : 1)));
  startButton.addEventListener("click", startGame); pauseButton.addEventListener("click", togglePause); restartButton.addEventListener("click", () => { resetState(); startGame(); });
  window.__tetrisGame = { getState: () => ({ running, paused, gameOver, score, highScore, fallMs, lockMs, piece }) };
  updateScore(); resetState();
})();
