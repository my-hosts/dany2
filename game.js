const IDEA_DECK = [
  ["Nightmare", "Astronaut", "Coffee", "Shadow", "Symphony"],
  ["Volcano", "Clockwork", "Mirage", "Lullaby", "Pirate"],
  ["Library", "Thunder", "Mask", "Gravity", "Garden"]
];

const MEMORY_CARDS = [
  "🌙 Moonlit Staircase", "👁️ Floating Eye", "🕰️ Melting Clock",
  "🔑 Keyhole Door", "🌊 Giant Wave", "🎭 Two Masks",
  "🔥 Candle in Rain", "🐦 Paper Bird", "🪞 Broken Mirror",
  "🌲 Upside-Down Tree", "🎈 Red Balloon", "⚡ Lightning Jar"
];

let peer = null;
let isHost = false;
let myId = null;
let hostConn = null;
let connections = {};
let rolesById = {};

let gameState = {
  started: false,
  players: [],
  activeIndex: 0,
  successes: 0,
  failures: 0,
  currentWords: [],
  currentSecret: null,
  roundResolved: false,
  statusText: "",
  boardCards: [],
  deckIndex: 0
};

let mySecret = { role: "", secretNumber: null };

document.addEventListener("DOMContentLoaded", () => {
  const hostBtn = document.getElementById("host-btn");
  const joinBtn = document.getElementById("join-btn");
  const startBtn = document.getElementById("start-game-btn");
  const drawBtn = document.getElementById("draw-card-btn");
  const nextRoundBtn = document.getElementById("next-round-btn");
  const secretBtn = document.getElementById("toggle-secret-btn");
  const secretInfo = document.getElementById("secret-info");

  hostBtn.addEventListener("click", () => {
    const name = document.getElementById("nickname").value.trim() || "Host";
    const roomCode = "DANY-" + Math.floor(1000 + Math.random() * 9000);
    isHost = true;

    peer = new Peer(roomCode);
    peer.on("open", (id) => {
      myId = id;
      gameState.players = [{ id, name }];
      showLobby(id);
    });
    peer.on("connection", attachHostConnection);
    peer.on("error", (err) => alert("Host error: " + err.type));
  });

  joinBtn.addEventListener("click", () => {
    const name = document.getElementById("nickname").value.trim() || "Guest";
    const roomCode = document.getElementById("room-input").value.trim().toUpperCase();
    if (!roomCode) return alert("Enter a room code!");

    isHost = false;
    peer = new Peer();
    peer.on("open", (id) => {
      myId = id;
      hostConn = peer.connect(roomCode);
      hostConn.on("open", () => {
        hostConn.send({ type: "JOIN", name });
        showLobby(roomCode);
      });
      hostConn.on("data", handleGuestReceive);
      hostConn.on("error", (err) => alert("Connection error: " + err.type));
    });
    peer.on("error", (err) => alert("Peer error: " + err.type));
  });

  startBtn.addEventListener("click", () => {
    if (!isHost) return;
    if (gameState.players.length < 3) return alert("Dany requires at least 3 players!");

    const danyIdx = Math.floor(Math.random() * gameState.players.length);
    rolesById = {};
    gameState.players.forEach((p, idx) => {
      rolesById[p.id] = idx === danyIdx ? "DANY (Saboteur)" : "Secondary Personality";
    });

    gameState.started = true;
    gameState.successes = 0;
    gameState.failures = 0;
    gameState.activeIndex = 0;
    startRound();
  });

  drawBtn.addEventListener("click", () => {
    if (gameState.boardCards.length >= 7) return alert("Max 7 cards on board!");
    const card = {
      id: Date.now() + "-" + Math.random().toString(36).slice(2, 6),
      label: MEMORY_CARDS[gameState.deckIndex % MEMORY_CARDS.length],
      x: 30 + (gameState.boardCards.length % 4) * 125,
      y: 30 + Math.floor(gameState.boardCards.length / 4) * 170,
      rot: 0
    };

    if (isHost) {
      gameState.deckIndex++;
      gameState.boardCards.push(card);
      broadcastState();
    } else if (hostConn?.open) {
      hostConn.send({ type: "DRAW_CARD", card });
    }
  });

  nextRoundBtn.addEventListener("click", () => {
  if (isHost) {
    gameState.activeIndex = (gameState.activeIndex + 1) % gameState.players.length;
    startRound();
  } else if (hostConn?.open) {
    hostConn.send({ type: "NEXT_ROUND" });
  }
});

  const showSecret = () => secretInfo.classList.remove("hidden");
  const hideSecret = () => secretInfo.classList.add("hidden");
  secretBtn.addEventListener("mousedown", showSecret);
  secretBtn.addEventListener("touchstart", showSecret, { passive: true });
  window.addEventListener("mouseup", hideSecret);
  window.addEventListener("touchend", hideSecret);
});

function attachHostConnection(conn) {
  conn.on("open", () => {
    connections[conn.peer] = conn;
  });
  conn.on("data", (data) => handleHostReceive(conn, data));
  conn.on("close", () => {
    delete connections[conn.peer];
    gameState.players = gameState.players.filter((p) => p.id !== conn.peer);
    broadcastState();
  });
}

function handleHostReceive(conn, data) {
  if (data.type === "JOIN") {
    connections[conn.peer] = conn;
    if (!gameState.players.some((p) => p.id === conn.peer)) {
      gameState.players.push({ id: conn.peer, name: data.name });
    }
    broadcastState();
  } else if (data.type === "DRAW_CARD") {
    if (gameState.boardCards.length >= 7) return;
    gameState.deckIndex++;
    gameState.boardCards.push(data.card);
    broadcastState();
  } else if (data.type === "MOVE_CARD") {
    const card = gameState.boardCards.find((c) => c.id === data.cardId);
    if (card) {
      card.x = data.x;
      card.y = data.y;
      card.rot = data.rot;
      broadcastState();
    }
  } else if (data.type === "GUESS") {
    resolveGuess(data.chosenNum);
  } else if (data.type === "NEXT_ROUND") {
  gameState.activeIndex = (gameState.activeIndex + 1) % gameState.players.length;
  startRound();
}

}

function handleGuestReceive(data) {
  if (data.type === "STATE") {
    gameState = data.state;
    renderLobby();
    if (gameState.started) renderGame();
  } else if (data.type === "SECRET") {
    mySecret = { ...mySecret, ...data.secret };
    updateSecretUI();
  }
}

function showLobby(code) {
  document.querySelector(".lobby-actions").classList.add("hidden");
  document.getElementById("room-info").classList.remove("hidden");
  document.getElementById("display-room-code").textContent = code;
  if (isHost) document.getElementById("start-game-btn").classList.remove("hidden");
  renderLobby();
}

function renderLobby() {
  const list = document.getElementById("player-list");
  list.innerHTML = gameState.players.map((p) => `<li>${escapeHtml(p.name)}</li>`).join("");
  document.getElementById("player-count").textContent = gameState.players.length;
}

function startRound() {
  gameState.boardCards = [];
  gameState.currentWords = IDEA_DECK[Math.floor(Math.random() * IDEA_DECK.length)];
  gameState.currentSecret = Math.floor(Math.random() * 5) + 1;
  gameState.roundResolved = false;
  gameState.statusText = "Round in progress — build the clue on the board.";

  broadcastState();
  gameState.players.forEach((p, idx) => {
    sendSecretToPlayer(p.id, {
      role: rolesById[p.id] || "Secondary Personality",
      secretNumber: idx === gameState.activeIndex ? gameState.currentSecret : null
    });
  });
}

function resolveGuess(chosenNum) {
  if (!isHost || gameState.roundResolved) return;
  gameState.roundResolved = true;

  if (chosenNum === gameState.currentSecret) {
    gameState.successes++;
    gameState.statusText = `Correct! Guess #${chosenNum} matched the secret choice.`;
  } else {
    gameState.failures++;
    gameState.statusText = `Wrong! Guessed #${chosenNum}, secret was #${gameState.currentSecret}.`;
  }
  broadcastState();
}

function sendSecretToPlayer(playerId, secret) {
  if (playerId === myId) {
    mySecret = { ...mySecret, ...secret };
    updateSecretUI();
  } else if (connections[playerId]?.open) {
    connections[playerId].send({ type: "SECRET", secret });
  }
}

function broadcastState() {
  renderLobby();
  if (gameState.started) renderGame();
  Object.values(connections).forEach((conn) => {
    if (conn.open) conn.send({ type: "STATE", state: gameState });
  });
}

function updateSecretUI() {
  if (mySecret.role) document.getElementById("my-role").textContent = mySecret.role;
  const clueBox = document.getElementById("active-clue-info");
  if (mySecret.secretNumber) {
    clueBox.classList.remove("hidden");
    const word = gameState.currentWords[mySecret.secretNumber - 1] || "";
    document.getElementById("my-secret-num").textContent = `#${mySecret.secretNumber} (${word})`;
  } else {
    clueBox.classList.add("hidden");
  }
}

function renderGame() {
  document.getElementById("lobby-screen").classList.add("hidden");
  document.getElementById("game-screen").classList.remove("hidden");

  document.getElementById("success-count").textContent = gameState.successes;
  document.getElementById("fail-count").textContent = gameState.failures;
  document.getElementById("round-status").textContent = gameState.statusText;

  const activePlayer = gameState.players[gameState.activeIndex];
  const arbiterPlayer = gameState.players[(gameState.activeIndex + 1) % gameState.players.length];
  if (!activePlayer || !arbiterPlayer) return;

  document.getElementById("active-player-name").textContent = activePlayer.name;
  document.getElementById("arbiter-name").textContent = arbiterPlayer.name;

  document.getElementById("idea-words").innerHTML =
    gameState.currentWords.map((w) => `<li>${escapeHtml(w)}</li>`).join("");

  const isMeActive = activePlayer.id === myId;
  document.getElementById("active-controls").classList.toggle("hidden", !isMeActive);

  const isMeArbiter = arbiterPlayer.id === myId;
  const arbiterBox = document.getElementById("arbiter-controls");
  arbiterBox.classList.toggle("hidden", !isMeArbiter);

  if (isMeArbiter) {
    const btnContainer = document.getElementById("guess-buttons");
    btnContainer.innerHTML = "";
    gameState.currentWords.forEach((word, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.disabled = gameState.roundResolved;
      btn.textContent = `${i + 1}. ${word}`;
      btn.onclick = () => submitGuess(i + 1);
      btnContainer.appendChild(btn);
    });
  }

  renderBoard(isMeActive);
}

function submitGuess(chosenNum) {
  if (isHost) {
    resolveGuess(chosenNum);
  } else if (hostConn?.open) {
    hostConn.send({ type: "GUESS", chosenNum });
  }
}

function renderBoard(canDrag) {
  const canvas = document.getElementById("shared-canvas");
  canvas.innerHTML = "";

  gameState.boardCards.forEach((card) => {
    const el = document.createElement("div");
    el.className = "memory-card";
    el.textContent = card.label;
    el.style.left = card.x + "px";
    el.style.top = card.y + "px";
    el.style.transform = `rotate(${card.rot}deg)`;

    if (canDrag) {
      let moved = false;
      el.addEventListener("pointerdown", (e) => {
        moved = false;
        const startX = e.clientX - card.x;
        const startY = e.clientY - card.y;
        el.setPointerCapture(e.pointerId);

        const onMove = (moveEvent) => {
          moved = true;
          card.x = Math.max(0, Math.min(canvas.clientWidth - 115, moveEvent.clientX - startX));
          card.y = Math.max(0, Math.min(canvas.clientHeight - 155, moveEvent.clientY - startY));
          el.style.left = card.x + "px";
          el.style.top = card.y + "px";
        };

        const onUp = () => {
          el.removeEventListener("pointermove", onMove);
          el.removeEventListener("pointerup", onUp);
          if (moved) {
            syncMove(card);
          } else {
            card.rot = (card.rot + 45) % 360;
            el.style.transform = `rotate(${card.rot}deg)`;
            syncMove(card);
          }
        };

        el.addEventListener("pointermove", onMove);
        el.addEventListener("pointerup", onUp);
      });
    }

    canvas.appendChild(el);
  });
}

function syncMove(card) {
  if (isHost) {
    broadcastState();
  } else if (hostConn?.open) {
    hostConn.send({ type: "MOVE_CARD", cardId: card.id, x: card.x, y: card.y, rot: card.rot });
  }
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}