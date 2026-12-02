import {
  Scene, PerspectiveCamera, WebGLRenderer, Group, Mesh, SphereGeometry, CapsuleGeometry, ConeGeometry,
  TorusGeometry, BoxGeometry, CylinderGeometry, PlaneGeometry, MeshStandardMaterial, MeshBasicMaterial,
  HemisphereLight, DirectionalLight, Color, CanvasTexture, Raycaster, Vector2, Vector3, SRGBColorSpace,
  DoubleSide, BackSide, FrontSide, ShaderMaterial, PMREMGenerator, CircleGeometry
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const wrap = a => { a %= TAU; if (a > Math.PI) a -= TAU; if (a < -Math.PI) a += TAU; return a; };

/* ------------------------------------------------------------------ */
/* Moods: numeric params are eased; flags (chew, zzz...) are read live */
/* ------------------------------------------------------------------ */
const BASE = {
  lidL: 1, lidR: 1, tiltL: 0, tiltR: 0, mouth: .3, open: 0, eye: 1, ear: 0, tail: 2.5,
  blush: .45, tint: 0, pale: 0, tilt: 0, away: 0, bob: 1, tear: 0
};
const MOODS = {
  sulky:      { lidL: .5, lidR: .5, tiltL: -.2, tiltR: -.2, mouth: -.4, ear: -.5, tail: .4, away: 1, tilt: .06, bob: .6, blush: .25 },
  hungry:     { eye: 1.12, mouth: -.15, open: .32, ear: -.25, tail: 1, rumble: 1 },
  sleepy:     { lidL: .04, lidR: .04, mouth: .1, open: .14, ear: -.7, tail: 0, tilt: .14, bob: 2.2, zzz: 1 },
  suspicious: { lidL: .38, lidR: .8, tiltL: .5, tiltR: .1, mouth: -.2, ear: .1, tilt: -.1, tail: .6 },
  dramatic:   { lidL: .8, lidR: .8, tiltL: -.5, tiltR: -.5, mouth: -.9, open: .12, ear: -1, tail: 0, tilt: .12, blush: .8, tear: 1, bob: .7 },
  grumpy:     { lidL: .55, lidR: .55, tiltL: .6, tiltR: .6, mouth: -.7, tint: .4, ear: -.1, tail: .3, steam: 1 },
  smug:       { lidL: .45, lidR: .45, mouth: .85, ear: .4, tail: 3, tilt: -.1, blush: .8, shades: 1 },
  happy:      { eye: 1.1, mouth: 1, open: .25, ear: 1, tail: 7, blush: 1, bob: 1.6 },
  feast:      { lidL: .1, lidR: .1, mouth: 1, open: .3, ear: 1, tail: 10, blush: 1, bob: 1.5, chew: 1, hearts: 1 },
  ouch:       { eye: 1.35, mouth: -.3, open: .85, ear: -1, tail: 0, tint: .35, tear: 1, sweat: 1 },
  faint:      { lidL: 0, lidR: 0, mouth: -.5, ear: -1, tail: 0, pale: .5, bob: .3, stars: 1 },
  dizzy:      { lidL: .6, lidR: .6, mouth: -.2, open: .2, ear: -.3, tilt: .2, pale: .25, orbit: 1, stars: 1 },
  boop:       { lidL: .1, lidR: .1, mouth: .8, open: .15, ear: 1, tail: 6, blush: 1, hearts: 1 },
  angry:      { lidL: .5, lidR: .5, tiltL: .8, tiltR: .8, mouth: -.9, open: .1, tint: .75, ear: -.3, tail: 0, steam: 1, shake: 1 }
};

const LINES = {
  sulky: ["I'm not sulking. I'm resting my face.", "Don't talk to me. I'm in my feelings.", "Whatever. I'm FINE.", "Nobody asked how the piggy is.", "I woke up and chose pouting."],
  hungry: ["My belly is making cash-sized noises.", "Grrrr… that was my stomach.", "Is anyone going to feed me? Anyone?", "I smell coins. Where?", "Tummy says: coins, please."],
  sleepy: ["5 more minutes…", "zzz… dreaming of {cur}1,000,000…", "Do not wake the piggy.", "zzz… I'm resting my coins."],
  suspicious: ["I'm watching {name}. 👀", "{name}… we need to talk.", "I see everything, {name}.", "Somebody here is hiding coins. 👀", "Hmm. Interesting. Very interesting.", "Too quiet. What did you do?"],
  dramatic: ["Nobody loves me. Only my lack of coins.", "I was a rich piggy once…", "Tell my coins I loved them.", "Why is it so empty in here? Oh. Because it IS.", "*dramatic sigh*"],
  grumpy: ["Pay up. Oink.", "{name}, my patience is as low as my balance.", "I'm not mad. I'm hungry and disappointed.", "Respectfully… where is my money?", "Grr. Oink. Grr."],
  smug: ["Look at me. Fat and fabulous.", "Rich pig energy.", "I'm basically a bank. A cute one.", "Don't mind me, just being wealthy.", "Another day, another fat piggy."],
  happy: ["Life is oink-tastic!", "Best. Fund. Ever.", "Everyone's a legend!", "Money good. Pig happy.", "I could dance. Watch."],
  feast: ["Nom nom nom.", "Mmm, {amt}. Tasty.", "More. MORE.", "Crunchy. Premium coins.", "Thanks {who}! Delicious.", "Gulp. Did someone say {amt}?"],
  party: ["JACKPOT!!", "I'M RICH. Nobody touch me.", "{amt}?! Marry me, {who}!", "Fat piggy summer!"],
  full: ["FULL! Everyone paid. Legends only. 🎉", "Fund complete. Piggy is overwhelmed with joy."],
  ouch: ["Hey! That was MINE!", "Ouch. My coins.", "Where's it going?!", "{why}? Again? Really?", "Excuse me, {amt} just left the chat."],
  ouchBig: ["NOOOOO! {amt}?!", "You took HOW much?!", "Call my lawyer.", "That's it. I'm filing a complaint.", "{why}?! I wasn't even invited!"],
  faint: ["I'm empty. Tell my coins I loved them.", "Piggy has left the chat. 💀", "Gone. Reduced to oink."],
  wake: ["Ow. I'm up. I'm up.", "Money?! I'm alive!!", "Fine. I'm awake. Wow."],
  dizzy: ["Wheeee… I'm gonna be sick.", "The room is oinking.", "Everything is pink. More than usual."],
  boop: ["Boop! Hehe.", "Hey, that's my snout!", "Snort. Do it again.", "*sniff sniff*"],
  ear: ["Hey! Ears are private.", "Those are premium ears.", "Careful, I'm floppy."],
  slot: ["That's the coin slot, not a button.", "Only coins go in there. Only.", "Excuse you."],
  tail: ["Tail?! Rude.", "That's my curly bit!", "Hands off the curl."],
  eye: ["Ow! My eye!", "I can see you doing that."],
  body: ["Hehe, ticklish.", "Oof. Rude.", "Careful. I'm fragile and fabulous.", "Poke me again, see what happens.", "That's just air in there. For now."],
  angry: ["OK THAT'S ENOUGH!", "I will bite. I have no teeth. I will still bite.", "STOP. POKING. ME."]
};

/* ------------------------------------------------------------------ */
export function createPig(container, opts = {}) {
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const onSay = opts.onSay || (() => {});
  const onFx = opts.onFx || (() => {});

  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.style.display = 'block';
  canvas.style.touchAction = 'pan-y';
  canvas.style.cursor = 'grab';
  canvas.setAttribute('aria-label', 'A 3D piggy bank. Drag to spin it, tap to poke it.');
  container.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1.35, .1, 60);
  camera.position.set(0, 1.45, 6.7);
  camera.lookAt(0, 1.2, 0);

  scene.add(new HemisphereLight('#ffffff', '#ffd2c4', 1.0));
  const key = new DirectionalLight('#fff1e0', 2.0); key.position.set(3, 6, 5); scene.add(key);
  const rim = new DirectionalLight('#ff9ec4', 1.0); rim.position.set(-4, 3, -4); scene.add(rim);
  try {
    const pm = new PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
    scene.environmentIntensity = .6;
    pm.dispose();
  } catch (_) {}
  camera.updateMatrixWorld();
  const viewDir = v => new Vector3(...v).normalize().transformDirection(camera.matrixWorldInverse);

  /* ---------- materials ---------- */
  const SKIN = new Color('#8cc4ff'), SKIND = new Color('#6fb0f7'), INNER = new Color('#5b98ea');
  const RED = new Color('#ff5a5a'), PALE = new Color('#e6f0ff'), GTINT = new Color('#7fbcff');
  const mat = (c, r = .5, extra = {}) => new MeshStandardMaterial({ color: c, roughness: r, metalness: 0, envMapIntensity: .4, ...extra });
  const skin = mat(SKIN, .5, { emissive: '#8cc4ff', emissiveIntensity: .1 });
  const skinD = mat(SKIND, .5, { emissive: '#6fb0f7', emissiveIntensity: .1 });
  const inner = mat(INNER, .6);
  const dark = mat('#2b1820', .2);
  const white = new MeshBasicMaterial({ color: '#ffffff' });
  const cheekMat = new MeshBasicMaterial({ color: '#ff7aa8', transparent: true, opacity: .35, depthWrite: false });

  // Glass: fresnel rim + sun glints + a window reflection. Two passes (back faces, then front faces).
  const glassMats = [];
  const GVS = `varying vec3 vN; varying vec3 vP;
    void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }`;
  const GFS = `uniform vec3 uTint; uniform float uAlpha; uniform float uGlint; uniform vec3 uL1; uniform vec3 uL2;
    varying vec3 vN; varying vec3 vP;
    void main(){
      vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
      vec3 V = normalize(-vP);
      float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.3);
      float s1 = pow(max(dot(N, normalize(uL1 + V)), 0.0), 150.0);
      float s2 = pow(max(dot(N, normalize(uL2 + V)), 0.0), 40.0);
      float win = smoothstep(0.93, 0.975, dot(N, normalize(vec3(-0.55, 0.55, 0.63))));
      float streak = smoothstep(0.90, 0.96, dot(N, normalize(vec3(0.72, 0.1, 0.69)))) * 0.55;
      float hi = clamp((s1 * 1.2 + s2 * 0.35 + win * 0.8 + streak) * uGlint, 0.0, 1.0);
      vec3 col = mix(uTint, vec3(1.0), clamp(fres * 0.65 + hi, 0.0, 1.0));
      float a = clamp(uAlpha + fres * 0.5 + hi * 0.9, 0.0, 1.0);
      gl_FragColor = vec4(col, a);
      #include <colorspace_fragment>
    }`;
  function glassMat(alpha, side, glint) {
    const m = new ShaderMaterial({
      vertexShader: GVS, fragmentShader: GFS, transparent: true, depthWrite: false, side,
      uniforms: { uTint: { value: GTINT.clone() }, uAlpha: { value: alpha }, uGlint: { value: glint }, uL1: { value: viewDir([3, 6, 5]) }, uL2: { value: viewDir([-4, 3, 4]) } }
    });
    glassMats.push(m); return m;
  }
  // returns the front mesh; the back-face twin is added to the same parent
  function glassPair(geo, alpha, parent) {
    const back = new Mesh(geo, glassMat(alpha * .8, BackSide, .5)); back.renderOrder = 1;
    const front = new Mesh(geo, glassMat(alpha, FrontSide, 1)); front.renderOrder = 2;
    parent.add(back, front);
    return { back, front, set(fn) { fn(back); fn(front); } };
  }

  /* ---------- rig ---------- */
  const PX = 1.0; // pivot x for the dramatic faint
  const root = new Group(); scene.add(root);
  const pivot = new Group(); pivot.position.x = PX; root.add(pivot);
  const pig = new Group(); pig.position.x = -PX; pivot.add(pig);
  const body = new Group(); pig.add(body);
  const pickables = [];
  const part = (mesh, name, side) => { mesh.userData.part = name; mesh.userData.side = side || 0; pickables.push(mesh); return mesh; };

  const bellyGeo = new SphereGeometry(1, 64, 48);
  const bellyG = glassPair(bellyGeo, .09, body);
  bellyG.set(m => { m.scale.set(1.15, .95, 1.05); m.position.y = 1; });
  part(bellyG.front, 'body');

  // legs: solid pink stubs with darker hooves
  [[-.6, .55], [.6, .55], [-.6, -.5], [.6, -.5]].forEach(([x, z]) => {
    const leg = part(new Mesh(new CapsuleGeometry(.2, .28, 8, 16), skin), 'body');
    leg.position.set(x, .34, z); body.add(leg);
    const hoof = part(new Mesh(new CylinderGeometry(.205, .215, .13, 24), skinD), 'body');
    hoof.position.set(x, .065, z); body.add(hoof);
  });

  // snout
  const snout = part(new Mesh(new SphereGeometry(.36, 32, 24), skinD), 'snout');
  snout.position.set(0, .86, .99); body.add(snout);
  [-1, 1].forEach(s => {
    const n = new Mesh(new SphereGeometry(.05, 12, 10), dark);
    n.scale.set(.75, 1.25, .5); n.position.set(s * .12, .87, 1.2); body.add(n);
  });

  // cheeks
  [-1, 1].forEach(s => {
    const c = new Mesh(new SphereGeometry(.13, 20, 14), cheekMat);
    c.scale.set(1, .62, .3); c.position.set(s * .7, .86, .8); c.rotation.y = s * .7; c.renderOrder = 4; body.add(c);
  });

  // mouth
  const mouthG = new Group(); mouthG.position.set(0, .5, .93); mouthG.rotation.x = .55; body.add(mouthG);
  const arc = new Mesh(new TorusGeometry(.13, .024, 10, 28, Math.PI), dark); mouthG.add(arc);
  const hole = new Mesh(new SphereGeometry(.09, 20, 14), dark); hole.scale.set(1, .01, .4); hole.position.z = -.01; mouthG.add(hole);

  // eyes
  const eyes = [-1, 1].map(s => {
    const g = new Group(); g.position.set(s * .43, 1.2, .93); g.rotation.set(-.2, s * .45, 0); body.add(g);
    const rig = new Group(); g.add(rig);
    const ball = part(new Mesh(new SphereGeometry(.13, 28, 20), dark), 'eye');
    ball.scale.set(1, 1.18, .65); rig.add(ball);
    const h1 = new Mesh(new SphereGeometry(.042, 12, 10), white); h1.position.set(.04, .07, .06); h1.scale.z = .5; rig.add(h1);
    const h2 = new Mesh(new SphereGeometry(.02, 10, 8), white); h2.position.set(-.04, -.05, .065); h2.scale.z = .5; rig.add(h2);
    const lidPivot = new Group(); g.add(lidPivot);
    const lid = new Mesh(new SphereGeometry(.165, 28, 14, 0, TAU, 0, Math.PI / 2), new MeshStandardMaterial({ color: SKIN, roughness: .5, side: DoubleSide, emissive: '#8cc4ff', emissiveIntensity: .1 }));
    lid.scale.z = .75; lidPivot.add(lid);
    return { s, g, rig, lidPivot, lid };
  });

  // tears
  const tearMat = new MeshBasicMaterial({ color: '#7fd0ff', transparent: true, opacity: 0 });
  const tears = [-1, 1].map(s => { const t = new Mesh(new SphereGeometry(.045, 12, 10), tearMat.clone()); t.scale.y = 1.5; t.visible = false; body.add(t); return { t, s }; });

  // ears
  const ears = [-1, 1].map(s => {
    const g = new Group(); g.position.set(s * .62, 1.74, .2); body.add(g);
    const e = part(new Mesh(new ConeGeometry(.3, .52, 32), skin), 'ear', s); e.scale.z = .45; e.position.y = .2; g.add(e);
    const i = part(new Mesh(new ConeGeometry(.19, .36, 24), inner), 'ear', s); i.scale.z = .3; i.position.set(0, .16, .07); g.add(i);
    return { g, s };
  });

  // tail
  const tailG = new Group(); tailG.position.set(0, 1.12, -1.03); body.add(tailG);
  const tailM = part(new Mesh(new TorusGeometry(.1, .03, 10, 24, Math.PI * 1.7), skinD), 'tail');
  tailM.rotation.y = Math.PI / 2; tailG.add(tailM);

  // coin slot
  const slot = part(new Mesh(new BoxGeometry(.62, .05, .11), dark), 'slot');
  slot.position.set(0, 1.945, -.1); body.add(slot);

  // sunglasses (smug) + crown (full fund)
  const shadeMat = mat('#16111c', .12, { metalness: .3, envMapIntensity: 1.2 });
  const shades = new Group(); body.add(shades);
  [-1, 1].forEach(sd => {
    const lens = new Mesh(new SphereGeometry(.2, 28, 18), shadeMat);
    lens.scale.set(1, .82, .34); lens.position.set(sd * .43, 1.2, 1.0); lens.rotation.set(-.2, sd * .45, 0); shades.add(lens);
  });
  const bridge = new Mesh(new BoxGeometry(.34, .045, .05), shadeMat); bridge.position.set(0, 1.23, 1.05); shades.add(bridge);
  shades.visible = false;

  const goldMat = mat('#ffc933', .25, { metalness: .85, envMapIntensity: 1.3 });
  const crown = new Group(); crown.position.set(0, 1.8, .45); crown.rotation.x = .4; body.add(crown);
  const band = new Mesh(new CylinderGeometry(.3, .27, .13, 28), goldMat); crown.add(band);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU, sp = new Mesh(new ConeGeometry(.075, .2, 10), goldMat);
    sp.position.set(Math.cos(a) * .27, .16, Math.sin(a) * .27); crown.add(sp);
    const gem = new Mesh(new SphereGeometry(.035, 10, 8), mat(i % 2 ? '#ff4f7a' : '#4fc3ff', .15, { metalness: .2 }));
    gem.position.set(Math.cos(a) * .27, .27, Math.sin(a) * .27); crown.add(gem);
  }
  crown.visible = false;

  // shadow blob
  const sc = document.createElement('canvas'); sc.width = sc.height = 128;
  const sg = sc.getContext('2d'); const grd = sg.createRadialGradient(64, 64, 4, 64, 64, 62);
  grd.addColorStop(0, 'rgba(90,40,50,.55)'); grd.addColorStop(1, 'rgba(90,40,50,0)');
  sg.fillStyle = grd; sg.fillRect(0, 0, 128, 128);
  const shadow = new Mesh(new PlaneGeometry(4.4, 3.2), new MeshBasicMaterial({ map: new CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .003; scene.add(shadow);

  /* ---------- coins ---------- */
  const coinGeo = new CylinderGeometry(.2, .2, .05, 32); coinGeo.rotateX(Math.PI / 2);
  const coinSide = mat('#e8a82e', .3, { metalness: .7 });
  const coinFace = new MeshStandardMaterial({ color: '#ffffff', roughness: .35, metalness: .45 });
  function coinTexture(sym) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#ffd34d'; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = '#e8a82e'; g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 52, 0, TAU); g.stroke();
    g.fillStyle = '#b87a10'; g.font = '700 72px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(sym, 64, 70);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
  }
  let currency = opts.currency || '৳';
  coinFace.map = coinTexture(currency.slice(0, 1));
  const coins = []; // world-space coins flying out of the slot

  function spitCoin() {
    if (coins.length > 30) return;
    const m = new Mesh(coinGeo, [coinSide, coinFace, coinFace]);
    const wp = new Vector3(); slot.getWorldPosition(wp); wp.y += .08;
    m.position.copy(wp);
    const sgn = Math.random() < .5 ? -1 : 1;
    scene.add(m);
    coins.push({ m, t: 0, landed: false, w: rnd(-14, 14), v: { x: sgn * rnd(1.9, 2.9), y: rnd(5.5, 7), z: rnd(-.2, 1.2) } });
  }

  /* ---------- golden liquid inside the glass ---------- */
  let rattle = 0;
  const LS = [1.15 * .93, .95 * .93, 1.05 * .93];
  const liquidMat = new ShaderMaterial({
    side: DoubleSide,
    uniforms: { uLevel: { value: 0 }, uSlX: { value: 0 }, uSlZ: { value: 0 }, uScale: { value: new Vector3(...LS) } },
    vertexShader: `uniform vec3 uScale; varying vec3 vB; varying vec3 vN; varying vec3 vP;
      void main(){ vB = position * uScale + vec3(0.0, 1.0, 0.0); vN = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uLevel; uniform float uSlX; uniform float uSlZ; varying vec3 vB; varying vec3 vN; varying vec3 vP;
      void main(){
        float lvl = uLevel + uSlX * vB.x + uSlZ * vB.z;
        if (vB.y > lvl) discard;
        float depth = clamp((lvl - vB.y) / 1.6, 0.0, 1.0);
        vec3 top = vec3(0.98, 0.50, 0.02), deep = vec3(0.85, 0.20, 0.0);
        vec3 col = mix(top, deep, pow(depth, 0.7));
        vec3 N = normalize(vN); if (!gl_FrontFacing) { N = -N; col = mix(col, vec3(0.95, 0.35, 0.02), 0.3); }
        vec3 V = normalize(-vP);
        float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.5);
        col += vec3(1.0, 0.7, 0.2) * fres * 0.3;
        float sp = pow(max(dot(N, normalize(vec3(0.4, 0.8, 0.6) + V)), 0.0), 60.0);
        col += vec3(1.0) * sp * 0.5;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`
  });
  const liquid = new Mesh(new SphereGeometry(1, 64, 48), liquidMat);
  liquid.scale.set(...LS); liquid.position.y = 1; body.add(liquid);
  const surfMat = new MeshBasicMaterial({ color: '#ffc21a' });
  const surf = new Mesh(new CircleGeometry(1, 48).rotateX(-Math.PI / 2), surfMat); body.add(surf);
  const surfGlow = new Mesh(new CircleGeometry(.62, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#ffe680', transparent: true, opacity: .5 }));
  surfGlow.position.y = .004; surf.add(surfGlow);
  const bubbles = Array.from({ length: 14 }, () => {
    const m = new Mesh(new SphereGeometry(1, 10, 8), new MeshBasicMaterial({ color: '#fff6c8', transparent: true, opacity: .6 }));
    const r = rnd(.03, .075); m.scale.setScalar(r);
    body.add(m); return { m, x: rnd(-.55, .55), z: rnd(-.4, .3), y: rnd(0, 1.5), sp: rnd(.25, .6), ph: rnd(0, 6) };
  });
  let lvl = 0, lvlT = 0, lvlInit = false, slx = 0, slz = 0, slvx = 0, slvz = 0;
  function levelFor(ratio) { return ratio <= 0 ? -.2 : .16 + 1.54 * clamp(ratio, 0, 1); }
  function setLevel() {
    const r = ctx.target > 0 ? ctx.available / ctx.target : 0;
    lvlT = levelFor(r);
    if (!lvlInit) { lvlInit = true; lvl = lvlT; }
  }
  const feeds = [];
  function feedCoin() {
    if (feeds.length > 14) return;
    const m = new Mesh(coinGeo, [coinSide, coinFace, coinFace]);
    m.position.set(rnd(-1, 1), rnd(4.3, 4.9), rnd(-.1, .4)); scene.add(m);
    feeds.push({ m, v: -1.5, w: rnd(8, 14) });
  }

  /* ---------- state ---------- */
  let ctx = { ratio: 0, available: 0, members: 0, owing: [], due: 0, target: 0, currency, fmt: n => String(n) };
  const P = { ...BASE }, T = { ...BASE };
  let time = 0, last = performance.now() / 1000;
  let moodName = null, nextMoodAt = 0, override = null, fallen = false;
  let sq = 0, sqV = 0, jy = 0, jv = 0, sn = 0, snV = 0;
  let yaw = -.25, yawVel = 0, spinTime = 0, dragging = null;
  const earFlick = [0, 0];
  let fat = .9, fallT = 0, shadeT = 0, crownT = 0;
  let blink = 0, nextBlink = 2;
  const look = { x: 0, y: 0 }, lookT = { x: 0, y: 0 };
  let lookOverride = null, lastPointer = -99;
  let fxTimer = 1, rumbleT = 2, sniffT = 3, pokes = [];

  function say(listKey, extra = {}) {
    const list = Array.isArray(listKey) ? listKey : LINES[listKey];
    const toks = { name: ctx.owing.length ? pick(ctx.owing) : null, money: ctx.fmt(ctx.available), cur: currency, ...extra };
    const ok = list.filter(l => [...l.matchAll(/\{(\w+)\}/g)].every(m => toks[m[1]] != null));
    const pool = ok.length ? ok : list.filter(l => !/\{/.test(l));
    if (!pool.length) return;
    onSay(pick(pool).replace(/\{(\w+)\}/g, (_, k) => toks[k]));
  }

  function applyMood(name) {
    moodName = name;
    Object.assign(T, BASE, MOODS[name] || {});
  }
  const flag = k => (MOODS[moodName] || {})[k];

  function setOverride(name, secs, lines, extra) {
    applyMood(name);
    override = { until: secs === Infinity ? Infinity : time + secs };
    if (lines) say(lines, extra);
  }

  function weights() {
    const { ratio, available, members } = ctx;
    if (!members) return { hungry: 3, sulky: 2, sleepy: 1, dramatic: 1 };
    if (available <= 0) return { dramatic: 4, hungry: 3, sulky: 3, grumpy: 2, sleepy: 1 };
    if (ratio >= 1) return { smug: 3, happy: 3, sleepy: 2, suspicious: 1 };
    if (ratio < .35) return { hungry: 3, dramatic: 2, sulky: 2, grumpy: 2, sleepy: 1, suspicious: 1 };
    if (ratio < .75) return { suspicious: 3, sulky: 1, hungry: 1, smug: 1, sleepy: 2, grumpy: 1, happy: 1 };
    return { smug: 3, happy: 2, suspicious: 2, sleepy: 1 };
  }
  function pickNext() {
    const w = weights(); delete w[moodName];
    const entries = Object.entries(w); let sum = entries.reduce((a, [, v]) => a + v, 0), r = Math.random() * sum, chosen = entries[0][0];
    for (const [k, v] of entries) { if ((r -= v) <= 0) { chosen = k; break; } }
    applyMood(chosen); say(chosen);
    nextMoodAt = time + rnd(5.5, 9);
  }

  /* ---------- reactions ---------- */
  function jump(v) { jv = v; rattle = Math.max(rattle, clamp(v / 6, 0, 1)); }
  function fall() { fallen = true; setOverride('faint', Infinity, 'faint'); }
  function wake(lines) {
    fallen = false; override = null; jump(4); sqV -= 3;
    say(lines || 'wake'); nextMoodAt = time + .1; applyMood('hungry'); moodName = 'hungry';
  }

  function react(delta, info = {}) {
    const abs = Math.abs(delta);
    const extra = { amt: ctx.fmt(abs), who: info.who || null, why: info.why || null };
    const big = abs >= Math.max(ctx.due * 1.8, ctx.target * .35);
    if (delta > 0) {
      if (fallen) wake();
      lookOverride = { x: 0, y: 1.6, until: time + .9 };
      for (let i = 0, n = clamp(ctx.due > 0 ? Math.round(abs / ctx.due * 3) : 3, 1, 8); i < n; i++) setTimeout(feedCoin, i * 110);
      setTimeout(() => {
        const party = info.full || big;
        jump(party ? 7 : 3.5);
        if (party) {
          if (!reduce) yawVel += 13;
          setOverride('feast', 3.4, info.full ? 'full' : 'party', extra);
          for (let k = 1; k < 3; k++) setTimeout(() => jump(6), k * 520);
          for (let k = 0; k < 6; k++) setTimeout(() => onFx(k % 2 ? 'sparkle' : 'hearts'), k * 140);
        } else {
          setOverride('feast', 2.4, 'feast', extra);
        }
      }, 560);
    } else {
      jump(5); sqV -= 4; rattle = 1; slvx += rnd(-4, 4);
      for (let i = 0, n = clamp(ctx.due > 0 ? Math.round(abs / ctx.due * 3) : 3, 1, 6); i < n; i++) setTimeout(spitCoin, i * 90);
      const dead = ctx.available <= 0;
      setOverride('ouch', dead ? 1.3 : 3, big || dead ? 'ouchBig' : 'ouch', extra);
      if (dead) setTimeout(() => { if (ctx.available <= 0) fall(); }, 1300);
    }
  }

  function poke(hit, e) {
    const now = time;
    pokes = pokes.filter(t => now - t < 3.2); pokes.push(now);
    if (fallen) { wake(); return; }
    if (pokes.length >= 5) {
      pokes = [];
      setOverride('angry', 3.4, 'angry'); jump(5); onFx('steam'); onFx('steam');
      return;
    }
    const p = hit ? hit.object.userData.part : 'body';
    if (p === 'snout') { snV += 7; setOverride('boop', 1.6, 'boop'); onFx('hearts'); }
    else if (p === 'ear') { earFlick[hit.object.userData.side === -1 ? 0 : 1] = 1; sqV += 1.5; setOverride('boop', 1.4, 'ear'); }
    else if (p === 'slot') { sqV += 2; setOverride('ouch', 1.6, 'slot'); }
    else if (p === 'tail') { jump(3); setOverride('boop', 1.4, 'tail'); }
    else if (p === 'eye') { blink = .01; sqV += 1.5; setOverride('ouch', 1.4, 'eye'); }
    else { sqV += 4; jump(1.8); setOverride('boop', 1.5, 'body'); onFx('hearts'); }
  }

  /* ---------- input ---------- */
  const ray = new Raycaster(), ndc = new Vector2();
  let rect = null;
  function ptr(e) { return { x: e.clientX, y: e.clientY }; }
  canvas.addEventListener('pointerdown', e => {
    dragging = { ...ptr(e), lastX: e.clientX, lastT: performance.now(), moved: 0, id: e.pointerId };
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - dragging.lastX, nowT = performance.now();
    dragging.moved += Math.abs(dx) + Math.abs(e.clientY - dragging.y);
    if (!reduce) {
      yaw += dx * .012;
      yawVel = clamp(dx * .012 / Math.max((nowT - dragging.lastT) / 1000, .008), -22, 22);
    }
    dragging.lastX = e.clientX; dragging.lastT = nowT;
  });
  const endDrag = e => {
    if (!dragging) return;
    if (dragging.moved < 7) {
      rect = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      poke(ray.intersectObjects(pickables, false)[0], e);
      yawVel = 0;
    }
    dragging = null; canvas.style.cursor = 'grab';
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', () => { dragging = null; canvas.style.cursor = 'grab'; });
  window.addEventListener('pointermove', e => {
    rect = canvas.getBoundingClientRect();
    lookT.x = clamp((e.clientX - (rect.left + rect.width / 2)) / 320, -1, 1);
    lookT.y = clamp(-(e.clientY - (rect.top + rect.height * .45)) / 320, -1, 1);
    lastPointer = time;
  }, { passive: true });

  function resize() {
    const w = Math.max(container.clientWidth, 200), h = Math.round(w * .7);
    renderer.setSize(w, h, false);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  resize();
  if (typeof ResizeObserver === 'function') new ResizeObserver(resize).observe(container);
  else window.addEventListener('resize', resize);

  /* ---------- frame ---------- */
  function step(dt) {
    time += dt;
    const ease = r => 1 - Math.exp(-r * dt);

    // mood scheduling
    if (override && time > override.until) { override = null; if (!fallen) pickNext(); }
    if (!override && !fallen && time > nextMoodAt) pickNext();
    if (!moodName) pickNext();

    // params
    for (const k in BASE) P[k] += (T[k] - P[k]) * ease(8);

    // look
    if (time - lastPointer > 4) { lookT.x = 0; lookT.y = 0; }
    const lt = lookOverride && time < lookOverride.until ? lookOverride : lookT;
    look.x += (lt.x - look.x) * ease(7); look.y += (lt.y - look.y) * ease(7);

    // blinking
    nextBlink -= dt;
    if (nextBlink < 0 && blink <= 0 && !flag('zzz')) { blink = .0001; nextBlink = rnd(2, 5.5); }
    if (blink > 0) { blink += dt / .16; if (blink >= 1) blink = 0; }
    const bm = blink > 0 ? 1 - Math.sin(blink * Math.PI) : 1;

    // eyes
    eyes.forEach(E => {
      const lidO = clamp((E.s < 0 ? P.lidL : P.lidR) * bm, 0, 1);
      E.lid.rotation.x = -1.55 + (1 - lidO) * 3.1;
      E.lidPivot.rotation.z = E.s * (E.s < 0 ? P.tiltL : P.tiltR);
      let ox = look.x * .035, oy = look.y * .03;
      if (P.away > .05) ox += P.away * .05 * 1; // glance aside
      if (flag('orbit')) { ox += Math.cos(time * 6) * .04; oy += Math.sin(time * 6) * .04; }
      E.rig.position.set(ox, oy, 0);
      E.rig.scale.setScalar(P.eye);
    });

    // mouth
    const m = P.mouth, mm = Math.abs(m) < .12 ? (m < 0 ? -.12 : .12) : m;
    arc.scale.set(1 + P.open * .25, -mm, 1);
    let open = P.open + (flag('chew') ? .28 * Math.abs(Math.sin(time * 13)) : 0);
    if (flag('zzz')) open += .06 * Math.sin(time * 2.2);
    hole.visible = open > .04;
    hole.scale.set(1 + open * .2, Math.max(.01, open * 1.3), .4);
    hole.position.y = -.03 - (m > 0 ? .02 : 0);
    cheekMat.opacity = P.blush * .6;

    // skin tint
    [[skin, SKIN], [skinD, SKIND], [inner, INNER]].forEach(([mt, base]) => mt.color.copy(base).lerp(RED, P.tint).lerp(PALE, P.pale));
    glassMats.forEach(g => g.uniforms.uTint.value.copy(GTINT).lerp(RED, P.tint * .8).lerp(PALE, P.pale));
    eyes.forEach(E => E.lid.material.color.copy(SKIN).lerp(RED, P.tint).lerp(PALE, P.pale));

    // ears
    ears.forEach((E, i) => {
      earFlick[i] = Math.max(0, earFlick[i] - dt * 2.2);
      const fl = Math.sin(earFlick[i] * 18) * earFlick[i] * .5;
      E.g.rotation.set(.45 - P.ear * .35 + fl, 0, -E.s * (.55 - P.ear * .3) + fl * E.s);
    });

    // tears
    tears.forEach((T2, i) => {
      const ph = (time * .8 + i * .5) % 1;
      T2.t.visible = P.tear > .08;
      T2.t.position.set(T2.s * .5, 1.05 - ph * .38, .92 - ph * .05);
      T2.t.material.opacity = P.tear * (1 - ph) * .9;
    });

    // tail
    tailG.rotation.y = Math.sin(time * (2 + P.tail * 2.2)) * clamp(P.tail / 3, 0, 1) * .6;

    // snout sniff
    sniffT -= dt; if (sniffT < 0) { snV += rnd(1.5, 3); sniffT = rnd(2.5, 6); }
    snV += (-160 * sn - 10 * snV) * dt; sn += snV * dt;
    snout.scale.set(1 + sn * .12, 1 + sn * .12, 1 - sn * .45); snout.scale.y *= .78; snout.scale.z *= .62 / 1;

    // rumble (hungry)
    if (flag('rumble')) { rumbleT -= dt; if (rumbleT < 0) { sqV += 2.2; onFx('grr'); rumbleT = rnd(1.6, 2.8); } }

    // fx emitters
    fxTimer -= dt;
    if (fxTimer < 0) {
      if (flag('zzz')) { onFx('zzz'); fxTimer = 1.1; }
      else if (flag('steam')) { onFx('steam'); fxTimer = .6; }
      else if (flag('stars')) { onFx('stars'); fxTimer = .7; }
      else if (flag('sweat')) { onFx('sweat'); fxTimer = .5; }
      else if (flag('hearts')) { onFx('hearts'); fxTimer = .35; }
      else { if (Math.random() < .1) onFx('sparkle'); fxTimer = .3; }
    }

    // jump / squash
    jv -= 22 * dt; jy += jv * dt;
    if (jy < 0) { if (jv < -3) sqV += -jv * .35; jy = 0; jv = 0; }
    sqV += (-140 * sq - 9 * sqV) * dt; sq += sqV * dt;
    const breathe = Math.sin(time * 2.2) * .014 * P.bob;
    body.scale.set(1 + sq * .3 - breathe * .5, 1 - sq * .55 + breathe, 1 + sq * .3 - breathe * .5);

    // fatness follows the fund
    const fatT = .88 + .26 * clamp(ctx.ratio, 0, 1);
    fat += (fatT - fat) * ease(2.5);
    pig.scale.set(fat, fat * .98, fat);
    pig.position.y = jy;
    pig.rotation.z = P.tilt + (flag('shake') ? Math.sin(time * 55) * .04 : 0);
    body.rotation.x = -look.y * .1;

    // faint / fall over
    fallT += ((fallen ? 1 : 0) - fallT) * ease(fallen ? 5 : 7);
    pivot.rotation.z = -1.5 * fallT;
    root.position.x = -.95 * fallT;

    // yaw spring (+ spin inertia)
    if (!dragging) {
      const target = -.25 + look.x * .4 + P.away * .85;
      const d = wrap(target - yaw);
      yawVel += (14 * d - 4.2 * yawVel) * dt;
      yaw += yawVel * dt;
    }
    yaw = wrap(yaw);
    root.rotation.y = yaw;

    // dizzy from wild spinning
    if (Math.abs(yawVel) > 9) spinTime += dt; else spinTime = 0;
    if (spinTime > .6 && !fallen && (!override || override.until - time < 1) && moodName !== 'dizzy' && moodName !== 'feast') {
      setOverride('dizzy', 3, 'dizzy'); spinTime = 0;
    }

    // shadow
    const sh = fat * (1 - clamp(jy, 0, 2) * .16) * (1 + fallT * .35);
    shadow.scale.set(sh, sh, sh);
    shadow.position.x = root.position.x + fallT * 1.0;
    shadow.material.opacity = .9 - clamp(jy, 0, 3) * .15;

    // liquid: rise/fall, slosh, bubbles
    rattle = Math.max(rattle - dt * 1.8, Math.min(1, Math.abs(yawVel) / 14));
    lvl += (lvlT - lvl) * ease(2.4);
    slvx += (-34 * slx - 2.6 * slvx - yawVel * .05 + (Math.random() - .5) * rattle * 3) * dt; slx += slvx * dt;
    slvz += (-34 * slz - 2.6 * slvz + sqV * .02 + (Math.random() - .5) * rattle * 3) * dt; slz += slvz * dt;
    const wx = slx + Math.sin(time * 1.7) * .02, wz = slz + Math.cos(time * 1.3) * .015;
    liquid.visible = lvl > -.15;
    liquidMat.uniforms.uLevel.value = lvl; liquidMat.uniforms.uSlX.value = wx; liquidMat.uniforms.uSlZ.value = wz;
    const kk = clamp((lvl - 1) / (.95 * .93), -.999, .999), cs = Math.sqrt(1 - kk * kk);
    surf.visible = lvl > .02;
    surf.position.y = lvl; surf.scale.set(LS[0] * cs * .995, 1, LS[2] * cs * .995);
    surf.rotation.set(-Math.atan(wz), 0, Math.atan(wx));
    bubbles.forEach(bb => {
      bb.y += bb.sp * dt; if (bb.y > lvl - .05 || bb.y < .1) bb.y = .1 + Math.random() * .2;
      bb.m.visible = lvl > .35;
      bb.m.position.set(bb.x + Math.sin(time * 2 + bb.ph) * .04, bb.y, bb.z);
    });
    for (let i = feeds.length - 1; i >= 0; i--) {
      const f = feeds[i]; f.v -= 11 * dt; f.m.position.y += f.v * dt;
      f.m.position.x += (0 - f.m.position.x) * Math.min(1, dt * 5);
      f.m.position.z += (-.1 - f.m.position.z) * Math.min(1, dt * 5);
      if (f.m.position.y < 3.1) f.m.rotation.y *= Math.max(0, 1 - dt * 10); else f.m.rotation.y += f.w * dt;
      if (f.m.position.y <= 2.02) { scene.remove(f.m); feeds.splice(i, 1); sqV += 1.4; slvx += rnd(-1.5, 1.5); }
    }

    // accessories
    const wantShades = flag('shades') ? 1 : 0, wantCrown = ctx.ratio >= 1 && ctx.available > 0 && !fallen ? 1 : 0;
    shadeT += (wantShades - shadeT) * ease(7); crownT += (wantCrown - crownT) * ease(5);
    shades.visible = shadeT > .02; shades.position.y = (1 - shadeT) * .9; shades.scale.setScalar(.6 + .4 * shadeT);
    crown.visible = crownT > .02; crown.scale.setScalar(Math.min(1.25, crownT * (1 + .25 * Math.sin(Math.min(crownT, 1) * Math.PI)))); crown.position.y = 1.8 + (1 - crownT) * .6;
    crown.rotation.z = Math.sin(time * 3) * .05 * crownT;

    // flying coins (world space)
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i], mm2 = c.m; c.t += dt;
      c.v.y -= 16 * dt;
      mm2.position.x += c.v.x * dt; mm2.position.y += c.v.y * dt; mm2.position.z += c.v.z * dt;
      if (!c.landed) mm2.rotation.y += c.w * dt;
      if (mm2.position.y < .2 && c.v.y < 0) {
        mm2.position.y = .2; c.v.y *= -.42; c.v.x *= .72; c.v.z *= .72;
        if (Math.abs(c.v.y) < 1.2) { c.v.y = 0; c.v.x = c.v.z = 0; c.landed = true; }
      }
      if (c.landed) { mm2.rotation.x += (Math.PI / 2 - mm2.rotation.x) * Math.min(1, dt * 10); mm2.position.y = .05; }
      if (c.t > 2.6) { const sc2 = clamp(1 - (c.t - 2.6) / .4, 0, 1); mm2.scale.setScalar(sc2); if (sc2 <= 0) { scene.remove(mm2); coins.splice(i, 1); } }
    }
  }

  let raf;
  function frame(t) {
    const now = t / 1000; const dt = Math.min(now - last, .05); last = now;
    step(dt);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  return {
    update(c) {
      ctx = { ...ctx, ...c };
      setLevel();
      if (fallen && ctx.available > 0) wake();
    },
    react,
    setCurrency(sym) {
      if (sym === currency) return;
      currency = sym; ctx.currency = sym;
      const old = coinFace.map; coinFace.map = coinTexture(sym.slice(0, 1)); coinFace.needsUpdate = true; if (old) old.dispose();
    },
    mood(name) { if (MOODS[name]) { override = null; applyMood(name); say(LINES[name] ? name : [name]); nextMoodAt = time + 8; } },
    destroy() { cancelAnimationFrame(raf); renderer.dispose(); canvas.remove(); }
  };
}
