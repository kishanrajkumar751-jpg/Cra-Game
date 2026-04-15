import * as THREE from 'https://cdn.skypack.dev/three@0.136.0';

export function createCar(baseColor, isPlayer) {
    const grp = new THREE.Group();

    // --- Body ---
    const bodyGeo = new THREE.BoxGeometry(2.5, 0.9, 5.0);
    const bodyMat = new THREE.MeshStandardMaterial({
        color: baseColor, roughness: 0.25, metalness: 0.7
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.9; body.castShadow = true; body.receiveShadow = true;
    grp.add(body);

    // --- Spoiler (player only) ---
    if (isPlayer) {
        const spGeo = new THREE.BoxGeometry(2.4, 0.12, 0.6);
        const spMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.4, metalness: 0.8 });
        const sp = new THREE.Mesh(spGeo, spMat);
        sp.position.set(0, 1.5, 2.3); sp.castShadow = true;
        grp.add(sp);
        // Spoiler supports
        [-0.9, 0.9].forEach(x => {
            const sGeo = new THREE.BoxGeometry(0.1, 0.4, 0.1);
            const s = new THREE.Mesh(sGeo, spMat);
            s.position.set(x, 1.3, 2.3);
            grp.add(s);
        });
    }

    // --- Cabin ---
    const cabinGeo = new THREE.BoxGeometry(2.0, 0.8, 2.6);
    const cabinMat = new THREE.MeshStandardMaterial({
        color: 0x0a0a0a, roughness: 0.05, metalness: 0.95,
        transparent: true, opacity: 0.8
    });
    const cabin = new THREE.Mesh(cabinGeo, cabinMat);
    cabin.position.set(0, 1.75, -0.15); cabin.castShadow = true;
    grp.add(cabin);

    // Window tint
    const wGeo = new THREE.BoxGeometry(1.85, 0.65, 2.55);
    const wMat = new THREE.MeshStandardMaterial({
        color: isPlayer ? 0x001133 : 0x110000,
        roughness: 0.0, metalness: 1.0,
        transparent: true, opacity: 0.6
    });
    grp.add(new THREE.Mesh(wGeo, wMat));
    grp.children[grp.children.length - 1].position.set(0, 1.75, -0.15);

    // --- Wheels ---
    const wheelPositions = [
        [-1.3, 0.52, 1.7], [1.3, 0.52, 1.7],
        [-1.3, 0.52, -1.7], [1.3, 0.52, -1.7]
    ];
    wheelPositions.forEach(pos => {
        grp.add(_makeWheel(pos));
    });

    // --- Lights ---
    _addLights(grp, isPlayer);

    // --- Roof stripe ---
    if (isPlayer) {
        const strGeo = new THREE.BoxGeometry(0.25, 0.06, 2.6);
        const strMat = new THREE.MeshStandardMaterial({
            color: 0xFFD700, emissive: 0xFFD700, emissiveIntensity: 0.8
        });
        const stripe = new THREE.Mesh(strGeo, strMat);
        stripe.position.set(0, 2.18, -0.15);
        grp.add(stripe);
    }

    // --- Under glow (player only) ---
    if (isPlayer) {
        const glowLight = new THREE.PointLight(0xFF4500, 1.5, 8);
        glowLight.position.set(0, 0.1, 0);
        grp.add(glowLight);
    }

    grp.userData.box = new THREE.Box3();
    grp.userData.isPlayer = isPlayer;

    return grp;
}

function _makeWheel(pos) {
    const grp = new THREE.Group();

    // Tire
    const tireGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.42, 20);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.95 });
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.rotation.z = Math.PI / 2; tire.castShadow = true;
    grp.add(tire);

    // Rim
    const rimGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.44, 8);
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xCCCCCC, metalness: 0.9, roughness: 0.15 });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.z = Math.PI / 2;
    grp.add(rim);

    // Rim center cap
    const capGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.46, 8);
    const capMat = new THREE.MeshStandardMaterial({ color: 0xAAAAAA, metalness: 1.0, roughness: 0.1 });
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.rotation.z = Math.PI / 2;
    grp.add(cap);

    grp.position.set(...pos);
    return grp;
}

function _addLights(grp, isPlayer) {
    const hlGeo = new THREE.BoxGeometry(0.65, 0.28, 0.1);

    // Headlights
    const hlMat = new THREE.MeshStandardMaterial({
        color: 0xFFFFEE, emissive: 0xFFFFFF,
        emissiveIntensity: isPlayer ? 2.0 : 1.2
    });
    [[-0.8, 0.98, -2.51], [0.8, 0.98, -2.51]].forEach(p => {
        const hl = new THREE.Mesh(hlGeo, hlMat);
        hl.position.set(...p); grp.add(hl);
    });

    // Taillights
    const tlGeo = new THREE.BoxGeometry(0.7, 0.22, 0.1);
    const tlMat = new THREE.MeshStandardMaterial({
        color: 0xFF0000, emissive: 0xFF0000, emissiveIntensity: 2.0
    });
    [[-0.8, 0.98, 2.51], [0.8, 0.98, 2.51]].forEach(p => {
        const tl = new THREE.Mesh(tlGeo, tlMat);
        tl.position.set(...p); grp.add(tl);
    });

    // Headlight point lights
    if (isPlayer) {
        [-0.8, 0.8].forEach(x => {
            const light = new THREE.SpotLight(0xFFFFCC, 3, 40, Math.PI / 6, 0.5);
            light.position.set(x, 1, -2.5);
            light.target.position.set(x * 0.5, 0, -20);
            grp.add(light); grp.add(light.target);
        });
    }
}