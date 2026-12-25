import * as T from 'three';

export type AvatarGender = 'male' | 'female';
export type AvatarMotion = 'idle' | 'throw' | 'celebrate' | 'disappointed';

export interface AvatarStyle {
  gender?: AvatarGender;
  skin?: number;
  hair?: number;
  shirt?: number;
  pants?: number;
  hairStyle?: 'short' | 'long' | 'spiky';
}

const palette = {
  skin: [0xf1c49b, 0xd99b70, 0x9a6044, 0xf3d2b5],
  hair: [0x29252a, 0x6b4029, 0xd5b16d, 0x8b8d98, 0x4d293c],
  shirt: [0x1768a5, 0xe14c50, 0x1b8b73, 0x6c4bb2, 0xe0a52e, 0xf1f1ed],
  pants: [0x202b3a, 0x34343c, 0x243e48, 0x4b3442]
};

const material = (color: number, roughness = .72) =>
  new T.MeshStandardMaterial({ color, roughness, metalness: .02 });

function ellipsoid(parent: T.Object3D, size: [number, number, number], color: number,
                   position: [number, number, number], roughness = .72) {
  const mesh = new T.Mesh(new T.SphereGeometry(1, 24, 18), material(color, roughness));
  mesh.scale.set(...size);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function roundedSegment(parent: T.Object3D, length: number, radius: number, color: number,
                        y: number, x = 0) {
  const group = new T.Group();
  group.position.set(x, y, 0);
  parent.add(group);
  ellipsoid(group, [radius, length * .56, radius], color, [0, -length * .28, 0]);
  ellipsoid(group, [radius * .92, length * .56, radius * .92], color, [0, -length * .72, 0]);
  return group;
}

export class BowlerAvatar {
  readonly group = new T.Group();
  private leftArm: T.Group;
  private rightArm: T.Group;
  private leftLeg: T.Group;
  private rightLeg: T.Group;
  private head: T.Group;
  private motion: AvatarMotion = 'idle';
  private elapsed = 0;
  private shirtMat: T.MeshStandardMaterial;
  private pantsMat: T.MeshStandardMaterial;
  private skinColor: number;
  private hairColor: number;

  constructor(style: AvatarStyle = {}) {
    const gender = style.gender ?? 'male';
    this.skinColor = palette.skin[style.skin ?? 0];
    this.hairColor = palette.hair[style.hair ?? (gender === 'female' ? 4 : 0)];
    const shirtColor = palette.shirt[style.shirt ?? 0];
    const pantsColor = palette.pants[style.pants ?? 0];
    this.shirtMat = material(shirtColor, .58);
    this.pantsMat = material(pantsColor, .76);

    // Overall proportions: friendly, compact, four-head-tall sports avatar.
    this.group.scale.setScalar(1);
    this.group.position.set(.78, -.13, 2.0);

    // Shoes and legs.
    this.leftLeg = new T.Group();
    this.rightLeg = new T.Group();
    this.leftLeg.position.set(-.115, .53, 0);
    this.rightLeg.position.set(.115, .53, 0);
    this.group.add(this.leftLeg, this.rightLeg);
    for (const [leg, side] of [[this.leftLeg, -1], [this.rightLeg, 1]] as [T.Group, number][]) {
      roundedSegment(leg, .38, .105, pantsColor, 0);
      ellipsoid(leg, [.105, .075, .19], 0xf4f3ee, [0, -.43, -.055]);
      ellipsoid(leg, [.11, .026, .195], 0x20242c, [0, -.475, -.055]);
      // Two clean colored shoe stripes.
      ellipsoid(leg, [.012, .012, .11], 0x3c9bd2, [side * .04, -.425, -.07]);
    }

    // Torso: rounded bowling polo, with a clear waist and collar.
    ellipsoid(this.group, [.235, .29, .145], shirtColor, [0, .91, 0]);
    ellipsoid(this.group, [.245, .13, .15], shirtColor, [0, .77, 0]);
    ellipsoid(this.group, [.105, .055, .09], 0xf4f1e9, [0, 1.175, -.015]);
    ellipsoid(this.group, [.018, .105, .008], 0xf4f1e9, [0, .99, -.145]);
    for (let i = 0; i < 3; i++) ellipsoid(this.group, [.009, .009, .006], 0x27313c, [0, 1.04 - i * .045, -.153]);

    // Small chest patch (original STRIKE X mark, not a copied logo).
    const patch = new T.Mesh(new T.BoxGeometry(.075, .052, .008), material(0xf6f2e9, .5));
    patch.position.set(.135, 1.045, -.137);
    this.group.add(patch);
    ellipsoid(this.group, [.012, .012, .008], 0xd6a442, [.135, 1.045, -.145]);

    // Neck and oversized, friendly head.
    ellipsoid(this.group, [.075, .085, .07], this.skinColor, [0, 1.205, 0]);
    this.head = new T.Group();
    this.head.position.set(0, 1.48, -.005);
    this.group.add(this.head);
    ellipsoid(this.head, [.285, .305, .255], this.skinColor, [0, 0, 0]);

    // Ears.
    for (const side of [-1, 1]) {
      ellipsoid(this.head, [.055, .075, .045], this.skinColor, [side * .275, -.015, 0]);
      ellipsoid(this.head, [.022, .033, .012], 0xc98576, [side * .292, -.015, -.025]);
    }

    // Eyes: large but restrained, with highlights for a lively game-avatar look.
    for (const side of [-1, 1]) {
      ellipsoid(this.head, [.043, .058, .025], 0xffffff, [side * .105, .035, -.224]);
      ellipsoid(this.head, [.023, .036, .016], 0x292b35, [side * .105, .032, -.247]);
      ellipsoid(this.head, [.008, .012, .006], 0xffffff, [side * .098, .047, -.26]);
      ellipsoid(this.head, [.048, .012, .018], this.hairColor, [side * .105, .105, -.22]);
    }
    // Nose and a subtle smiling mouth.
    ellipsoid(this.head, [.027, .034, .028], this.skinColor, [0, -.025, -.248]);
    const smile = new T.Mesh(new T.TorusGeometry(.042, .006, 6, 16, Math.PI), material(0x8f4f49));
    smile.position.set(0, -.105, -.235);
    smile.rotation.z = Math.PI;
    this.head.add(smile);

    // Hair cap and fringe. Hair style is kept modular for later customization.
    const hairStyle = style.hairStyle ?? (gender === 'female' ? 'long' : 'short');
    ellipsoid(this.head, [.292, .17, .27], this.hairColor, [0, .185, .018]);
    if (hairStyle === 'spiky') {
      for (let i = -2; i <= 2; i++) {
        const tuft = ellipsoid(this.head, [.07, .13, .08], this.hairColor, [i * .085, .285 + (i % 2) * .025, .015]);
        tuft.rotation.z = -i * .12;
      }
    } else {
      ellipsoid(this.head, [.22, .085, .07], this.hairColor, [0, .115, -.215]);
      if (hairStyle === 'long') {
        for (const side of [-1, 1]) {
          const lock = ellipsoid(this.head, [.075, .24, .09], this.hairColor, [side * .235, -.12, .005]);
          lock.rotation.z = side * -.08;
        }
      }
    }

    // Articulated arms with rounded hands.
    this.leftArm = new T.Group();
    this.rightArm = new T.Group();
    this.leftArm.position.set(-.245, 1.08, 0);
    this.rightArm.position.set(.245, 1.08, 0);
    this.group.add(this.leftArm, this.rightArm);
    for (const [arm, side] of [[this.leftArm, -1], [this.rightArm, 1]] as [T.Group, number][]) {
      const sleeve = ellipsoid(arm, [.105, .135, .115], shirtColor, [0, -.08, 0]);
      sleeve.rotation.z = side * -.12;
      roundedSegment(arm, .28, .075, this.skinColor, -.17);
      ellipsoid(arm, [.078, .075, .075], this.skinColor, [0, -.43, -.005]);
      // Sleeve cuff.
      ellipsoid(arm, [.086, .025, .09], 0xf3eee4, [0, -.18, 0]);
    }

    // Bowling wrist band on the throwing hand.
    ellipsoid(this.rightArm, [.079, .028, .079], 0xd7a545, [0, -.34, -.005]);

    // A small belt line.
    ellipsoid(this.group, [.205, .035, .145], 0x161b24, [0, .665, 0]);
    ellipsoid(this.group, [.035, .04, .012], 0xd4aa55, [0, .665, -.15]);

    this.group.traverse((object) => {
      const mesh = object as T.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
  }

  setMotion(motion: AvatarMotion) {
    this.motion = motion;
    this.elapsed = 0;
  }

  update(dt: number) {
    this.elapsed += dt;
    const t = this.elapsed;
    const breathe = Math.sin(t * 2.2) * .012;
    this.group.position.y = -.13 + breathe;
    this.head.rotation.z = Math.sin(t * 1.15) * .025;
    this.head.rotation.x = Math.sin(t * .8) * .018;

    this.leftArm.rotation.set(0, 0, -.08 + Math.sin(t * 1.8) * .035);
    this.rightArm.rotation.set(0, 0, .08 - Math.sin(t * 1.8) * .035);
    this.leftLeg.rotation.x = Math.sin(t * 1.8) * .025;
    this.rightLeg.rotation.x = -Math.sin(t * 1.8) * .025;

    if (this.motion === 'throw') {
      const p = Math.min(1, t / .9);
      this.rightArm.rotation.x = -Math.sin(p * Math.PI) * 1.15 - p * .25;
      this.rightArm.rotation.z = -.15 - Math.sin(p * Math.PI) * .55;
      this.leftArm.rotation.z = .15 + Math.sin(p * Math.PI) * .25;
      this.group.rotation.y = Math.sin(p * Math.PI) * .12;
      this.group.position.z = 2 - Math.sin(p * Math.PI) * .12;
    } else if (this.motion === 'celebrate') {
      this.leftArm.rotation.z = .95 + Math.sin(t * 7) * .12;
      this.rightArm.rotation.z = -.95 - Math.sin(t * 7) * .12;
      this.group.position.y = -.13 + Math.abs(Math.sin(t * 5)) * .07;
    } else if (this.motion === 'disappointed') {
      this.head.rotation.x = .18;
      this.leftArm.rotation.z = -.3;
      this.rightArm.rotation.z = .3;
      this.group.rotation.z = Math.sin(t * 3) * .025;
    } else {
      this.group.rotation.y = Math.sin(t * .7) * .025;
      this.group.position.z = 2;
    }
  }
}

export function createBowlerAvatar(style: AvatarStyle = {}) {
  return new BowlerAvatar(style);
}
