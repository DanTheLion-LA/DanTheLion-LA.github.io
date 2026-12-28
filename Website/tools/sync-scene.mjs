// Copies the built 3D scene from ../../scene-prototype into this website. Run after build-drawn.bat: npm run scene
import { copyFileSync } from 'node:fs';
const from = new URL('../../../scene-prototype/public/', import.meta.url), to = new URL('../public/scene/', import.meta.url);
for (const [a, b] of [['models/drawn.glb', 'drawn.glb'], ['models/drawn-camera.json', 'drawn-camera.json'], ['assets/workshop/sky-wide.jpg', 'sky-wide.jpg']]) copyFileSync(new URL(a, from), new URL(b, to));
console.log('Scene copied.');
