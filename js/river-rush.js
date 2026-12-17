const game = {
    running: false,
    phase: "ready",
    seconds: 45,
    fish: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    tension: 45,
    reelHits: 0,
    position: 50,
    targetStart: 40,
    targetWidth: 20,
    castBonus: 0,
    fightDeadline: 0,
    lastSurge: 0,
    timerId: null,
    biteTimer: null,
    hookTimer: null,
    frameId: null
};

const bestScoreKey = "crew-river-rush-best-score";
const elements = {
    time: document.querySelector("#time-value"),
    fish: document.querySelector("#fish-value"),
    score: document.querySelector("#score-value"),
    streak: document.querySelector("#streak-value"),
    bestScore: document.querySelector("#best-score"),
    storageNote: document.querySelector("#storage-note"),
    phaseLabel: document.querySelector("#phase-label"),
    title: document.querySelector("#game-title"),
    copy: document.querySelector("#game-copy"),
    timingPanel: document.querySelector("#timing-panel"),
    timingLabel: document.querySelector("#timing-label"),
    timingTip: document.querySelector("#timing-tip"),
    timingZone: document.querySelector("#timing-zone"),
    timingPointer: document.querySelector("#timing-pointer"),
    hookPanel: document.querySelector("#hook-panel"),
    hookButton: document.querySelector("#hook-button"),
    hookWindow: document.querySelector("#hook-window-bar"),
    reelPanel: document.querySelector("#reel-panel"),
    reelProgress: document.querySelector("#reel-progress"),
    fightClock: document.querySelector("#fight-clock"),
    tensionValue: document.querySelector("#tension-value"),
    tensionTrack: document.querySelector(".tension-track"),
    tensionFill: document.querySelector("#tension-fill"),
    roundFeedback: document.querySelector("#round-feedback"),
    scene: document.querySelector("#river-scene"),
    bobber: document.querySelector("#bobber"),
    fishSplash: document.querySelector("#fish-splash"),
    startButton: document.querySelector("#start-button"),
    castButton: document.querySelector("#cast-button"),
    restartButton: document.querySelector("#restart-button"),
    reelButton: document.querySelector("#reel-button"),
    easeButton: document.querySelector("#ease-button")
};

let bestScore = 0;
let storageAvailable = true;

function loadBestScore() {
    try {
        const saved = window.localStorage.getItem(bestScoreKey);
        if (saved !== null) {
            const parsed = Number(saved);
            if (Number.isFinite(parsed) && parsed >= 0) {
                bestScore = parsed;
            }
        }
    } catch (error) {
        storageAvailable = false;
        elements.storageNote.textContent = "Browser storage is unavailable; your best score will last only for this visit.";
    }
    elements.bestScore.textContent = String(bestScore);
}

function updateScoreboard() {
    elements.time.textContent = String(game.seconds);
    elements.fish.textContent = String(game.fish);
    elements.score.textContent = String(game.score);
    elements.streak.textContent = String(game.streak);
}

function setMessage(label, title, copy) {
    elements.phaseLabel.textContent = label;
    elements.title.textContent = title;
    elements.copy.textContent = copy;
}

function chooseTarget(width) {
    game.targetWidth = width;
    game.targetStart = 8 + Math.random() * (84 - width);
    elements.timingZone.style.left = `${game.targetStart}%`;
    elements.timingZone.style.width = `${width}%`;
}

function showCastPhase(message, title, copy, label) {
    if (!game.running) {
        return;
    }
    game.phase = "cast";
    setMessage(
        label || "CAST TIMING",
        title || "Find the sweet spot.",
        copy || "Watch the moving marker and cast when it crosses the gold zone."
    );
    elements.timingPanel.hidden = false;
    elements.timingPanel.dataset.mode = "cast";
    elements.timingLabel.textContent = "CAST TIMING";
    elements.timingTip.textContent = "Hit the gold zone";
    elements.hookPanel.hidden = true;
    elements.reelPanel.hidden = true;
    elements.castButton.hidden = false;
    elements.castButton.textContent = game.fish === 0 ? "CAST!" : "CAST AGAIN";
    elements.roundFeedback.textContent = message || "";
    chooseTarget(19);
}

function updateTimingPointer(timestamp) {
    if (!game.running) {
        return;
    }
    const position = 50 + Math.sin(timestamp / 470) * 46;
    game.position = position;
    elements.timingPointer.style.left = `${position}%`;
    game.frameId = window.requestAnimationFrame(updateTimingPointer);
}

function isMarkerInZone() {
    return game.position >= game.targetStart && game.position <= game.targetStart + game.targetWidth;
}

function castLine() {
    if (!game.running || game.phase !== "cast") {
        return;
    }
    if (!isMarkerInZone()) {
        game.streak = 0;
        updateScoreboard();
        elements.roundFeedback.textContent = "Splash! The cast missed the sweet spot. Try again.";
        setMessage("CAST MISSED", "A little wide!", "Watch the moving marker and try to hit the gold zone.");
        elements.scene.classList.remove("is-biting");
        elements.scene.classList.add("is-splash");
        window.setTimeout(() => elements.scene.classList.remove("is-splash"), 450);
        chooseTarget(19);
        return;
    }

    const center = game.targetStart + game.targetWidth / 2;
    const accuracy = Math.abs(game.position - center) / (game.targetWidth / 2);
    game.castBonus = Math.round((1 - accuracy) * 25);
    game.phase = "waiting";
    elements.castButton.hidden = true;
    elements.timingPanel.hidden = true;
    elements.scene.classList.add("line-out");
    elements.roundFeedback.textContent = `Sweet cast! +${game.castBonus} accuracy bonus. Watch the bobber...`;
    setMessage("WAITING FOR A BITE", "Nice cast. Watch the bobber.", "A fish could strike any moment. Be ready to set the hook!");
    game.biteTimer = window.setTimeout(triggerBite, 700 + Math.random() * 1500);
}

function triggerBite() {
    if (!game.running || game.phase !== "waiting") {
        return;
    }
    game.phase = "hook";
    elements.scene.classList.add("is-biting");
    elements.hookPanel.hidden = false;
    elements.roundFeedback.textContent = "";
    setMessage("A BITE!", "Fish on! Set the hook!", "Quick! Hit the button before the bite window closes.");
    elements.hookWindow.style.transition = "none";
    elements.hookWindow.style.width = "100%";
    window.requestAnimationFrame(() => {
        elements.hookWindow.style.transition = "width 1.45s linear";
        elements.hookWindow.style.width = "0%";
    });
    game.hookTimer = window.setTimeout(missHook, 1450);
}

function missHook() {
    if (!game.running || game.phase !== "hook") {
        return;
    }
    game.streak = 0;
    updateScoreboard();
    elements.scene.classList.remove("is-biting", "line-out");
    elements.hookPanel.hidden = true;
    showCastPhase(
        "The fish got away! Keep your eyes on the bobber for the next cast.",
        "Too slow—the fish got away.",
        "Shake it off and get ready for the next bite."
    );
}

function setTheHook() {
    if (!game.running || game.phase !== "hook") {
        return;
    }
    window.clearTimeout(game.hookTimer);
    game.phase = "reel";
    game.tension = 43;
    game.reelHits = 0;
    game.fightDeadline = Date.now() + 10000;
    game.lastSurge = Date.now();
    elements.scene.classList.remove("is-biting");
    elements.hookPanel.hidden = true;
    elements.reelPanel.hidden = false;
    elements.timingPanel.hidden = false;
    elements.timingPanel.dataset.mode = "reel";
    elements.timingLabel.textContent = "REEL TIMING";
    elements.timingTip.textContent = "Hit the green zone";
    elements.roundFeedback.textContent = "The fish is pulling! Keep tension in the safe zone.";
    setMessage("FISH ON THE LINE", "Reel in the green. Ease if it gets hot.", "Land four clean reels before the fish runs or the line snaps.");
    chooseTarget(17);
    updateTension();
    updateFightClock();
}

function updateTension() {
    elements.tensionValue.textContent = `${game.tension}%`;
    elements.tensionTrack.setAttribute("aria-valuenow", String(game.tension));
    elements.tensionFill.style.width = `${game.tension}%`;
    elements.tensionFill.classList.toggle("is-high", game.tension >= 76);
    elements.tensionFill.classList.toggle("is-low", game.tension < 30);
}

function updateFightClock() {
    const secondsLeft = Math.max(0, Math.ceil((game.fightDeadline - Date.now()) / 1000));
    elements.fightClock.textContent = `${secondsLeft}s left`;
}

function reelIn() {
    if (!game.running || game.phase !== "reel") {
        return;
    }
    if (isMarkerInZone()) {
        game.reelHits += 1;
        game.tension = Math.min(100, game.tension + 11);
        elements.roundFeedback.textContent = "Clean reel! The fish is coming in.";
    } else {
        game.tension = Math.min(100, game.tension + 20);
        elements.roundFeedback.textContent = "Too soon! The line is getting tight.";
    }
    elements.reelProgress.textContent = `Clean reels: ${game.reelHits} / 4`;
    updateTension();

    if (game.tension >= 90) {
        loseFish("The line snapped! Ease the tension between reels.");
        return;
    }
    if (game.reelHits >= 4) {
        landFish();
        return;
    }
    chooseTarget(17);
}

function easeLine() {
    if (!game.running || game.phase !== "reel") {
        return;
    }
    game.tension = Math.max(12, game.tension - 23);
    elements.roundFeedback.textContent = "Good call. The line tension is easing.";
    updateTension();
}

function landFish() {
    const inches = 14 + Math.floor(Math.random() * 15);
    const points = 100 + game.castBonus + game.streak * 20 + Math.max(0, 70 - game.tension);
    game.fish += 1;
    game.streak += 1;
    game.bestStreak = Math.max(game.bestStreak, game.streak);
    game.score += points;
    updateScoreboard();
    elements.scene.classList.remove("line-out");
    elements.scene.classList.add("is-catching");
    elements.reelPanel.hidden = true;
    elements.timingPanel.hidden = true;
    elements.roundFeedback.textContent = `A ${inches}-inch trout! +${points} points.`;
    window.setTimeout(() => elements.scene.classList.remove("is-catching"), 1100);
    showCastPhase(
        `A ${inches}-inch trout! +${points} points. Cast again to keep the streak alive.`,
        "That’s one for the log!",
        `Catch ${game.fish} is in. Cast again and build your streak.`,
        "LANDED!"
    );
}

function loseFish(message) {
    game.streak = 0;
    updateScoreboard();
    elements.scene.classList.remove("is-biting", "line-out");
    elements.reelPanel.hidden = true;
    elements.timingPanel.hidden = true;
    showCastPhase(message, "The fish got away.", "Reset your timing and take another shot.", "FISH LOST");
}

function endGame() {
    game.running = false;
    game.phase = "ended";
    window.clearInterval(game.timerId);
    window.clearTimeout(game.biteTimer);
    window.clearTimeout(game.hookTimer);
    window.cancelAnimationFrame(game.frameId);
    elements.timingPanel.hidden = true;
    elements.hookPanel.hidden = true;
    elements.reelPanel.hidden = true;
    elements.castButton.hidden = true;
    elements.restartButton.hidden = true;
    elements.startButton.hidden = false;
    elements.startButton.textContent = "Play again";
    elements.scene.classList.remove("is-biting", "line-out");
    elements.roundFeedback.textContent = `Final score: ${game.score} points · Best streak: ${game.bestStreak}`;
    setMessage(
        "TIME!",
        game.fish > 0 ? `${game.fish} fish landed. Nice work!` : "The river wins this round.",
        game.fish > 0 ? "Ready for another run? Your personal best is saved on this device." : "Take a breath, watch the timing bar, and give it another shot."
    );
    saveBestScore();
}

function saveBestScore() {
    if (game.score <= bestScore) {
        return;
    }
    bestScore = game.score;
    elements.bestScore.textContent = String(bestScore);
    if (storageAvailable) {
        try {
            window.localStorage.setItem(bestScoreKey, String(bestScore));
        } catch (error) {
            storageAvailable = false;
            elements.storageNote.textContent = "Could not save your score in browser storage; it will last only for this visit.";
        }
    }
}

function startGame() {
    window.clearInterval(game.timerId);
    window.clearTimeout(game.biteTimer);
    window.clearTimeout(game.hookTimer);
    window.cancelAnimationFrame(game.frameId);
    game.running = true;
    game.phase = "cast";
    game.seconds = 45;
    game.fish = 0;
    game.score = 0;
    game.streak = 0;
    game.bestStreak = 0;
    game.tension = 45;
    game.reelHits = 0;
    game.castBonus = 0;
    game.fightDeadline = 0;
    elements.startButton.hidden = true;
    elements.restartButton.hidden = false;
    elements.scene.classList.remove("is-catching", "is-biting", "line-out");
    elements.bobber.classList.remove("is-splashing");
    elements.roundFeedback.textContent = "";
    updateScoreboard();
    setMessage("FIRST CAST", "Find the sweet spot.", "The marker is moving. Cast when it crosses the gold zone.");
    showCastPhase("");
    game.timerId = window.setInterval(tick, 1000);
    game.frameId = window.requestAnimationFrame(updateTimingPointer);
}

function tick() {
    if (!game.running) {
        return;
    }
    game.seconds = Math.max(0, game.seconds - 1);
    updateScoreboard();

    if (game.phase === "reel") {
        const now = Date.now();
        if (now - game.lastSurge >= 1600) {
            game.tension = Math.min(100, game.tension + 5 + Math.floor(Math.random() * 7));
            game.lastSurge = now;
            updateTension();
            if (game.tension >= 90) {
                loseFish("The fish surged and the line snapped!");
            }
        }
        updateFightClock();
        if (game.running && game.phase === "reel" && now >= game.fightDeadline) {
            loseFish("The fish made a run for it! Get your reels in before time runs out.");
        }
    }
    if (game.seconds === 0) {
        endGame();
    }
}

function handleKeyboard(event) {
    if (event.repeat) {
        return;
    }
    const target = event.target;
    if (target instanceof HTMLElement && target.closest("button")) {
        return;
    }
    if (event.code === "Space" && game.phase === "cast") {
        event.preventDefault();
        elements.castButton.click();
    } else if (event.code === "Space" && game.phase === "hook") {
        event.preventDefault();
        elements.hookButton.click();
    } else if (event.code === "ArrowUp" && game.phase === "reel") {
        event.preventDefault();
        elements.reelButton.click();
    } else if (event.code === "ArrowDown" && game.phase === "reel") {
        event.preventDefault();
        elements.easeButton.click();
    }
}

elements.startButton.addEventListener("click", startGame);
elements.restartButton.addEventListener("click", startGame);
elements.castButton.addEventListener("click", castLine);
elements.hookButton.addEventListener("click", setTheHook);
elements.reelButton.addEventListener("click", reelIn);
elements.easeButton.addEventListener("click", easeLine);
document.addEventListener("keydown", handleKeyboard);
loadBestScore();
