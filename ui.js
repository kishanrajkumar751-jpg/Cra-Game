export function updateUI(State) {
    document.getElementById('scoreVal').textContent = Math.floor(State.score);
    document.getElementById('coinVal').textContent  = State.coins;

    const kmh = Math.floor(100 + (State.baseSpeedMultiplier - 1) * 200);
    document.getElementById('speedVal').textContent   = kmh;
    const mobSpd = document.getElementById('mob-speed');
    if (mobSpd) mobSpd.textContent = kmh;

    const dist = Math.floor(State.distance);
    document.getElementById('distVal').textContent = dist > 1000
        ? (dist / 1000).toFixed(1) + 'km' : dist + 'm';

    const fillPct = Math.min((dist % 1000) / 10, 100);
    const fill = document.getElementById('dist-fill');
    if (fill) fill.style.width = fillPct + '%';
}

export function showGameOver(State, isNewBest) {
    document.getElementById('go-score').textContent    = Math.floor(State.score);
    document.getElementById('go-best').textContent     = State.highScore;
    document.getElementById('go-coins').textContent    = State.coins;
    document.getElementById('go-distance').textContent =
        State.distance > 1000
            ? (State.distance / 1000).toFixed(2) + ' km'
            : Math.floor(State.distance) + ' m';
    document.getElementById('go-speed').textContent = State.maxSpeed + ' km/h';

    const nbMsg = document.getElementById('new-best-msg');
    nbMsg.style.display = isNewBest ? 'block' : 'none';

    const go = document.getElementById('game-over');
    go.style.display = 'block';
    setTimeout(() => go.classList.add('show'), 50);

    document.getElementById('watch-ad-btn').textContent = '📺 WATCH AD → x2 COINS';
    document.getElementById('watch-ad-btn').disabled = false;
}

export function hideGameOver() {
    const go = document.getElementById('game-over');
    go.classList.remove('show');
    go.style.display = 'none';
}

export function runLoadingScreen(onComplete) {
    const bar     = document.getElementById('loading-bar');
    const pct     = document.getElementById('loading-percent');
    const txt     = document.getElementById('loading-text');
    const msgs = [
        'Initializing engine... 🔧',
        'Building highway... 🛣️',
        'Painting road lines... 🎨',
        'Planting trees... 🌳',
        'Spawning traffic... 🚗',
        'Placing coins... 🪙',
        'Tuning engine... ⚙️',
        'Ready to race! 🏁'
    ];
    let progress = 0, idx = 0;

    const id = setInterval(() => {
        progress += 8 + Math.random() * 15;
        if (progress > 100) progress = 100;

        bar.style.width = progress + '%';
        pct.textContent = Math.floor(progress) + '%';
        txt.textContent = msgs[Math.min(idx++, msgs.length - 1)];

        if (progress >= 100) {
            clearInterval(id);
            txt.textContent = '✅ Ready to race!';
            setTimeout(() => {
                const ls = document.getElementById('loading-screen');
                ls.classList.add('fade-out');
                setTimeout(() => {
                    ls.style.display = 'none';
                    onComplete();
                }, 1000);
            }, 700);
        }
    }, 180);
}