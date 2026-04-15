import * as THREE from 'https://cdn.skypack.dev/three@0.136.0';

const ROAD_WIDTH  = 30;
const ROAD_LENGTH = 500;

export function createEnvironment(State) {
    _createGround(State);
    _createRoad(State);
    _createRoadMarkings(State);
    _createTrees(State);
    _createSun(State);
    _createClouds(State);
    _createMountains(State);
}

function _createGround(State) {
    const geo = new THREE.PlaneGeometry(2000, 2000, 10, 10);
    const mat = new THREE.MeshLambertMaterial({ color: 0x4CAF50 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = -0.15;
    mesh.receiveShadow = true;
    State.scene.add(mesh);
}

function _createRoad(State) {
    // Main road surface
    const roadGeo = new THREE.PlaneGeometry(ROAD_WIDTH, ROAD_LENGTH * 2.5);
    const roadMat = new THREE.MeshStandardMaterial({
        color: 0x444444, roughness: 0.8, metalness: 0.1
    });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    State.scene.add(road);

    // Shoulders
    [-1, 1].forEach(side => {
        const sGeo = new THREE.PlaneGeometry(3, ROAD_LENGTH * 2.5);
        const sMat = new THREE.MeshLambertMaterial({ color: 0x888888 });
        const sh = new THREE.Mesh(sGeo, sMat);
        sh.rotation.x = -Math.PI / 2;
        sh.position.set(side * (ROAD_WIDTH / 2 + 1.5), 0.002, 0);
        sh.receiveShadow = true;
        State.scene.add(sh);
    });

    // Curbs
    [-1, 1].forEach(side => {
        const cGeo = new THREE.BoxGeometry(0.6, 0.15, ROAD_LENGTH * 2.5);
        const cMat = new THREE.MeshLambertMaterial({ color: 0xEEEEEE });
        const curb = new THREE.Mesh(cGeo, cMat);
        curb.position.set(side * (ROAD_WIDTH / 2 + 0.3), 0.075, 0);
        curb.castShadow = true;
        State.scene.add(curb);
    });
}

function _createRoadMarkings(State) {
    // Dashed lane dividers
    const lineMat = new THREE.MeshLambertMaterial({ color: 0xFFFFFF });
    for (let i = 0; i < 40; i++) {
        [-ROAD_WIDTH / 6, ROAD_WIDTH / 6].forEach(xOff => {
            const geo = new THREE.PlaneGeometry(0.3, 5);
            const line = new THREE.Mesh(geo, lineMat);
            line.rotation.x = -Math.PI / 2;
            line.position.set(xOff, 0.012, -i * 14);
            State.scene.add(line);
            State.roadLines.push(line);
        });
    }

    // Solid edge lines
    [-1, 1].forEach(side => {
        const geo = new THREE.PlaneGeometry(0.4, ROAD_LENGTH * 2.5);
        const mat = new THREE.MeshLambertMaterial({ color: 0xFFFFFF });
        const edge = new THREE.Mesh(geo, mat);
        edge.rotation.x = -Math.PI / 2;
        edge.position.set(side * (ROAD_WIDTH / 2 - 0.4), 0.013, 0);
        State.scene.add(edge);
    });
}

function _createTrees(State) {
    for (let i = 0; i < 60; i++) {
        [-1, 1].forEach(side => {
            const tree = _makeTree();
            const x = side * (ROAD_WIDTH / 2 + 5 + Math.random() * 40);
            tree.position.set(x, 0, -i * 16 - Math.random() * 8);
            State.scene.add(tree);
            State.sceneryObjects.push(tree);
        });
    }
}

function _makeTree() {
    const grp = new THREE.Group();

    // Trunk
    const tGeo = new THREE.CylinderGeometry(0.25, 0.45, 3.5, 8);
    const tMat = new THREE.MeshLambertMaterial({ color: 0x8B4513 });
    const trunk = new THREE.Mesh(tGeo, tMat);
    trunk.position.y = 1.75; trunk.castShadow = true;
    grp.add(trunk);

    const greens = [0x2E7D32, 0x388E3C, 0x1B5E20, 0x33691E, 0x558B2F];
    const green = greens[Math.floor(Math.random() * greens.length)];
    const lMat = new THREE.MeshLambertMaterial({ color: green });

    // Multi-layer foliage
    [
        { r: 4.0, y: 5.5, h: 6 },
        { r: 3.2, y: 8.0, h: 5 },
        { r: 2.2, y: 10,  h: 4 }
    ].forEach(l => {
        const lGeo = new THREE.ConeGeometry(l.r, l.h, 8);
        const leaf = new THREE.Mesh(lGeo, lMat);
        leaf.position.y = l.y; leaf.castShadow = true;
        grp.add(leaf);
    });

    // Scale variation
    const s = 0.7 + Math.random() * 0.6;
    grp.scale.setScalar(s);

    return grp;
}

function _createSun(State) {
    // Glow layers
    [30, 20, 15].forEach((r, i) => {
        const geo = new THREE.CircleGeometry(r, 32);
        const mat = new THREE.MeshBasicMaterial({
            color: i === 0 ? 0xFFE0A0 : i === 1 ? 0xFFD700 : 0xFFFAA0,
            transparent: true, opacity: 0.15 + i * 0.3
        });
        const sun = new THREE.Mesh(geo, mat);
        sun.position.set(120, 130, -400);
        State.scene.add(sun);
    });
}

function _createClouds(State) {
    for (let i = 0; i < 25; i++) {
        const cloud = _makeCloud();
        cloud.position.set(
            (Math.random() - 0.5) * 500,
            55 + Math.random() * 50,
            -Math.random() * 500
        );
        cloud.userData.isCloud = true;
        cloud.userData.cloudSpeed = 0.04 + Math.random() * 0.06;
        State.scene.add(cloud);
        State.sceneryObjects.push(cloud);
    }
}

function _makeCloud() {
    const grp = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({
        color: 0xFFFFFF, transparent: true, opacity: 0.88
    });
    [
        [0, 0, 0, 7], [-7, -2, 0, 5], [7, -1, 0, 6],
        [3, 3, 0, 5], [-3, 2, 0, 4]
    ].forEach(([x, y, z, r]) => {
        const geo = new THREE.SphereGeometry(r, 8, 6);
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        grp.add(m);
    });
    return grp;
}

function _createMountains(State) {
    [-1, 1].forEach(side => {
        for (let i = 0; i < 8; i++) {
            const h = 40 + Math.random() * 60;
            const geo = new THREE.ConeGeometry(20 + Math.random() * 20, h, 6);
            const mat = new THREE.MeshLambertMaterial({
                color: new THREE.Color().setHSL(0.6, 0.15, 0.35 + Math.random() * 0.2)
            });
            const mtn = new THREE.Mesh(geo, mat);
            mtn.position.set(
                side * (150 + Math.random() * 100),
                h / 2 - 5,
                -100 - i * 80 - Math.random() * 40
            );
            mtn.castShadow = true;
            State.scene.add(mtn);
        }
    });
}