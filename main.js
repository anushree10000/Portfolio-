import * as THREE from "three";

/* =====================================================
   HERO 3D SCAN SCENE
   A point-cloud that assembles from scatter into a
   wireframe polyhedron — referencing the RoomPlan / ARKit
   scanning work in the resume — then rotates gently and
   responds to mouse parallax.
===================================================== */

const canvas = document.getElementById("scan-canvas");
const heroSection = document.getElementById("hero");
const coordsEl = document.getElementById("heroCoords");

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let scene, camera, renderer, group;
let points, wireframe, scanPlane;
let targetPositions, startPositions, currentPositions, pulsePhase;
let particleCount;
let clock;
let mouse = { x: 0, y: 0 };
let targetRotation = { x: 0, y: 0 };

function init() {
  scene = new THREE.Scene();

  camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );
  camera.position.set(0, 0, 9);

  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  group = new THREE.Group();
  scene.add(group);

  buildScanObject();
  buildAmbientParticles();

  clock = new THREE.Clock();

  window.addEventListener("resize", onResize);
  window.addEventListener("pointermove", onPointerMove);

  animate();
}

function buildScanObject() {
  // Base geometry we sample vertices from — an icosahedron reads as
  // a crystalline structure rather than a generic sphere.
  const geo = new THREE.IcosahedronGeometry(2.6, 2);
  const posAttr = geo.attributes.position;
  particleCount = posAttr.count;

  targetPositions = new Float32Array(particleCount * 3);
  startPositions = new Float32Array(particleCount * 3);
  currentPositions = new Float32Array(particleCount * 3);
  pulsePhase = new Float32Array(particleCount);

  for (let i = 0; i < particleCount; i++) {
    const ix = i * 3;
    targetPositions[ix] = posAttr.getX(i);
    targetPositions[ix + 1] = posAttr.getY(i);
    targetPositions[ix + 2] = posAttr.getZ(i);

    // scattered starting point — the shape materializes from this
    const r = 6 + Math.random() * 4;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    startPositions[ix] = r * Math.sin(phi) * Math.cos(theta);
    startPositions[ix + 1] = r * Math.sin(phi) * Math.sin(theta);
    startPositions[ix + 2] = r * Math.cos(phi);

    currentPositions[ix] = startPositions[ix];
    currentPositions[ix + 1] = startPositions[ix + 1];
    currentPositions[ix + 2] = startPositions[ix + 2];
    pulsePhase[i] = Math.random() * Math.PI * 2;
  }

  const pointsGeo = new THREE.BufferGeometry();
  pointsGeo.setAttribute("position", new THREE.BufferAttribute(currentPositions, 3));

  const pointsMat = new THREE.PointsMaterial({
    color: 0x6fe3ff,
    size: 0.05,
    transparent: true,
    opacity: 0.95,
    sizeAttenuation: true,
  });

  points = new THREE.Points(pointsGeo, pointsMat);
  group.add(points);

  // Wireframe edges fade in once the points resolve into shape.
  const wireGeo = new THREE.EdgesGeometry(geo);
  const wireMat = new THREE.LineBasicMaterial({
    color: 0xa78bfa,
    transparent: true,
    opacity: 0,
  });
  wireframe = new THREE.LineSegments(wireGeo, wireMat);
  group.add(wireframe);

  // A soft gradient-toned glow plane that drifts slowly through the
  // object once formed.
  const planeGeo = new THREE.PlaneGeometry(6, 6);
  const planeMat = new THREE.MeshBasicMaterial({
    color: 0xff6ec7,
    transparent: true,
    opacity: 0.05,
    side: THREE.DoubleSide,
  });
  scanPlane = new THREE.Mesh(planeGeo, planeMat);
  scanPlane.rotation.x = Math.PI / 2;
  scanPlane.position.y = 0;
  group.add(scanPlane);
}

function buildAmbientParticles() {
  const count = 260;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 24;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 14;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 14 - 4;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0x3d4a58,
    size: 0.03,
    transparent: true,
    opacity: 0.5,
  });
  const ambient = new THREE.Points(geo, mat);
  scene.add(ambient);
  ambient.userData.isAmbient = true;
  scene.userData.ambient = ambient;
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

const orb1 = document.querySelector(".hero-orb-1");
const orb2 = document.querySelector(".hero-orb-2");
const orb3 = document.querySelector(".hero-orb-3");

function onPointerMove(e) {
  mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
  targetRotation.y = mouse.x * 0.35;
  targetRotation.x = mouse.y * 0.2;

  if (orb1) orb1.style.transform = `translate(${mouse.x * 24}px, ${mouse.y * 18}px)`;
  if (orb2) orb2.style.transform = `translate(${mouse.x * -20}px, ${mouse.y * -16}px)`;
  if (orb3) orb3.style.transform = `translate(${mouse.x * 16}px, ${mouse.y * 24}px)`;

  if (coordsEl) {
    const x = Math.abs(mouse.x * 1000).toFixed(0).padStart(4, "0");
    const y = Math.abs(mouse.y * 1000).toFixed(0).padStart(4, "0");
    coordsEl.textContent = `X:${x} Y:${y} Z:0${Math.floor(clock ? clock.getElapsedTime() : 0) % 10}00`;
  }
}

const ASSEMBLE_DURATION = 1.1; // seconds — quick, punchy reveal

function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();
  const posAttr = points.geometry.attributes.position;

  const assembleT = prefersReducedMotion ? 1 : Math.min(t / ASSEMBLE_DURATION, 1);
  const eased = 1 - Math.pow(1 - assembleT, 4); // sharp ease-out — snaps into place

  for (let i = 0; i < particleCount; i++) {
    const ix = i * 3;
    const pulse = assembleT >= 1 && !prefersReducedMotion ? 1 + Math.sin(t * 1.4 + pulsePhase[i]) * 0.02 : 1;
    posAttr.array[ix] = (startPositions[ix] + (targetPositions[ix] - startPositions[ix]) * eased) * pulse;
    posAttr.array[ix + 1] = (startPositions[ix + 1] + (targetPositions[ix + 1] - startPositions[ix + 1]) * eased) * pulse;
    posAttr.array[ix + 2] = (startPositions[ix + 2] + (targetPositions[ix + 2] - startPositions[ix + 2]) * eased) * pulse;
  }
  posAttr.needsUpdate = true;

  // wireframe fades in fast as the shape locks into place
  const wireOpacity = Math.max(0, (assembleT - 0.5) / 0.5) * (0.3 + Math.sin(t * 0.8) * 0.08);
  wireframe.material.opacity = wireOpacity;

  if (assembleT >= 1) {
    const sweepT = (t - ASSEMBLE_DURATION) * 0.4;
    scanPlane.position.y = ((sweepT % 6) - 3);
    scanPlane.material.opacity = 0.04 + Math.sin(t * 1.6) * 0.02;
  }

  // gentle continuous rotation, plus mouse parallax
  group.rotation.y += (targetRotation.y + t * 0.05 - group.rotation.y) * 0.02;
  group.rotation.x += (targetRotation.x - group.rotation.x) * 0.04;

  if (scene.userData.ambient) {
    scene.userData.ambient.rotation.y = t * 0.01;
  }

  renderer.render(scene, camera);
}

if (canvas) {
  init();
}

/* =====================================================
   SCROLL REVEALS
===================================================== */
const revealTargets = document.querySelectorAll(
  ".about-grid, .tl-item, .project-card, .next-card, .skill-group, .code-preview, .edu-block, .cert-block, .contact-row"
);

revealTargets.forEach((el, i) => {
  el.style.opacity = "0";
  el.style.transform = "translateY(16px) scale(0.98)";
  el.style.transition = `opacity 0.5s var(--ease-pop) ${(i % 4) * 0.06}s, transform 0.5s var(--ease-pop) ${(i % 4) * 0.06}s`;
});

const io = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = "1";
        entry.target.style.transform = "translateY(0) scale(1)";
        io.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);

revealTargets.forEach((el) => io.observe(el));

/* =====================================================
   NAV — hide-on-scroll shadow + mobile burger (simple)
===================================================== */
const nav = document.getElementById("nav");
let lastScroll = 0;
window.addEventListener("scroll", () => {
  const current = window.scrollY;
  nav.style.boxShadow = current > 20 ? "0 1px 0 rgba(111,227,255,0.08)" : "none";
  lastScroll = current;
});

const burger = document.getElementById("navBurger");
if (burger) {
  burger.addEventListener("click", () => {
    const links = document.querySelector(".nav-links");
    const cta = document.querySelector(".nav-cta");
    const isOpen = links.style.display === "flex";
    links.style.display = isOpen ? "none" : "flex";
    cta.style.display = isOpen ? "none" : "inline-block";
    if (!isOpen) {
      links.style.cssText += "position:fixed; top:70px; left:0; right:0; flex-direction:column; background:#0A0D12; padding:24px; gap:20px; border-bottom:1px solid rgba(111,227,255,0.12);";
      cta.style.cssText += "position:fixed; top:200px; left:20px;";
    }
  });
}

/* =====================================================
   CUSTOM SCAN CURSOR
===================================================== */
const cursorDot = document.getElementById("cursorDot");
const cursorRing = document.getElementById("cursorRing");

if (cursorDot && cursorRing && window.matchMedia("(hover: hover)").matches) {
  let dot = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  let ring = { x: dot.x, y: dot.y };
  let target = { x: dot.x, y: dot.y };

  window.addEventListener("pointermove", (e) => {
    target.x = e.clientX;
    target.y = e.clientY;
  });

  const hoverables = document.querySelectorAll(
    "a, button, .project-card, .next-card, .tl-item"
  );
  hoverables.forEach((el) => {
    el.addEventListener("pointerenter", () => cursorRing.classList.add("is-hover"));
    el.addEventListener("pointerleave", () => cursorRing.classList.remove("is-hover"));
  });

  function tickCursor() {
    dot.x += (target.x - dot.x) * 0.9;
    dot.y += (target.y - dot.y) * 0.9;
    ring.x += (target.x - ring.x) * 0.16;
    ring.y += (target.y - ring.y) * 0.16;

    cursorDot.style.transform = `translate(${dot.x}px, ${dot.y}px) translate(-50%,-50%)`;
    cursorRing.style.transform = `translate(${ring.x}px, ${ring.y}px) translate(-50%,-50%)`;

    requestAnimationFrame(tickCursor);
  }
  tickCursor();
}

/* =====================================================
   TILT CARDS
===================================================== */
const tiltCards = document.querySelectorAll(".tilt-card");
tiltCards.forEach((card) => {
  let bounds;

  card.addEventListener("pointerenter", () => {
    bounds = card.getBoundingClientRect();
  });

  card.addEventListener("pointermove", (e) => {
    if (!bounds) bounds = card.getBoundingClientRect();
    const px = (e.clientX - bounds.left) / bounds.width - 0.5;
    const py = (e.clientY - bounds.top) / bounds.height - 0.5;
    const rotateX = (-py * 8).toFixed(2);
    const rotateY = (px * 10).toFixed(2);
    card.style.transform = `perspective(700px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
  });

  card.addEventListener("pointerleave", () => {
    card.style.transform = "perspective(700px) rotateX(0deg) rotateY(0deg) translateY(0)";
  });
});

/* =====================================================
   MAGNETIC BUTTONS
===================================================== */
const magnetic = document.querySelectorAll(".magnetic");
magnetic.forEach((btn) => {
  let bounds;
  btn.addEventListener("pointerenter", () => { bounds = btn.getBoundingClientRect(); });
  btn.addEventListener("pointermove", (e) => {
    if (!bounds) bounds = btn.getBoundingClientRect();
    const x = (e.clientX - bounds.left - bounds.width / 2) * 0.3;
    const y = (e.clientY - bounds.top - bounds.height / 2) * 0.3;
    btn.style.transform = `translate(${x}px, ${y}px)`;
  });
  btn.addEventListener("pointerleave", () => {
    btn.style.transform = "translate(0, 0)";
  });
});

/* =====================================================
   COUNT-UP STATS
===================================================== */
const statNums = document.querySelectorAll(".stat-num[data-count]");
const statIO = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = parseFloat(el.dataset.count);
      const suffix = el.dataset.suffix || "";
      const duration = 1200;
      const start = performance.now();

      function tick(now) {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
      statIO.unobserve(el);
    });
  },
  { threshold: 0.5 }
);
statNums.forEach((el) => statIO.observe(el));
