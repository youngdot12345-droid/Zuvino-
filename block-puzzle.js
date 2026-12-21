(() => {
  "use strict";
  const SIZE = 8;
  const shapes = [
    [[0,0]], [[0,0],[0,1]], [[0,0],[1,0]], [[0,0],[0,1],[0,2]],
    [[0,0],[1,0],[2,0]], [[0,0],[0,1],[1,0],[1,1]],
    [[0,0],[1,0],[1,1]], [[0,0],[0,1],[0,2],[1,1]],
    [[0,0],[1,0],[2,0],[2,1]], [[0,0],[0,1],[0,2],[0,3]],
    [[0,0],[1,0],[2,0],[3,0]], [[0,0],[0,1],[1,1],[1,2]]
  ];
  const boardEl = document.getElementById("board");
  const piecesEl = document.getElementById("pieces");
  const scoreEl = document.getElementById("score");
  const messageEl = document.getElementById("message");
  let board, score, tray, selected;

  function randomShape() { return shapes[Math.floor(Math.random() * shapes.length)]; }
  function newTray() { return [randomShape(), randomShape(), randomShape()]; }
  function init() {
    board = Array.from({length: SIZE}, () => Array(SIZE).fill(false));
    score = 0; tray = newTray(); selected = -1;
    scoreEl.textContent = "0";
    messageEl.textContent = "Select a shape to begin.";
    render();
  }
  function render() {
    boardEl.innerHTML = "";
    for (let r=0;r<SIZE;r++) for (let c=0;c<SIZE;c++) {
      const cell = document.createElement("button");
      cell.type = "button"; cell.className = "cell" + (board[r][c] ? " filled" : "");
      cell.setAttribute("role","gridcell");
      cell.setAttribute("aria-label", "Row " + (r+1) + ", column " + (c+1) + (board[r][c] ? ", filled" : ", empty"));
      cell.addEventListener("click", () => place(r,c));
      boardEl.appendChild(cell);
    }
    piecesEl.innerHTML = "";
    tray.forEach((shape,index) => {
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "piece" + (selected === index ? " selected" : "");
      btn.disabled = !shape;
      btn.setAttribute("aria-label", shape ? "Select shape " + (index+1) : "Used shape");
      if (shape) {
        const maxR = Math.max(...shape.map(p=>p[0])) + 1;
        const maxC = Math.max(...shape.map(p=>p[1])) + 1;
        const preview = document.createElement("span"); preview.className = "mini-shape";
        preview.style.gridTemplateColumns = "repeat(" + maxC + ",13px)";
        for (let r=0;r<maxR;r++) for (let c=0;c<maxC;c++) {
          const dot = document.createElement("i");
          dot.className = "mini-cell" + (shape.some(p=>p[0]===r && p[1]===c) ? "" : " empty");
          preview.appendChild(dot);
        }
        btn.appendChild(preview);
        btn.addEventListener("click", () => { selected = index; messageEl.textContent = "Tap an empty area to place your shape."; render(); });
      }
      piecesEl.appendChild(btn);
    });
  }
  function fits(shape,row,col) {
    return shape.every(([r,c]) => row+r<SIZE && col+c<SIZE && !board[row+r][col+c]);
  }
  function hasAnyMove() {
    return tray.some(shape => shape && board.some((line,r) => line.some((_,c) => fits(shape,r,c))));
  }
  function place(row,col) {
    if (selected < 0 || !tray[selected]) { messageEl.textContent = "Choose one of the available shapes first."; return; }
    const shape = tray[selected];
    if (!fits(shape,row,col)) { messageEl.textContent = "That shape does not fit there. Try another spot."; return; }
    shape.forEach(([r,c]) => { board[row+r][col+c] = true; });
    score += shape.length;
    tray[selected] = null; selected = -1;
    const fullRows = board.map((line,r) => line.every(Boolean) ? r : -1).filter(r=>r>=0);
    const fullCols = Array.from({length:SIZE},(_,c)=>c).filter(c=>board.every(line=>line[c]));
    fullRows.forEach(r => board[r].fill(false));
    fullCols.forEach(c => board.forEach(line => line[c]=false));
    const cleared = fullRows.length + fullCols.length;
    if (cleared) score += cleared * 10 + Math.max(0,cleared-1)*5;
    scoreEl.textContent = String(score);
    if (tray.every(shape=>!shape)) tray = newTray();
    render();
    if (!hasAnyMove()) {
      messageEl.textContent = "No more moves. Final score: " + score + ". Restart to play again.";
      piecesEl.querySelectorAll("button").forEach(btn => btn.disabled = true);
    } else {
      messageEl.textContent = cleared ? "Great! Cleared " + cleared + (cleared===1 ? " line." : " lines.") : "Nice placement. Keep going!";
    }
  }
  document.getElementById("restart").addEventListener("click", init);
  document.getElementById("home").addEventListener("click", () => { window.location.href = "games.html"; });
  init();
})();