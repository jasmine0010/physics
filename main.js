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
const e = 0.05;
const numBodies = 10;
const trailLength = 1000;

const bodies = [];

for (let i = 0; i < numBodies; i++) {
    bodies.push({ mass: 50, pos: new THREE.Vector3(rand(-5, 5), rand(-3, 3), rand(-2, 2)), vel: new THREE.Vector3(0, 0, 0) });
}

bodies.forEach(body => {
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

bodies.forEach(body => {
    const positions = new Float32Array(trailLength * 3);
    const geo1 = new THREE.BufferGeometry();
    const geo2 = new THREE.BufferGeometry();
    geo1.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo2.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const line1 = new THREE.Line(geo1, new THREE.LineBasicMaterial({ color: 0xffffff }));
    const line2 = new THREE.Line(geo2, new THREE.LineBasicMaterial({ color: 0xffffff }));

    scene.add(line1);
    scene.add(line2);

    body.trail = { line1, line2, positions, idx: 0, cnt: 0 };
})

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
            const force = (G * a.mass * b.mass) / (mag * mag + e * e);
            a.acc.addScaledVector(dist.normalize(), force / a.mass);
            b.acc.addScaledVector(dist.normalize(), -force / b.mass);
        }
    }
}

function updateTrail() {
    bodies.forEach(body => {
        const t = body.trail;
        
        t.positions[t.idx * 3] = body.pos.x;
        t.positions[t.idx * 3 + 1] = body.pos.y;
        t.positions[t.idx * 3 + 2] = body.pos.z;
        
        t.idx = (t.idx + 1) % trailLength;
        t.cnt = Math.min(t.cnt + 1, trailLength);

        if (t.cnt < trailLength) {
            t.line1.geometry.setDrawRange(0, t.cnt);
            t.line2.geometry.setDrawRange(0, 0);
        } else {
            t.line1.geometry.setDrawRange(t.idx, trailLength - t.idx);
            t.line2.geometry.setDrawRange(0, t.idx);
        }
        
        t.line1.geometry.attributes.position.needsUpdate = true;
        t.line2.geometry.attributes.position.needsUpdate = true;
    });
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
    updateTrail();

    controls.update();
    renderer.render(scene, camera);
}

compute();
renderer.setAnimationLoop(animate);