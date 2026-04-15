import { restartGame, goHome } from './main.js';

export const keys = { left: false, right: false };
let _state = null;

export function setupControls(State) {
    _state = State;

    // Keyboard
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup',   onKeyUp);

    // Mobile buttons
    const bL = document.getElementById('btn-left');
    const bR = document.getElementById('btn-right');

    const press = (dir) => (e) => { e.preventDefault(); keys[dir] = true; };
    const release = (dir) => (e) => { e.preventDefault(); keys[dir] = false; };

    bL.addEventListener('touchstart', press('left'),   { passive: false });
    bL.addEventListener('touchend',   release('left'), { passive: false });
    bL.addEventListener('touchcancel',release('left'), { passive: false });
    bR.addEventListener('touchstart', press('right'),  { passive: false });
    bR.addEventListener('touchend',   release('right'),{ passive: false });
    bR.addEventListener('touchcancel',release('right'),{ passive: false });

    // Mouse hold
    bL.addEventListener('mousedown', () => keys.left = true);
    bL.addEventListener('mouseup',   () => keys.left = false);
    bR.addEventListener('mousedown', () => keys.right = true);
    bR.addEventListener('mouseup',   () => keys.right = false);

    // Swipe support
    let swipeStartX = 0;
    document.addEventListener('touchstart', e => { swipeStartX = e.touches[0].clientX; }, { passive: true });
    document.addEventListener('touchmove', e => {
        if (!_state?.gameStarted || _state?.isGameOver) return;
        const dx = e.touches[0].clientX - swipeStartX;
        keys.left  = dx < -20;
        keys.right = dx > 20;
    }, { passive: true });
    document.addEventListener('touchend', () => { keys.left = false; keys.right = false; });

    // Pause key
    document.addEventListener('keydown', e => {
        if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
    });

    // UI Buttons
    document.getElementById('start-btn').addEventListener('click', onStartClick);
    document.getElementById('restart-btn').addEventListener('click', restartGame);
    document.getElementById('home-btn').addEventListener('click', goHome);
    document.getElementById('resume-btn').addEventListener('click', () => togglePause(false));
    document.getElementById('pause-home-btn').addEventListener('click', () => { togglePause(false); goHome(); });

    document.getElementById('watch-ad-btn').addEventListener('click', () => {
        AdsManager.showRewarded((success) => {
            if (success && _state) {
                _state.coins = Math.floor(_state.coins * 2 + 5);
                _state.totalCoins += 5;
                document.getElementById('go-coins').textContent = _state.coins;
                const btn = document.getElementById('watch-ad-btn');
                btn.textContent = '✅ Coins Doubled! +Bonus';
                btn.disabled = true;
            }
        });
    });
}

function onKeyDown(e) {
    if (!_state?.gameStarted || _state?.isGameOver) return;
    if (e.code === 'ArrowLeft'  || e.code === 'KeyA') keys.left  = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
}

function onKeyUp(e) {
    if (e.code === 'ArrowLeft'  || e.code === 'KeyA') keys.left  = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
}

function onStartClick() {
    if (!_state) return;
    document.getElementById('start-screen').style.display = 'none';
    document.getElementById('game-container').style.display = 'block';
    document.getElementById('ui-layer').style.display = 'flex';
    _state.gameStarted = true;
}

function togglePause(forceTo) {
    if (!_state?.gameStarted || _state?.isGameOver) return;
    _state.isPaused = (forceTo !== undefined) ? forceTo : !_state.isPaused;
    document.getElementById('pause-screen').style.display =
        _state.isPaused ? 'flex' : 'none';
}