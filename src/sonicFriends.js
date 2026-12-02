import * as THREE from 'three';

function makeFriendCharacter({
  id,
  nameAr,
  icon,
  greetingAr,
  bodyColor,
  bellyColor,
  shoeColor,
  eyeColor,
  accentColor,
  style, // 'tails' | 'knuckles' | 'amy' | 'shadow'
}) {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const mainMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.38 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: bellyColor, roughness: 0.45 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x12141a, roughness: 0.2 });
  const shoeMat = new THREE.MeshPhysicalMaterial({ color: shoeColor, roughness: 0.24, clearcoat: 0.6 });
  const irisMat = new THREE.MeshStandardMaterial({ color: eyeColor, roughness: 0.2 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.32 });

  // Torso (Amy wears a cute flared red dress!)
  if (style === 'amy') {
    const dress = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.95, 18), accentMat);
    dress.position.set(0, 0.96, 0);
    dress.castShadow = true;
    bodyGroup.add(dress);
  } else {
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), mainMat);
    torso.scale.set(0.92, 1.05, 0.86);
    torso.position.set(0, 1.0, 0);
    torso.castShadow = true;
    bodyGroup.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), bellyMat);
    belly.scale.set(0.85, 0.95, 0.55);
    belly.position.set(0, 0.98, -0.22);
    bodyGroup.add(belly);
  }

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.72, 0);
  bodyGroup.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 22, 18), mainMat);
  head.castShadow = true;
  headGroup.add(head);

  // Muzzle
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), style === 'tails' ? whiteMat : bellyMat);
  muzzle.scale.set(1.2, 0.72, 0.84);
  muzzle.position.set(0, -0.15, -0.32);
  headGroup.add(muzzle);

  // Cute nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), blackMat);
  nose.position.set(0, -0.05, -0.6);
  headGroup.add(nose);

  // Big bright expressive eyes
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), whiteMat);
    eye.scale.set(0.85, 1.2, 0.5);
    eye.position.set(s * 0.14, 0.09, -0.43);
    headGroup.add(eye);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), irisMat);
    iris.scale.set(0.85, 1.2, 0.45);
    iris.position.set(s * 0.14, 0.08, -0.51);
    headGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), blackMat);
    pupil.position.set(s * 0.14, 0.08, -0.54);
    headGroup.add(pupil);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), whiteMat);
    glint.position.set(s * 0.14 - 0.02, 0.13, -0.56);
    headGroup.add(glint);
  }

  // Character-specific iconic features!
  let tailRotor = null;
  if (style === 'tails') {
    // Big pointy fox ears + cute forehead tufts
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.48, 10), mainMat);
      ear.position.set(s * 0.34, 0.46, -0.02);
      ear.rotation.z = -s * 0.32;
      headGroup.add(ear);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 8), whiteMat);
      inner.position.set(s * 0.34, 0.45, -0.08);
      inner.rotation.z = -s * 0.32;
      headGroup.add(inner);
    }
    // Iconic TWO SPINNING TAILS!!
    tailRotor = new THREE.Group();
    tailRotor.position.set(0, 0.85, 0.46);
    for (const s of [-1, 1]) {
      const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.62, 8, 10), mainMat);
      t.position.set(s * 0.24, 0, 0.28);
      t.rotation.z = -s * 0.55;
      t.rotation.x = 1.2;
      tailRotor.add(t);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 10), whiteMat);
      tip.position.set(s * 0.42, -0.06, 0.62);
      tip.rotation.x = 1.35;
      tailRotor.add(tip);
    }
    bodyGroup.add(tailRotor);
  } else if (style === 'knuckles') {
    // Iconic downward red dreadlock quills
    for (let i = 0; i < 6; i++) {
      const a = -0.85 + (i / 5) * 1.7;
      const dread = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.65, 8, 10), mainMat);
      dread.position.set(Math.sin(a) * 0.48, -0.08, Math.cos(a) * 0.25 + 0.16);
      dread.rotation.z = Math.sin(a) * 0.35;
      dread.rotation.x = 0.28;
      headGroup.add(dread);
    }
    // White crescent chest emblem
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 8, 16, Math.PI), whiteMat);
    crescent.rotation.z = Math.PI;
    crescent.position.set(0, 1.22, -0.35);
    bodyGroup.add(crescent);
  } else if (style === 'amy') {
    // Red headband + bouncy pink bob quills
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.06, 10, 22, Math.PI), accentMat);
    band.position.set(0, 0.08, -0.02);
    headGroup.add(band);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 10), mainMat);
      ear.position.set(s * 0.32, 0.42, -0.04);
      ear.rotation.z = -s * 0.32;
      headGroup.add(ear);
    }
    for (let i = 0; i < 4; i++) {
      const a = -0.75 + (i / 3) * 1.5;
      const bob = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.68, 12), mainMat);
      bob.position.set(Math.sin(a) * 0.38, -0.18, 0.38);
      bob.rotation.x = 2.35;
      headGroup.add(bob);
    }
  } else if (style === 'shadow') {
    // Swept-up dark quills with crimson red stripes!
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.36, 10), mainMat);
      ear.position.set(s * 0.32, 0.44, -0.04);
      ear.rotation.z = -s * 0.32;
      headGroup.add(ear);
    }
    const quillSpecs = [
      [0, 0.34, 0.48, 0.95],
      [0, 0.02, 0.52, 1.35],
      [-0.32, 0.16, 0.42, 1.05],
      [0.32, 0.16, 0.42, 1.05],
    ];
    for (const [qx, qy, qz, rx] of quillSpecs) {
      const q = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.95, 12), mainMat);
      q.position.set(qx, qy, qz);
      q.rotation.x = rx;
      headGroup.add(q);
      const stripe = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.72, 10), accentMat);
      stripe.position.set(qx, qy + 0.06, qz + 0.08);
      stripe.rotation.x = rx;
      headGroup.add(stripe);
    }
  }

  // Arms & Gloves
  const arms = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.4, 1.24, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.42, 6, 10), mainMat);
    arm.position.set(s * 0.08, -0.22, 0);
    arm.rotation.z = s * 0.2;
    pivot.add(arm);

    const gloveSize = style === 'knuckles' ? 0.21 : 0.15;
    const glove = new THREE.Mesh(new THREE.SphereGeometry(gloveSize, 12, 10), whiteMat);
    glove.position.set(s * 0.14, -0.52, -0.03);
    pivot.add(glove);

    // Give Amy her iconic Piko-Piko Hammer in her right hand!
    if (style === 'amy' && s === 1) {
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 1.15, 8),
        new THREE.MeshStandardMaterial({ color: 0xffd700 })
      );
      handle.position.set(0.18, -0.45, -0.45);
      handle.rotation.x = 1.25;
      pivot.add(handle);
      const headH = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.62, 14), accentMat);
      headH.rotation.z = Math.PI / 2;
      headH.position.set(0.18, -0.26, -0.98);
      pivot.add(headH);
    }

    bodyGroup.add(pivot);
    arms.push(pivot);
  }

  // Legs & Shoes
  const legs = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.2, 0.64, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.38, 6, 10), mainMat);
    leg.position.y = -0.22;
    pivot.add(leg);
    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.3, 8, 12), shoeMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(0, -0.52, -0.08);
    pivot.add(shoe);
    bodyGroup.add(pivot);
    legs.push(pivot);
  }

  // Floating cheerful heart/star beacon above un-met friends so kids spot them easily!
  const beacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    new THREE.MeshBasicMaterial({ color: 0xffe44d })
  );
  beacon.position.set(0, 2.75, 0);
  root.add(beacon);

  return {
    id,
    nameAr,
    icon,
    greetingAr,
    style,
    root,
    bodyGroup,
    headGroup,
    leftArm: arms[0],
    rightArm: arms[1],
    leftLeg: legs[0],
    rightLeg: legs[1],
    tailRotor,
    beacon,
    homePos: new THREE.Vector3(),
    following: false,
    phase: Math.random() * Math.PI * 2,
    waveTimer: 0,
  };
}

export function createSonicFriends() {
  return [
    makeFriendCharacter({
      id: 'tails',
      nameAr: 'تيلز',
      icon: '🦊',
      greetingAr: '🦊 تيلز: أهلاً سونيك! سأطير بجانبك في عالم المكعبات!',
      bodyColor: 0xffa61a,
      bellyColor: 0xffffff,
      shoeColor: 0xee1c25,
      eyeColor: 0x1ca3ff,
      accentColor: 0xffffff,
      style: 'tails',
    }),
    makeFriendCharacter({
      id: 'knuckles',
      nameAr: 'ناكلز',
      icon: '🥊',
      greetingAr: '🥊 ناكلز: مرحباً يا بطل! هيا نكتشف المكعبات والزمردة معاً!',
      bodyColor: 0xe61c2e,
      bellyColor: 0xffcfa0,
      shoeColor: 0x18b848,
      eyeColor: 0x7b3fe4,
      accentColor: 0xffe033,
      style: 'knuckles',
    }),
    makeFriendCharacter({
      id: 'amy',
      nameAr: 'إيمي',
      icon: '💗',
      greetingAr: '💗 إيمي: يا لها من قرية مكعبات جميلة يا سونيك!',
      bodyColor: 0xff75b5,
      bellyColor: 0xffcfa0,
      shoeColor: 0xff2244,
      eyeColor: 0x18c754,
      accentColor: 0xff1e3c,
      style: 'amy',
    }),
    makeFriendCharacter({
      id: 'shadow',
      nameAr: 'شادو',
      icon: '⚡',
      greetingAr: '⚡ شادو: مستعد للسباق الحر في عالم المكعبات؟ هيا بنا!',
      bodyColor: 0x1d1f2b,
      bellyColor: 0xffcfa0,
      shoeColor: 0xff2233,
      eyeColor: 0xff2e3b,
      accentColor: 0xe61c2e,
      style: 'shadow',
    }),
  ];
}
