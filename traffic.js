import * as THREE from 'https://cdn.skypack.dev/three@0.136.0';
import { createCar } from './car.js';

export const trafficCars = [];
const ROAD_WIDTH  = 30;
const LANE_COUNT  = 3;
const ROAD_LENGTH = 500;
const CAR_SPEED_BASE = 2.0;

const TRAFFIC_COLORS = [
    0xFF2222, 0xFF7700, 0xFFEE00, 0x00CC44,
    0x0077FF, 0xBB00FF, 0xFF0088, 0x00FFCC,
    0xFFFFFF, 0x884400, 0x004488, 0x006633,
    0xFF6688, 0x88FFAA, 0xAABBFF, 0xFF8844
];

export function spawnTrafficCar(State, initial = false) {
    const color = TRAFFIC_COLORS[Math.floor(Math.random() * TRAFFIC_COLORS.length)];
    const car = createCar(color, false);

    const laneW = ROAD_WIDTH / LANE_COUNT;
    const lane  = Math.floor(Math.random() * LANE_COUNT) - 1;
    car.position.x = lane * laneW;
    car.position.z = initial
        ? (-45 - Math.random() * 280)
        : (-ROAD_LENGTH + 25);

    car.userData.speed = CAR_SPEED_BASE * (0.2 + Math.random() * 0.5);
    State.scene.add(car);
    trafficCars.push(car);
}

export function updateTraffic(State, delta) {
    for (let i = trafficCars.length - 1; i >= 0; i--) {
        const car = trafficCars[i];
        car.position.z += (State.currentSpeed - car.userData.speed) * delta;

        // Wheel spin
        car.children.forEach(child => {
            if (child.isGroup) child.rotation.x -= State.currentSpeed * 0.35;
        });

        if (car.position.z > 28) {
            State.scene.remove(car);
            trafficCars.splice(i, 1);
            spawnTrafficCar(State, false);
        }
    }
}