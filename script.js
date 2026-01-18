const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const speedLabelEl = document.getElementById("speedLabel");

const btnStart = document.getElementById("btnStart");
const btnPause = document.getElementById("btnPause");
const btnRestart = document.getElementById("btnRestart");

// Rács beállítás: hány cellából álljon a pálya
const GRID_SIZE = 20;                  // 20x20-as rács
const CELL = canvas.width / GRID_SIZE; // 400 / 20 = 20px egy cella

// Állapot (state) változók
let snake;       // a kígyó testének koordinátái tömbben
let dir;         // aktuális irány (x,y)
let nextDir;     // következő irány (inputból)
let apple;       // alma koordinátája
let score = 0;
let best = Number(localStorage.getItem("snake_best") || 0);
let running = false;
let timer = null;

// Sebesség (tick / másodperc)
let speed = 7; // oktatáson jó, nem túl gyors

bestEl.textContent = best;
speedLabelEl.textContent = speed;

/** 
 * (1) Új játék inicializálása
 * - alaphelyzetbe teszi a kígyót, irányt, pontot
 * - generál egy új almát
 */
function initGame() {
    snake = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 }
    ];

    dir = { x: 1, y: 0 };
    nextDir = { x: 1, y: 0 };

    score = 0;
    scoreEl.textContent = score;

    apple = spawnApple();
    draw(); // rajzoljunk egy kezdőképet
}

/**
 * (2) Alma lerakása olyan helyre, ahol nincs kígyó
 * - véletlen cellát választ
 * - ha a kígyó ott van, újrapróbálja
 */
function spawnApple() {
    while (true) {
        const pos = {
            x: Math.floor(Math.random() * GRID_SIZE),
            y: Math.floor(Math.random() * GRID_SIZE)
        };

        const onSnake = snake.some(s => s.x === pos.x && s.y === pos.y);
        if (!onSnake) return pos;
    }
}

/**
 * (3) Játék indítása (ha még nem fut)
 * - időzítőt indítunk: ennyiszer frissül a játék másodpercenként
 */
function start() {
    if (running) return;
    running = true;

    const intervalMs = Math.floor(1000 / speed);
    timer = setInterval(tick, intervalMs);
}

/**
 * (4) Játék szüneteltetése
 * - leállítja az időzítőt, de az állapot megmarad
 */
function pause() {
    running = false;
    if (timer) clearInterval(timer);
    timer = null;
}

/**
 * (5) Újrakezdés
 * - szünet, init, majd opcionálisan start
 */
function restart() {
    pause();
    initGame();
}

/**
 * (6) Egy “lépés” a játékban (game loop / tick)
 * - irány frissítése
 * - fej mozgatása
 * - ütközések ellenőrzése
 * - alma evés kezelése
 * - újrarajzolás
 */
function tick() {
    dir = nextDir;

    const head = snake[0];
    const newHead = { x: head.x + dir.x, y: head.y + dir.y };

    // Falnak ütközés
    if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
        return gameOver();
    }

    // Saját testbe ütközés
    const hitsSelf = snake.some(seg => seg.x === newHead.x && seg.y === newHead.y);
    if (hitsSelf) {
        return gameOver();
    }

    // Fej hozzáadása a kígyó elejére
    snake.unshift(newHead);

    // Alma evés: ha a fej az alma helyére lép
    if (newHead.x === apple.x && newHead.y === apple.y) {
        score += 1;
        scoreEl.textContent = score;

        // Best score mentése
        if (score > best) {
            best = score;
            bestEl.textContent = best;
            localStorage.setItem("snake_best", String(best));
        }

        apple = spawnApple();
        // Ilyenkor nem vágjuk le a farkat -> a kígyó nő
    } else {
        // Ha nem evett almát, a végéről levesszük 1 elemet -> mozgás történik
        snake.pop();
    }

    draw();
}

/**
 * (7) Kirajzolás canvasra
 * - háttér rács
 * - alma
 * - kígyó (fej + test)
 */
function draw() {
    // háttér törlése
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // finom rács
    ctx.globalAlpha = 0.18;
    ctx.beginPath();
    for (let i = 0; i <= GRID_SIZE; i++) {
        // függőleges
        ctx.moveTo(i * CELL, 0);
        ctx.lineTo(i * CELL, canvas.height);
        // vízszintes
        ctx.moveTo(0, i * CELL);
        ctx.lineTo(canvas.width, i * CELL);
    }
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
    ctx.globalAlpha = 1;

    // alma
    drawCell(apple.x, apple.y, "#ff4d6d");

    // kígyó
    snake.forEach((seg, i) => {
        const color = i === 0 ? "#5eead4" : "#99f6e4";
        drawCell(seg.x, seg.y, color);
    });
}

/**
 * (8) Egy cella kirajzolása
 * - kis paddinget adunk, hogy “szebb” legyen a kocka
 */
function drawCell(x, y, color) {
    const pad = 2;
    ctx.fillStyle = color;
    ctx.fillRect(x * CELL + pad, y * CELL + pad, CELL - pad * 2, CELL - pad * 2);
}

/**
 * (9) Game Over logika
 * - megállítja a játékot
 * - kiír egy üzenetet (egyszerű alert)
 */
function gameOver() {
    pause();
    draw();

    // Rövid késleltetés, hogy az utolsó állapot még kirajzolódjon
    setTimeout(() => {
        alert(`Game Over! Pont: ${score}`);
    }, 50);
}

/**
 * (10) Irányítás kezelése billentyűzetről
 * - nyilak vagy WASD
 * - tiltjuk a 180 fokos visszafordulást (pl. jobbról balra azonnal)
 */
function handleKey(e) {
    const key = e.key.toLowerCase();

    const map = {
        arrowup: { x: 0, y: -1 },
        w: { x: 0, y: -1 },
        arrowdown: { x: 0, y: 1 },
        s: { x: 0, y: 1 },
        arrowleft: { x: -1, y: 0 },
        a: { x: -1, y: 0 },
        arrowright: { x: 1, y: 0 },
        d: { x: 1, y: 0 }
    };

    const wanted = map[key];
    if (!wanted) return;

    // 180 fokos fordulás tiltása: ha a jelenlegi irány ellentéte, akkor ignoráljuk
    const isOpposite = (wanted.x === -dir.x && wanted.y === -dir.y);
    if (isOpposite) return;

    nextDir = wanted;
}

/**
 * (11) Gomb események bekötése
 * - start: elindítja a ticket
 * - pause: szünet
 * - restart: újraindítás
 */
function wireUI() {
    btnStart.addEventListener("click", start);
    btnPause.addEventListener("click", pause);
    btnRestart.addEventListener("click", () => {
        restart();
        start();
    });
}

// Események
document.addEventListener("keydown", handleKey);
wireUI();
initGame();
