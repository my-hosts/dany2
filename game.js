const IDEA_DECK = [
  ["Nightmare", "Astronaut", "Coffee", "Shadow", "Symphony"],
  ["Volcano", "Clockwork", "Mirage", "Lullaby", "Pirate"],
  ["Library", "Thunder", "Mask", "Gravity", "Garden"],
  ["Failure", "Superiority", "Murder", "Forbidden Love", "Awakening"],
  ["Anxiety", "Support", "Inner Peace", "Soul", "World"],
  ["Pain", "Bones", "Duality", "Sexism", "Adrenaline"],
  ["Vulgarity", "Ascend", "Weird Dream", "Captive", "Voice"],
  ["Illusion", "Uniqueness", "Insanity", "Fullness", "Balance"],
  ["Hope", "Wisdom", "Diagonal", "Family", "Scandal"],
  ["Nest", "Collection", "Deep Sea", "Album", "Emotions"],
  ["Sky", "Box", "Cinema", "Alien", "Absurd"],
  ["Heaven", "Destruction", "Present", "Earthquake", "Water"],
  ["Exclusion", "Reality", "Weirdness", "Bad Luck", "Sensitivity"]
];

const ADULT_IDEA_DECK = [
  ["One-Night Stand", "Walk of Shame", "Safe word", "Hickeys", "Handcuffs"],
  ["Skinny Dipping", "Roleplay", "Strippers", "Lingerie", "Desire"],
  ["Friends with Benefits", "Ghosting", "Booty Call", "Threesome", "Phone Sex"],
  ["Only Fans", "Sugar Danny", "Dominatrix", "Voyeur", "Aphrodisiac"]
];

const RANDOM_NAME = [
  "Echo", "Vesper", "Nocturne", "Prism", "Atlas",
  "Cipher", "Solstice", "Velvet", "Mirage", "Koi"
];

const MEMORY_CARDS = [
  "1.jpg", "2.jpg", "3.jpg", "4.jpg", "5.jpg", "6.jpg", "7.jpg", "8.jpg", "9.jpg", "10.jpg",
  "11.jpg", "12.jpg", "13.jpg", "14.jpg", "15.jpg", "16.jpg", "17.jpg", "18.jpg", "19.jpg", "20.jpg",
  "21.jpg", "22.jpg", "23.jpg", "24.jpg", "25.jpg", "26.jpg", "27.jpg", "28.jpg", "29.jpg", "30.jpg",
  "31.jpg", "32.jpg", "33.jpg", "34.jpg", "35.jpg", "36.jpg", "37.jpg", "38.jpg", "39.jpg", "40.jpg",
  "41.jpg", "42.jpg", "43.jpg", "44.jpg", "45.jpg", "46.jpg", "47.jpg", "48.jpg", "49.jpg", "50.jpg",
  "51.jpg", "52.jpg", "53.jpg", "54.jpg", "55.jpg", "56.jpg", "57.jpg", "58.jpg", "59.jpg", "60.jpg",
  "61.jpg", "62.jpg", "63.jpg", "64.jpg", "65.jpg", "66.jpg", "67.jpg", "68.jpg", "69.jpg", "70.jpg",
  "71.jpg", "72.jpg", "73.jpg", "74.jpg", "75.jpg", "76.jpg", "77.jpg", "78.jpg", "79.jpg", "80.jpg",
  "81.jpg", "82.jpg", "83.jpg", "84.jpg", "84.jpg", "85.jpg", "86.jpg", "87.jpg", "88.jpg", "89.jpg", 
  "90.jpg", "91.jpg", "92.jpg", "93.jpg", "94.jpg", "95.jpg", "96.jpg", "97.jpg", "98.jpg", "99.jpg", 
  "100.jpg", "101.jpg", "102.jpg", "103.jpg", "104.jpg", "105.jpg", "106.jpg", "107.jpg", "108.jpg", 
  "109.jpg", "110.jpg", "111.jpg", "112.jpg", "113.jpg", "114.jpg", "115.jpg", "116.jpg", "117.jpg", 
  "118.jpg", "119.jpg", "120.jpg", "121.jpg", "122.jpg", "123.jpg", "124.jpg", "125.jpg", "126.jpg", 
  "127.jpg", "128.jpg", "129.jpg", "130.jpg", "131.jpg", "132.jpg", "133.jpg", "134.jpg", "135.jpg", 
  "136.jpg", "137.jpg", "138.jpg", "139.jpg", "140.jpg", "141.jpg", "142.jpg", "143.jpg"
];

const CARD_DIR = "";
const CARD_BACK_SRC = "card-back-5.jpg";
const CARD_FRAME_SIZE = { width: 115, height: 155 };
const MAX_BOARD_CARDS = 7;
const WIN_TARGET = 6;
const FAIL_TARGET = 3;

let peer = null;
let isHost = false;
let myId = null;
let hostConn = null;
let connections = {};
let rolesById = {};
let drawPile = [];

let gameState = {
  started: false,
  gameOver: false,
  outcome: null, // "WIN" | "LOSE" | null
  danyName: "",
  revealedRoles: [], // [{ id, name, role }]
  players: [], // { id, name }
  activeIndex: 0,
  successes: 0,
  failures: 0,
  currentWords: [],
  currentSecret: null,
  roundResolved: false,
  cardsRevealed: false,
  statusText: "",
  boardCards: [], // { id, src, x, y, rot, z, faceDown }
  topZ: 1,
  deckIndex: 0
};

let mySecret = { role: "", secretNumber: null };
let zoomState = { scale: 1, src: "" };
let activeDragCardId = null;

document.addEventListener("DOMContentLoaded", () => {
  const hostBtn = document.getElementById("host-btn");
  const joinBtn = document.getElementById("join-btn");
  const startBtn = document.getElementById("start-game-btn");
  const drawBtn = document.getElementById("draw-card-btn");
  const readyBtn = document.getElementById("ready-btn");
  const nextRoundBtn = document.getElementById("next-round-btn");
  const playAgainBtn = document.getElementById("play-again-btn");
  const secretBtn = document.getElementById("toggle-secret-btn");
  const secretInfo = document.getElementById("secret-info");

  setupZoomModal();
  updateScoreboardVisibility();

  hostBtn.addEventListener("click", () => {
    const name = getNicknameOrRandom("Host");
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
    const name = getNicknameOrRandom("Guest");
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
    resetAndStartGame();
  });

  playAgainBtn.addEventListener("click", () => {
    if (!isHost) return;
    if (gameState.players.length < 3) return alert("Dany requires at least 3 players!");
    resetAndStartGame();
  });

  drawBtn.addEventListener("click", () => {
    if (gameState.gameOver || gameState.roundResolved || gameState.cardsRevealed) return;
    if (gameState.boardCards.length >= MAX_BOARD_CARDS) return;

    const slot = gameState.boardCards.length;
    const fallbackSrc = resolveCardSrc(MEMORY_CARDS[gameState.deckIndex % MEMORY_CARDS.length]);

    if (isHost) {
      const card = createBoardCard(takeNextCardSrc(), slot);
      gameState.boardCards.push(card);
      broadcastState();
    } else if (hostConn?.open) {
      hostConn.send({ type: "DRAW_CARD", slot, fallbackSrc });
    }
  });

  readyBtn?.addEventListener("click", () => {
    if (gameState.gameOver || gameState.roundResolved || gameState.cardsRevealed) return;
    if (gameState.boardCards.length === 0) return alert("Draw at least 1 card first!");

    if (isHost) {
      revealCardsOnHost();
    } else if (hostConn?.open) {
      hostConn.send({ type: "READY_CARDS" });
    }
  });

  nextRoundBtn.addEventListener("click", () => {
    if (gameState.gameOver) return;
    if (!gameState.roundResolved) return alert("Lock in the Arbiter's guess first!");

    if (isHost) {
      advanceRoundOnHost();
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

function setupZoomModal() {
  const modal = document.getElementById("card-zoom-modal");
  const closeBtn = document.getElementById("close-zoom-btn");
  const backdrop = modal?.querySelector(".card-zoom-backdrop");
  const zoomInBtn = document.getElementById("zoom-in-btn");
  const zoomOutBtn = document.getElementById("zoom-out-btn");

  const close = () => modal?.classList.add("hidden");
  closeBtn?.addEventListener("click", close);
  backdrop?.addEventListener("click", close);

  zoomInBtn?.addEventListener("click", () => setZoomScale(zoomState.scale + 0.25));
  zoomOutBtn?.addEventListener("click", () => setZoomScale(zoomState.scale - 0.25));

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal && !modal.classList.contains("hidden")) {
      close();
    }
  });
}

function openCardZoom(src) {
  const modal = document.getElementById("card-zoom-modal");
  const img = document.getElementById("zoomed-card-img");
  if (!modal || !img) return;
  zoomState = { scale: 1, src: resolveCardSrc(src) };
  img.src = zoomState.src;
  setZoomScale(1);
  modal.classList.remove("hidden");
}

function setZoomScale(nextScale) {
  zoomState.scale = Math.max(0.75, Math.min(3, nextScale));
  const img = document.getElementById("zoomed-card-img");
  const label = document.getElementById("zoom-level-label");
  if (img) img.style.transform = `scale(${zoomState.scale})`;
  if (label) label.textContent = `${Math.round(zoomState.scale * 100)}%`;
}

function updateScoreboardVisibility() {
  const show = Boolean(gameState.started);
  document.querySelectorAll("#scoreboard").forEach((board) => {
    board.classList.toggle("hidden", !show);
    board.querySelectorAll("span").forEach((sp) => sp.classList.toggle("hidden", !show));
  });
}

function getNicknameOrRandom(fallbackPrefix) {
  const raw = document.getElementById("nickname").value.trim();
  if (raw) return raw;
  const randomPick = RANDOM_NAME[Math.floor(Math.random() * RANDOM_NAME.length)];
  return randomPick || fallbackPrefix;
}

function resolveCardSrc(filename) {
  if (!filename) return "1.jpg";
  if (filename.startsWith("./") || filename.startsWith("http") || filename.startsWith("data:")) {
    return filename;
  }
  return `${CARD_DIR}${filename}`;
}

function createBoardCard(src, slot) {
  gameState.topZ = (gameState.topZ || 0) + 1;
  return {
    id: Date.now() + "-" + Math.random().toString(36).slice(2, 6),
    src: resolveCardSrc(src),
    x: 30 + (slot % 4) * 125,
    y: 30 + Math.floor(slot / 4) * 170,
    rot: 0,
    z: gameState.topZ,
    faceDown: false
  };
}

function shuffleDeck() {
  drawPile = MEMORY_CARDS.map(resolveCardSrc);
  for (let i = drawPile.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [drawPile[i], drawPile[j]] = [drawPile[j], drawPile[i]];
  }
}

function takeNextCardSrc() {
  if (drawPile.length === 0) shuffleDeck();
  gameState.deckIndex++;
  return drawPile.pop();
}

function attachHostConnection(conn) {
  conn.on("open", () => {
    connections[conn.peer] = conn;
  });
  conn.on("data", (data) => handleHostReceive(conn, data));
  conn.on("close", () => {
    delete connections[conn.peer];
    gameState.players = gameState.players.filter((p) => p.id !== conn.peer);
    if (gameState.activeIndex >= gameState.players.length) {
      gameState.activeIndex = 0;
    }
    broadcastState();
  });
}

function handleHostReceive(conn, data) {
  if (!isHost) return;

  if (data.type === "JOIN") {
    connections[conn.peer] = conn;
    if (!gameState.players.some((p) => p.id === conn.peer)) {
      gameState.players.push({ id: conn.peer, name: data.name });
    }
    broadcastState();
  } else if (data.type === "DRAW_CARD") {
    if (gameState.gameOver || gameState.roundResolved || gameState.cardsRevealed) return;
    if (gameState.boardCards.length >= MAX_BOARD_CARDS) return;
    const slot = gameState.boardCards.length;
    const card = createBoardCard(takeNextCardSrc(), slot);
    gameState.boardCards.push(card);
    broadcastState();
  } else if (data.type === "READY_CARDS") {
    if (!gameState.gameOver && !gameState.roundResolved && gameState.boardCards.length > 0) {
      revealCardsOnHost();
    }
  } else if (data.type === "BRING_TO_FRONT") {
    if (gameState.gameOver) return;
    const card = gameState.boardCards.find((c) => c.id === data.cardId);
    if (card) {
      gameState.topZ = Math.max(gameState.topZ || 1, ...gameState.boardCards.map((c) => c.z || 1)) + 1;
      card.z = gameState.topZ;
      sendStateToGuests();
    }
  } else if (data.type === "FLIP_CARD") {
    if (gameState.gameOver || gameState.cardsRevealed) return;
    const card = gameState.boardCards.find((c) => c.id === data.cardId);
    if (card) {
      card.faceDown = !card.faceDown;
      gameState.topZ = Math.max(gameState.topZ || 1, ...gameState.boardCards.map((c) => c.z || 1)) + 1;
      card.z = gameState.topZ;
      broadcastState();
    }
  } else if (data.type === "MOVE_CARD") {
    if (gameState.gameOver || gameState.cardsRevealed) return;
    const card = gameState.boardCards.find((c) => c.id === data.cardId);
    if (card) {
      card.x = data.x;
      card.y = data.y;
      card.rot = data.rot;
      if (typeof data.z === "number") card.z = data.z;
      if (typeof data.faceDown === "boolean") card.faceDown = data.faceDown;
      sendStateToGuests();
      if (gameState.started) renderGame();
    }
  } else if (data.type === "GUESS") {
    if (!gameState.cardsRevealed) return;
    resolveGuess(data.chosenNum);
  } else if (data.type === "NEXT_ROUND") {
    if (!gameState.gameOver && gameState.roundResolved) {
      advanceRoundOnHost();
    }
  }
}

function handleGuestReceive(data) {
  if (data.type === "STATE") {
    gameState = data.state;
    updateScoreboardVisibility();
    renderLobby();
    if (gameState.started) renderGame();
  } else if (data.type === "SECRET") {
    mySecret = { ...mySecret, ...data.secret };
    updateSecretUI();
  }
}

function showLobby(code) {
  document.querySelector(".lobby-actions").classList.add("hidden");
  document.getElementById("text-to-hide")?.classList.add("hidden");
  document.getElementById("room-info").classList.remove("hidden");
  document.getElementById("display-room-code").textContent = code;
  if (isHost) document.getElementById("start-game-btn").classList.remove("hidden");
  updateScoreboardVisibility();
  renderLobby();
}

function renderLobby() {
  const list = document.getElementById("player-list");
  list.innerHTML = gameState.players.map((p) => `<li>${escapeHtml(p.name)}</li>`).join("");
  document.getElementById("player-count").textContent = gameState.players.length;
}

function resetAndStartGame() {
  const danyIdx = Math.floor(Math.random() * gameState.players.length);
  rolesById = {};
  gameState.players.forEach((p, idx) => {
    rolesById[p.id] = idx === danyIdx ? "DANY (Saboteur)" : "Secondary Personality";
  });

  shuffleDeck();

  gameState.started = true;
  gameState.gameOver = false;
  gameState.outcome = null;
  gameState.danyName = gameState.players[danyIdx].name;
  gameState.revealedRoles = [];
  gameState.successes = 0;
  gameState.failures = 0;
  gameState.activeIndex = 0;
  gameState.deckIndex = 0;
  gameState.topZ = 1;
  startRound();
}

function advanceRoundOnHost() {
  gameState.activeIndex = (gameState.activeIndex + 1) % gameState.players.length;
  startRound();
}

function revealCardsOnHost() {
  gameState.cardsRevealed = true;
  gameState.statusText = "Clue cards revealed — Arbiter, make your guess!";
  broadcastState();
}

function startRound() {
  gameState.boardCards = [];
  gameState.topZ = 1;
  gameState.currentWords = IDEA_DECK[Math.floor(Math.random() * IDEA_DECK.length)];
  gameState.currentSecret = Math.floor(Math.random() * 5) + 1;
  gameState.roundResolved = false;
  gameState.cardsRevealed = false;
  gameState.statusText = "Active player is staging clue cards (face-down for others until Ready).";

  broadcastState();
  gameState.players.forEach((p, idx) => {
    sendSecretToPlayer(p.id, {
      role: rolesById[p.id] || "Secondary Personality",
      secretNumber: idx === gameState.activeIndex ? gameState.currentSecret : null
    });
  });
}

function resolveGuess(chosenNum) {
  if (!isHost || gameState.roundResolved || gameState.gameOver) return;
  gameState.roundResolved = true;

  if (chosenNum === gameState.currentSecret) {
    gameState.successes++;
    gameState.statusText = `Correct! Guess #${chosenNum} matched the secret choice.`;
  } else {
    gameState.failures++;
    gameState.statusText = `Wrong! Guessed #${chosenNum}, secret was #${gameState.currentSecret}.`;
  }

  if (gameState.successes >= WIN_TARGET) {
    finishGame("WIN");
    return;
  }

  if (gameState.failures >= FAIL_TARGET) {
    finishGame("LOSE");
    return;
  }

  broadcastState();
}

function finishGame(outcome) {
  gameState.gameOver = true;
  gameState.cardsRevealed = true;
  gameState.outcome = outcome;
  gameState.revealedRoles = gameState.players.map((p) => ({
    id: p.id,
    name: p.name,
    role: rolesById[p.id] || "Secondary Personality"
  }));
  gameState.statusText =
    outcome === "WIN"
      ? `Victory! ${WIN_TARGET} successes reached — Dany (${gameState.danyName}) failed to stop the group.`
      : `Defeat! ${FAIL_TARGET} failures reached — Dany (${gameState.danyName}) sabotaged the table.`;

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

function sendStateToGuests() {
  Object.values(connections).forEach((conn) => {
    if (conn.open) conn.send({ type: "STATE", state: gameState });
  });
}

function broadcastState() {
  updateScoreboardVisibility();
  renderLobby();
  if (gameState.started) renderGame();
  sendStateToGuests();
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
  if (activeDragCardId) return;

  document.getElementById("lobby-screen").classList.add("hidden");
  document.getElementById("game-screen").classList.remove("hidden");
  updateScoreboardVisibility();

  document.querySelectorAll("#success-count").forEach((el) => {
    el.textContent = gameState.successes;
  });
  document.querySelectorAll("#fail-count").forEach((el) => {
    el.textContent = gameState.failures;
  });
  document.getElementById("round-status").textContent = gameState.statusText;

  const activePlayer = gameState.players[gameState.activeIndex];
  const arbiterPlayer = gameState.players[(gameState.activeIndex + 1) % gameState.players.length];
  if (!activePlayer || !arbiterPlayer) return;

  document.getElementById("active-player-name").textContent = activePlayer.name;
  document.getElementById("arbiter-name").textContent = arbiterPlayer.name;

  document.getElementById("idea-words").innerHTML =
    gameState.currentWords.map((w) => `<li>${escapeHtml(w)}</li>`).join("");

  const overPanel = document.getElementById("game-over-panel");
  const playAgainBtn = document.getElementById("play-again-btn");
  if (overPanel) {
    if (gameState.gameOver) {
      overPanel.classList.remove("hidden");
      document.getElementById("ending-title").textContent =
        gameState.outcome === "WIN" ? "Personalities Win" : "Dany Wins";
      document.getElementById("ending-summary").textContent = gameState.statusText;
      document.getElementById("role-reveal-list").innerHTML = gameState.revealedRoles
        .map((r) => `<li><strong>${escapeHtml(r.name)}</strong>: ${escapeHtml(r.role)}</li>`)
        .join("");
      playAgainBtn?.classList.toggle("hidden", !isHost);
    } else {
      overPanel.classList.add("hidden");
    }
  }

  const isMeActive = !gameState.gameOver && activePlayer.id === myId;
  document.getElementById("active-controls").classList.toggle("hidden", !isMeActive);
  document.getElementById("draw-card-btn").disabled =
    gameState.gameOver ||
    gameState.roundResolved ||
    gameState.cardsRevealed ||
    gameState.boardCards.length >= MAX_BOARD_CARDS;

  const readyBtn = document.getElementById("ready-btn");
  if (readyBtn) {
    readyBtn.disabled =
      gameState.gameOver ||
      gameState.roundResolved ||
      gameState.cardsRevealed ||
      gameState.boardCards.length === 0;
  }

  document.getElementById("next-round-btn").disabled =
    gameState.gameOver || !gameState.roundResolved;

  const isMeArbiter = !gameState.gameOver && arbiterPlayer.id === myId;
  const arbiterBox = document.getElementById("arbiter-controls");
  arbiterBox.classList.toggle("hidden", !isMeArbiter);

  if (isMeArbiter) {
    const btnContainer = document.getElementById("guess-buttons");
    btnContainer.innerHTML = "";
    gameState.currentWords.forEach((word, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.disabled = gameState.roundResolved || gameState.gameOver || !gameState.cardsRevealed;
      btn.textContent = `${i + 1}. ${word}`;
      btn.onclick = () => submitGuess(i + 1);
      btnContainer.appendChild(btn);
    });
  }

  const revealFaces = isMeActive || gameState.cardsRevealed || gameState.gameOver;
  const canDrag = isMeActive && !gameState.roundResolved && !gameState.cardsRevealed;
  renderBoard(canDrag, revealFaces);
}

function submitGuess(chosenNum) {
  if (isHost) {
    resolveGuess(chosenNum);
  } else if (hostConn?.open) {
    hostConn.send({ type: "GUESS", chosenNum });
  }
}

function fitImageInCardFrame(cardEl, src, fitMode = "cover", altText = "Memory card") {
  cardEl.innerHTML = "";

  const frame = document.createElement("div");
  frame.className = "card-frame";
  frame.style.width = `${CARD_FRAME_SIZE.width}px`;
  frame.style.height = `${CARD_FRAME_SIZE.height}px`;

  const img = document.createElement("img");
  img.alt = altText;
  img.draggable = false;
  img.style.objectFit = fitMode;

  const resolvedSrc = resolveCardSrc(src);
  const loader = new Image();
  loader.onload = () => {
    cardEl.dataset.naturalRatio = (loader.naturalWidth / (loader.naturalHeight || 1)).toFixed(2);
  };
  loader.onerror = () => {
    cardEl.classList.add("card-load-error");
    img.alt = "Missing card image";
  };
  loader.src = resolvedSrc;

  img.src = resolvedSrc;
  frame.appendChild(img);
  cardEl.appendChild(frame);
  return frame;
}

function renderBoard(canDrag, revealFaces) {
  const canvas = document.getElementById("shared-canvas");
  canvas.innerHTML = "";

  const orderedCards = [...gameState.boardCards].sort((a, b) => (a.z || 0) - (b.z || 0));

  orderedCards.forEach((card) => {
    const isFaceUp = revealFaces && !card.faceDown;
    const el = document.createElement("div");
    el.className = isFaceUp ? "memory-card" : "memory-card face-down";
    el.style.width = `${CARD_FRAME_SIZE.width}px`;
    el.style.height = `${CARD_FRAME_SIZE.height}px`;
    el.style.left = card.x + "px";
    el.style.top = card.y + "px";
    el.style.zIndex = String(card.z || 1);
    el.style.transform = `rotate(${card.rot}deg)`;

    const displaySrc = isFaceUp ? card.src : CARD_BACK_SRC;
    const altText = isFaceUp ? "Memory card" : "Card back";
    fitImageInCardFrame(el, displaySrc, "cover", altText);

    el.addEventListener("dblclick", (e) => {
      e.stopPropagation();
      openCardZoom(displaySrc);
    });

    el.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      if (!canDrag) return;
      toggleCardFaceDown(card);
    });

    if (canDrag) {
      let moved = false;
      el.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        moved = false;
        activeDragCardId = card.id;

        const maxZ = Math.max(gameState.topZ || 1, ...gameState.boardCards.map((c) => c.z || 1));
        gameState.topZ = maxZ + 1;
        card.z = gameState.topZ;
        el.style.zIndex = String(card.z);

        const startX = e.clientX - card.x;
        const startY = e.clientY - card.y;
        el.setPointerCapture(e.pointerId);

        const onMove = (moveEvent) => {
          moved = true;
          card.x = Math.max(
            0,
            Math.min(canvas.clientWidth - CARD_FRAME_SIZE.width, moveEvent.clientX - startX)
          );
          card.y = Math.max(
            0,
            Math.min(canvas.clientHeight - CARD_FRAME_SIZE.height, moveEvent.clientY - startY)
          );
          el.style.left = card.x + "px";
          el.style.top = card.y + "px";
        };

        const finishPointer = () => {
          el.removeEventListener("pointermove", onMove);
          el.removeEventListener("pointerup", finishPointer);
          el.removeEventListener("pointercancel", finishPointer);
          activeDragCardId = null;

          if (!moved) {
            card.rot = (card.rot + 45) % 360;
            el.style.transform = `rotate(${card.rot}deg)`;
          }
          syncMove(card);
        };

        el.addEventListener("pointermove", onMove);
        el.addEventListener("pointerup", finishPointer);
        el.addEventListener("pointercancel", finishPointer);
      });
    }

    canvas.appendChild(el);
  });
}

function toggleCardFaceDown(card) {
  if (isHost) {
    card.faceDown = !card.faceDown;
    gameState.topZ = Math.max(gameState.topZ || 1, ...gameState.boardCards.map((c) => c.z || 1)) + 1;
    card.z = gameState.topZ;
    broadcastState();
  } else if (hostConn?.open) {
    hostConn.send({ type: "FLIP_CARD", cardId: card.id });
  }
}

function syncMove(card) {
  if (isHost) {
    broadcastState();
  } else if (hostConn?.open) {
    hostConn.send({
      type: "MOVE_CARD",
      cardId: card.id,
      x: card.x,
      y: card.y,
      rot: card.rot,
      z: card.z,
      faceDown: card.faceDown
    });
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