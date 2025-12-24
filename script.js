const Gameboard = (() => {
    const board = Array(9).fill("");

    const getBoard = () => board.slice();

    const getCell = (index) => board[index];

    const placeMark = (index, mark) => {
        if (!Number.isInteger(index) || index < 0 || index >= board.length) return false;
        if (mark !== "X" && mark !== "O") return false;
        if (board[index] !== "") return false;

        board[index] = mark;
        return true;
    };

    const reset = () => {
        board.fill("");
    };

    return {
        getBoard,
        getCell,
        placeMark,
        reset,
    };
})();


function Player(id, name, mark) {
    this.id = id;
    this.name = name;
    this.mark = String(mark).toUpperCase();

    const getName = () => this.name;
    const getMark = () => this.mark;
    const setName = (name) => this.name = name;

    return { getName, getMark, setName }
}


const GameLogic = (() => {
    let players = [];
    let currentPlayerIndex = 0;
    let state = "setup"; // 'setup' | 'playing' | 'win' | 'draw'
    let winnerMark = null;
    let winningLine = null;


    const WINNING_LINES = [
        [0, 1, 2],
        [3, 4, 5],
        [6, 7, 8],
        [0, 3, 6],
        [1, 4, 7],
        [2, 5, 8],
        [0, 4, 8],
        [2, 4, 6],
    ];

    const getWinnerMark = () => winnerMark;
    const getWinningLine = () => (winningLine ? winningLine.slice() : null);

    const checkWin = (board, mark) => {
        for (const line of WINNING_LINES) {
            if (line.every((i) => board[i] === mark)) return line;
        }
        return null;
    };

    const checkDraw = (board) => board.every((cell) => cell !== "");

    const setPlayers = (playerA, playerB) => {
        if (!playerA || !playerB) throw new Error("setPlayers needs 2 players");

        const markA = playerA.getMark?.();
        const markB = playerB.getMark?.();

        if (markA !== "X" && markA !== "O") throw new Error("Player A mark must be X or O");
        if (markB !== "X" && markB !== "O") throw new Error("Player B mark must be X or O");
        if (markA === markB) throw new Error("Players must have different marks");

        players = [playerA, playerB];
        currentPlayerIndex = markA === "X" ? 0 : 1; // X starts by default
        state = "setup";
    };

    const getPlayers = () => players.slice();

    const getCurrentPlayer = () => {
        if (players.length !== 2) return null;
        return players[currentPlayerIndex];
    };

    const start = () => {
        if (players.length !== 2) throw new Error("Call setPlayers(player1, player2) first");
        Gameboard.reset();
        winnerMark = null;
        const markA = players[0].getMark();
        currentPlayerIndex = markA === "X" ? 0 : 1;
        winningLine = null;
        state = "playing";
    };

    const switchTurn = () => {
        currentPlayerIndex = currentPlayerIndex === 0 ? 1 : 0;
    };

    const playTurn = (index) => {
        if (state !== "playing") return false;
        const currentPlayer = getCurrentPlayer();
        if (!currentPlayer) return false;

        const mark = currentPlayer.getMark();
        const didPlace = Gameboard.placeMark(index, mark);
        if (!didPlace) return false;

        const board = Gameboard.getBoard();
        const line = checkWin(board, mark);
        if (line) {
            winnerMark = mark;
            winningLine = line;
            state = "win";
            return true;
        }

        if (checkDraw(board)) {
            state = "draw";
            return true;
        }

        switchTurn();
        return true;
    };

    const getState = () => state;

    const getStatus = () => ({
        state,
        currentPlayer: getCurrentPlayer(),
        winnerMark,
        winningLine: getWinningLine(),
    });

    return {
        setPlayers,
        getPlayers,
        getCurrentPlayer,
        start,
        playTurn,
        getState,
        getWinnerMark,
        getWinningLine,
        getStatus,
    };
})()

// DisplayController
const DisplayController = (() => {
    const grid = document.querySelector("#grid");
    const playerTurn = document.querySelector("#status");
    const restartButton = document.querySelector("#restart");
    const startButton = document.querySelector("#start");
    const SIZE = 3;

    // Vytvor grid s data-index atribútmi
    const createGrid = () => {
        grid.innerHTML = "";
        grid.style.width = "800px";
        for (let index = 0; index < SIZE * SIZE; index++) {
            const box = document.createElement("div");
            box.classList.add("box");
            box.dataset.index = index; // prepojenie s Gameboard arrayom
            box.style.width = `${800 / SIZE}px`;
            box.style.height = `${800 / SIZE}px`;
            grid.appendChild(box);
        }
    };

    // Vykreslí stav Gameboard do DOM
    const render = () => {
        const board = Gameboard.getBoard();
        const boxes = grid.querySelectorAll(".box");
        boxes.forEach((box) => {
            const i = Number(box.dataset.index);
            box.textContent = board[i];
        });
    };

    // Zobraz stav hry (kto je na ťahu / výhra / remíza)
    const showStatus = () => {
        const s = GameLogic.getStatus();
        const playerName = s.currentPlayer?.getName() || "N/A";
        if (s.state === "win") {
            playerTurn.textContent = playerName + " wins!";
        } else if (s.state === "draw") {
            playerTurn.textContent = "Draw!";
        } else if (s.state === "playing") {
            playerTurn.textContent = playerName + "'s turn.";
        }
    };

    const restart = () => {
        GameLogic.start();
        render();
        showStatus();
    }

    // Click handler – zavolá logiku a prekreslí
    const handleClick = (event) => {
        if (!event.target.classList.contains("box")) return;

        const index = Number(event.target.dataset.index);
        const moved = GameLogic.playTurn(index);
        if (moved) {
            render();
            showStatus();
        }
    };

    let initialized = false;

    const init = () => {
        createGrid();
        if (!initialized) {
            grid.addEventListener("click", handleClick);
            if (restartButton) {
                restartButton.addEventListener("click", restart);
            }
            initialized = true;
        }
        render();
        showStatus();
    };

    const startGame = () => {
        const player1Name = prompt("Input name of Player 1", "Player X") || "Player X";
        const player2Name = prompt("Input name of Player 2", "Player O") || "Player O";
        const player1 = new Player(0, player1Name, "X");
        const player2 = new Player(1, player2Name, "O");
        GameLogic.setPlayers(player1, player2);
        GameLogic.start();
        DisplayController.init();
    };

    if (startButton) {
        startButton.addEventListener("click", startGame);
    }

    return { init, render };
})();
