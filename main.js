import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('#c');
const renderer = new THREE.WebGLRenderer({ antialias: true, canvas });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera( 75, window.innerWidth / window.innerHeight, 0.1, 1000 );
const controls = new OrbitControls( camera, canvas );

camera.position.z = 5;

const G = 1;
const dt = 0.001;
const numBodies = 20;

const bodies = [];

for (let i = 0; i < numBodies; i++) {
    bodies.push({ mass: 40, pos: new THREE.Vector3(rand(-7, 7), rand(-4, 4), rand(-4, 4)), vel: new THREE.Vector3(0, 0, 0) });
}

bodies.forEach((body, idx) => {
    const geometry = new THREE.SphereGeometry(body.mass / 1000, 32, 16);
    const material = new THREE.MeshBasicMaterial({ color: 0xffffff });
    body.mesh = new THREE.Mesh(geometry, material);
    
    /*const edges = new THREE.EdgesGeometry(geometry);
    const lineMaterial = new THREE.LineBasicMaterial({ color: 0x000000 });
    const wireframe = new THREE.LineSegments(edges, lineMaterial);
    body.mesh.add(wireframe);*/
    
    body.mesh.position.copy(body.pos);

    scene.add(body.mesh);
});

const light = new THREE.DirectionalLight(0xffffff, 3);
light.position.set(-1, 2, 4);
scene.add(light);

function compute() {
    bodies.forEach(body => body.acc = new THREE.Vector3());

    for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
            const a = bodies[i];
            const b = bodies[j];
            const dist = new THREE.Vector3().subVectors(b.pos, a.pos);
            const mag = dist.length();
            const force = (G * a.mass * b.mass) / (mag * mag);
            a.acc.addScaledVector(dist.normalize(), force / a.mass);
            b.acc.addScaledVector(dist.normalize(), -force / b.mass);
        }
    }
}

function leapfrog() {
    bodies.forEach(body => {
        body.vel.addScaledVector(body.acc, dt / 2);
        body.pos.addScaledVector(body.vel, dt);
        body.mesh.position.copy(body.pos);
    });
    
    compute();

    bodies.forEach(body => body.vel.addScaledVector(body.acc, dt / 2));
}

function rand(min, max) {
    return Math.random() * (max - min) + min;
}

function resizeRendererToDisplaySize(renderer) {
    const pixelRatio = window.devicePixelRatio;
    const width = Math.floor(canvas.clientWidth * pixelRatio);
    const height = Math.floor(canvas.clientHeight * pixelRatio);
    const needResize = canvas.width !== width || canvas.height !== height;
    if (needResize) {
        renderer.setSize(width, height, false);
    }
    
    return needResize;
}

function animate(time) {
    if (resizeRendererToDisplaySize(renderer)) {
        camera.aspect = canvas.clientWidth / canvas.clientHeight;
        camera.updateProjectionMatrix();
    }

    bodies.forEach((body, idx) => {
        const rot = time / 1000 * (idx + 1);
        body.mesh.rotation.x = rot;
        body.mesh.rotation.y = rot;
    });

    leapfrog();
    controls.update();
    renderer.render(scene, camera);
}

compute();
renderer.setAnimationLoop(animate);