import * as THREE from 'https://cdn.skypack.dev/three@0.136.0';

export const coinMeshes = [];
const ROAD_WIDTH = 30;
const LANE_COUNT = 3;
const ROAD_LENGTH = 500;

export function spawnCoin(State, initial = false) {
    const coin = _makeCoin();
    const laneW = ROAD_WIDTH / LANE_COUNT;
    const lane  = Math.floor(Math.random() * LANE_COUNT) - 1;
    coin.position.x = lane * laneW;
    coin.position.y = 1.3;
    coin.position.z = initial
        ? (-35 - Math.random() * 250)
        : (-ROAD_LENGTH + Math.random() * 40);
    coin.userData.isCoin = true;
    coin.userData.box = new THREE.Box3();
    coin.userData.rotSpeed = 0.06 + Math.random() * 0.04;
    State.scene.add(coin);
    coinMeshes.push(coin);
}

function _makeCoin() {
    const grp = new THREE.Group();

    // Main disc
    const geo = new THREE.CylinderGeometry(0.75, 0.75, 0.22, 24);
    const mat = new THREE.MeshStandardMaterial({
        color: 0xFFD700, emissive: 0xFFAA00,
        emissiveIntensity: 0.5, metalness: 0.9, roughness: 0.15
    });
    const disc = new THREE.Mesh(geo, mat);
    disc.castShadow = true;
    grp.add(disc);

    // Inner ring
    const rGeo = new THREE.TorusGeometry(0.5, 0.06, 8, 24);
    const rMat = new THREE.MeshStandardMaterial({
        color: 0xFF8800, emissive: 0xFF8800, emissiveIntensity: 0.4,
        metalness: 0.8, roughness: 0.2
    });
    grp.add(new THREE.Mesh(rGeo, rMat));

    // Star center
    const sGeo = new THREE.SphereGeometry(0.22, 8, 8);
    const sMat = new THREE.MeshStandardMaterial({
        color: 0xFFFF00, emissive: 0xFFFF00, emissiveIntensity: 0.8
    });
    const star = new THREE.Mesh(sGeo, sMat);
    star.position.y = 0.12;
    grp.add(star);

    // Glow light
    const light = new THREE.PointLight(0xFFD700, 1.5, 5);
    grp.add(light);

    return grp;
}

export function updateCoins(State, delta) {
    for (let i = coinMeshes.length - 1; i >= 0; i--) {
        const c = coinMeshes[i];
        c.position.z += State.currentSpeed;
        c.rotation.y += c.userData.rotSpeed * delta;
        // Hover bob
        c.position.y = 1.3 + Math.sin(Date.now() * 0.003 + i) * 0.15;

        if (c.position.z > 28) {
            State.scene.remove(c);
            coinMeshes.splice(i, 1);
            spawnCoin(State, false);
        }
    }
}.