import * as THREE from 'three';
import { createAnimation, FPS, FRAME_COUNT } from './scene.mjs';

const view = document.querySelector('#view');
const playback = document.querySelector('#playback');
const scrubber = document.querySelector('#frame');
const readout = document.querySelector('#readout');
const status = document.querySelector('#status');
const play = document.querySelector('#play');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
view.prepend(renderer.domElement);
renderer.domElement.setAttribute('aria-label', 'Robotic arm tracking a marker on a moving platform');
renderer.domElement.setAttribute('role', 'img');

const animation = createAnimation();
const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 55);
const target = new THREE.Vector3(0.12, 1.12, 0);
const direction = new THREE.Vector3(4.6, 2.8, 8).normalize();
const listeners = new AbortController();
let frame = 0;
let startingFrame = 0;
let startTime;
let playing = false;

function drawFrame(nextFrame) {
  frame = nextFrame;
  const { phase } = animation.evaluateAtFrame(frame);
  renderer.render(animation.scene, camera);
  scrubber.value = String(frame);
  readout.value = frame + ' / ' + FRAME_COUNT;
  status.textContent = phase;
}

function resize() {
  const width = view.clientWidth;
  const height = view.clientHeight;
  if (width === 0 || height === 0) return;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.position.copy(target).addScaledVector(direction, Math.max(7.3, 6.9 / camera.aspect));
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  drawFrame(frame);
}

function tick(timestamp) {
  startTime ??= timestamp;
  const elapsedFrames = Math.floor((timestamp - startTime) * FPS / 1000);
  const nextFrame = (startingFrame + elapsedFrames) % FRAME_COUNT;
  if (nextFrame !== frame) drawFrame(nextFrame);
}

function setPlaying(value) {
  playing = value;
  startingFrame = frame % FRAME_COUNT;
  startTime = undefined;
  play.textContent = playing ? 'Pause' : 'Play';
  renderer.setAnimationLoop(playing ? tick : null);
}

scrubber.max = String(FRAME_COUNT);
scrubber.addEventListener('input', () => {
  setPlaying(false);
  drawFrame(Number(scrubber.value));
}, { signal: listeners.signal });
play.addEventListener('click', () => setPlaying(!playing), { signal: listeners.signal });

const observer = new ResizeObserver(resize);
observer.observe(view);
window.addEventListener('pagehide', (event) => {
  if (event.persisted) return;
  listeners.abort();
  observer.disconnect();
  renderer.setAnimationLoop(null);
  animation.dispose();
  renderer.dispose();
}, { signal: listeners.signal });

resize();
playback.hidden = false;
