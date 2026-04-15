// =============================================
// MAIN.JS - Entry Point
// =============================================
import * as THREE from 'https://cdn.skypack.dev/three@0.136.0';
import { createEnvironment } from './environment.js';
import { createCar } from './car.js';
import { spawnCoin, updateCoins, coinMeshes } from './coins.js';
import { spawnTrafficCar, updateTraffic, trafficCars } from './traffic.js';
import { setupControls, keys } from './controls.js';
import { updateUI, showGameOver, hideGameOver, runLoadingScreen } from './ui.js';

// =============================================
// GAME STATE (shared)
// =============================================
export const State = {
    scene: null, camera: null, renderer: null,
    playerCar: null,
    isGameOver: false, gameStarted: false, isPaused: false,
    score: 0, coins: 0, distance: 0, maxSpeed: 100,
    highScore: parseInt(localStorage.getItem('nhr_hs') || '0'),
    totalCoins: parseInt(localStorage.getItem('nhr_coins') || '0'),
    currentSpeed: 2.0, baseSpeedMultiplier: 1,
    playerVelocityX: 0, adShownThisRound: false,
    roadLines: [], sceneryObjects: []
};

const ROAD_WIDTH   = 30;
const CAR_SPEED_BASE = 2.0;
const LANE_COUNT   = 3;

// =============================================
// INIT
// =============================================
export async function initGame() {
    // Start Unity Ads
    AdsManager.init();

    // Loading screen
    runLoadingScreen(() => {
        document.getElementById('start-screen').style.display = 'flex';
        document.getElementById('start-high-score').textContent = `🏆 BEST: ${State.highScore}`;
        document.getElementById('start-total-coins').textContent = `🪙 COINS: ${State.totalCoins}`;
    });

    // Setup THREE.js
    State.scene = new THREE.Scene();
    State.scene.background = new THREE.Color(0x87CEEB);
    State.scene.fog = new THREE.FogExp2(0xC8E8FF, 0.008);

    State.camera = new THREE.PerspectiveCamera(
        65, window.innerWidth / window.innerHeight, 0.1, 800
    );
    State.camera.position.set(0, 9, 17);
    State.camera.lookAt(0, 1, -25);

    const container = document.getElementById('game-container');
    State.renderer = new THREE.WebGLRenderer({
        antialias: true, powerPreference: 'high-performance'
    });
    State.renderer.setSize(window.innerWidth, window.innerHeight);
    State.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2.5));
    State.renderer.shadowMap.enabled = true;
    State.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    State.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    State.renderer.toneMappingExposure = 1.3;
    State.renderer.outputEncoding = THREE.sRGBEncoding;
    container.appendChild(State.renderer.domElement);

    // Lighting
    setupLighting();

    // Environment
    createEnvironment(State);

    // Player car
    State.playerCar = createCar(0xFF4500, true);
    State.scene.add(State.playerCar);

    // Controls
    setupControls(State);

    // Initial objects
    for (let i = 0; i < 7; i++) spawnTrafficCar(State, true);
    for (let i = 0; i < 10; i++) spawnCoin(State, true);

    window.addEventListener('resize', onResize);

    // Start loop
    requestAnimationFrame(animate);
}

function setupLighting() {
    // Ambient
    const ambient = new THREE.AmbientLight(0xFFFFFF, 0.6);
    State.scene.add(ambient);

    // Sun (directional)
    const sun = new THREE.DirectionalLight(0xFFF0D0, 2.2);
    sun.position.set(80, 180, 60);
    sun.castShadow = true;
    sun.shadow.camera.left   = -100;
    sun.shadow.camera.right  = 100;
    sun.shadow.camera.top    = 100;
    sun.shadow.camera.bottom = -100;
    sun.shadow.mapSize.set(4096, 4096);
    sun.shadow.bias = -0.0005;
    sun.shadow.radius = 3;
    State.scene.add(sun);

    // Hemisphere
    const hemi = new THREE.HemisphereLight(0x87CEEB, 0x4CAF50, 0.6);
    State.scene.add(hemi);

    // Subtle fill
    const fill = new THREE.DirectionalLight(0xADD8E6, 0.3);
    fill.position.set(-50, 50, -50);
    State.scene.add(fill);
}

// =============================================
// ANIMATE
// =============================================
let lastTime = 0;
function animate(time) {
    requestAnimationFrame(animate);
    const delta = Math.min((time - lastTime) / 16.67, 3); // normalize to 60fps
    lastTime = time;

    if (!State.isGameOver && State.gameStarted && !State.isPaused) {
        State.baseSpeedMultiplier += 0.00012 * delta;
        State.currentSpeed = CAR_SPEED_BASE * State.baseSpeedMultiplier * delta;
        State.score += State.currentSpeed * 0.08;
        State.distance += State.currentSpeed * 0.5;

        const kmh = Math.floor(100 + (State.baseSpeedMultiplier - 1) * 200);
        if (kmh > State.maxSpeed) State.maxSpeed = kmh;

        updatePlayer(delta);
        updateEnvironmentLoop(delta);
        updateTraffic(State, delta);
        updateCoins(State, delta);
        checkCollisions();
        updateUI(State);
    }

    State.renderer.render(State.scene, State.camera);
}

// =============================================
// PLAYER UPDATE
// =============================================
function updatePlayer(delta) {
    const accel = 0.055 * delta;
    const maxVel = 0.6;
    const friction = Math.pow(0.87, delta);

    if (keys.left)  State.playerVelocityX -= accel;
    if (keys.right) State.playerVelocityX += accel;
    if (!keys.left && !keys.right) State.playerVelocityX *= friction;

    State.playerVelocityX = Math.max(-maxVel, Math.min(maxVel, State.playerVelocityX));
    State.playerCar.position.x += State.playerVelocityX;

    const bound = (ROAD_WIDTH / 2) - 1.6;
    if (State.playerCar.position.x < -bound) { State.playerCar.position.x = -bound; State.playerVelocityX *= -0.3; }
    if (State.playerCar.position.x > bound)  { State.playerCar.position.x = bound;  State.playerVelocityX *= -0.3; }

    // Visual banking
    State.playerCar.rotation.z = THREE.MathUtils.lerp(
        State.playerCar.rotation.z, -State.playerVelocityX * 0.45, 0.15
    );

    // Wheel spin
    State.playerCar.children.forEach(child => {
        if (child.isGroup) child.rotation.x -= State.currentSpeed * 0.4;
    });
}

// =============================================
// ENVIRONMENT LOOP
// =============================================
function updateEnvironmentLoop(delta) {
    State.roadLines.forEach(line => {
        line.position.z += State.currentSpeed;
        if (line.position.z > 18) line.position.z -= 420;
    });

    State.sceneryObjects.forEach(obj => {
        if (obj.userData.isCloud) {
            obj.position.x += obj.userData.cloudSpeed * delta;
            if (obj.position.x > 300) obj.position.x = -300;
        } else {
            obj.position.z += State.currentSpeed;
            if (obj.position.z > 30) {
                obj.position.z = -450;
                const side = Math.random() > 0.5 ? 1 : -1;
                obj.position.x = side * (ROAD_WIDTH / 2 + 6 + Math.random() * 35);
            }
        }
    });
}

// =============================================
// COLLISION
// =============================================
function checkCollisions() {
    const playerBox = State.playerCar.userData.box;
    playerBox.setFromObject(State.playerCar);
    playerBox.expandByScalar(-0.3);

    // Traffic
    for (let i = 0; i < trafficCars.length; i++) {
        const eb = trafficCars[i].userData.box;
        eb.setFromObject(trafficCars[i]);
        eb.expandByScalar(-0.2);
        if (playerBox.intersectsBox(eb)) {
            triggerGameOver();
            return;
        }
    }

    // Coins
    for (let i = coinMeshes.length - 1; i >= 0; i--) {
        const cb = coinMeshes[i].userData.box;
        cb.setFromObject(coinMeshes[i]);
        cb.expandByScalar(0.3);
        if (playerBox.intersectsBox(cb)) {
            State.scene.remove(coinMeshes[i]);
            coinMeshes.splice(i, 1);
            State.coins++;
            State.totalCoins++;
            State.score += 15;
            spawnCoin(State, false);
            showCoinPopup();
        }
    }
}

function showCoinPopup() {
    const el = document.createElement('div');
    el.className = 'coin-popup';
    el.textContent = '+🪙 +15pts';
    el.style.left = (40 + Math.random() * 60) + '%';
    el.style.top  = (30 + Math.random() * 20) + '%';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1300);
}

// =============================================
// GAME OVER
// =============================================
function triggerGameOver() {
    State.isGameOver = true;
    localStorage.setItem('nhr_coins', State.totalCoins);

    const isNewBest = State.score > State.highScore;
    if (isNewBest) {
        State.highScore = Math.floor(State.score);
        localStorage.setItem('nhr_hs', State.highScore);
    }

    showGameOver(State, isNewBest);

    // Camera shake
    let shakes = 0;
    const shakeId = setInterval(() => {
        State.camera.position.x += (Math.random() - 0.5) * 0.8;
        State.camera.position.y += (Math.random() - 0.5) * 0.5;
        if (++shakes > 20) {
            clearInterval(shakeId);
            State.camera.position.set(0, 9, 17);
        }
    }, 20);

    // Interstitial ad
    if (!State.adShownThisRound && State.score > 30) {
        State.adShownThisRound = true;
        setTimeout(() => AdsManager.showInterstitial(() => {}), 1500);
    }
}

// =============================================
// PUBLIC: restart / goHome
// =============================================
export function restartGame() {
    State.isGameOver = false;
    State.adShownThisRound = false;
    State.score = 0; State.coins = 0;
    State.distance = 0; State.maxSpeed = 100;
    State.baseSpeedMultiplier = 1;
    State.playerVelocityX = 0;
    State.playerCar.position.set(0, 0, 0);
    State.playerCar.rotation.set(0, 0, 0);

    trafficCars.forEach(c => State.scene.remove(c));
    trafficCars.length = 0;
    coinMeshes.forEach(c => State.scene.remove(c));
    coinMeshes.length = 0;

    for (let i = 0; i < 7; i++) spawnTrafficCar(State, true);
    for (let i = 0; i < 10; i++) spawnCoin(State, true);

    hideGameOver();
    State.gameStarted = true;
}

export function goHome() {
    restartGame();
    State.gameStarted = false;
    document.getElementById('game-over').style.display = 'none';
    document.getElementById('game-container').style.display = 'none';
    document.getElementById('ui-layer').style.display = 'none';
    document.getElementById('start-screen').style.display = 'flex';
    document.getElementById('start-high-score').textContent = `🏆 BEST: ${State.highScore}`;
    document.getElementById('start-total-coins').textContent = `🪙 COINS: ${State.totalCoins}`;
}