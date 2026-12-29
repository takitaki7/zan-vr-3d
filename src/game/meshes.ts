import * as THREE from 'three';
import { WeaponConfig } from '../types';

export interface ArticulatedEnemyRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  swordPivot: THREE.Group;
  telegraphMesh: THREE.Mesh;
  deathblowRing: THREE.Mesh;
  armorMaterials: THREE.MeshStandardMaterial[];
  eyeMaterial: THREE.MeshBasicMaterial;
}

export function createToriiGate(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.45,
    metalness: 0.15,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x16161d,
    roughness: 0.65,
    metalness: 0.2,
  });

  // Stone bases
  const baseGeo = new THREE.CylinderGeometry(0.42, 0.5, 0.7, 10);
  const baseL = new THREE.Mesh(baseGeo, darkMat);
  baseL.position.set(-4.2, 0.35, 0);
  const baseR = baseL.clone();
  baseR.position.x = 4.2;
  g.add(baseL, baseR);

  // Pillars
  const pillarGeo = new THREE.CylinderGeometry(0.28, 0.34, 7.6, 12);
  const pL = new THREE.Mesh(pillarGeo, redMat);
  pL.position.set(-4.2, 4.1, 0);
  const pR = pL.clone();
  pR.position.x = 4.2;
  g.add(pL, pR);

  // Lower crossbeam (Nuki)
  const nuki = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.45, 0.38), redMat);
  nuki.position.set(0, 6.2, 0);
  g.add(nuki);

  // Center tablet (Gakuzuka)
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.35, 0.24), darkMat);
  plaque.position.set(0, 6.95, 0);
  g.add(plaque);

  // Upper beam (Shimaki)
  const shimaki = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.52, 0.68), redMat);
  shimaki.position.set(0, 7.75, 0);
  g.add(shimaki);

  // Top dark cap (Kasagi)
  const kasagi = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.42, 0.92), darkMat);
  kasagi.position.set(0, 8.18, 0);
  g.add(kasagi);

  return g;
}

export function createStoneLantern(): THREE.Group {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({
    color: 0x3f444f,
    roughness: 0.92,
    metalness: 0.05,
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.35, 0.95), stone);
  base.position.y = 0.18;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 1.5, 8), stone);
  stem.position.y = 1.05;
  const fireBox = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), glowMat);
  fireBox.position.y = 2.02;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.55, 4), stone);
  roof.position.y = 2.55;
  roof.rotation.y = Math.PI / 4;

  g.add(base, stem, fireBox, roof);
  return g;
}

export function createKatanaMesh(weapon: WeaponConfig): THREE.Group {
  const g = new THREE.Group();

  const bladeMat = new THREE.MeshStandardMaterial({
    color: weapon.bladeColor,
    emissive: weapon.bladeColor,
    emissiveIntensity: 0.28,
    metalness: 0.95,
    roughness: 0.12,
  });
  const edgeMat = new THREE.MeshBasicMaterial({ color: weapon.edgeColor });
  const handleMat = new THREE.MeshStandardMaterial({ color: 0x11131b, roughness: 0.85 });
  const wrapMat = new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.65 });
  const tsubaMat = new THREE.MeshStandardMaterial({
    color: weapon.tsubaColor,
    metalness: 0.85,
    roughness: 0.22,
  });

  // Handle (Tsuka)
  const tsuka = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.42, 8), handleMat);
  tsuka.position.y = -0.22;
  g.add(tsuka);

  for (let i = 0; i < 6; i++) {
    const knot = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 6, 12), wrapMat);
    knot.position.y = -0.38 + i * 0.064;
    knot.rotation.x = Math.PI / 2;
    g.add(knot);
  }

  // Hand guard (Tsuba)
  const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.024, 16), tsubaMat);
  tsuba.position.y = 0.0;
  g.add(tsuba);

  // Curved steel blade (built from stacked slight offsets)
  const segs = 7;
  for (let i = 0; i < segs; i++) {
    const t = i / segs;
    const h = 0.2;
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.016, h + 0.02, 0.052 * (1 - t * 0.22)), bladeMat);
    seg.position.set(0, 0.11 + i * h, -t * t * 0.09);
    seg.rotation.x = -t * 0.12;
    g.add(seg);

    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.02, h + 0.02, 0.012), edgeMat);
    edge.position.set(0, 0.11 + i * h, -t * t * 0.09 + 0.024 * (1 - t * 0.22));
    edge.rotation.x = -t * 0.12;
    g.add(edge);
  }

  // Tip (Kissaki)
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.16, 4), bladeMat);
  tip.position.set(0, 1.56, -0.1);
  tip.rotation.x = -0.16;
  g.add(tip);

  return g;
}

export function buildEnemyRig(
  type: 'ashigaru' | 'ninja' | 'armor' | 'boss',
  accentHex: number
): ArticulatedEnemyRig {
  const root = new THREE.Group();
  const isBoss = type === 'boss';
  const scale = isBoss ? 1.85 : type === 'armor' ? 1.18 : 1.0;

  const armorBase =
    type === 'ninja'
      ? 0x1e1b4b
      : type === 'armor'
      ? 0x451a03
      : isBoss
      ? 0x1f0a12
      : 0x18181f;

  const armorMat = new THREE.MeshStandardMaterial({
    color: armorBase,
    roughness: 0.42,
    metalness: 0.62,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: isBoss ? 0xd97706 : type === 'armor' ? 0xf59e0b : accentHex,
    roughness: 0.28,
    metalness: 0.85,
  });
  const clothMat = new THREE.MeshStandardMaterial({
    color: 0x101116,
    roughness: 0.85,
    metalness: 0.1,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: isBoss ? 0xff2a55 : accentHex });

  const body = new THREE.Group();
  body.position.y = 1.15;
  root.add(body);

  // Torso armor (Do)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.92, 0.48), armorMat);
  torso.position.y = 0.28;
  body.add(torso);

  // Chest crest
  const crest = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.52), trimMat);
  crest.position.set(0, 0.38, 0.02);
  body.add(crest);

  // Shoulder plates (Sode)
  const sodeGeo = new THREE.BoxGeometry(0.32, 0.46, 0.54);
  const sodeL = new THREE.Mesh(sodeGeo, armorMat);
  sodeL.position.set(-0.56, 0.56, 0);
  sodeL.rotation.z = 0.28;
  const sodeR = sodeL.clone();
  sodeR.position.x = 0.56;
  sodeR.rotation.z = -0.28;
  body.add(sodeL, sodeR);

  // Skirt armor (Kusazuri)
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 0.58, 8), clothMat);
  skirt.position.y = -0.28;
  body.add(skirt);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 0.98, 0);
  body.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), clothMat);
  head.add(skull);

  // Glowing eyes
  const eyeGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.09, 0.02, 0.22);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.09;
  head.add(eyeL, eyeR);

  // Helmet / Kasa hat
  if (isBoss || type === 'armor') {
    const kabuto = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
      armorMat
    );
    kabuto.position.y = 0.04;
    head.add(kabuto);

    // Horns (Kuwa-gata)
    const hornGeo = new THREE.ConeGeometry(0.075, isBoss ? 0.65 : 0.42, 6);
    const hornL = new THREE.Mesh(hornGeo, trimMat);
    hornL.position.set(-0.22, 0.34, 0.16);
    hornL.rotation.z = 0.52;
    const hornR = hornL.clone();
    hornR.position.x = 0.22;
    hornR.rotation.z = -0.52;
    head.add(hornL, hornR);
  } else {
    const kasa = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.34, 12), armorMat);
    kasa.position.y = 0.22;
    head.add(kasa);
  }

  // Arms
  const armGeo = new THREE.BoxGeometry(0.2, 0.72, 0.22);
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.54, 0.55, 0);
  const laMesh = new THREE.Mesh(armGeo, armorMat);
  laMesh.position.y = -0.3;
  leftArm.add(laMesh);
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.54, 0.55, 0);
  const raMesh = new THREE.Mesh(armGeo, armorMat);
  raMesh.position.y = -0.3;
  rightArm.add(raMesh);

  // Enemy Katana attached to right arm
  const swordPivot = new THREE.Group();
  swordPivot.position.set(0, -0.58, 0.18);
  const eSwordMat = new THREE.MeshStandardMaterial({
    color: isBoss ? 0xfb7185 : 0xd1d5db,
    emissive: isBoss ? 0xe11d48 : 0x111111,
    emissiveIntensity: isBoss ? 0.6 : 0.1,
    metalness: 0.92,
    roughness: 0.18,
  });
  const eBlade = new THREE.Mesh(new THREE.BoxGeometry(0.045, isBoss ? 2.1 : 1.55, 0.11), eSwordMat);
  eBlade.position.y = isBoss ? 1.0 : 0.75;
  swordPivot.add(eBlade);
  rightArm.add(swordPivot);
  body.add(rightArm);

  // Legs
  const legGeo = new THREE.BoxGeometry(0.24, 0.88, 0.26);
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.22, 0.86, 0);
  const llMesh = new THREE.Mesh(legGeo, clothMat);
  llMesh.position.y = -0.44;
  leftLeg.add(llMesh);
  root.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.22, 0.86, 0);
  const rlMesh = new THREE.Mesh(legGeo, clothMat);
  rlMesh.position.y = -0.44;
  rightLeg.add(rlMesh);
  root.add(rightLeg);

  // Telegraph flash ring (parry warning!)
  const telegraphGeo = new THREE.RingGeometry(0.45, 0.62, 24);
  const telegraphMat = new THREE.MeshBasicMaterial({
    color: 0xff2a55,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
  });
  const telegraphMesh = new THREE.Mesh(telegraphGeo, telegraphMat);
  telegraphMesh.position.set(0, 1.55, 0.68);
  root.add(telegraphMesh);

  // Deathblow red execution reticle (when posture broken!)
  const dbGeo = new THREE.RingGeometry(0.24, 0.38, 24);
  const dbMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
  });
  const deathblowRing = new THREE.Mesh(dbGeo, dbMat);
  deathblowRing.position.set(0, 1.48, 0.72);
  root.add(deathblowRing);

  root.scale.setScalar(scale);

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    swordPivot,
    telegraphMesh,
    deathblowRing,
    armorMaterials: [armorMat, trimMat],
    eyeMaterial: eyeMat,
  };
}
