(() => {
  "use strict";

  const canvas = document.querySelector("#tetris-board");
  if (!canvas) return;

  const context = canvas.getContext("2d");
  const scoreNode = document.querySelector("#score");
  const highScoreNode = document.querySelector("#high-score");
  const statusNode = document.querySelector("#game-status");
  const startButton = document.querySelector("#start-game");
  const pauseButton = document.querySelector("#pause-game");
  const restartButton = document.querySelector("#restart-game");
  const columns = 10;
  const rows = 20;
  const cellSize = canvas.width / columns;
  const colors = ["#1ed760", "#57b5ff", "#ffcf33", "#ff7a59", "#c77dff", "#f38ba8", "#72efdd"];
  const pieces = [
    [[1, 1, 1, 1]],
    [[1, 1], [1, 1]],
    [[0, 1, 0], [1, 1, 1]],
    [[1, 0, 0], [1, 1, 1]],
    [[0, 0, 1], [1, 1, 1]],
    [[1, 1, 0], [0, 1, 1]],
    [[0, 1, 1], [1, 1, 0]]
  ];

  let board;
  let active;
  let score = 0;
  let highScore = Number(localStorage.getItem("tetris-high-score") || 0);
  let lockCount = 0;
  let state = "ready";
  let timer = 0;
  let lastDrop = 0;

  const clone = (shape) => shape.map((row) => row.slice());

  function resetBoard() {
    board = Array.from({ length: rows }, () => Array(columns).fill(0));
  }

  function setStatus(label) {
    statusNode.textContent = label;
    scoreNode.textContent = String(score);
    highScoreNode.textContent = String(highScore);
  }

  function spawn() {
    const shape = clone(pieces[Math.floor(Math.random() * pieces.length)]);
    active = { shape, x: Math.floor((columns - shape[0].length) / 2), y: 0, color: colors[Math.floor(Math.random() * colors.length)] };
    if (collides(active)) endGame();
  }

  function collides(piece, offsetX = 0, offsetY = 0, shape = piece.shape) {
    return shape.some((row, rowIndex) => row.some((cell, columnIndex) => {
      if (!cell) return false;
      const x = piece.x + columnIndex + offsetX;
      const y = piece.y + rowIndex + offsetY;
      return x < 0 || x >= columns || y >= rows || (y >= 0 && board[y][x]);
    }));
  }

  function rotate() {
    const rotated = active.shape[0].map((_, index) => active.shape.map((row) => row[index]).reverse());
    if (!collides(active, 0, 0, rotated)) active.shape = rotated;
  }

  function merge() {
    active.shape.forEach((row, rowIndex) => row.forEach((cell, columnIndex) => {
      if (cell && active.y + rowIndex >= 0) board[active.y + rowIndex][active.x + columnIndex] = active.color;
    }));
  }

  function clearLines() {
    let cleared = 0;
    board = board.filter((row) => {
      if (row.every(Boolean)) { cleared += 1; return false; }
      return true;
    });
    while (board.length < rows) board.unshift(Array(columns).fill(0));
    if (cleared) score += [0, 100, 300, 500, 800][cleared];
  }

  function overlapsActive(x, y) {
    return active.shape.some((row, rowIndex) => row.some((cell, columnIndex) => cell && active.x + columnIndex === x && active.y + rowIndex === y));
  }

  function installRandomBlock() {
    const candidates = [];
    for (let y = 5; y < 15; y += 1) {
      for (let x = 2; x < 8; x += 1) {
        if (!board[y][x] && !overlapsActive(x, y)) candidates.push({ x, y });
      }
    }
    if (!candidates.length) return;
    const spot = candidates[Math.floor(Math.random() * candidates.length)];
    board[spot.y][spot.x] = colors[Math.floor(Math.random() * colors.length)];
  }

  function lock() {
    merge();
    clearLines();
    lockCount += 1;
    if (lockCount % 5 === 0) installRandomBlock();
    spawn();
  }

  function move(deltaX, deltaY) {
    if (state !== "playing") return;
    if (!collides(active, deltaX, deltaY)) {
      active.x += deltaX;
      active.y += deltaY;
      if (deltaY > 0) score += 1;
      return true;
    }
    if (deltaY > 0) lock();
    return false;
  }

  function hardDrop() {
    if (state !== "playing") return;
    let distance = 0;
    while (!collides(active, 0, 1)) { active.y += 1; distance += 1; }
    score += distance * 2;
    lock();
  }

  function endGame() {
    state = "gameOver";
    window.clearInterval(timer);
    if (score > highScore) {
      highScore = score;
      localStorage.setItem("tetris-high-score", String(highScore));
    }
    setStatus("Game over");
  }

  function start() {
    resetBoard();
    score = 0;
    lockCount = 0;
    state = "playing";
    spawn();
    lastDrop = performance.now();
    setStatus("Playing");
    canvas.focus();
    window.clearInterval(timer);
    timer = window.setInterval(() => {
      if (state === "playing") move(0, 1);
      draw();
    }, 600);
  }

  function togglePause() {
    if (state === "playing") { state = "paused"; setStatus("Paused"); }
    else if (state === "paused") { state = "playing"; setStatus("Playing"); }
  }

  function drawCell(x, y, color) {
    context.fillStyle = color;
    context.fillRect(x * cellSize + 1, y * cellSize + 1, cellSize - 2, cellSize - 2);
  }

  function draw() {
    context.fillStyle = "#090909";
    context.fillRect(0, 0, canvas.width, canvas.height);
    board.forEach((row, y) => row.forEach((color, x) => { if (color) drawCell(x, y, color); }));
    if (active) active.shape.forEach((row, y) => row.forEach((cell, x) => { if (cell && active.y + y >= 0) drawCell(active.x + x, active.y + y, active.color); }));
  }

  document.addEventListener("keydown", (event) => {
    if (document.activeElement !== canvas) return;
    if (["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", "Space"].includes(event.code)) event.preventDefault();
    if (event.code === "ArrowLeft") move(-1, 0);
    if (event.code === "ArrowRight") move(1, 0);
    if (event.code === "ArrowDown") move(0, 1);
    if (event.code === "ArrowUp" && state === "playing") rotate();
    if (event.code === "Space") hardDrop();
    if (event.key.toLowerCase() === "p") togglePause();
    if (event.key.toLowerCase() === "r") start();
    draw();
  });

  startButton.addEventListener("click", start);
  pauseButton.addEventListener("click", togglePause);
  restartButton.addEventListener("click", start);
  resetBoard();
  setStatus("Ready");
  draw();
})();
