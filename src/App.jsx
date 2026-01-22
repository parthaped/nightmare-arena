import React, { useRef, useEffect, useState } from "react";


/* =========================
   CONSTANTS
========================= */ 

const WORLD_SIZE = 80;
const WALL_HEIGHT = 4;
const PLAYER_RADIUS = 0.6;
const MAX_PITCH = Math.PI / 2.2;

/* =========================
   SOUND MANAGER
========================= */

const useSoundManager = () => {
  const audioCtxRef = useRef(null);
  const activeSoundsRef = useRef([]);
  
  const init = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
  };
  
  const stopAllSounds = () => {
    if (audioCtxRef.current) {
      audioCtxRef.current.suspend();
      setTimeout(() => {
        if (audioCtxRef.current) {
          audioCtxRef.current.resume();
        }
      }, 100);
    }
    activeSoundsRef.current = [];
  };
  
  const createSound = (frequency, type, duration, gainValue) => {
    try {
      init();
      const ctx = audioCtxRef.current;
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);
      oscillator.frequency.value = frequency;
      oscillator.type = type;
      gainNode.gain.value = gainValue;
      
      // Store reference for potential stopping
      const sound = { oscillator, gainNode };
      activeSoundsRef.current.push(sound);
      
      oscillator.start();
      oscillator.stop(ctx.currentTime + duration);
      
      // Clean up after sound finishes
      oscillator.onended = () => {
        const index = activeSoundsRef.current.indexOf(sound);
        if (index > -1) {
          activeSoundsRef.current.splice(index, 1);
        }
      };
    } catch (e) {
      console.log("Sound error:", e);
    }
  };
  
  const playKillSound = () => {
    createSound(800, 'square', 0.1, 0.1);
  };
  
  const playDamageSound = () => {
    createSound(150, 'sawtooth', 0.2, 0.2);
  };
  
  const playNewRoundSound = () => {
    createSound(400, 'sine', 0.15, 0.15);
  };
  
  const playPurchaseSound = () => {
    createSound(800, 'sine', 0.2, 0.2);
    createSound(1200, 'sine', 0.3, 0.15);
  };
  
  const playAmmoPickupSound = () => {
    createSound(1200, 'sine', 0.1, 0.15);
  };
  
  const playHealthPickupSound = () => {
    createSound(600, 'sine', 0.15, 0.15);
  };
  
  const playCurrencyPickupSound = () => {
    createSound(1000, 'triangle', 0.2, 0.2);
    createSound(1500, 'triangle', 0.25, 0.15);
  };
  
  // Different gun sounds
  const playPistolSound = () => {
    createSound(600, 'sawtooth', 0.05, 0.1);
  };
  
  const playShotgunSound = () => {
    createSound(400, 'square', 0.1, 0.15);
    setTimeout(() => createSound(350, 'square', 0.08, 0.1), 50);
  };
  
  const playMachinegunSound = () => {
    createSound(800, 'square', 0.03, 0.08);
  };
  
  const playRailgunSound = () => {
    createSound(200, 'sine', 0.3, 0.1);
    setTimeout(() => createSound(300, 'sine', 0.2, 0.08), 100);
  };
  
  return {
    playKillSound,
    playDamageSound,
    playNewRoundSound,
    playPurchaseSound,
    playAmmoPickupSound,
    playHealthPickupSound,
    playCurrencyPickupSound,
    playPistolSound,
    playShotgunSound,
    playMachinegunSound,
    playRailgunSound,
    stopAllSounds
  };
};

/* =========================
   ENEMY TYPES - HUMANOID & SCARY
========================= */

const ENEMY_TYPES = {
  BASIC: {
    name: "Stalker",
    health: 80,
    speedMultiplier: 1.0,
    scale: { x: 1, y: 1, z: 1 },
    color: 0x660000,
    emissive: 0x220000,
    ammoDropChance: 0.3,
    healthDropChance: 0.1,
    currencyDropChance: 0.2,
    currencyAmount: 10,
    type: "humanoid",
    height: 2.5
  },
  FAST: {
    name: "Husk",
    health: 50,
    speedMultiplier: 1.8,
    scale: { x: 0.8, y: 2.2, z: 0.8 },
    color: 0x0066cc,
    emissive: 0x002244,
    ammoDropChance: 0.4,
    healthDropChance: 0.15,
    currencyDropChance: 0.3,
    currencyAmount: 15,
    type: "humanoid",
    height: 2.8
  },
  TANK: {
    name: "Behemoth",
    health: 150,
    speedMultiplier: 0.7,
    scale: { x: 1.6, y: 1.2, z: 1.6 },
    color: 0x336600,
    emissive: 0x112200,
    ammoDropChance: 0.5,
    healthDropChance: 0.2,
    currencyDropChance: 0.4,
    currencyAmount: 25,
    type: "humanoid",
    height: 3.0
  }
};

/* =========================
   BOSS TYPES
========================= */

const BOSS_TYPES = [
  {
    name: "The Reaper",
    health: 2000,
    maxHealth: 2000,
    speed: 1.5,
    scale: { x: 2.5, y: 4.0, z: 2.5 },
    color: 0x990000,
    emissive: 0x440000,
    power: "charge", // Charges at player periodically
    chargeCooldown: 5.0,
    chargeSpeed: 8.0,
    currencyReward: 500,
    height: 4.5
  },
  {
    name: "The Blaster",
    health: 1500,
    maxHealth: 1500,
    speed: 1.2,
    scale: { x: 2.0, y: 3.5, z: 2.0 },
    color: 0x0066ff,
    emissive: 0x002244,
    power: "shoot", // Shoots projectiles at player
    shootCooldown: 2.0,
    currencyReward: 400,
    height: 4.0
  },
  {
    name: "The Summoner",
    health: 1800,
    maxHealth: 1800,
    speed: 1.0,
    scale: { x: 2.2, y: 3.8, z: 2.2 },
    color: 0x9900ff,
    emissive: 0x440066,
    power: "summon", // Summons minions periodically
    summonCooldown: 8.0,
    currencyReward: 450,
    height: 4.2
  },
  {
    name: "The Juggernaut",
    health: 3000,
    maxHealth: 3000,
    speed: 0.8,
    scale: { x: 3.0, y: 4.5, z: 3.0 },
    color: 0x666600,
    emissive: 0x332200,
    power: "stomp", // Stomps ground causing area damage
    stompCooldown: 4.0,
    currencyReward: 600,
    height: 5.0
  },
  {
    name: "The Phantom",
    health: 1200,
    maxHealth: 1200,
    speed: 2.5,
    scale: { x: 1.8, y: 3.2, z: 1.8 },
    color: 0x00ffff,
    emissive: 0x004444,
    power: "teleport", // Teleports around player
    teleportCooldown: 3.0,
    currencyReward: 350,
    height: 3.8
  }
];

/* =========================
   HUMANOID ENEMY CREATION
========================= */

const createHumanoidEnemy = (THREE, g, enemyType, baseSpeed, waveHealthMultiplier) => {
  // Create a group to hold all enemy parts
  const enemyGroup = new THREE.Group();
  
  // Body (torso) - main part
  const bodyGeo = new THREE.CylinderGeometry(
    0.4 * enemyType.scale.x, 
    0.6 * enemyType.scale.x, 
    enemyType.height * enemyType.scale.y, 
    8
  );
  const bodyMat = new THREE.MeshStandardMaterial({ 
    color: enemyType.color,
    emissive: enemyType.emissive,
    emissiveIntensity: 0.5,
    roughness: 0.9,
    metalness: 0.1
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  enemyGroup.add(body);
  
  // Head - distorted, elongated scary head
  const headGeo = new THREE.SphereGeometry(0.35 * enemyType.scale.x, 8, 6);
  const headMat = new THREE.MeshStandardMaterial({ 
    color: enemyType.color,
    emissive: enemyType.emissive,
    emissiveIntensity: 0.8,
    roughness: 0.7,
    metalness: 0.3
  });
  const head = new THREE.Mesh(headGeo, headMat);
  head.position.y = (enemyType.height * enemyType.scale.y) / 2 + 0.4;
  head.scale.y = 1.3; // Make head elongated
  head.castShadow = true;
  enemyGroup.add(head);
  
  // Distorted, asymmetrical glowing eyes - more menacing
  const eyeGeo = new THREE.SphereGeometry(0.12, 6, 6);
  const eyeMat = new THREE.MeshBasicMaterial({ 
    color: 0xff0000,
    emissive: 0xff0000,
    emissiveIntensity: 1.5
  });
  
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.18, (enemyType.height * enemyType.scale.y) / 2 + 0.45, 0.28);
  leftEye.scale.set(1.0, 1.2, 1.0); // Slightly elongated
  enemyGroup.add(leftEye);
  
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.18, (enemyType.height * enemyType.scale.y) / 2 + 0.42, 0.28);
  rightEye.scale.set(1.1, 1.0, 1.0); // Asymmetrical for creepiness
  enemyGroup.add(rightEye);
  
  // Add a menacing mouth/teeth
  const mouthGeo = new THREE.BoxGeometry(0.2, 0.08, 0.05);
  const mouthMat = new THREE.MeshBasicMaterial({ 
    color: 0x000000,
    emissive: 0x330000,
    emissiveIntensity: 0.8
  });
  const mouth = new THREE.Mesh(mouthGeo, mouthMat);
  mouth.position.set(0, (enemyType.height * enemyType.scale.y) / 2 + 0.25, 0.3);
  enemyGroup.add(mouth);
  
  // Add sharp teeth
  for (let i = 0; i < 4; i++) {
    const toothGeo = new THREE.ConeGeometry(0.03, 0.1, 3);
    const toothMat = new THREE.MeshBasicMaterial({ 
      color: 0xffffff,
      emissive: 0x666666,
      emissiveIntensity: 0.5
    });
    const tooth = new THREE.Mesh(toothGeo, toothMat);
    tooth.position.set(-0.06 + (i * 0.04), (enemyType.height * enemyType.scale.y) / 2 + 0.22, 0.32);
    tooth.rotation.x = Math.PI;
    enemyGroup.add(tooth);
  }
  
  // Arms - long, twisted, clawed arms
  const armGeo = new THREE.CylinderGeometry(0.08, 0.12, 1.8 * enemyType.scale.y, 6);
  const armMat = new THREE.MeshStandardMaterial({ 
    color: enemyType.color,
    emissive: enemyType.emissive,
    emissiveIntensity: 0.5,
    roughness: 0.9
  });
  
  const leftArm = new THREE.Mesh(armGeo, armMat);
  leftArm.position.set(-0.6, (enemyType.height * enemyType.scale.y) / 2 - 0.4, 0);
  leftArm.rotation.z = Math.PI / 5;
  leftArm.rotation.x = -0.2; // Twisted
  leftArm.castShadow = true;
  enemyGroup.add(leftArm);
  
  const rightArm = new THREE.Mesh(armGeo, armMat);
  rightArm.position.set(0.6, (enemyType.height * enemyType.scale.y) / 2 - 0.4, 0);
  rightArm.rotation.z = -Math.PI / 5;
  rightArm.rotation.x = 0.2; // Twisted
  rightArm.castShadow = true;
  enemyGroup.add(rightArm);
  
  // Add sharp claws to hands
  const clawGeo = new THREE.ConeGeometry(0.05, 0.15, 3);
  const clawMat = new THREE.MeshStandardMaterial({ 
    color: 0x000000,
    emissive: 0x330000,
    emissiveIntensity: 0.6,
    metalness: 0.8
  });
  
  // Left hand claws
  for (let i = 0; i < 3; i++) {
    const claw = new THREE.Mesh(clawGeo, clawMat);
    claw.position.set(-0.6 - 0.1, (enemyType.height * enemyType.scale.y) / 2 - 1.3, -0.05 + (i * 0.05));
    claw.rotation.x = Math.PI / 2;
    claw.rotation.z = Math.PI / 6;
    enemyGroup.add(claw);
  }
  
  // Right hand claws
  for (let i = 0; i < 3; i++) {
    const claw = new THREE.Mesh(clawGeo, clawMat);
    claw.position.set(0.6 + 0.1, (enemyType.height * enemyType.scale.y) / 2 - 1.3, -0.05 + (i * 0.05));
    claw.rotation.x = Math.PI / 2;
    claw.rotation.z = -Math.PI / 6;
    enemyGroup.add(claw);
  }
  
  // Legs - twisted, bony, uneven legs for creepy walk
  const legGeo = new THREE.CylinderGeometry(0.12, 0.18, 1.6 * enemyType.scale.y, 6);
  const legMat = new THREE.MeshStandardMaterial({ 
    color: enemyType.color,
    emissive: enemyType.emissive,
    emissiveIntensity: 0.4,
    roughness: 0.9
  });
  
  const leftLeg = new THREE.Mesh(legGeo, legMat);
  leftLeg.position.set(-0.25, -(enemyType.height * enemyType.scale.y) / 2 + 0.8, 0.1);
  leftLeg.rotation.z = Math.PI / 10;
  leftLeg.rotation.x = 0.1; // More twisted
  leftLeg.castShadow = true;
  enemyGroup.add(leftLeg);
  
  const rightLeg = new THREE.Mesh(legGeo, legMat);
  rightLeg.position.set(0.25, -(enemyType.height * enemyType.scale.y) / 2 + 0.8, -0.1);
  rightLeg.rotation.z = -Math.PI / 10;
  rightLeg.rotation.x = -0.1; // More twisted
  rightLeg.castShadow = true;
  enemyGroup.add(rightLeg);
  
  // Add bony knee protrusions
  const kneeGeo = new THREE.SphereGeometry(0.08, 6, 6);
  const kneeMat = new THREE.MeshStandardMaterial({ 
    color: enemyType.emissive,
    emissive: enemyType.emissive,
    emissiveIntensity: 0.7
  });
  
  const leftKnee = new THREE.Mesh(kneeGeo, kneeMat);
  leftKnee.position.set(-0.25, -(enemyType.height * enemyType.scale.y) / 2 + 0.2, 0.15);
  enemyGroup.add(leftKnee);
  
  const rightKnee = new THREE.Mesh(kneeGeo, kneeMat);
  rightKnee.position.set(0.25, -(enemyType.height * enemyType.scale.y) / 2 + 0.2, -0.15);
  enemyGroup.add(rightKnee);
  
  // Add more spikes and bony protrusions for extra scariness
  const spikeGeo = new THREE.ConeGeometry(0.12, 0.4, 4);
  const spikeMat = new THREE.MeshStandardMaterial({ 
    color: enemyType.emissive,
    emissive: enemyType.emissive,
    emissiveIntensity: 1.0,
    metalness: 0.5
  });
  
  // Add spikes to back (more of them, larger)
  for (let i = 0; i < 7; i++) {
    const spike = new THREE.Mesh(spikeGeo, spikeMat);
    spike.position.set(
      0,
      -(enemyType.height * enemyType.scale.y) / 2 + 0.1 + i * 0.45,
      -0.45
    );
    spike.rotation.x = Math.PI / 2;
    spike.scale.set(1 + Math.random() * 0.3, 1, 1); // Varying sizes
    enemyGroup.add(spike);
  }
  
  // Add spikes to shoulders
  const shoulderSpike1 = new THREE.Mesh(spikeGeo, spikeMat);
  shoulderSpike1.position.set(-0.5, (enemyType.height * enemyType.scale.y) / 2 - 0.3, -0.3);
  shoulderSpike1.rotation.x = Math.PI / 3;
  shoulderSpike1.rotation.z = -Math.PI / 6;
  enemyGroup.add(shoulderSpike1);
  
  const shoulderSpike2 = new THREE.Mesh(spikeGeo, spikeMat);
  shoulderSpike2.position.set(0.5, (enemyType.height * enemyType.scale.y) / 2 - 0.3, -0.3);
  shoulderSpike2.rotation.x = Math.PI / 3;
  shoulderSpike2.rotation.z = Math.PI / 6;
  enemyGroup.add(shoulderSpike2);
  
  // Add tentacle-like appendages from the sides
  const tentacleGeo = new THREE.CylinderGeometry(0.04, 0.06, 0.8, 6);
  const tentacleMat = new THREE.MeshStandardMaterial({ 
    color: enemyType.color,
    emissive: enemyType.emissive,
    emissiveIntensity: 0.6
  });
  
  for (let i = 0; i < 3; i++) {
    const tentacle = new THREE.Mesh(tentacleGeo, tentacleMat);
    tentacle.position.set(
      -0.5 - 0.1 * i,
      (enemyType.height * enemyType.scale.y) / 2 - 0.8 - i * 0.3,
      -0.2
    );
    tentacle.rotation.z = Math.PI / 4 + i * 0.2;
    tentacle.rotation.x = Math.PI / 6;
    enemyGroup.add(tentacle);
  }
  
  for (let i = 0; i < 3; i++) {
    const tentacle = new THREE.Mesh(tentacleGeo, tentacleMat);
    tentacle.position.set(
      0.5 + 0.1 * i,
      (enemyType.height * enemyType.scale.y) / 2 - 0.8 - i * 0.3,
      -0.2
    );
    tentacle.rotation.z = -Math.PI / 4 - i * 0.2;
    tentacle.rotation.x = Math.PI / 6;
    enemyGroup.add(tentacle);
  }
  
  // Position enemy
  let x, z;
  do {
    x = (Math.random() - 0.5) * (WORLD_SIZE - 20);
    z = (Math.random() - 0.5) * (WORLD_SIZE - 20);
  } while (Math.abs(x) < 25 && Math.abs(z) < 25);
  
  enemyGroup.position.set(x, enemyType.height * enemyType.scale.y / 2, z);
  
  // Store enemy data
  enemyGroup.userData = {
    health: enemyType.health * waveHealthMultiplier,
    maxHealth: enemyType.health * waveHealthMultiplier,
    speed: baseSpeed * enemyType.speedMultiplier,
    type: enemyType.name,
    ammoDropChance: enemyType.ammoDropChance,
    healthDropChance: enemyType.healthDropChance,
    currencyDropChance: enemyType.currencyDropChance,
    currencyAmount: enemyType.currencyAmount,
    hitTimer: 0,
    walkCycle: 0,
    bodyParts: {
      leftArm,
      rightArm,
      leftLeg,
      rightLeg
    }
  };
  
  g.scene.add(enemyGroup);
  g.enemies.push(enemyGroup);
  
  return enemyGroup;
};

/* =========================
   BOSS CREATION
========================= */

const createBoss = (THREE, g, bossType, waveNumber, setUI) => {
  const bossGroup = new THREE.Group();
  
  // Scale boss based on wave
  const waveMultiplier = 1 + (waveNumber - 1) * 0.1;
  const scaledHealth = bossType.health * waveMultiplier;
  
  // Body - massive and intimidating
  const bodyGeo = new THREE.CylinderGeometry(
    0.8 * bossType.scale.x, 
    1.2 * bossType.scale.x, 
    bossType.height * bossType.scale.y, 
    12
  );
  const bodyMat = new THREE.MeshStandardMaterial({ 
    color: bossType.color,
    emissive: bossType.emissive,
    emissiveIntensity: 0.8,
    roughness: 0.7,
    metalness: 0.3
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  bossGroup.add(body);
  
  // Head - larger and more menacing
  const headGeo = new THREE.SphereGeometry(0.6 * bossType.scale.x, 12, 10);
  const headMat = new THREE.MeshStandardMaterial({ 
    color: bossType.color,
    emissive: bossType.emissive,
    emissiveIntensity: 1.0,
    roughness: 0.6,
    metalness: 0.4
  });
  const head = new THREE.Mesh(headGeo, headMat);
  head.position.y = (bossType.height * bossType.scale.y) / 2 + 0.5;
  head.castShadow = true;
  bossGroup.add(head);
  
  // Glowing eyes - more intense
  const eyeGeo = new THREE.SphereGeometry(0.15, 6, 6);
  const eyeMat = new THREE.MeshBasicMaterial({ 
    color: 0xff0000,
    emissive: 0xff0000,
    emissiveIntensity: 1.5
  });
  
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.3, (bossType.height * bossType.scale.y) / 2 + 0.6, 0.4);
  bossGroup.add(leftEye);
  
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.3, (bossType.height * bossType.scale.y) / 2 + 0.6, 0.4);
  bossGroup.add(rightEye);
  
  // Massive arms
  const armGeo = new THREE.CylinderGeometry(0.2, 0.2, 2.5 * bossType.scale.y, 8);
  const armMat = new THREE.MeshStandardMaterial({ 
    color: bossType.color,
    emissive: bossType.emissive,
    emissiveIntensity: 0.6
  });
  
  const leftArm = new THREE.Mesh(armGeo, armMat);
  leftArm.position.set(-1.0, (bossType.height * bossType.scale.y) / 2 - 0.5, 0);
  leftArm.rotation.z = Math.PI / 4;
  leftArm.castShadow = true;
  bossGroup.add(leftArm);
  
  const rightArm = new THREE.Mesh(armGeo, armMat);
  rightArm.position.set(1.0, (bossType.height * bossType.scale.y) / 2 - 0.5, 0);
  rightArm.rotation.z = -Math.PI / 4;
  rightArm.castShadow = true;
  bossGroup.add(rightArm);
  
  // Position boss away from player
  let x, z;
  do {
    x = (Math.random() - 0.5) * (WORLD_SIZE - 10);
    z = (Math.random() - 0.5) * (WORLD_SIZE - 10);
  } while (Math.abs(x) < 20 && Math.abs(z) < 20);
  
  bossGroup.position.set(x, bossType.height * bossType.scale.y / 2, z);
  
  // Store boss data
  bossGroup.userData = {
    health: scaledHealth,
    maxHealth: scaledHealth,
    speed: bossType.speed,
    type: bossType.name,
    power: bossType.power,
    powerCooldown: 0,
    chargeCooldown: bossType.chargeCooldown || 0,
    shootCooldown: bossType.shootCooldown || 0,
    summonCooldown: bossType.summonCooldown || 0,
    stompCooldown: bossType.stompCooldown || 0,
    teleportCooldown: bossType.teleportCooldown || 0,
    isCharging: false,
    chargeDirection: null,
    walkCycle: 0,
    bodyParts: {
      leftArm,
      rightArm,
      leftLeg: null,
      rightLeg: null
    },
    currencyReward: bossType.currencyReward * waveMultiplier
  };
  
  g.scene.add(bossGroup);
  g.currentBoss = bossGroup;
  
  // Update UI
  setUI(u => ({
    ...u,
    bossHealth: scaledHealth,
    bossMaxHealth: scaledHealth,
    bossName: bossType.name
  }));
  
  return bossGroup;
};

/* =========================
   UPDATE BOSS
========================= */

const updateBoss = (dt, setUI, gameRef, soundManager) => {
  const g = gameRef.current;
  const THREE = window.THREE;
  if (!THREE || !g.currentBoss || !g.player.position) return;
  
  const boss = g.currentBoss;
  if (!boss.userData) return;
  
  // Update cooldowns
  if (boss.userData.powerCooldown > 0) {
    boss.userData.powerCooldown -= dt;
  }
  if (boss.userData.chargeCooldown > 0) {
    boss.userData.chargeCooldown -= dt;
  }
  if (boss.userData.shootCooldown > 0) {
    boss.userData.shootCooldown -= dt;
  }
  if (boss.userData.summonCooldown > 0) {
    boss.userData.summonCooldown -= dt;
  }
  if (boss.userData.stompCooldown > 0) {
    boss.userData.stompCooldown -= dt;
  }
  if (boss.userData.teleportCooldown > 0) {
    boss.userData.teleportCooldown -= dt;
  }
  
  // Handle boss powers
  if (boss.userData.power === "charge" && boss.userData.chargeCooldown <= 0 && !boss.userData.isCharging) {
    // Start charge
    boss.userData.isCharging = true;
    boss.userData.chargeDirection = new THREE.Vector3()
      .subVectors(g.player.position, boss.position)
      .normalize();
    boss.userData.chargeCooldown = 5.0;
  }
  
  if (boss.userData.isCharging) {
    // Charge at player
    const chargeSpeed = 12.0;
    boss.position.add(boss.userData.chargeDirection.clone().multiplyScalar(chargeSpeed * dt));
    
    // Stop charging after 2 seconds or if too far
    if (boss.position.distanceTo(g.player.position) < 3 || boss.userData.chargeCooldown < 3.0) {
      boss.userData.isCharging = false;
    }
  } else {
    // Normal movement towards player
    const direction = new THREE.Vector3()
      .subVectors(g.player.position, boss.position)
      .normalize();
    boss.position.add(direction.multiplyScalar(boss.userData.speed * dt));
  }
  
  // Shoot power
  if (boss.userData.power === "shoot" && boss.userData.shootCooldown <= 0) {
    const direction = new THREE.Vector3()
      .subVectors(g.player.position, boss.position)
      .normalize();
    
    // Create boss projectile
    const projectile = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x0066ff, emissive: 0x0066ff })
    );
    projectile.position.copy(boss.position);
    projectile.position.y += 2;
    projectile.userData = {
      velocity: direction.clone().multiplyScalar(15),
      life: 3.0,
      damage: 20
    };
    
    g.scene.add(projectile);
    g.bossProjectiles.push(projectile);
    boss.userData.shootCooldown = 2.0;
  }
  
  // Summon power
  if (boss.userData.power === "summon" && boss.userData.summonCooldown <= 0) {
    // Spawn 3 minions
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI * 2;
      const offsetX = Math.cos(angle) * 5;
      const offsetZ = Math.sin(angle) * 5;
      const minionPos = boss.position.clone();
      minionPos.x += offsetX;
      minionPos.z += offsetZ;
      createHumanoidEnemy(THREE, g, ENEMY_TYPES.BASIC, 1.5, 1.0);
      if (g.enemies.length > 0) {
        g.enemies[g.enemies.length - 1].position.copy(minionPos);
      }
    }
    boss.userData.summonCooldown = 8.0;
  }
  
  // Stomp power
  if (boss.userData.power === "stomp" && boss.userData.stompCooldown <= 0) {
    // Area damage if player is close
    const distance = boss.position.distanceTo(g.player.position);
    if (distance < 8) {
      const damage = 40;
      if (g.player.armor > 0) {
        const armorDamage = Math.min(g.player.armor, damage);
        g.player.armor -= armorDamage;
        const remainingDamage = damage - armorDamage;
        if (remainingDamage > 0) {
          g.player.health -= remainingDamage;
        }
      } else {
        g.player.health -= damage;
      }
      
      g.damageFlashValue = 0.8;
      setUI(u => ({
        ...u,
        health: g.player.health,
        armor: g.player.armor,
        damageFlash: 0.8
      }));
      
      g.shake = 0.5;
      soundManager.playDamageSound();
    }
    boss.userData.stompCooldown = 4.0;
  }
  
  // Teleport power
  if (boss.userData.power === "teleport" && boss.userData.teleportCooldown <= 0) {
    // Teleport near player
    const angle = Math.random() * Math.PI * 2;
    const distance = 10 + Math.random() * 5;
    const newX = g.player.position.x + Math.cos(angle) * distance;
    const newZ = g.player.position.z + Math.sin(angle) * distance;
    boss.position.set(newX, boss.position.y, newZ);
    boss.userData.teleportCooldown = 3.0;
  }
  
  // Make boss face player
  boss.lookAt(g.player.position);
  boss.rotation.x = 0;
  boss.rotation.z = 0;
  
  // Animate walk cycle
  boss.userData.walkCycle += dt * boss.userData.speed * 5;
  if (boss.userData.bodyParts.leftArm) {
    const armSwing = Math.sin(boss.userData.walkCycle) * 0.3;
    boss.userData.bodyParts.leftArm.rotation.z = Math.PI / 4 + armSwing;
    boss.userData.bodyParts.rightArm.rotation.z = -Math.PI / 4 - armSwing;
  }
  
  // Check collision with player
  const distanceToPlayer = boss.position.distanceTo(g.player.position);
  if (distanceToPlayer < 2.5) {
    const damage = 35 * dt;
    
    if (g.player.armor > 0) {
      const armorDamage = Math.min(g.player.armor, damage);
      g.player.armor -= armorDamage;
      const remainingDamage = damage - armorDamage;
      if (remainingDamage > 0) {
        g.player.health -= remainingDamage;
      }
    } else {
      g.player.health -= damage;
    }
    
    g.damageFlashValue = 0.7;
    setUI(u => ({
      ...u,
      health: g.player.health,
      armor: g.player.armor,
      damageFlash: 0.7
    }));
    
    if (g.damageSoundCooldown <= 0) {
      soundManager.playDamageSound();
      g.damageSoundCooldown = 0.5;
    }
    
    g.shake = 0.4;
    
    if (g.player.health <= 0) {
      soundManager.stopAllSounds();
      setUI(u => ({ ...u, gameOver: true }));
    }
  }
  
  // Update UI with boss health
  setUI(u => ({
    ...u,
    bossHealth: boss.userData.health,
    bossMaxHealth: boss.userData.maxHealth
  }));
};

/* =========================
   UPDATE BOSS PROJECTILES
========================= */

const updateBossProjectiles = (dt, setUI, gameRef, soundManager) => {
  const g = gameRef.current;
  const THREE = window.THREE;
  if (!THREE || !g.player.position) return;
  
  for (let i = g.bossProjectiles.length - 1; i >= 0; i--) {
    const proj = g.bossProjectiles[i];
    proj.position.add(proj.userData.velocity.clone().multiplyScalar(dt));
    proj.userData.life -= dt;
    
    // Check collision with player
    if (proj.position.distanceTo(g.player.position) < 1.5) {
      const damage = proj.userData.damage;
      if (g.player.armor > 0) {
        const armorDamage = Math.min(g.player.armor, damage);
        g.player.armor -= armorDamage;
        const remainingDamage = damage - armorDamage;
        if (remainingDamage > 0) {
          g.player.health -= remainingDamage;
        }
      } else {
        g.player.health -= damage;
      }
      
      g.damageFlashValue = 0.6;
      setUI(u => ({
        ...u,
        health: g.player.health,
        armor: g.player.armor,
        damageFlash: 0.6
      }));
      
      g.shake = 0.3;
      soundManager.playDamageSound();
      
      g.scene.remove(proj);
      g.bossProjectiles.splice(i, 1);
      
      if (g.player.health <= 0) {
        soundManager.stopAllSounds();
        setUI(u => ({ ...u, gameOver: true }));
      }
      continue;
    }
    
    // Remove old projectiles
    if (proj.userData.life <= 0) {
      g.scene.remove(proj);
      g.bossProjectiles.splice(i, 1);
    }
  }
};

/* =========================
   UPDATE ENEMIES - HUMANOID ANIMATION
========================= */

const updateEnemies = (dt) => {
  const g = gameRef.current;
  const THREE = window.THREE;
  if (!THREE || !g.player.position) return;

  g.enemies.forEach(enemyGroup => {
    if (!enemyGroup.position || !enemyGroup.userData) return;
    
    // Move towards player
    const direction = new THREE.Vector3()
      .subVectors(g.player.position, enemyGroup.position)
      .normalize();
    
    enemyGroup.position.add(direction.multiplyScalar(enemyGroup.userData.speed * dt));
    
    // Animate walk cycle for humanoid enemies
    if (enemyGroup.userData && enemyGroup.userData.bodyParts) {
      // Initialize walk cycle if needed
      if (enemyGroup.userData.walkCycle === undefined) {
        enemyGroup.userData.walkCycle = Math.random() * Math.PI * 2; // Random starting phase
      }
      enemyGroup.userData.walkCycle += dt * enemyGroup.userData.speed * 15;
      
      const walkCycle = enemyGroup.userData.walkCycle;
      const enemyHeight = enemyGroup.userData.type === "Husk" ? 2.8 : 
                         enemyGroup.userData.type === "Behemoth" ? 3.0 : 2.5;
      
      // Store original leg positions if not already stored
      if (!enemyGroup.userData.originalLegPositions) {
        const leftLeg = enemyGroup.userData.bodyParts.leftLeg;
        const rightLeg = enemyGroup.userData.bodyParts.rightLeg;
        
        enemyGroup.userData.originalLegPositions = {
          leftLeg: leftLeg ? {
            y: leftLeg.position.y,
            z: leftLeg.position.z,
            rotZ: leftLeg.rotation.z,
            rotX: leftLeg.rotation.x
          } : null,
          rightLeg: rightLeg ? {
            y: rightLeg.position.y,
            z: rightLeg.position.z,
            rotZ: rightLeg.rotation.z,
            rotX: rightLeg.rotation.x
          } : null
        };
      }
      
      // Arm swing - opposite to legs for natural walking
      const armSwing = Math.sin(walkCycle) * 0.8;
      if (enemyGroup.userData.bodyParts.leftArm) {
        enemyGroup.userData.bodyParts.leftArm.rotation.z = Math.PI / 6 - armSwing;
        enemyGroup.userData.bodyParts.leftArm.rotation.x = Math.sin(walkCycle) * 0.3;
      }
      if (enemyGroup.userData.bodyParts.rightArm) {
        enemyGroup.userData.bodyParts.rightArm.rotation.z = -Math.PI / 6 + armSwing;
        enemyGroup.userData.bodyParts.rightArm.rotation.x = -Math.sin(walkCycle) * 0.3;
      }
      
      // Enhanced leg walking animation - very pronounced and unsettling
      const leftLegPhase = Math.sin(walkCycle);
      const rightLegPhase = Math.sin(walkCycle + Math.PI); // Opposite phase
      
      // Left leg animation - very exaggerated and visible movement
      const leftLeg = enemyGroup.userData.bodyParts.leftLeg;
      if (leftLeg) {
        if (!enemyGroup.userData.originalLegPositions.leftLeg) {
          // Store original if not stored
          enemyGroup.userData.originalLegPositions.leftLeg = {
            y: leftLeg.position.y,
            z: leftLeg.position.z,
            rotZ: leftLeg.rotation.z,
            rotX: leftLeg.rotation.x
          };
        }
        const orig = enemyGroup.userData.originalLegPositions.leftLeg;
        // Forward/backward swing - very pronounced (1.0 radian swing)
        leftLeg.rotation.z = orig.rotZ + leftLegPhase * 1.0;
        // Side-to-side movement - more unsettling
        leftLeg.rotation.x = orig.rotX + leftLegPhase * 0.5;
        // Lift leg up when swinging forward - very visible
        const legLift = Math.max(0, leftLegPhase) * 0.5;
        leftLeg.position.y = orig.y + legLift;
        // Forward position when leg is forward - very pronounced
        leftLeg.position.z = orig.z + leftLegPhase * 0.5;
      }
      
      // Right leg animation (opposite phase) - very exaggerated
      const rightLeg = enemyGroup.userData.bodyParts.rightLeg;
      if (rightLeg) {
        if (!enemyGroup.userData.originalLegPositions.rightLeg) {
          // Store original if not stored
          enemyGroup.userData.originalLegPositions.rightLeg = {
            y: rightLeg.position.y,
            z: rightLeg.position.z,
            rotZ: rightLeg.rotation.z,
            rotX: rightLeg.rotation.x
          };
        }
        const orig = enemyGroup.userData.originalLegPositions.rightLeg;
        // Forward/backward swing - very pronounced (1.0 radian swing)
        rightLeg.rotation.z = orig.rotZ + rightLegPhase * 1.0;
        // Side-to-side movement - more unsettling
        rightLeg.rotation.x = orig.rotX + rightLegPhase * 0.5;
        // Lift leg up when swinging forward - very visible
        const legLift = Math.max(0, rightLegPhase) * 0.5;
        rightLeg.position.y = orig.y + legLift;
        // Forward position when leg is forward - very pronounced
        rightLeg.position.z = orig.z + rightLegPhase * 0.5;
      }
      
      // Body bobbing - pronounced
      const bodyBob = Math.sin(walkCycle * 2) * 0.15;
      enemyGroup.position.y = enemyHeight / 2 + bodyBob;
    }
    
    // Make enemy face player (after animation to preserve leg animations)
    // Use manual rotation instead of lookAt to preserve leg animations
    const directionToPlayer = new THREE.Vector3()
      .subVectors(g.player.position, enemyGroup.position)
      .normalize();
    const angle = Math.atan2(directionToPlayer.x, directionToPlayer.z);
    enemyGroup.rotation.y = angle;
    enemyGroup.rotation.x = 0; // Keep upright
    // Keep the body tilt for unsettling movement
    if (enemyGroup.userData.bodyParts && enemyGroup.userData.walkCycle !== undefined) {
      enemyGroup.rotation.z = Math.sin(enemyGroup.userData.walkCycle) * 0.08;
    } else {
      enemyGroup.rotation.z = 0;
    }
    
    // Check collision with player
    const distanceToPlayer = enemyGroup.position.distanceTo(g.player.position);
    if (distanceToPlayer < 1.5) {
      // Damage calculation
      const damage = 25 * dt;
      
      // Damage armor first, then health
      if (g.player.armor > 0) {
        const armorDamage = Math.min(g.player.armor, damage);
        g.player.armor -= armorDamage;
        
        // Remaining damage goes to health
        const remainingDamage = damage - armorDamage;
        if (remainingDamage > 0) {
          g.player.health -= remainingDamage;
        }
      } else {
        g.player.health -= damage;
      }
      
      // Update UI
      setUI(u => ({ 
        ...u, 
        health: g.player.health,
        armor: g.player.armor,
        damageFlash: 0.6 
      }));
      
      // Play damage sound only once with cooldown
      if (g.damageSoundCooldown <= 0) {
        soundManager.playDamageSound();
        g.damageSoundCooldown = 1.0; // 1 second cooldown
      }
      
      // Screen shake
      g.shake = 0.3;
      
      // Make enemy glow red briefly when attacking
      if (enemyGroup.children) {
        enemyGroup.children.forEach(child => {
          if (child.material && child.material.emissive) {
            const originalEmissive = child.material.emissive.clone();
            child.material.emissive.set(0xff0000);
            setTimeout(() => {
              if (child.material) {
                child.material.emissive.copy(originalEmissive);
              }
            }, 200);
          }
        });
      }
      
      if (g.player.health <= 0) {
        soundManager.stopAllSounds();
        setUI(u => ({ ...u, gameOver: true }));
      }
    }
  });
};

/* =========================
   SPAWN ENEMIES - UPDATED FOR HUMANOID
========================= */

const spawnEnemies = (THREE, g) => {
  const difficultySpeed = { easy: 1.2, normal: 1.8, hard: 2.5 };
  const baseSpeed = difficultySpeed[g.difficulty];
  
  // Make enemies slightly stronger each wave
  const waveHealthMultiplier = 1 + (g.currentWave - 1) * 0.1;
  
  for (let i = 0; i < g.enemiesPerWave; i++) {
    let enemyType;
    
    // Determine enemy type based on difficulty and wave
    if (g.difficulty === "easy") {
      // Easy: Only basic enemies
      enemyType = ENEMY_TYPES.BASIC;
    } else if (g.difficulty === "normal") {
      // Normal: Mixed enemies from wave 3
      if (g.currentWave < 3) {
        enemyType = ENEMY_TYPES.BASIC;
      } else {
        const rand = Math.random();
        if (rand < 0.5) {
          enemyType = ENEMY_TYPES.BASIC;
        } else if (rand < 0.75) {
          enemyType = ENEMY_TYPES.FAST;
        } else {
          enemyType = ENEMY_TYPES.TANK;
        }
      }
    } else if (g.difficulty === "hard") {
      // Hard: Randomized enemies from start
      const rand = Math.random();
      if (rand < 0.4) {
        enemyType = ENEMY_TYPES.BASIC;
      } else if (rand < 0.7) {
        enemyType = ENEMY_TYPES.FAST;
      } else {
        enemyType = ENEMY_TYPES.TANK;
      }
    }
    
    createHumanoidEnemy(THREE, g, enemyType, baseSpeed, waveHealthMultiplier);
  }
  
  // Update enemies left counter
  setUI(u => ({ ...u, enemiesLeft: g.enemies.length }));
};

/* =========================
   UPDATE BULLETS - UPDATED FOR HUMANOID
========================= */

const updateBullets = (dt) => {
  const g = gameRef.current;
  const THREE = window.THREE;
  if (!THREE) return;

  for (let i = g.bullets.length - 1; i >= 0; i--) {
    const bullet = g.bullets[i];
    bullet.position.add(bullet.userData.velocity.clone().multiplyScalar(50 * dt));
    bullet.userData.life -= dt;

    // Check enemy hits
    for (let j = g.enemies.length - 1; j >= 0; j--) {
      const enemyGroup = g.enemies[j];
      if (!enemyGroup.position || !bullet.position) continue;
      
      // Check distance to enemy center
      if (bullet.position.distanceTo(enemyGroup.position) < 1) {
        if (!enemyGroup.userData) continue;
        
        enemyGroup.userData.health -= bullet.userData.damage;

        // Flash enemy white when hit
        if (enemyGroup.children) {
          enemyGroup.children.forEach(child => {
            if (child.material && child.material.emissive) {
              const originalEmissive = child.material.emissive.clone();
              child.material.emissive.set(0xffffff);
              setTimeout(() => {
                if (child.material) {
                  child.material.emissive.copy(originalEmissive);
                }
              }, 100);
            }
          });
        }

        if (enemyGroup.userData.health <= 0) {
          // Enemy killed
          g.scene.remove(enemyGroup);
          g.enemies.splice(j, 1);
          g.player.score += 100;
          
          // Add currency for kill
          const currencyEarned = enemyGroup.userData.currencyAmount || 10;
          g.player.currency += currencyEarned;
          
          // Update UI
          setUI(u => ({ 
            ...u, 
            score: g.player.score,
            currency: g.player.currency,
            enemiesLeft: g.enemies.length 
          }));
          
          soundManager.playKillSound();
          
          // Random drops based on enemy type
          if (THREE) {
            const rand = Math.random();
            const ammoChance = enemyGroup.userData.ammoDropChance || 0.3;
            const healthChance = enemyGroup.userData.healthDropChance || 0.1;
            const currencyChance = enemyGroup.userData.currencyDropChance || 0.2;
            
            // Check for currency drop
            if (rand < currencyChance) {
              createPickup(THREE, enemyGroup.position, 'currency');
            }
            // Check for ammo drop
            else if (rand < currencyChance + ammoChance) {
              createPickup(THREE, enemyGroup.position, 'ammo');
            }
            // Check for health drop
            else if (rand < currencyChance + ammoChance + healthChance) {
              createPickup(THREE, enemyGroup.position, 'health');
            }
          }
        }

        // Remove bullet
        g.scene.remove(bullet);
        g.bullets.splice(i, 1);
        break;
      }
    }

    // Remove old bullets
    if (bullet.userData.life <= 0) {
      g.scene.remove(bullet);
      g.bullets.splice(i, 1);
    }
  }
  
  // Update cooldown
  if (g.shootCooldown > 0) {
    g.shootCooldown = Math.max(0, g.shootCooldown - dt);
  }
};

/* =========================
   WAVE SYSTEM - UPDATED ENEMY NAMES IN UI
========================= */

const startWave = (THREE, g) => {
  // Calculate enemies based on wave number with exponential increase
  const baseEnemies = 6;
  const waveMultiplier = 1.5;
  g.enemiesPerWave = Math.floor(baseEnemies * Math.pow(waveMultiplier, g.currentWave - 1));
  
  // Ensure minimum and maximum limits
  g.enemiesPerWave = Math.max(6, Math.min(g.enemiesPerWave, 50));
  
  g.enemiesLeft = g.enemiesPerWave;
  g.waveActive = false;
  
  // Get enemy names for the wave message
  const enemyNames = [];
  if (g.difficulty === "easy") {
    enemyNames.push("Stalkers");
  } else if (g.difficulty === "normal") {
    if (g.currentWave < 3) {
      enemyNames.push("Stalkers");
    } else {
      enemyNames.push("Stalkers, Husks, and Behemoths");
    }
  } else if (g.difficulty === "hard") {
    enemyNames.push("Stalkers, Husks, and Behemoths");
  }
  
  setUI(u => ({ 
    ...u, 
    currentWave: g.currentWave,
    enemiesLeft: g.enemiesLeft,
    waveCountdown: 3,
    waveActive: false
  }));
  
  soundManager.playNewRoundSound();
  
  // Clear any existing enemies and pickups
  g.enemies.forEach(enemy => g.scene.remove(enemy));
  g.enemies = [];
  
  g.ammoPickups.forEach(pickup => g.scene.remove(pickup));
  g.ammoPickups = [];
  
  g.healthPickups.forEach(pickup => g.scene.remove(pickup));
  g.healthPickups = [];
  
  g.currencyPickups.forEach(pickup => g.scene.remove(pickup));
  g.currencyPickups = [];
  
  // Wave countdown with scary messages
  const countdownInterval = setInterval(() => {
    setUI(u => {
      const newCountdown = u.waveCountdown - 1;
      if (newCountdown <= 0) {
        clearInterval(countdownInterval);
        spawnEnemies(THREE, g);
        g.waveActive = true;
        return { ...u, waveCountdown: 0, waveActive: true };
      }
      return { ...u, waveCountdown: newCountdown };
    });
  }, 1000);
};

/* =========================
   GUN TYPES
========================= */

const GUN_TYPES = {
  PISTOL: {
    name: "Rusty Revolver",
    damage: 60,
    fireRate: 0.4, // seconds between shots
    ammoCost: 1,
    description: "Standard issue. Reliable but slow.",
    price: 0, // Starting weapon
    sound: 'pistol',
    color: 0xff6600,
    unlocked: true
  },
  SHOTGUN: {
    name: "Hellfire Shotgun",
    damage: 120,
    fireRate: 0.8,
    ammoCost: 2,
    description: "High damage, wide spread.",
    price: 500,
    sound: 'shotgun',
    color: 0xff3300,
    unlocked: false
  },
  MACHINEGUN: {
    name: "Viper Machinegun",
    damage: 40,
    fireRate: 0.1,
    ammoCost: 1,
    description: "Rapid fire, lower damage per shot.",
    price: 1000,
    sound: 'machinegun',
    color: 0x00ff00,
    unlocked: false
  },
  RAILGUN: {
    name: "Omega Railgun",
    damage: 200,
    fireRate: 1.2,
    ammoCost: 3,
    description: "Piercing shots, massive damage.",
    price: 2000,
    sound: 'railgun',
    color: 0x00aaff,
    unlocked: false
  }
};

/* =========================
   MAIN GAME
========================= */

const QuakeGame = () => {
  const canvasRef = useRef(null);
  const soundManager = useSoundManager();

  const gameRef = useRef({
    scene: null,
    camera: null,
    renderer: null,
    clock: null,
    walls: [],
    bullets: [],
    enemies: [],
    ammoPickups: [],
    healthPickups: [],
    currencyPickups: [],
    keys: {},
    shootCooldown: 0,
    shake: 0,
    currentWave: 1,
    enemiesPerWave: 8,
    enemiesLeft: 0,
    waveActive: false,
    borderWalls: [],
    damageSoundCooldown: 0,
    shopOpen: false,
    currentGun: GUN_TYPES.PISTOL,
    damageFlashValue: 0,
    gameMode: "endless", // "endless" or "boss"
    currentBoss: null,
    bossProjectiles: [],
    
    lights: {
        ambient: null,
        red: null,
        blue: null,
        green: null,
        yellow: null
    },

    player: {
      health: 100,
      armor: 0,
      maxArmor: 0,
      ammo: 50,
      currency: 0,
      score: 0,
      yaw: 0,
      pitch: 0,
      position: { x: 0, y: 1.2, z: 10 },
      isSprinting: false
    },
    purchasedGuns: new Set(['PISTOL'])
  });

 const [ui, setUI] = useState({
    started: false,
    difficulty: "normal",
    health: 100,
    armor: 0,
    maxArmor: 0,
    ammo: 50,
    currency: 0,
    score: 0,
    gameOver: false,
    damageFlash: 0,
    currentWave: 1,
    enemiesLeft: 0,
    waveCountdown: 0,
    shopOpen: false,
    currentGun: GUN_TYPES.PISTOL
  });

 const [brightness, setBrightness] = useState(1.0); // 0.3 – 2.0 safe range
 const [cheatCode, setCheatCode] = useState("");

  /* =========================
     INIT
  ========================= */

  useEffect(() => {
    if (!ui.started) return;

    const init = () => {
      console.log("Initializing game...");
      
      if (!window.THREE) {
        console.error("Three.js not loaded!");
        setUI(u => ({ ...u, started: false }));
        alert("Failed to load 3D engine. Please refresh the page.");
        return;
      }

      const THREE = window.THREE;
      const g = gameRef.current;
      g.difficulty = ui.difficulty;
      g.gameMode = ui.gameMode;

      // Initialize scene
      g.scene = new THREE.Scene();
      g.scene.background = new THREE.Color(0x111111);
      g.scene.fog = new THREE.Fog(0x1a1a1a, 20, 100);

      g.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 300);
      g.renderer = new THREE.WebGLRenderer({ 
        canvas: canvasRef.current, 
        antialias: true 
      });
      g.renderer.setSize(window.innerWidth, window.innerHeight);
      g.renderer.setClearColor(0x111111);

      g.clock = new THREE.Clock();
      g.player.position = new THREE.Vector3(0, 1.2, 10);
      g.camera.position.copy(g.player.position);

    // Brighter environment
    // Brighter environment (player adjustable)
    const ambientLight = new THREE.AmbientLight(0x666666, 1.1 * brightness);
    g.scene.add(ambientLight);

    const redLight   = new THREE.PointLight(0xff0000, 1.0 * brightness, 80);
    redLight.position.set(20, 10, -20);
    g.scene.add(redLight);

    const blueLight  = new THREE.PointLight(0x0000ff, 0.9 * brightness, 80);
    blueLight.position.set(-20, 10, 20);
    g.scene.add(blueLight);

    const greenLight = new THREE.PointLight(0x00ff00, 0.8 * brightness, 70);
    greenLight.position.set(-15, 8, -15);
    g.scene.add(greenLight);

    const yellowLight= new THREE.PointLight(0xffff00, 0.8 * brightness, 70);
    yellowLight.position.set(15, 8, 15);
    g.scene.add(yellowLight);

    // Store refs for live updates
    g.lights.ambient = ambientLight;
    g.lights.red = redLight;
    g.lights.blue = blueLight;
    g.lights.green = greenLight;
    g.lights.yellow = yellowLight;


      // Create arena
      createArena(THREE, g);
      createBorder(THREE, g);
      
      // Start first wave
      startWave(THREE, g);

      // Start animation loop
      animate();
      
      // Setup event listeners
      window.addEventListener("resize", onResize);
    };

    // Load Three.js synchronously
    const loadThreeJS = () => {
      return new Promise((resolve) => {
        if (window.THREE) {
          console.log("Three.js already loaded");
          resolve();
          return;
        }
        
        console.log("Loading Three.js...");
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
        script.onload = () => {
          console.log("Three.js loaded successfully");
          resolve();
        };
        script.onerror = () => {
          console.error("Failed to load Three.js");
          setUI(u => ({ ...u, started: false }));
          alert("Failed to load 3D engine. Please check your connection and refresh.");
        };
        document.head.appendChild(script);
      });
    };

    // Start loading process
    loadThreeJS().then(() => {
      setTimeout(() => {
        init();
      }, 100);
    });

    return () => {
      window.removeEventListener("resize", onResize);
    };
  }, [ui.started]);

    useEffect(() => {
        const g = gameRef.current;
        if (!g.lights.ambient) return;

        g.lights.ambient.intensity = 1.1 * brightness;
        g.lights.red.intensity     = 1.0 * brightness;
        g.lights.blue.intensity    = 0.9 * brightness;
        g.lights.green.intensity   = 0.8 * brightness;
        g.lights.yellow.intensity  = 0.8 * brightness;

    }, [brightness]);

  /* =========================
     INPUT HANDLING
  ========================= */

  useEffect(() => {
    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase();
      const g = gameRef.current;
      
      // Toggle shop with Tab
      if (key === "tab") {
        e.preventDefault();
        toggleShop();
        return;
      }
      
      // Don't process game keys when shop is open
      if (g.shopOpen) return;
      
      // Handle Shift key for sprinting
      if (e.key === "Shift") {
        g.keys.shift = true;
        return;
      }
      
      g.keys[key] = true;
      
      if (key === " ") {
        e.preventDefault();
        shoot();
      }
      
      // Quick gun switching (optional, can use shop for switching)
      if (key >= "1" && key <= "4") {
        const gunIndex = parseInt(key) - 1;
        const gunKeys = Object.keys(GUN_TYPES);
        if (gunKeys[gunIndex] && g.purchasedGuns.has(gunKeys[gunIndex])) {
          switchGun(GUN_TYPES[gunKeys[gunIndex]]);
        }
      }
    };

    const handleKeyUp = (e) => {
      const key = e.key.toLowerCase();
      const g = gameRef.current;
      
      if (g.shopOpen) return;
      
      // Handle Shift key for sprinting
      if (e.key === "Shift") {
        g.keys.shift = false;
        return;
      }
      
      g.keys[key] = false;
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  const toggleShop = () => {
    const g = gameRef.current;
    g.shopOpen = !g.shopOpen;
    setUI(u => ({ ...u, shopOpen: g.shopOpen }));
  };

  const switchGun = (gun) => {
    const g = gameRef.current;
    g.currentGun = gun;
    setUI(u => ({ ...u, currentGun: gun }));
  };

  /* =========================
     ARENA & BORDER
  ========================= */

  const createArena = (THREE, g) => {
    const wallMat = new THREE.MeshStandardMaterial({ 
      color: 0x2a2a2a,
      roughness: 0.8,
      metalness: 0.1
    });
    
    const wallGeo = new THREE.BoxGeometry(4, WALL_HEIGHT, 4);

    // Create maze-like walls
    for (let x = -WORLD_SIZE + 4; x <= WORLD_SIZE - 4; x += 8) {
      for (let z = -WORLD_SIZE + 4; z <= WORLD_SIZE - 4; z += 8) {
        if (Math.random() < 0.25 && Math.abs(x) > 15 && Math.abs(z) > 15) {
          const w = new THREE.Mesh(wallGeo, wallMat);
          w.position.set(x, WALL_HEIGHT / 2, z);
          
          // Add some variation in height
          w.scale.y = 0.5 + Math.random() * 1.5;
          w.position.y = (WALL_HEIGHT * w.scale.y) / 2;
          
          // Make walls cast shadows
          w.castShadow = true;
          w.receiveShadow = true;
          
          g.scene.add(w);
          g.walls.push(w);
        }
      }
    }

    // Brighter floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 400),
      new THREE.MeshStandardMaterial({ 
        color: 0x222222,
        roughness: 1,
        metalness: 0
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    g.scene.add(floor);

    // Add some random debris
    const debrisGeo = new THREE.BoxGeometry(1, 1, 1);
    const debrisMat = new THREE.MeshStandardMaterial({ color: 0x444444 });
    
    for (let i = 0; i < 50; i++) {
      const debris = new THREE.Mesh(debrisGeo, debrisMat);
      debris.position.set(
        (Math.random() - 0.5) * WORLD_SIZE * 1.5,
        0.5,
        (Math.random() - 0.5) * WORLD_SIZE * 1.5
      );
      debris.scale.set(
        0.5 + Math.random(),
        0.5 + Math.random(),
        0.5 + Math.random()
      );
      debris.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      );
      debris.castShadow = true;
      g.scene.add(debris);
    }
  };

  const createBorder = (THREE, g) => {
    const borderMat = new THREE.MeshStandardMaterial({ 
      color: 0x222222,
      emissive: 0x440000,
      emissiveIntensity: 0.4
    });
    
    const thickness = 4;
    const height = 10;
    
    // Create ominous border walls with glowing edges
    const createBorderWall = (width, depth, x, y, z) => {
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, depth),
        borderMat
      );
      wall.position.set(x, y, z);
      wall.castShadow = true;
      wall.receiveShadow = true;
      g.scene.add(wall);
      g.borderWalls.push(wall);
    };
    
    // North wall
    createBorderWall(WORLD_SIZE * 2 + thickness, thickness, 0, height/2, -WORLD_SIZE - thickness/2);
    
    // South wall
    createBorderWall(WORLD_SIZE * 2 + thickness, thickness, 0, height/2, WORLD_SIZE + thickness/2);
    
    // East wall
    createBorderWall(thickness, WORLD_SIZE * 2 + thickness, WORLD_SIZE + thickness/2, height/2, 0);
    
    // West wall
    createBorderWall(thickness, WORLD_SIZE * 2 + thickness, -WORLD_SIZE - thickness/2, height/2, 0);
  };

  /* =========================
     WAVE SYSTEM
  ========================= */

  const startWave = (THREE, g) => {
    // Check if this is a boss wave in boss mode (every 5 waves)
    const isBossWave = g.gameMode === "boss" && g.currentWave % 5 === 0;
    
    if (isBossWave) {
      // Boss wave - spawn boss only
      g.enemiesLeft = 1;
      g.waveActive = false;
      
      // Select random boss
      const bossIndex = Math.floor(Math.random() * BOSS_TYPES.length);
      const bossType = BOSS_TYPES[bossIndex];
      
      setUI(u => ({ 
        ...u, 
        currentWave: g.currentWave,
        enemiesLeft: 1,
        waveCountdown: 5,
        waveActive: false,
        bossName: bossType.name
      }));
      
      soundManager.playNewRoundSound();
      
      // Clear any existing enemies, boss, and pickups
      g.enemies.forEach(enemy => g.scene.remove(enemy));
      g.enemies = [];
      
      if (g.currentBoss) {
        g.scene.remove(g.currentBoss);
        g.currentBoss = null;
      }
      
      g.bossProjectiles.forEach(proj => g.scene.remove(proj));
      g.bossProjectiles = [];
      
      g.ammoPickups.forEach(pickup => g.scene.remove(pickup));
      g.ammoPickups = [];
      
      g.healthPickups.forEach(pickup => g.scene.remove(pickup));
      g.healthPickups = [];
      
      g.currencyPickups.forEach(pickup => g.scene.remove(pickup));
      g.currencyPickups = [];
      
      // Boss wave countdown
      const countdownInterval = setInterval(() => {
        setUI(u => {
          const newCountdown = u.waveCountdown - 1;
          if (newCountdown <= 0) {
            clearInterval(countdownInterval);
            createBoss(THREE, g, bossType, g.currentWave, setUI);
            g.waveActive = true;
            return { ...u, waveCountdown: 0, waveActive: true };
          }
          return { ...u, waveCountdown: newCountdown };
        });
      }, 1000);
    } else {
      // Normal wave
      const baseEnemies = 6;
      const waveMultiplier = 1.5;
      g.enemiesPerWave = Math.floor(baseEnemies * Math.pow(waveMultiplier, g.currentWave - 1));
      
      // Ensure minimum and maximum limits
      g.enemiesPerWave = Math.max(6, Math.min(g.enemiesPerWave, 50));
      
      g.enemiesLeft = g.enemiesPerWave;
      g.waveActive = false;
      
      setUI(u => ({ 
        ...u, 
        currentWave: g.currentWave,
        enemiesLeft: g.enemiesLeft,
        waveCountdown: 3,
        waveActive: false,
        bossHealth: 0,
        bossMaxHealth: 0,
        bossName: ""
      }));
      
      soundManager.playNewRoundSound();
      
      // Clear any existing enemies, boss, and pickups
      g.enemies.forEach(enemy => g.scene.remove(enemy));
      g.enemies = [];
      
      if (g.currentBoss) {
        g.scene.remove(g.currentBoss);
        g.currentBoss = null;
      }
      
      g.bossProjectiles.forEach(proj => g.scene.remove(proj));
      g.bossProjectiles = [];
      
      g.ammoPickups.forEach(pickup => g.scene.remove(pickup));
      g.ammoPickups = [];
      
      g.healthPickups.forEach(pickup => g.scene.remove(pickup));
      g.healthPickups = [];
      
      g.currencyPickups.forEach(pickup => g.scene.remove(pickup));
      g.currencyPickups = [];
      
      // Wave countdown
      const countdownInterval = setInterval(() => {
        setUI(u => {
          const newCountdown = u.waveCountdown - 1;
          if (newCountdown <= 0) {
            clearInterval(countdownInterval);
            spawnEnemies(THREE, g);
            g.waveActive = true;
            return { ...u, waveCountdown: 0, waveActive: true };
          }
          return { ...u, waveCountdown: newCountdown };
        });
      }, 1000);
    }
  };

  const spawnEnemies = (THREE, g) => {
    const difficultySpeed = { easy: 1.2, normal: 1.8, hard: 2.5 };
    const baseSpeed = difficultySpeed[g.difficulty];
    
    // Make enemies slightly stronger each wave
    const waveHealthMultiplier = 1 + (g.currentWave - 1) * 0.1;
    
    for (let i = 0; i < g.enemiesPerWave; i++) {
      let enemyType;
      
      // Determine enemy type based on difficulty and wave
      if (g.difficulty === "easy") {
        // Easy: Only basic enemies
        enemyType = ENEMY_TYPES.BASIC;
      } else if (g.difficulty === "normal") {
        // Normal: Mixed enemies from wave 3
        if (g.currentWave < 3) {
          enemyType = ENEMY_TYPES.BASIC;
        } else {
          const rand = Math.random();
          if (rand < 0.5) {
            enemyType = ENEMY_TYPES.BASIC;
          } else if (rand < 0.75) {
            enemyType = ENEMY_TYPES.FAST;
          } else {
            enemyType = ENEMY_TYPES.TANK;
          }
        }
      } else if (g.difficulty === "hard") {
        // Hard: Randomized enemies from start
        const rand = Math.random();
        if (rand < 0.4) {
          enemyType = ENEMY_TYPES.BASIC;
        } else if (rand < 0.7) {
          enemyType = ENEMY_TYPES.FAST;
        } else {
          enemyType = ENEMY_TYPES.TANK;
        }
      }
      
      createHumanoidEnemy(THREE, g, enemyType, baseSpeed, waveHealthMultiplier);
    }
    
    // Update enemies left counter
    setUI(u => ({ ...u, enemiesLeft: g.enemies.length }));
  };

  const createEnemy = (THREE, g, enemyType, baseSpeed, waveHealthMultiplier) => {
    let geometry;
    
    // Create different shapes based on enemy type
    switch (enemyType.shape) {
      case "cylinder":
        geometry = new THREE.CylinderGeometry(0.4, 0.6, 2.5, 6);
        break;
      case "cone":
        geometry = new THREE.ConeGeometry(0.4, 2.5, 6);
        break;
      case "cube":
        geometry = new THREE.BoxGeometry(1.2, 2.5, 1.2);
        break;
      default:
        geometry = new THREE.CylinderGeometry(0.4, 0.6, 2.5, 6);
    }
    
    const enemyMat = new THREE.MeshStandardMaterial({ 
      color: enemyType.color,
      emissive: enemyType.emissive,
      roughness: 0.8
    });
    
    const enemy = new THREE.Mesh(geometry, enemyMat);
    enemy.castShadow = true;
    
    // Apply scaling for different enemy types
    enemy.scale.set(
      enemyType.scale.x,
      enemyType.scale.y,
      enemyType.scale.z
    );
    
    // Position enemy
    let x, z;
    do {
      x = (Math.random() - 0.5) * (WORLD_SIZE - 20);
      z = (Math.random() - 0.5) * (WORLD_SIZE - 20);
    } while (Math.abs(x) < 25 && Math.abs(z) < 25);
    
    enemy.position.set(x, 1.5, z);
    enemy.userData = { 
      health: enemyType.health * waveHealthMultiplier,
      maxHealth: enemyType.health * waveHealthMultiplier,
      speed: baseSpeed * enemyType.speedMultiplier,
      type: enemyType.name,
      ammoDropChance: enemyType.ammoDropChance,
      healthDropChance: enemyType.healthDropChance,
      currencyDropChance: enemyType.currencyDropChance,
      currencyAmount: enemyType.currencyAmount,
      hitTimer: 0
    };
    
    g.scene.add(enemy);
    g.enemies.push(enemy);
  };

  const handleCheatCode = () => {
    const g = gameRef.current;
    const THREE = window.THREE;
    if (!THREE) return;
    
    const code = cheatCode.trim().toUpperCase();
    
    // Parse cheat codes like "LEVEL5", "WAVE5", "LEVEL 5", "WAVE 5"
    const levelMatch = code.match(/^(LEVEL|WAVE)\s*(\d+)$/);
    if (levelMatch) {
      const waveNumber = parseInt(levelMatch[2], 10);
      if (waveNumber >= 1 && waveNumber <= 100) {
        g.currentWave = waveNumber;
        g.waveActive = false;
        
        // Clear existing enemies and boss
        g.enemies.forEach(enemy => g.scene.remove(enemy));
        g.enemies = [];
        
        if (g.currentBoss) {
          g.scene.remove(g.currentBoss);
          g.currentBoss = null;
        }
        
        g.bossProjectiles.forEach(proj => g.scene.remove(proj));
        g.bossProjectiles = [];
        
        // Start the wave
        startWave(THREE, g);
        
        setUI(u => ({ 
          ...u, 
          currentWave: waveNumber,
          bossHealth: 0,
          bossMaxHealth: 0,
          bossName: ""
        }));
        
        setCheatCode("");
        soundManager.playNewRoundSound();
      }
    }
  };

  const checkWaveComplete = () => {
    const g = gameRef.current;
    const THREE = window.THREE;
    
    // Check if boss is defeated
    if (g.currentBoss && g.currentBoss.userData && g.currentBoss.userData.health <= 0) {
      // Boss defeated
      const currencyReward = g.currentBoss.userData.currencyReward || 500;
      g.player.currency += currencyReward;
      g.player.score += 1000;
      g.player.ammo += 50;
      g.player.health = Math.min(100, g.player.health + 30);
      
      soundManager.playKillSound();
      
      g.scene.remove(g.currentBoss);
      g.currentBoss = null;
      g.waveActive = false;
      
      setUI(u => ({
        ...u,
        currency: g.player.currency,
        score: g.player.score,
        ammo: g.player.ammo,
        health: g.player.health,
        bossHealth: 0,
        bossMaxHealth: 0,
        bossName: "",
        waveActive: false,
        enemiesLeft: 0
      }));
      
      // Increment wave
      g.currentWave++;
      
      // Start next wave after delay
      setTimeout(() => {
        if (g.player.health > 0 && THREE) {
          startWave(THREE, g);
        }
      }, 3000);
      return;
    }
    
    // Check if wave is active, there are no enemies left, and player is alive
    if (g.waveActive && g.enemies.length === 0 && !g.currentBoss && g.player.health > 0) {
      g.waveActive = false;
      
      // Reward player with bonus currency for completing wave
      const waveBonus = 50 + (g.currentWave * 10);
      g.player.currency += waveBonus;
      
      // Also reward ammo and health
      g.player.ammo += 25 + g.currentWave * 5;
      g.player.health = Math.min(100, g.player.health + 20);
      
      // Update UI immediately
      setUI(u => ({ 
        ...u, 
        ammo: g.player.ammo,
        health: g.player.health,
        currency: g.player.currency,
        currentWave: g.currentWave,
        waveActive: false,
        enemiesLeft: 0
      }));
      
      // Increment wave for next round
      g.currentWave++;
      
      // Start next wave after delay
      setTimeout(() => {
        if (g.player.health > 0 && THREE) {
          startWave(THREE, g);
        }
      }, 2000);
    }
  };

  /* =========================
     PICKUPS
  ========================= */

  const createPickup = (THREE, position, type) => {
    const g = gameRef.current;
    
    let geometry, material, value;
    
    if (type === 'ammo') {
      geometry = new THREE.SphereGeometry(0.3, 8, 8);
      material = new THREE.MeshStandardMaterial({ 
        color: 0x00ff00,
        emissive: 0x004400,
        emissiveIntensity: 0.5
      });
      value = 15;
    } else if (type === 'health') {
      geometry = new THREE.OctahedronGeometry(0.4, 0);
      material = new THREE.MeshStandardMaterial({ 
        color: 0xff0000,
        emissive: 0x440000,
        emissiveIntensity: 0.5
      });
      value = 25;
    } else { // currency
      geometry = new THREE.TetrahedronGeometry(0.35, 0);
      material = new THREE.MeshStandardMaterial({ 
        color: 0xffcc00,
        emissive: 0x664400,
        emissiveIntensity: 0.6,
        metalness: 0.5,
        roughness: 0.3
      });
      value = 10;
    }
    
    const pickup = new THREE.Mesh(geometry, material);
    pickup.position.copy(position);
    pickup.position.y = 0.5;
    pickup.userData = { type, value };
    
    g.scene.add(pickup);
    
    if (type === 'ammo') {
      g.ammoPickups.push(pickup);
    } else if (type === 'health') {
      g.healthPickups.push(pickup);
    } else {
      g.currencyPickups.push(pickup);
    }
    
    // Make pickup rotate and float
    pickup.userData.floatHeight = 0.5;
    pickup.userData.floatSpeed = 2;
    pickup.userData.rotationSpeed = type === 'currency' ? 3 : 2;
  };

  const updatePickups = (dt) => {
    const g = gameRef.current;
    const THREE = window.THREE;
    if (!THREE || !g.player.position) return;
    
    // Update ammo pickups
    for (let i = g.ammoPickups.length - 1; i >= 0; i--) {
      const pickup = g.ammoPickups[i];
      
      // Float animation
      if (pickup.userData.floatHeight) {
        pickup.position.y = 0.5 + Math.sin(Date.now() * 0.001 * pickup.userData.floatSpeed) * 0.2;
      }
      
      // Rotation animation
      if (pickup.userData.rotationSpeed) {
        pickup.rotation.y += dt * pickup.userData.rotationSpeed;
      }
      
      // Check for player collision
      if (pickup.position.distanceTo(g.player.position) < 1.5) {
        // Pick up ammo
        g.player.ammo += pickup.userData.value;
        setUI(u => ({ ...u, ammo: g.player.ammo }));
        
        // Play sound
        soundManager.playAmmoPickupSound();
        
        // Remove pickup
        g.scene.remove(pickup);
        g.ammoPickups.splice(i, 1);
      }
    }
    
    // Update health pickups
    for (let i = g.healthPickups.length - 1; i >= 0; i--) {
      const pickup = g.healthPickups[i];
      
      // Float animation
      if (pickup.userData.floatHeight) {
        pickup.position.y = 0.5 + Math.sin(Date.now() * 0.001 * pickup.userData.floatSpeed) * 0.2;
      }
      
      // Rotation animation
      if (pickup.userData.rotationSpeed) {
        pickup.rotation.y += dt * pickup.userData.rotationSpeed;
        pickup.rotation.x += dt * pickup.userData.rotationSpeed * 0.5;
      }
      
      // Check for player collision
      if (pickup.position.distanceTo(g.player.position) < 1.5) {
        // Pick up health
        g.player.health = Math.min(100, g.player.health + pickup.userData.value);
        setUI(u => ({ ...u, health: g.player.health }));
        
        // Play sound
        soundManager.playHealthPickupSound();
        
        // Remove pickup
        g.scene.remove(pickup);
        g.healthPickups.splice(i, 1);
      }
    }
    
    // Update currency pickups
    for (let i = g.currencyPickups.length - 1; i >= 0; i--) {
      const pickup = g.currencyPickups[i];
      
      // Float animation
      if (pickup.userData.floatHeight) {
        pickup.position.y = 0.5 + Math.sin(Date.now() * 0.001 * pickup.userData.floatSpeed) * 0.3;
      }
      
      // Rotation animation
      if (pickup.userData.rotationSpeed) {
        pickup.rotation.y += dt * pickup.userData.rotationSpeed;
        pickup.rotation.x += dt * pickup.userData.rotationSpeed * 0.7;
      }
      
      // Check for player collision
      if (pickup.position.distanceTo(g.player.position) < 1.5) {
        // Pick up currency
        g.player.currency += pickup.userData.value;
        setUI(u => ({ ...u, currency: g.player.currency }));
        
        // Play sound
        soundManager.playCurrencyPickupSound();
        
        // Remove pickup
        g.scene.remove(pickup);
        g.currencyPickups.splice(i, 1);
      }
    }
  };

  /* =========================
     ANIMATION LOOP
  ========================= */

  const animate = () => {
    requestAnimationFrame(animate);
    const g = gameRef.current;
    
    if (!g.clock || !g.renderer || !g.camera || !g.scene) return;
    
    const dt = Math.min(g.clock.getDelta(), 0.033);
    
    // Don't update game if shop is open
    if (g.shopOpen) {
      g.renderer.render(g.scene, g.camera);
      return;
    }

    if (gameRef.current.damageFlashValue > 0) {
        gameRef.current.damageFlashValue = Math.max(
            0,
            gameRef.current.damageFlashValue - dt * 4
        );

        setUI(u => ({
            ...u,
            damageFlash: gameRef.current.damageFlashValue
        }));
    }

    
    // Update damage sound cooldown
    if (g.damageSoundCooldown > 0) {
      g.damageSoundCooldown = Math.max(0, g.damageSoundCooldown - dt);
    }
    
    // Update game systems
    updateMovement(dt);
    updateCamera(dt);
    updateEnemies(dt);
    updateBullets(dt);
    updatePickups(dt);
    updateBoss(dt, setUI, gameRef, soundManager);
    updateBossProjectiles(dt, setUI, gameRef, soundManager);
    updateShake(dt);
    
    // Fade out damage flash faster (0.5 seconds total)
   if (gameRef.current.damageFlashValue > 0) {
  gameRef.current.damageFlashValue = Math.max(
    0,
    gameRef.current.damageFlashValue - dt * 4
  );

  setUI(u => ({
    ...u,
    damageFlash: gameRef.current.damageFlashValue
  }));
}

    
    // Check wave completion
    checkWaveComplete();
    
    // Update enemy counter
    if (ui.waveCountdown === 0 && g.waveActive) {
      setUI(u => ({ ...u, enemiesLeft: g.enemies.length }));
    }

    // Render
    g.renderer.render(g.scene, g.camera);
  };

  /* =========================
     MOVEMENT
  ========================= */

  const updateMovement = (dt) => {
    const g = gameRef.current;
    const THREE = window.THREE;
    if (!THREE || !g.player.position) return;
    
    // Check for sprint (Shift key)
    g.player.isSprinting = g.keys.shift || false;
    const baseSpeed = 8;
    const sprintMultiplier = 1.6;
    const speed = (g.player.isSprinting ? baseSpeed * sprintMultiplier : baseSpeed) * dt;
    
    const dir = new THREE.Vector3();
    
    // WASD movement
    if (g.keys.w) dir.z -= 1;
    if (g.keys.s) dir.z += 1;
    if (g.keys.a) dir.x -= 1;
    if (g.keys.d) dir.x += 1;
    
    if (dir.length() > 0) {
      dir.normalize();
      dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), g.player.yaw);
      
      const nextPos = g.player.position.clone().add(dir.multiplyScalar(speed));
      
      // Simple wall collision
      let canMove = true;
      for (const wall of [...g.walls, ...g.borderWalls]) {
        if (!wall.position) continue;
        const distance = nextPos.distanceTo(wall.position);
        const minDistance = PLAYER_RADIUS + 2;
        
        if (distance < minDistance) {
          canMove = false;
          break;
        }
      }
      
      if (canMove) {
        g.player.position.copy(nextPos);
      }
    }
  };

  /* =========================
     CAMERA LOOK
  ========================= */

  const updateCamera = (dt) => {
    const g = gameRef.current;
    if (!g.camera || !g.player.position) return;
    
    const lookSpeed = 1.5 * dt;
    
    // Arrow keys for looking
    if (g.keys.arrowleft) g.player.yaw += lookSpeed;
    if (g.keys.arrowright) g.player.yaw -= lookSpeed;
    if (g.keys.arrowup) g.player.pitch += lookSpeed;
    if (g.keys.arrowdown) g.player.pitch -= lookSpeed;
    
    g.player.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, g.player.pitch));
    
    // Apply rotation
    g.camera.rotation.set(g.player.pitch, g.player.yaw, 0, "YXZ");
    
    // Update camera position
    g.camera.position.copy(g.player.position);
    
    // Apply screen shake
    if (g.shake > 0) {
      g.camera.position.x += (Math.random() - 0.5) * g.shake;
      g.camera.position.y += (Math.random() - 0.5) * g.shake;
    }
  };

  const updateShake = (dt) => {
    const g = gameRef.current;
    if (g.shake > 0) {
      g.shake = Math.max(0, g.shake - dt * 2);
    }
  };

  /* =========================
     ENEMIES
  ========================= */

  const updateEnemies = (dt) => {
    const g = gameRef.current;
    const THREE = window.THREE;
    if (!THREE || !g.player.position) return;

    g.enemies.forEach(enemy => {
      if (!enemy.position || !enemy.userData) return;
      
      // Move towards player
      const direction = new THREE.Vector3()
        .subVectors(g.player.position, enemy.position)
        .normalize();
      
      enemy.position.add(direction.multiplyScalar(enemy.userData.speed * dt));
      
      // Make enemy look at player
      enemy.lookAt(g.player.position);
      
      // Check collision with player
      const distanceToPlayer = enemy.position.distanceTo(g.player.position);
      if (distanceToPlayer < 1.5) {
        // Damage calculation
        const damage = 25 * dt;
        
        // Damage armor first, then health
        if (g.player.armor > 0) {
          const armorDamage = Math.min(g.player.armor, damage);
          g.player.armor -= armorDamage;
          
          // Remaining damage goes to health
          const remainingDamage = damage - armorDamage;
          if (remainingDamage > 0) {
            g.player.health -= remainingDamage;
          }
        } else {
          g.player.health -= damage;
        }

        gameRef.current.damageFlashValue = 0.6;

        // Update UI
        setUI(u => ({ 
          ...u, 
          health: g.player.health,
          armor: g.player.armor,
          damageFlash: 0.6 
        }));
        
        // Play damage sound only once with cooldown
        if (g.damageSoundCooldown <= 0) {
          soundManager.playDamageSound();
          g.damageSoundCooldown = 1.0; // 1 second cooldown
        }
        
        // Screen shake
        g.shake = 0.3;
        
        if (g.player.health <= 0) {
          soundManager.stopAllSounds();
          setUI(u => ({ ...u, gameOver: true }));
        }
      }
    });
  };

  /* =========================
     SHOOTING
  ========================= */

  const shoot = () => {
    const g = gameRef.current;
    const THREE = window.THREE;
    
    if (!THREE || !g.camera || g.player.ammo <= 0 || g.shootCooldown > 0) return;

    // Check if player has enough ammo for this gun
    if (g.player.ammo < g.currentGun.ammoCost) return;

    g.player.ammo -= g.currentGun.ammoCost;
    g.shootCooldown = g.currentGun.fireRate;
    setUI(u => ({ ...u, ammo: g.player.ammo }));
    
    // Play appropriate gun sound
    switch(g.currentGun.sound) {
      case 'pistol':
        soundManager.playPistolSound();
        break;
      case 'shotgun':
        soundManager.playShotgunSound();
        break;
      case 'machinegun':
        soundManager.playMachinegunSound();
        break;
      case 'railgun':
        soundManager.playRailgunSound();
        break;
    }
    
    // Create bullet
    const bullet = new THREE.Mesh(
      new THREE.SphereGeometry(0.1),
      new THREE.MeshBasicMaterial({ color: g.currentGun.color })
    );
    
    bullet.position.copy(g.camera.position);
    bullet.userData = {
      velocity: new THREE.Vector3(0, 0, -1).applyEuler(g.camera.rotation),
      life: 1.5,
      damage: g.currentGun.damage
    };
    
    g.scene.add(bullet);
    g.bullets.push(bullet);
    
    // Screen shake - more for powerful guns
    g.shake = g.currentGun.damage > 100 ? 0.2 : 
              g.currentGun.damage > 150 ? 0.3 : 0.1;
  };

  const updateBullets = (dt) => {
    const g = gameRef.current;
    const THREE = window.THREE;
    if (!THREE) return;

    for (let i = g.bullets.length - 1; i >= 0; i--) {
      const bullet = g.bullets[i];
      bullet.position.add(bullet.userData.velocity.clone().multiplyScalar(50 * dt));
      bullet.userData.life -= dt;

      // Check boss hits
      if (g.currentBoss && g.currentBoss.position && g.currentBoss.userData) {
        if (bullet.position.distanceTo(g.currentBoss.position) < 2.5) {
          const bossData = g.currentBoss.userData;
          bossData.health -= bullet.userData.damage;
          
          // Flash boss white when hit
          if (g.currentBoss.children) {
            g.currentBoss.children.forEach(child => {
              if (child.material && child.material.emissive) {
                const originalEmissive = child.material.emissive.clone();
                child.material.emissive.set(0xffffff);
                setTimeout(() => {
                  if (child.material) {
                    child.material.emissive.copy(originalEmissive);
                  }
                }, 100);
              }
            });
          }
          
          // Update UI
          setUI(u => ({
            ...u,
            bossHealth: bossData.health,
            bossMaxHealth: bossData.maxHealth
          }));
          
          // Remove bullet
          g.scene.remove(bullet);
          g.bullets.splice(i, 1);
          continue;
        }
      }
      
      // Check enemy hits
      for (let j = g.enemies.length - 1; j >= 0; j--) {
        const enemy = g.enemies[j];
        if (!enemy.position || !bullet.position) continue;
        
        if (bullet.position.distanceTo(enemy.position) < 1) {
          if (!enemy.userData) continue;
          
          enemy.userData.health -= bullet.userData.damage;

          if (enemy.userData.health <= 0) {
            // Enemy killed
            g.scene.remove(enemy);
            g.enemies.splice(j, 1);
            g.player.score += 100;
            
            // Add currency for kill
            const currencyEarned = enemy.userData.currencyAmount || 10;
            g.player.currency += currencyEarned;
            
            // Update UI
            setUI(u => ({ 
              ...u, 
              score: g.player.score,
              currency: g.player.currency,
              enemiesLeft: g.enemies.length 
            }));
            
            soundManager.playKillSound();
            
            // Random drops based on enemy type
            if (THREE) {
              const rand = Math.random();
              const ammoChance = enemy.userData.ammoDropChance || 0.3;
              const healthChance = enemy.userData.healthDropChance || 0.1;
              const currencyChance = enemy.userData.currencyDropChance || 0.2;
              
              // Check for currency drop
              if (rand < currencyChance) {
                createPickup(THREE, enemy.position, 'currency');
              }
              // Check for ammo drop
              else if (rand < currencyChance + ammoChance) {
                createPickup(THREE, enemy.position, 'ammo');
              }
              // Check for health drop
              else if (rand < currencyChance + ammoChance + healthChance) {
                createPickup(THREE, enemy.position, 'health');
              }
            }
          }

          // Remove bullet
          g.scene.remove(bullet);
          g.bullets.splice(i, 1);
          break;
        }
      }

      // Remove old bullets
      if (bullet.userData.life <= 0) {
        g.scene.remove(bullet);
        g.bullets.splice(i, 1);
      }
    }
    
    // Update cooldown
    if (g.shootCooldown > 0) {
      g.shootCooldown = Math.max(0, g.shootCooldown - dt);
    }
  };

  /* =========================
     SHOP SYSTEM
  ========================= */

  const purchaseItem = (item, type) => {
    const g = gameRef.current;
    
    if (g.player.currency >= item.price) {
      g.player.currency -= item.price;
      
      switch(type) {
        case 'gun':
            g.purchasedGuns.add(
                Object.keys(GUN_TYPES).find(
                    key => GUN_TYPES[key] === item
                )
            );

          switchGun(item);
          soundManager.playPurchaseSound();
          break;
          
        case 'armor':
          g.player.maxArmor += 50;
          g.player.armor = g.player.maxArmor; // Fill armor when purchased
          soundManager.playPurchaseSound();
          break;
          
        case 'ammo':
          g.player.ammo += 50;
          soundManager.playAmmoPickupSound();
          break;
          
        case 'health':
          g.player.health = Math.min(100, g.player.health + 50);
          soundManager.playHealthPickupSound();
          break;
      }
      
      setUI(u => ({
        ...u,
        currency: g.player.currency,
        health: g.player.health,
        ammo: g.player.ammo,
        armor: g.player.armor,
        maxArmor: g.player.maxArmor,
        currentGun: g.currentGun
      }));
    }
  };

  const renderShop = () => {
    const g = gameRef.current;
    
    return (
      <div style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(0, 0, 0, 0.85)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "'Arial Black', sans-serif",
        textShadow: "0 0 10px #ff0000",
        zIndex: 1000
      }}>
        <div style={{
          padding: "20px",
          borderRadius: "8px",
          background: "rgba(20, 0, 0, 0.95)",
          border: "2px solid #ff3300",
          textAlign: "center",
          maxWidth: "800px",
          width: "90%",
          maxHeight: "85vh",
          overflow: "hidden",
          boxShadow: "0 0 40px rgba(255, 51, 0, 0.7)"
        }}>
          {/* Shop Header - Compact */}
          <div style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "15px",
            paddingBottom: "10px",
            borderBottom: "1px solid rgba(255, 51, 0, 0.3)"
          }}>
            <h2 style={{ 
              fontSize: "1.8em",
              background: "linear-gradient(45deg, #ff3300, #cc0000)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              margin: 0,
              textTransform: "uppercase",
              letterSpacing: "2px"
            }}>ARMORY</h2>
            
            <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
              <div style={{
                background: "rgba(255, 204, 0, 0.2)",
                padding: "5px 10px",
                borderRadius: "4px",
                border: "1px solid rgba(255, 204, 0, 0.4)"
              }}>
                <span style={{ color: "#ffcc00", fontSize: "0.9em" }}>
                  Currency: <strong style={{ fontSize: "1.1em" }}>{ui.currency}</strong>
                </span>
              </div>
              
              <button
                onClick={toggleShop}
                style={{
                  padding: "8px 16px",
                  background: "linear-gradient(45deg, #ff3300, #cc0000)",
                  color: "#000",
                  border: "none",
                  borderRadius: "4px",
                  fontSize: "0.9em",
                  fontWeight: "bold",
                  cursor: "pointer",
                  transition: "all 0.3s"
                }}
                onMouseOver={(e) => {
                  e.target.style.transform = "scale(1.05)";
                  e.target.style.boxShadow = "0 0 10px #ff3300";
                }}
                onMouseOut={(e) => {
                  e.target.style.transform = "scale(1)";
                  e.target.style.boxShadow = "none";
                }}
              >
                CLOSE (TAB)
              </button>
            </div>
          </div>
          {/* BRIGHTNESS SETTINGS */}
            <div style={{
            marginTop: "20px",
            padding: "12px",
            background: "rgba(0, 0, 0, 0.4)",
            border: "1px solid rgba(255, 51, 0, 0.3)",
            borderRadius: "6px",
            boxShadow: "0 0 15px rgba(255, 0, 0, 0.2)"
            }}>
            <div style={{
                color: "#ff6600",
                fontWeight: "bold",
                marginBottom: "8px",
                letterSpacing: "1px"
            }}>
                ENVIRONMENT BRIGHTNESS
            </div>

            <input
                type="range"
                min="0.3"
                max="2.0"
                step="0.05"
                value={brightness}
                onChange={(e) => setBrightness(parseFloat(e.target.value))}
                style={{
                width: "100%",
                accentColor: "#ff3300",
                cursor: "pointer"
                }}
            />

            <div style={{
                marginTop: "6px",
                fontSize: "0.8em",
                color: "#ff9999",
                textAlign: "right"
            }}>
                {Math.round(brightness * 100)}%
            </div>
            </div>

          
          {/* Current Gun Info - Compact */}
          <div style={{
            background: "rgba(255, 51, 0, 0.15)",
            borderRadius: "6px",
            padding: "10px",
            marginBottom: "15px",
            border: "1px solid rgba(255, 51, 0, 0.3)"
          }}>
            <div style={{ 
              color: g.currentGun.color || "#ff6600",
              fontSize: "1.1em",
              fontWeight: "bold",
              marginBottom: "5px"
            }}>
              Current: {g.currentGun.name}
            </div>
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: "10px",
              fontSize: "0.85em",
              color: "#ff9999"
            }}>
              <div>DMG: <span style={{color: "#ffffff"}}>{g.currentGun.damage}</span></div>
              <div>RATE: <span style={{color: "#ffffff"}}>{(1/g.currentGun.fireRate).toFixed(1)}/s</span></div>
              <div>COST: <span style={{color: "#ffffff"}}>{g.currentGun.ammoCost} ammo</span></div>
              <div>STATUS: <span style={{color: "#00ff00"}}>EQUIPPED</span></div>
            </div>
          </div>
          
          {/* Weapons Grid - Compact */}
          <div style={{
            marginBottom: "15px",
            maxHeight: "40vh",
            overflowY: "auto",
            paddingRight: "5px"
          }}>
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
              gap: "10px"
            }}>
              {Object.values(GUN_TYPES).map(gun => {
                const isPurchased = g.purchasedGuns.has(gun.name.toUpperCase().replace(' ', '_'));
                const isEquipped = g.currentGun.name === gun.name;
                const canAfford = g.player.currency >= gun.price;
                
                return (
                  <div key={gun.name} style={{
                    background: isEquipped 
                      ? `rgba(${parseInt(gun.color.toString(16).slice(1,3), 16)}, ${parseInt(gun.color.toString(16).slice(3,5), 16)}, ${parseInt(gun.color.toString(16).slice(5,7), 16)}, 0.3)` 
                      : "rgba(255, 51, 0, 0.1)",
                    borderRadius: "6px",
                    padding: "12px",
                    border: `2px solid ${isEquipped ? (gun.color || "#ff6600") : "rgba(255, 51, 0, 0.3)"}`,
                    position: "relative"
                  }}>
                    {/* Gun Name */}
                    <div style={{ 
                      color: gun.color || "#ff6600",
                      fontSize: "1em",
                      fontWeight: "bold",
                      marginBottom: "8px",
                      textAlign: "left"
                    }}>
                      {gun.name}
                    </div>
                    
                    {/* Gun Stats */}
                    <div style={{ 
                      fontSize: "0.8em", 
                      color: "#cccccc",
                      marginBottom: "10px",
                      textAlign: "left"
                    }}>
                      <div style={{ marginBottom: "3px" }}>
                        <span style={{ color: "#ffcc00" }}>DMG:</span> {gun.damage}
                      </div>
                      <div style={{ marginBottom: "3px" }}>
                        <span style={{ color: "#ffcc00" }}>SPD:</span> {(1/gun.fireRate).toFixed(1)}/s
                      </div>
                      <div>
                        <span style={{ color: "#ffcc00" }}>AMMO:</span> {gun.ammoCost}/shot
                      </div>
                    </div>
                    
                    {/* Action Button */}
                    {gun.price === 0 ? (
                      <button
                        onClick={() => switchGun(gun)}
                        style={{
                          width: "100%",
                          padding: "6px",
                          background: isEquipped 
                            ? "linear-gradient(45deg, #00cc00, #009900)" 
                            : "rgba(0, 255, 0, 0.2)",
                          color: "#000",
                          border: "1px solid rgba(0, 255, 0, 0.3)",
                          borderRadius: "4px",
                          fontSize: "0.85em",
                          cursor: "pointer",
                          fontWeight: "bold",
                          transition: "all 0.2s"
                        }}
                      >
                        {isEquipped ? "EQUIPPED" : "EQUIP"}
                      </button>
                    ) : (
                      <button
                        onClick={() => isPurchased ? switchGun(gun) : purchaseItem(gun, 'gun')}
                        disabled={!isPurchased && !canAfford}
                        style={{
                          width: "100%",
                          padding: "6px",
                          background: isPurchased 
                            ? (isEquipped 
                              ? "linear-gradient(45deg, #00cc00, #009900)" 
                              : "rgba(0, 255, 0, 0.2)")
                            : (canAfford 
                              ? "linear-gradient(45deg, #ff3300, #cc0000)" 
                              : "rgba(255, 51, 0, 0.2)"),
                          color: isPurchased || canAfford ? "#000" : "#666",
                          border: isPurchased 
                            ? "1px solid rgba(0, 255, 0, 0.3)" 
                            : "1px solid rgba(255, 51, 0, 0.3)",
                          borderRadius: "4px",
                          fontSize: "0.85em",
                          cursor: (isPurchased || canAfford) ? "pointer" : "not-allowed",
                          fontWeight: "bold",
                          transition: "all 0.2s"
                        }}
                        onMouseOver={(e) => (isPurchased || canAfford) && 
                          (e.target.style.transform = "scale(1.05)")}
                        onMouseOut={(e) => (isPurchased || canAfford) && 
                          (e.target.style.transform = "scale(1)")}
                      >
                        {isPurchased 
                          ? (isEquipped ? "EQUIPPED" : "EQUIP")
                          : (canAfford ? `BUY ${gun.price}C` : `NEED ${gun.price}C`)
                        }
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          
          {/* Consumables Grid - Compact */}
          <div style={{
            marginBottom: "15px"
          }}>
            <h3 style={{
              color: "#ff6600",
              fontSize: "1.1em",
              marginBottom: "10px",
              textAlign: "left",
              paddingLeft: "5px"
            }}>UPGRADES & CONSUMABLES</h3>
            
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
              gap: "10px"
            }}>
              {/* Armor Upgrade */}
              <div style={{
                background: "rgba(0, 100, 255, 0.1)",
                borderRadius: "6px",
                padding: "12px",
                border: "2px solid rgba(0, 100, 255, 0.3)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between"
              }}>
                <div>
                  <div style={{ color: "#00aaff", fontSize: "0.95em", fontWeight: "bold", marginBottom: "5px" }}>
                    ARMOR PACK
                  </div>
                  <div style={{ color: "#99ccff", fontSize: "0.8em", marginBottom: "8px" }}>
                    +50 Armor Capacity
                  </div>
                  <div style={{ color: "#00ccff", fontSize: "0.8em" }}>
                    Current: {ui.armor}/{ui.maxArmor}
                  </div>
                </div>
                <button
                  onClick={() => purchaseItem({price: 500}, 'armor')}
                  disabled={g.player.currency < 500}
                  style={{
                    marginTop: "8px",
                    width: "100%",
                    padding: "6px",
                    background: g.player.currency >= 500 
                      ? "linear-gradient(45deg, #00aaff, #0088cc)" 
                      : "rgba(0, 100, 255, 0.2)",
                    color: g.player.currency >= 500 ? "#000" : "#666",
                    border: "1px solid rgba(0, 100, 255, 0.3)",
                    borderRadius: "4px",
                    fontSize: "0.85em",
                    cursor: g.player.currency >= 500 ? "pointer" : "not-allowed",
                    fontWeight: "bold",
                    transition: "all 0.2s"
                  }}
                  onMouseOver={(e) => g.player.currency >= 500 && 
                    (e.target.style.transform = "scale(1.05)")}
                  onMouseOut={(e) => g.player.currency >= 500 && 
                    (e.target.style.transform = "scale(1)")}
                >
                  {g.player.currency >= 500 ? "BUY - 500C" : "NEED 500C"}
                </button>
              </div>
              
              {/* Ammo Pack */}
              <div style={{
                background: "rgba(0, 255, 0, 0.1)",
                borderRadius: "6px",
                padding: "12px",
                border: "2px solid rgba(0, 255, 0, 0.3)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between"
              }}>
                <div>
                  <div style={{ color: "#00ff00", fontSize: "0.95em", fontWeight: "bold", marginBottom: "5px" }}>
                    AMMO PACK
                  </div>
                  <div style={{ color: "#99ff99", fontSize: "0.8em", marginBottom: "8px" }}>
                    +50 Ammo
                  </div>
                  <div style={{ color: "#00ff00", fontSize: "0.8em" }}>
                    Current: {ui.ammo}
                  </div>
                </div>
                <button
                  onClick={() => purchaseItem({price: 100}, 'ammo')}
                  disabled={g.player.currency < 100}
                  style={{
                    marginTop: "8px",
                    width: "100%",
                    padding: "6px",
                    background: g.player.currency >= 100 
                      ? "linear-gradient(45deg, #00ff00, #00cc00)" 
                      : "rgba(0, 255, 0, 0.2)",
                    color: g.player.currency >= 100 ? "#000" : "#666",
                    border: "1px solid rgba(0, 255, 0, 0.3)",
                    borderRadius: "4px",
                    fontSize: "0.85em",
                    cursor: g.player.currency >= 100 ? "pointer" : "not-allowed",
                    fontWeight: "bold",
                    transition: "all 0.2s"
                  }}
                  onMouseOver={(e) => g.player.currency >= 100 && 
                    (e.target.style.transform = "scale(1.05)")}
                  onMouseOut={(e) => g.player.currency >= 100 && 
                    (e.target.style.transform = "scale(1)")}
                >
                  {g.player.currency >= 100 ? "BUY - 100C" : "NEED 100C"}
                </button>
              </div>
              
              {/* Health Pack */}
              <div style={{
                background: "rgba(255, 0, 0, 0.1)",
                borderRadius: "6px",
                padding: "12px",
                border: "2px solid rgba(255, 0, 0, 0.3)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between"
              }}>
                <div>
                  <div style={{ color: "#ff0000", fontSize: "0.95em", fontWeight: "bold", marginBottom: "5px" }}>
                    HEALTH PACK
                  </div>
                  <div style={{ color: "#ff9999", fontSize: "0.8em", marginBottom: "8px" }}>
                    +50 Health
                  </div>
                  <div style={{ color: "#ff0000", fontSize: "0.8em" }}>
                    Current: {Math.floor(ui.health)}%
                  </div>
                </div>
                <button
                  onClick={() => purchaseItem({price: 150}, 'health')}
                  disabled={g.player.currency < 150 || ui.health >= 100}
                  style={{
                    marginTop: "8px",
                    width: "100%",
                    padding: "6px",
                    background: g.player.currency >= 150 && ui.health < 100
                      ? "linear-gradient(45deg, #ff0000, #cc0000)" 
                      : "rgba(255, 0, 0, 0.2)",
                    color: g.player.currency >= 150 && ui.health < 100 ? "#000" : "#666",
                    border: "1px solid rgba(255, 0, 0, 0.3)",
                    borderRadius: "4px",
                    fontSize: "0.85em",
                    cursor: g.player.currency >= 150 && ui.health < 100 ? "pointer" : "not-allowed",
                    fontWeight: "bold",
                    transition: "all 0.2s"
                  }}
                  onMouseOver={(e) => g.player.currency >= 150 && ui.health < 100 && 
                    (e.target.style.transform = "scale(1.05)")}
                  onMouseOut={(e) => g.player.currency >= 150 && ui.health < 100 && 
                    (e.target.style.transform = "scale(1)")}
                >
                  {g.player.currency >= 150 && ui.health < 100 ? "BUY - 150C" : "NEED 150C"}
                </button>
              </div>
            </div>
          </div>
          
          {/* Developer Cheat Codes */}
          <div style={{
            marginTop: "20px",
            padding: "12px",
            background: "rgba(100, 0, 100, 0.3)",
            border: "1px solid rgba(255, 0, 255, 0.4)",
            borderRadius: "6px",
            boxShadow: "0 0 15px rgba(255, 0, 255, 0.2)"
          }}>
            <div style={{
              color: "#ff00ff",
              fontWeight: "bold",
              marginBottom: "8px",
              letterSpacing: "1px",
              fontSize: "0.9em"
            }}>
              DEVELOPER CHEAT CODES
            </div>
            <div style={{
              display: "flex",
              gap: "8px",
              alignItems: "center"
            }}>
              <input
                type="text"
                value={cheatCode}
                onChange={(e) => setCheatCode(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    handleCheatCode();
                  }
                }}
                placeholder="LEVEL5 or WAVE5"
                style={{
                  flex: 1,
                  padding: "8px 12px",
                  background: "rgba(0, 0, 0, 0.6)",
                  border: "2px solid rgba(255, 0, 255, 0.4)",
                  borderRadius: "4px",
                  color: "#ff00ff",
                  fontSize: "0.9em",
                  fontFamily: "'Arial Black', sans-serif",
                  outline: "none"
                }}
              />
              <button
                onClick={handleCheatCode}
                style={{
                  padding: "8px 16px",
                  background: "linear-gradient(45deg, #ff00ff, #cc00cc)",
                  color: "#000",
                  border: "none",
                  borderRadius: "4px",
                  fontSize: "0.9em",
                  fontWeight: "bold",
                  cursor: "pointer",
                  transition: "all 0.3s"
                }}
                onMouseOver={(e) => {
                  e.target.style.transform = "scale(1.05)";
                  e.target.style.boxShadow = "0 0 10px #ff00ff";
                }}
                onMouseOut={(e) => {
                  e.target.style.transform = "scale(1)";
                  e.target.style.boxShadow = "none";
                }}
              >
                ACTIVATE
              </button>
            </div>
            <div style={{
              marginTop: "6px",
              fontSize: "0.75em",
              color: "#ff99ff",
              opacity: 0.8
            }}>
              Enter "LEVEL5" or "WAVE5" to jump to wave 5 (1-100)
            </div>
          </div>
        </div>
      </div>
    );
  };

  /* =========================
     WINDOW RESIZE
  ========================= */

  const onResize = () => {
    const g = gameRef.current;
    if (g.camera && g.renderer) {
      g.camera.aspect = window.innerWidth / window.innerHeight;
      g.camera.updateProjectionMatrix();
      g.renderer.setSize(window.innerWidth, window.innerHeight);
    }
  };

  /* =========================
     GAME OVER SCREEN
  ========================= */

  if (ui.gameOver) {
    return (
      <div style={{
        height: "100vh",
        background: "radial-gradient(#0a0a0a, #000000)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#ff3300",
        fontFamily: "'Arial Black', sans-serif",
        textShadow: "0 0 10px #ff0000"
      }}>
        <div style={{
          padding: "40px",
          borderRadius: "10px",
          background: "rgba(20, 0, 0, 0.8)",
          border: "2px solid #ff3300",
          textAlign: "center",
          backdropFilter: "blur(5px)",
          maxWidth: "500px",
          width: "90%",
          boxShadow: "0 0 30px rgba(255, 51, 0, 0.5)"
        }}>
          <h1 style={{ 
            color: "#ff3300",
            marginBottom: "30px",
            fontSize: "3em",
            textTransform: "uppercase",
            letterSpacing: "3px"
          }}>YOU DIED</h1>
          
          <div style={{
            fontSize: "1.2em",
            margin: "30px 0",
            padding: "25px",
            background: "rgba(255, 51, 0, 0.1)",
            borderRadius: "8px",
            border: "1px solid rgba(255, 51, 0, 0.3)"
          }}>
            <div style={{ margin: "15px 0", fontSize: "1.3em" }}>
              FINAL SCORE: <span style={{color: "#ff6600"}}>{ui.score}</span>
            </div>
            <div style={{ margin: "15px 0", fontSize: "1.3em" }}>
              CURRENCY EARNED: <span style={{color: "#ffcc00"}}>{ui.currency}</span>
            </div>
            <div style={{ margin: "15px 0", fontSize: "1.3em" }}>
              WAVE REACHED: <span style={{color: "#ff6600"}}>{ui.currentWave}</span>
            </div>
            <div style={{ margin: "15px 0", fontSize: "1.3em" }}>
              NIGHTMARES KILLED: <span style={{color: "#ff6600"}}>{Math.floor(ui.score / 100)}</span>
            </div>
          </div>
          
          <button
            onClick={() => window.location.reload()}
            style={{
              marginTop: "30px",
              padding: "15px 50px",
              background: "linear-gradient(45deg, #ff3300, #cc0000)",
              color: "#000",
              border: "none",
              borderRadius: "5px",
              fontSize: "1.2em",
              fontWeight: "bold",
              cursor: "pointer",
              transition: "all 0.3s",
              textTransform: "uppercase",
              letterSpacing: "2px"
            }}
            onMouseOver={(e) => {
              e.target.style.transform = "scale(1.05)";
              e.target.style.boxShadow = "0 0 20px #ff3300";
            }}
            onMouseOut={(e) => {
              e.target.style.transform = "scale(1)";
              e.target.style.boxShadow = "none";
            }}
          >
            CONTINUE
          </button>
        </div>
      </div>
    );
  }

  /* =========================
     START SCREEN
  ========================= */

  if (!ui.started) {
    return (
      <div style={{
        position: "fixed",
        inset: 0,
        background: "radial-gradient(#0a0a0a, #000000)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#ff3300",
        fontFamily: "'Arial Black', sans-serif",
        textShadow: "0 0 10px #ff0000",
        overflow: "hidden",
        padding: "clamp(10px, 1vh, 15px)"
      }}>
        <div style={{
          width: "min(95vw, 1400px)",
          maxWidth: "1400px",
          maxHeight: "95vh",
          padding: "clamp(15px, 2.5vh, 25px)",
          borderRadius: "15px",
          background: "rgba(20, 0, 0, 0.85)",
          border: "3px solid #ff3300",
          backdropFilter: "blur(10px)",
          boxShadow: "0 0 50px rgba(255, 51, 0, 0.6), inset 0 0 30px rgba(255, 51, 0, 0.1)",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          gap: "clamp(10px, 1.5vh, 20px)",
          overflow: "hidden"
        }}>
          {/* Header Section */}
          <div style={{
            textAlign: "center",
            marginBottom: "clamp(5px, 1vh, 10px)",
            flexShrink: 0
          }}>
            <h1 style={{
              fontSize: "clamp(1.8rem, 5vw, 3em)",
              background: "linear-gradient(45deg, #ff3300, #cc0000)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              margin: "0 0 5px 0",
              textTransform: "uppercase",
              letterSpacing: "clamp(3px, 0.8vw, 6px)",
              textShadow: "0 0 20px rgba(255, 51, 0, 0.5)",
              lineHeight: 1.1
            }}>
              NIGHTMARE ARENA
            </h1>
            <p style={{
              color: "#cc3300",
              fontSize: "clamp(0.85rem, 2vw, 1.1em)",
              letterSpacing: "1px",
              margin: 0,
              textShadow: "0 0 10px rgba(255, 51, 0, 0.5)"
            }}>
              SURVIVE THE HORDE
            </p>
          </div>

          {/* Main Content Grid - Side by Side Layout */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "clamp(15px, 2vw, 25px)",
            marginBottom: "clamp(5px, 1vh, 10px)",
            flex: "1 1 auto",
            minHeight: 0
          }}>
            {/* Game Mode Selection */}
            <div style={{
              padding: "clamp(12px, 2vh, 18px)",
              background: "rgba(255, 51, 0, 0.1)",
              borderRadius: "8px",
              border: "2px solid rgba(255, 51, 0, 0.4)",
              boxShadow: "0 0 20px rgba(255, 51, 0, 0.2)",
              display: "flex",
              flexDirection: "column"
            }}>
              <h3 style={{
                marginBottom: "clamp(10px, 1.5vh, 15px)",
                color: "#ff6600",
                fontSize: "clamp(0.95rem, 2.2vw, 1.1em)",
                textAlign: "center",
                textTransform: "uppercase",
                letterSpacing: "1.5px",
                textShadow: "0 0 10px rgba(255, 102, 0, 0.5)"
              }}>
                SELECT GAME MODE
              </h3>
              <div style={{
                display: "flex",
                flexDirection: "column",
                gap: "clamp(8px, 1.2vh, 12px)",
                flex: "1 1 auto"
              }}>
                {["endless", "boss"].map(mode => (
                  <button
                    key={mode}
                    onClick={() => setUI(u => ({ ...u, gameMode: mode }))}
                    style={{
                      padding: "clamp(10px, 1.8vh, 14px) clamp(15px, 3vw, 25px)",
                      background: ui.gameMode === mode
                        ? "linear-gradient(45deg, #ff3300, #cc0000)"
                        : "rgba(255, 51, 0, 0.2)",
                      color: ui.gameMode === mode ? "#000" : "#ff3300",
                      border: `2px solid ${ui.gameMode === mode ? "#ff6600" : "rgba(255, 51, 0, 0.4)"}`,
                      borderRadius: "6px",
                      fontSize: "clamp(0.85rem, 2vw, 1em)",
                      cursor: "pointer",
                      transition: "all 0.3s",
                      textTransform: "uppercase",
                      fontWeight: "bold",
                      letterSpacing: "1px",
                      boxShadow: ui.gameMode === mode 
                        ? "0 0 20px rgba(255, 51, 0, 0.6)" 
                        : "0 0 10px rgba(255, 51, 0, 0.2)",
                      flex: "1 1 auto"
                    }}
                    onMouseOver={(e) => {
                      if (ui.gameMode !== mode) {
                        e.target.style.background = "rgba(255, 51, 0, 0.35)";
                        e.target.style.boxShadow = "0 0 15px rgba(255, 51, 0, 0.4)";
                      }
                    }}
                    onMouseOut={(e) => {
                      if (ui.gameMode !== mode) {
                        e.target.style.background = "rgba(255, 51, 0, 0.2)";
                        e.target.style.boxShadow = "0 0 10px rgba(255, 51, 0, 0.2)";
                      }
                    }}
                  >
                    {mode === "endless" ? "ENDLESS" : "BOSS MODE"}
                  </button>
                ))}
              </div>
            </div>

            {/* Difficulty Selection */}
            <div style={{
              padding: "clamp(12px, 2vh, 18px)",
              background: "rgba(255, 51, 0, 0.1)",
              borderRadius: "8px",
              border: "2px solid rgba(255, 51, 0, 0.4)",
              boxShadow: "0 0 20px rgba(255, 51, 0, 0.2)",
              display: "flex",
              flexDirection: "column"
            }}>
              <h3 style={{
                marginBottom: "clamp(10px, 1.5vh, 15px)",
                color: "#ff6600",
                fontSize: "clamp(0.95rem, 2.2vw, 1.1em)",
                textAlign: "center",
                textTransform: "uppercase",
                letterSpacing: "1.5px",
                textShadow: "0 0 10px rgba(255, 102, 0, 0.5)"
              }}>
                SELECT DIFFICULTY
              </h3>
              <div style={{
                display: "flex",
                flexDirection: "column",
                gap: "clamp(8px, 1.2vh, 12px)",
                flex: "1 1 auto"
              }}>
                {["easy", "normal", "hard"].map(d => (
                  <button
                    key={d}
                    onClick={() => setUI(u => ({ ...u, difficulty: d }))}
                    style={{
                      padding: "clamp(10px, 1.8vh, 14px) clamp(15px, 3vw, 25px)",
                      background: ui.difficulty === d
                        ? "linear-gradient(45deg, #ff3300, #cc0000)"
                        : "rgba(255, 51, 0, 0.2)",
                      color: ui.difficulty === d ? "#000" : "#ff3300",
                      border: `2px solid ${ui.difficulty === d ? "#ff6600" : "rgba(255, 51, 0, 0.4)"}`,
                      borderRadius: "6px",
                      fontSize: "clamp(0.85rem, 2vw, 1em)",
                      cursor: "pointer",
                      transition: "all 0.3s",
                      textTransform: "uppercase",
                      fontWeight: "bold",
                      letterSpacing: "1px",
                      boxShadow: ui.difficulty === d 
                        ? "0 0 20px rgba(255, 51, 0, 0.6)" 
                        : "0 0 10px rgba(255, 51, 0, 0.2)",
                      flex: "1 1 auto"
                    }}
                    onMouseOver={(e) => {
                      if (ui.difficulty !== d) {
                        e.target.style.background = "rgba(255, 51, 0, 0.35)";
                        e.target.style.boxShadow = "0 0 15px rgba(255, 51, 0, 0.4)";
                      }
                    }}
                    onMouseOut={(e) => {
                      if (ui.difficulty !== d) {
                        e.target.style.background = "rgba(255, 51, 0, 0.2)";
                        e.target.style.boxShadow = "0 0 10px rgba(255, 51, 0, 0.2)";
                      }
                    }}
                  >
                    {d.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Start Button */}
          <div style={{
            display: "flex",
            justifyContent: "center",
            marginTop: "clamp(5px, 1vh, 10px)",
            flexShrink: 0
          }}>
            <button
              onClick={() => setUI(u => ({ ...u, started: true }))}
              style={{
                padding: "clamp(12px, 2vh, 18px) clamp(50px, 7vw, 80px)",
                background: "linear-gradient(45deg, #ff3300, #cc0000)",
                color: "#000",
                border: "3px solid #ff6600",
                borderRadius: "8px",
                fontSize: "clamp(0.95rem, 2.5vw, 1.2em)",
                fontWeight: "bold",
                cursor: "pointer",
                transition: "all 0.3s",
                textTransform: "uppercase",
                letterSpacing: "2px",
                boxShadow: "0 0 30px rgba(255, 51, 0, 0.6)"
              }}
              onMouseOver={(e) => {
                e.target.style.transform = "scale(1.05)";
                e.target.style.boxShadow = "0 0 40px rgba(255, 51, 0, 0.8)";
              }}
              onMouseOut={(e) => {
                e.target.style.transform = "scale(1)";
                e.target.style.boxShadow = "0 0 30px rgba(255, 51, 0, 0.6)";
              }}
            >
              START SURVIVAL
            </button>
          </div>

          {/* Controls Legend */}
          <div style={{
            marginTop: "clamp(5px, 1vh, 10px)",
            padding: "clamp(8px, 1.5vh, 12px)",
            background: "rgba(255, 51, 0, 0.05)",
            borderRadius: "8px",
            border: "1px solid rgba(255, 51, 0, 0.2)",
            flexShrink: 0
          }}>
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
              gap: "clamp(6px, 1vh, 10px)",
              fontSize: "clamp(0.65rem, 1.5vw, 0.8rem)",
              letterSpacing: "0.5px",
              lineHeight: 1.3,
              color: "#ff3300",
              textAlign: "center"
            }}>
              <div><strong style={{ color: "#ff6600" }}>WASD</strong> MOVE</div>
              <div><strong style={{ color: "#ff6600" }}>SHIFT</strong> SPRINT</div>
              <div><strong style={{ color: "#ff6600" }}>ARROWS</strong> LOOK</div>
              <div><strong style={{ color: "#ff6600" }}>SPACE</strong> SHOOT</div>
              <div><strong style={{ color: "#ff6600" }}>TAB</strong> SHOP</div>
              <div><strong style={{ color: "#ff6600" }}>1-4</strong> SWITCH GUNS</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* =========================
     GAME HUD
  ========================= */

  return (
    <div style={{ width: "100vw", height: "100vh", position: "relative", overflow: "hidden" }}>
      <canvas 
        ref={canvasRef} 
        style={{ display: "block" }}
      />
      
      {/* Shop overlay */}
      {ui.shopOpen && renderShop()}
      
      {/* Damage flash overlay */}
      <div style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        background: ui.damageFlash
          ? `radial-gradient(ellipse at center, transparent 60%, rgba(255, 0, 0, ${ui.damageFlash * 0.3}) 100%)`
          : "transparent",
        transition: "background 0.1s"
      }} />
      
      {/* Boss Health Bar */}
      {ui.bossHealth > 0 && ui.bossMaxHealth > 0 && (
        <div style={{
          position: "absolute",
          top: "100px",
          left: "50%",
          transform: "translateX(-50%)",
          width: "700px",
          maxWidth: "90%",
          background: "rgba(0, 0, 0, 0.95)",
          backdropFilter: "blur(15px)",
          border: "4px solid #ff3300",
          borderRadius: "12px",
          padding: "20px 25px",
          fontFamily: "'Arial Black', sans-serif",
          zIndex: 150,
          boxShadow: "0 0 50px rgba(255, 51, 0, 0.8), inset 0 0 20px rgba(255, 51, 0, 0.2)",
          textShadow: "0 0 8px #000"
        }}>
          <div style={{
            fontSize: "1.2em",
            color: "#ff3300",
            marginBottom: "8px",
            textAlign: "center",
            fontWeight: "bold",
            letterSpacing: "2px",
            textTransform: "uppercase",
            textShadow: "0 0 10px rgba(255, 51, 0, 0.6), 0 0 5px #000"
          }}>
            {ui.bossName}
          </div>
          <div style={{
            width: "100%",
            height: "28px",
            background: "rgba(255, 0, 0, 0.3)",
            borderRadius: "14px",
            overflow: "hidden",
            border: "3px solid rgba(255, 51, 0, 0.6)",
            position: "relative"
          }}>
            <div style={{
              width: `${(ui.bossHealth / ui.bossMaxHealth) * 100}%`,
              height: "100%",
              background: ui.bossHealth / ui.bossMaxHealth > 0.5 ?
                "linear-gradient(90deg, #ff3300, #ff6600)" :
                ui.bossHealth / ui.bossMaxHealth > 0.25 ?
                "linear-gradient(90deg, #ff6600, #ff0000)" :
                "linear-gradient(90deg, #ff0000, #cc0000)",
              borderRadius: "14px",
              transition: "width 0.2s, background 0.2s",
              boxShadow: "0 0 25px rgba(255, 51, 0, 0.9)"
            }} />
            <div style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              fontSize: "1.1em",
              fontWeight: "bold",
              color: "#ffffff",
              textShadow: "0 0 8px #000, 0 0 4px rgba(255, 51, 0, 0.8)"
            }}>
              {Math.max(0, Math.floor(ui.bossHealth))} / {Math.floor(ui.bossMaxHealth)}
            </div>
          </div>
        </div>
      )}
      
      {/* Modern HUD - Top Bar */}
      <div style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        background: "linear-gradient(to bottom, rgba(0,0,0,0.9), rgba(0,0,0,0.6))",
        backdropFilter: "blur(10px)",
        borderBottom: "2px solid #ff3300",
        padding: ui.bossHealth > 0 ? "6px 15px" : "10px 20px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        fontFamily: "'Arial Black', sans-serif",
        color: "#ff3300",
        zIndex: 100,
        boxShadow: "0 0 30px rgba(255, 51, 0, 0.3)",
        textShadow: "0 0 5px #000"
      }}>
        
        {/* Left side - Health & Armor */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", minWidth: "200px" }}>
          <div style={{ display: "flex", alignItems: "center", marginBottom: "5px" }}>
            <div style={{ fontSize: "0.9em", color: "#ff6666", marginRight: "10px" }}>HEALTH</div>
            <div style={{
              width: "100px",
              height: "10px",
              background: "rgba(255, 0, 0, 0.2)",
              borderRadius: "5px",
              overflow: "hidden",
              border: "1px solid rgba(255, 51, 0, 0.3)"
            }}>
              <div style={{
                width: `${ui.health}%`,
                height: "100%",
                background: ui.health > 50 ? 
                  "linear-gradient(90deg, #ff3300, #ff6600)" :
                  ui.health > 25 ?
                  "linear-gradient(90deg, #ff6600, #ff0000)" :
                  "linear-gradient(90deg, #ff0000, #cc0000)",
                borderRadius: "5px",
                transition: "width 0.3s, background 0.3s"
              }} />
            </div>
            <div style={{ 
              fontSize: "1em", 
              fontWeight: "bold", 
              marginLeft: "10px",
              color: ui.health > 50 ? "#ff6600" : ui.health > 25 ? "#ff3300" : "#ff0000",
              minWidth: "40px"
            }}>
              {Math.max(0, Math.floor(ui.health))}%
            </div>
          </div>
          
          {ui.maxArmor > 0 && (
            <div style={{ display: "flex", alignItems: "center", marginTop: "5px" }}>
              <div style={{ fontSize: "0.9em", color: "#00aaff", marginRight: "10px" }}>ARMOR</div>
              <div style={{
                width: "100px",
                height: "10px",
                background: "rgba(0, 100, 255, 0.2)",
                borderRadius: "5px",
                overflow: "hidden",
                border: "1px solid rgba(0, 100, 255, 0.3)"
              }}>
                <div style={{
                  width: `${(ui.armor / ui.maxArmor) * 100}%`,
                  height: "100%",
                  background: "linear-gradient(90deg, #00aaff, #0088cc)",
                  borderRadius: "5px",
                  transition: "width 0.3s"
                }} />
              </div>
              <div style={{ 
                fontSize: "1em", 
                fontWeight: "bold", 
                marginLeft: "10px",
                color: "#00aaff",
                minWidth: "40px"
              }}>
                {Math.floor(ui.armor)}/{ui.maxArmor}
              </div>
            </div>
          )}
        </div>
        
        {/* Center - Wave Info & Current Gun */}
        <div style={{ 
          display: "flex", 
          flexDirection: "column", 
          alignItems: "center",
          background: "rgba(255, 51, 0, 0.15)",
          padding: "8px 25px",
          borderRadius: "5px",
          border: "1px solid rgba(255, 51, 0, 0.3)",
          minWidth: "200px"
        }}>
          <div style={{ fontSize: "0.9em", color: "#ff6666" }}>WAVE</div>
          {/* Wave Number */}
        <div
        style={{
            fontSize: "2em",
            fontWeight: "bold",
            color: "#ff3300",
            textShadow: "0 0 10px #ff0000"
        }}
        >
        {ui.currentWave}
        </div>

        {/* Nightmares Left */}
        {ui.waveCountdown === 0 && (
        <div
            style={{
            marginTop: "4px",
            fontSize: "0.95em",
            letterSpacing: "1px",
            color: ui.enemiesLeft <= 3 ? "#ff0000" : "#ff3300",
            textShadow: "0 0 8px #ff0000"
            }}
        >
            {ui.enemiesLeft === 1 ? "NIGHTMARE LEFT" : "NIGHTMARES LEFT"}:{" "}
            <span style={{ color: "#ffffff" }}>{ui.enemiesLeft}</span>
        </div>
        )}

          {ui.waveCountdown > 0 ? (
            <div style={{ fontSize: "1em", color: "#ffaa00", fontWeight: "bold" }}>
              {ui.waveCountdown === 3 ? "NIGHTMARES APPROACHING..." : 
               ui.waveCountdown === 2 ? "GET READY..." :
               ui.waveCountdown === 1 ? "HERE THEY COME!" : ""}
            </div>
          ) : (
            <div style={{ fontSize: "0.9em", color: ui.currentGun.color || "#ffcc00" }}>
              {ui.currentGun.name}
            </div>
          )}
        </div>
        
        {/* Right side - Ammo, Score & Currency */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", minWidth: "200px" }}>
          <div style={{ display: "flex", alignItems: "center", marginBottom: "10px" }}>
            <div style={{ fontSize: "0.9em", color: "#ff6666", marginRight: "10px" }}>AMMO</div>
            <div style={{
              width: "100px",
              height: "10px",
              background: "rgba(255, 153, 0, 0.2)",
              borderRadius: "5px",
              overflow: "hidden",
              border: "1px solid rgba(255, 153, 0, 0.3)"
            }}>
              <div style={{
                width: `${(ui.ammo / 100) * 100}%`,
                height: "100%",
                background: "linear-gradient(90deg, #ff9900, #ffcc00)",
                borderRadius: "5px",
                transition: "width 0.3s"
              }} />
            </div>
            <div style={{ 
              fontSize: "1.2em", 
              fontWeight: "bold", 
              marginLeft: "10px",
              color: "#ff9900",
              minWidth: "30px"
            }}>
              {ui.ammo}
            </div>
          </div>
          
          <div style={{ marginBottom: "10px" }}>
            <div style={{ fontSize: "0.9em", color: "#ff6666", textAlign: "right" }}>SCORE</div>
            <div style={{
              fontSize: "1.8em",
              fontWeight: "bold",
              background: "linear-gradient(45deg, #ff3300, #ff9900)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              textShadow: "0 0 5px rgba(255, 51, 0, 0.5)"
            }}>
              {ui.score}
            </div>
          </div>
          
          <div>
            <div style={{ fontSize: "0.9em", color: "#ffcc00", textAlign: "right" }}>CURRENCY</div>
            <div style={{
              fontSize: "1.5em",
              fontWeight: "bold",
              color: "#ffcc00",
              textShadow: "0 0 5px rgba(255, 204, 0, 0.5)"
            }}>
              {ui.currency} C
            </div>
          </div>
        </div>
      </div>
      
      {/* Crosshair */}
      <div style={{
        position: "absolute",
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        width: "24px",
        height: "24px",
        pointerEvents: "none"
      }}>
        <div style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: "6px",
          height: "6px",
          background: ui.currentGun.color || "#ff3300",
          borderRadius: "50%",
          boxShadow: `0 0 15px ${ui.currentGun.color || "#ff0000"}`,
          border: "1px solid #ff6600"
        }} />
        <div style={{
          position: "absolute",
          top: "50%",
          left: "0",
          width: "8px",
          height: "2px",
          background: ui.currentGun.color || "#ff3300",
          transform: "translateY(-50%)",
          boxShadow: `0 0 5px ${ui.currentGun.color || "#ff0000"}`
        }} />
        <div style={{
          position: "absolute",
          top: "50%",
          right: "0",
          width: "8px",
          height: "2px",
          background: ui.currentGun.color || "#ff3300",
          transform: "translateY(-50%)",
          boxShadow: `0 0 5px ${ui.currentGun.color || "#ff0000"}`
        }} />
        <div style={{
          position: "absolute",
          left: "50%",
          top: "0",
          width: "2px",
          height: "8px",
          background: ui.currentGun.color || "#ff3300",
          transform: "translateX(-50%)",
          boxShadow: `0 0 5px ${ui.currentGun.color || "#ff0000"}`
        }} />
        <div style={{
          position: "absolute",
          left: "50%",
          bottom: "0",
          width: "2px",
          height: "8px",
          background: ui.currentGun.color || "#ff3300",
          transform: "translateX(-50%)",
          boxShadow: `0 0 5px ${ui.currentGun.color || "#ff0000"}`
        }} />
      </div>
      
      {/* Controls reminder */}
      <div style={{
        position: "absolute",
        bottom: "15px",
        left: "50%",
        transform: "translateX(-50%)",
        background: "rgba(0,0,0,0.7)",
        padding: "8px 20px",
        borderRadius: "5px",
        fontSize: "0.8em",
        color: "#ff6666",
        fontFamily: "'Arial Black', sans-serif",
        border: "1px solid rgba(255, 51, 0, 0.3)",
        textShadow: "0 0 3px #000",
        letterSpacing: "1px"
      }}>
        WASD: MOVE • SHIFT: SPRINT • ARROWS: LOOK • SPACE: SHOOT • TAB: SHOP • 1-4: SWITCH GUNS
      </div>
    </div>
  );
};

export default function App() {
  return <QuakeGame />;
}