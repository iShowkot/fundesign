import {
  Scene, PerspectiveCamera, WebGLRenderer, Group, Mesh, InstancedMesh, Object3D, SphereGeometry, CapsuleGeometry,
  ConeGeometry, TorusGeometry, BoxGeometry, CylinderGeometry, PlaneGeometry, MeshStandardMaterial, MeshPhysicalMaterial,
  MeshBasicMaterial, HemisphereLight, DirectionalLight, Color, CanvasTexture, Raycaster, Vector2, Vector3, SRGBColorSpace,
  DoubleSide, BackSide, PMREMGenerator, ACESFilmicToneMapping, PCFSoftShadowMap, Fog, RepeatWrapping
} from 'three';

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
/* Procedural "photo studio": textures, environment, backdrop          */
/* ------------------------------------------------------------------ */
function blurShape(g, color, blur, draw) {
  // soft shapes without ctx.filter (works in Safari): draw far off-canvas, shadow lands on-canvas
  g.save(); g.shadowColor = color; g.shadowBlur = blur; g.shadowOffsetX = 4000; g.fillStyle = color;
  g.translate(-4000, 0); draw(g); g.restore();
}

function makeBackdrop(W, H, horizonPx) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  // wall
  let gr = g.createLinearGradient(0, 0, 0, horizonPx);
  gr.addColorStop(0, '#efe6d8'); gr.addColorStop(1, '#cdbba0');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // window light, top-left
  gr = g.createRadialGradient(W * .12, H * .1, 10, W * .12, H * .1, W * .5);
  gr.addColorStop(0, 'rgba(255,253,245,1)'); gr.addColorStop(.45, 'rgba(255,250,235,.75)'); gr.addColorStop(1, 'rgba(255,250,235,0)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  blurShape(g, 'rgba(120,105,85,.55)', 18, q => q.fillRect(W * .13, 0, W * .012, horizonPx * .7)); // window mullion
  // curtain
  blurShape(g, 'rgba(214,201,178,.95)', 40, q => q.fillRect(W * .27, -40, W * .17, horizonPx + 40));
  blurShape(g, 'rgba(180,165,140,.5)', 30, q => q.fillRect(W * .33, 0, W * .03, horizonPx));
  // bookshelf, right
  blurShape(g, 'rgba(92,70,52,.95)', 26, q => q.fillRect(W * .62, H * .05, W * .5, horizonPx - H * .05));
  const shelfY = [H * .27, H * .5];
  shelfY.forEach(y => blurShape(g, 'rgba(70,50,36,1)', 10, q => q.fillRect(W * .62, y, W * .5, H * .025)));
  const palette = ['#7fa6a3', '#d1a64a', '#8a5a3c', '#b9503d', '#5d7a8c', '#e6d8bd', '#6e8a5b'];
  let seed = 7; const rr = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  [[H * .05, H * .27], [H * .295, H * .5], [H * .525, horizonPx - 8]].forEach(([y0, y1]) => {
    let x = W * .64;
    while (x < W * 1.02) {
      const w = W * (.018 + rr() * .03), h = (y1 - y0) * (.55 + rr() * .4);
      const col = palette[Math.floor(rr() * palette.length)];
      blurShape(g, col, 9, q => q.fillRect(x, y1 - h, w, h));
      x += w + 2;
    }
  });
  // bokeh
  for (let i = 0; i < 16; i++) {
    const x = rr() * W * .55, y = rr() * horizonPx * .8, r = 14 + rr() * 38;
    const bg = g.createRadialGradient(x, y, 0, x, y, r);
    bg.addColorStop(0, 'rgba(255,250,235,.28)'); bg.addColorStop(1, 'rgba(255,250,235,0)');
    g.fillStyle = bg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  // table / shelf top meeting the wall
  gr = g.createLinearGradient(0, horizonPx - H * .09, 0, horizonPx + 4);
  gr.addColorStop(0, 'rgba(110,80,56,0)'); gr.addColorStop(.6, 'rgba(120,88,62,.9)'); gr.addColorStop(1, '#8d6a4c');
  g.fillStyle = gr; g.fillRect(0, horizonPx - H * .09, W, H * .09 + 4);
  g.fillStyle = '#8d6a4c'; g.fillRect(0, horizonPx, W, H - horizonPx);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}

function makeWood(renderer) {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  let seed = 11; const rr = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const planks = 6, ph = S / planks;
  for (let p = 0; p < planks; p++) {
    const tone = rr();
    g.fillStyle = `hsl(${24 + tone * 6}, ${42 + tone * 10}%, ${34 + tone * 10}%)`;
    g.fillRect(0, p * ph, S, ph);
    for (let k = 0; k < 90; k++) {
      const y = p * ph + rr() * ph, amp = rr() * 3, ph0 = rr() * 6, f = .004 + rr() * .008;
      g.strokeStyle = rr() < .6 ? `rgba(60,32,14,${.05 + rr() * .16})` : `rgba(210,150,95,${.04 + rr() * .1})`;
      g.lineWidth = .6 + rr() * 2.4;
      g.beginPath();
      for (let x = 0; x <= S; x += 16) { const yy = y + Math.sin(x * f + ph0) * amp; x ? g.lineTo(x, yy) : g.moveTo(x, yy); }
      g.stroke();
    }
    g.fillStyle = 'rgba(30,15,6,.55)'; g.fillRect(0, p * ph, S, 2.5);
    g.fillStyle = 'rgba(255,220,170,.12)'; g.fillRect(0, p * ph + 3, S, 1.5);
  }
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.repeat.set(8, 8); return t;
}

function makeFelt() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); g.fillStyle = '#d6cbb8'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,250,240' : '120,105,85'},${Math.random() * .18})`; g.fillRect(Math.random() * 256, Math.random() * 256, 1.6, 1.6); }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}

function makeEnv(renderer) {
  const env = new Scene();
  const panel = (w, h, rgb, k, pos, rot) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ side: DoubleSide }));
    m.material.color.setRGB(rgb[0] * k, rgb[1] * k, rgb[2] * k); m.position.set(...pos); m.rotation.set(...rot); env.add(m); return m;
  };
  const room = new Mesh(new BoxGeometry(26, 13, 26), new MeshBasicMaterial({ side: BackSide }));
  room.material.color.setRGB(.5, .42, .34); room.position.y = 5; env.add(room);
  panel(40, 40, [.22, .14, .09], 1, [0, -1, 0], [-Math.PI / 2, 0, 0]);                         // wooden floor
  panel(7, 5.5, [1, .97, .9], 22, [-12.5, 5.5, 1], [0, Math.PI / 2, 0]);                       // big window
  const bar = (w, h, y, z) => { const b = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: '#1b140e', side: DoubleSide })); b.position.set(-12.4, y, z); b.rotation.y = Math.PI / 2; env.add(b); };
  bar(.18, 5.5, 5.5, 1); bar(7, .18, 5.5, 1);                                                    // window cross
  panel(9, 9, [1, .95, .85], 3.5, [0, 12.4, 0], [Math.PI / 2, 0, 0]);                             // ceiling softbox
  panel(6, 6, [1, .8, .6], 3, [12.5, 4, 2], [0, -Math.PI / 2, 0]);                              // warm bounce
  panel(12, 6, [.9, .95, 1], 1.6, [0, 4, 12.5], [0, Math.PI, 0]);                               // front fill
  const pm = new PMREMGenerator(renderer);
  const tex = pm.fromScene(env, .02).texture; pm.dispose();
  return tex;
}

/* ------------------------------------------------------------------ */
const COIN_TYPES = [
  { base: '#b8693d', hi: '#e8a574', lo: '#6a361c' },   // copper
  { base: '#c7ccd1', hi: '#f6f8fa', lo: '#7c848b' },   // silver
  { base: '#d8b04a', hi: '#fde58f', lo: '#86661a' }    // brass
];
function coinTextures(sym, t) {
  const S = 256, mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const a = mk(), g = a.getContext('2d');
  const gr = g.createRadialGradient(100, 90, 10, 128, 128, 140);
  gr.addColorStop(0, t.hi); gr.addColorStop(.5, t.base); gr.addColorStop(1, t.lo);
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  g.strokeStyle = t.lo; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 116, 0, TAU); g.stroke();
  g.strokeStyle = t.hi; g.lineWidth = 3; g.beginPath(); g.arc(128, 128, 100, 0, TAU); g.stroke();
  g.fillStyle = t.lo; g.font = '700 120px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(sym, 128, 136);
  g.fillStyle = t.hi; g.globalAlpha = .55; g.fillText(sym, 126, 133); g.globalAlpha = 1;
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .07})`; g.fillRect(Math.random() * S, Math.random() * S, 2, 2); }
  const b = mk(), h = b.getContext('2d');
  h.fillStyle = '#808080'; h.fillRect(0, 0, S, S);
  h.strokeStyle = '#fff'; h.lineWidth = 14; h.beginPath(); h.arc(128, 128, 116, 0, TAU); h.stroke();
  h.lineWidth = 4; h.beginPath(); h.arc(128, 128, 100, 0, TAU); h.stroke();
  h.fillStyle = '#fff'; h.font = '700 120px system-ui, sans-serif'; h.textAlign = 'center'; h.textBaseline = 'middle'; h.fillText(sym, 128, 136);
  const map = new CanvasTexture(a); map.colorSpace = SRGBColorSpace;
  return { map, bump: new CanvasTexture(b) };
}

/* ------------------------------------------------------------------ */
export function createPig(container, opts = {}) {
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const onSay = opts.onSay || (() => {});
  const onFx = opts.onFx || (() => {});
  const ASPECT = 1.5, FOV = 26, BGD = 40;

  const renderer = new WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.style.display = 'block'; canvas.style.touchAction = 'pan-y'; canvas.style.cursor = 'grab';
  canvas.setAttribute('aria-label', 'A glass piggy bank full of coins. Drag to spin it, tap to poke it.');
  container.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, ASPECT, .1, 200);
  camera.position.set(0, 1.25, 7.3);
  camera.lookAt(0, 1.2, 0);
  scene.add(camera); camera.updateMatrixWorld();

  scene.environment = makeEnv(renderer);
  scene.environmentIntensity = 1.0;
  scene.fog = new Fog('#8d6a4c', 11, 62);

  // backdrop glued to the camera so it always fills the frame
  const horizonNdc = new Vector3(0, 0, -62).project(camera).y;
  const horizonPx = Math.round((1 - (horizonNdc + 1) / 2) * 800);
  const bgMat = new MeshBasicMaterial({ map: makeBackdrop(1200, 800, horizonPx), fog: false, toneMapped: false, depthWrite: false });
  const bg = new Mesh(new PlaneGeometry(1, 1), bgMat);
  bg.position.set(0, 0, -BGD); bg.renderOrder = -10; camera.add(bg);

  // lights
  scene.add(new HemisphereLight('#fff4e6', '#7a5a40', .35));
  const key = new DirectionalLight('#fff0dc', 2.6); key.position.set(-6, 9, 5); key.target.position.set(0, 0, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 7; key.shadow.bias = -.0004;
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 2, far: 30 });
  if ('intensity' in key.shadow) key.shadow.intensity = .7;
  scene.add(key, key.target);

  // table + felt coaster
  const table = new Mesh(new PlaneGeometry(130, 130), new MeshStandardMaterial({ map: makeWood(renderer), roughness: .5, metalness: 0, envMapIntensity: .55 }));
  table.rotation.x = -Math.PI / 2; table.receiveShadow = true; scene.add(table);
  const felt = new Mesh(new CylinderGeometry(1.95, 1.95, .05, 64), new MeshStandardMaterial({ map: makeFelt(), roughness: 1, metalness: 0 }));
  felt.position.y = .025; felt.receiveShadow = true; scene.add(felt);

  /* ---------- materials ---------- */
  const WHITE = new Color('#ffffff'), TINT_RED = new Color('#ff9a8c'), TINT_PALE = new Color('#d9e6f2');
  const glass = new MeshPhysicalMaterial({
    color: '#ffffff', roughness: .03, metalness: 0, transmission: 1, thickness: .22, ior: 1.45,
    specularIntensity: 1, envMapIntensity: 1.5, attenuationColor: new Color('#d9f2e8'), attenuationDistance: 1.4,
    side: DoubleSide
  });
  const beadMat = new MeshPhysicalMaterial({ color: '#0b0707', roughness: .12, clearcoat: 1, clearcoatRoughness: .05 });
  const dark = new MeshStandardMaterial({ color: '#17100d', roughness: .35, envMapIntensity: .6 });

  /* ---------- rig ---------- */
  const PX = 1.0;
  const root = new Group(); scene.add(root);
  const pivot = new Group(); pivot.position.x = PX; root.add(pivot);
  const pig = new Group(); pig.position.x = -PX; pivot.add(pig);
  const body = new Group(); pig.add(body);
  const pickables = [];
  const part = (mesh, name, side) => { mesh.userData.part = name; mesh.userData.side = side || 0; mesh.castShadow = true; pickables.push(mesh); return mesh; };
  const gmesh = (geo, name, side) => part(new Mesh(geo, glass), name, side);

  const belly = gmesh(new SphereGeometry(1, 72, 54), 'body');
  belly.scale.set(1.15, .95, 1.05); belly.position.y = 1; body.add(belly);

  [[-.62, .55], [.62, .55], [-.62, -.5], [.62, -.5]].forEach(([x, z]) => {
    const f = gmesh(new CapsuleGeometry(.17, .08, 8, 20), 'body'); f.position.set(x, .26, z); body.add(f);
  });

  const snout = gmesh(new CylinderGeometry(.33, .36, .34, 48).rotateX(Math.PI / 2), 'snout');
  snout.position.set(0, .86, 1.04); body.add(snout);
  [-1, 1].forEach(s => {
    const n = new Mesh(new SphereGeometry(.055, 16, 12), dark); n.scale.set(.8, 1.3, .35); n.position.set(s * .12, .87, 1.205); body.add(n);
  });

  // eyes: glass bump with a black bead behind it
  const eyes = [-1, 1].map(s => {
    const g = new Group(); g.position.set(s * .46, 1.2, .9); g.rotation.set(-.2, s * .5, 0); body.add(g);
    const rig = new Group(); g.add(rig);
    const bead = part(new Mesh(new SphereGeometry(.075, 24, 18), beadMat), 'eye'); bead.position.z = -.02; rig.add(bead);
    const bump = gmesh(new SphereGeometry(.125, 32, 24), 'eye'); bump.scale.z = .7; g.add(bump);
    return { s, g, rig, bead };
  });

  const tearMat = new MeshStandardMaterial({ color: '#9fd8ff', transparent: true, opacity: 0, roughness: .1 });
  const tears = [-1, 1].map(s => { const t = new Mesh(new SphereGeometry(.045, 12, 10), tearMat.clone()); t.scale.y = 1.5; t.visible = false; body.add(t); return { t, s }; });

  const ears = [-1, 1].map(s => {
    const g = new Group(); g.position.set(s * .62, 1.74, .2); body.add(g);
    const e = gmesh(new ConeGeometry(.3, .5, 40), 'ear', s); e.scale.z = .36; e.position.y = .19; g.add(e);
    return { g, s };
  });

  const tailG = new Group(); tailG.position.set(0, 1.12, -1.03); body.add(tailG);
  const tailM = gmesh(new TorusGeometry(.11, .035, 14, 32, Math.PI * 1.7), 'tail'); tailM.rotation.y = Math.PI / 2; tailG.add(tailM);

  const slot = part(new Mesh(new BoxGeometry(.6, .05, .1), dark), 'slot'); slot.position.set(0, 1.945, -.1); body.add(slot);

  // sunglasses (smug) + gold crown (full)
  const shadeMat = new MeshPhysicalMaterial({ color: '#0e0a12', roughness: .08, metalness: .2, clearcoat: 1 });
  const shades = new Group(); body.add(shades);
  [-1, 1].forEach(sd => {
    const lens = new Mesh(new SphereGeometry(.2, 32, 20), shadeMat);
    lens.scale.set(1, .82, .34); lens.position.set(sd * .46, 1.2, .98); lens.rotation.set(-.2, sd * .5, 0); shades.add(lens);
  });
  const bridge = new Mesh(new BoxGeometry(.38, .045, .05), shadeMat); bridge.position.set(0, 1.23, 1.04); shades.add(bridge);
  shades.visible = false;

  const goldMat = new MeshStandardMaterial({ color: '#f0c13a', roughness: .22, metalness: 1, envMapIntensity: 1.6 });
  const crown = new Group(); crown.position.set(0, 1.8, .45); crown.rotation.x = .4; body.add(crown);
  crown.add(new Mesh(new CylinderGeometry(.3, .27, .13, 32), goldMat));
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU, sp = new Mesh(new ConeGeometry(.075, .2, 12), goldMat);
    sp.position.set(Math.cos(a) * .27, .16, Math.sin(a) * .27); crown.add(sp);
    const gem = new Mesh(new SphereGeometry(.035, 12, 10), new MeshPhysicalMaterial({ color: i % 2 ? '#ff3b6b' : '#3bb6ff', roughness: .05, clearcoat: 1 }));
    gem.position.set(Math.cos(a) * .27, .27, Math.sin(a) * .27); crown.add(gem);
  }
  crown.visible = false;

  /* ---------- coins ---------- */
  const coinGeo = new CylinderGeometry(.22, .22, .05, 48); coinGeo.rotateX(Math.PI / 2);
  let currency = opts.currency || '৳';
  const coinMats = COIN_TYPES.map(t => ({
    side: new MeshStandardMaterial({ color: t.base, metalness: .95, roughness: .32, envMapIntensity: 1.5 }),
    face: new MeshStandardMaterial({ color: '#ffffff', metalness: .92, roughness: .36, envMapIntensity: 1.5, bumpScale: 2.2 })
  }));
  function buildCoinTextures(sym) {
    COIN_TYPES.forEach((t, i) => {
      const { map, bump } = coinTextures(sym, t), f = coinMats[i].face;
      f.map?.dispose(); f.bumpMap?.dispose(); f.map = map; f.bumpMap = bump; f.needsUpdate = true;
    });
  }
  buildCoinTextures(currency.slice(0, 1));
  const coinMat = i => [coinMats[i].side, coinMats[i].face, coinMats[i].face];

  const coins = []; // world-space coins flying out of the slot
  function spitCoin() {
    if (coins.length > 26) return;
    const m = new Mesh(coinGeo, coinMat(Math.floor(Math.random() * 3)));
    m.castShadow = true;
    const wp = new Vector3(); slot.getWorldPosition(wp); wp.y += .08; m.position.copy(wp);
    const sgn = Math.random() < .5 ? -1 : 1;
    scene.add(m);
    coins.push({ m, t: 0, landed: false, w: rnd(-14, 14), v: { x: sgn * rnd(1.9, 2.8), y: rnd(4.6, 6), z: rnd(-.2, 1.1) } });
  }

  /* ---------- the pile of coins inside the glass (instanced) ---------- */
  const MAXC = 200;
  const slots = (() => {
    const out = [], sp = .37;
    let layer = 0;
    for (let y = .2; y < 1.8 && out.length < MAXC + 20; y += .085, layer++) {
      const k = (y - 1) / (.95 * .88);
      if (Math.abs(k) >= 1) continue;
      const rx = 1.15 * .88 * Math.sqrt(1 - k * k) - .2, rz = Math.min(1.05 * .88 * Math.sqrt(1 - k * k) - .2, .56);
      if (rx < .1 || rz < .1) continue;
      const row = [], off = (layer % 2) * sp / 2;
      for (let gx = -rx; gx <= rx; gx += sp) for (let gz = -rz; gz <= rz; gz += sp) {
        const x = gx + off + rnd(-.04, .04), z = gz + rnd(-.04, .04) - .32;
        if ((x / rx) ** 2 + ((z + .32) / rz) ** 2 <= 1) row.push({ x, y: y + rnd(0, .02), z, d: x * x + (z + .32) * (z + .32) + rnd(0, .1) });
      }
      row.sort((a, b) => a.d - b.d);
      out.push(...row);
    }
    return out.slice(0, MAXC);
  })();
  const insts = COIN_TYPES.map((_, i) => {
    const im = new InstancedMesh(coinGeo, coinMat(i), MAXC);
    im.frustumCulled = false; im.count = 0; body.add(im); return im;
  });
  const typeCount = [0, 0, 0];
  const dummy = new Object3D(); dummy.rotation.order = 'YXZ';
  const pile = slots.map((sl, i) => {
    const r = Math.random(), type = r < .5 ? 0 : r < .82 ? 1 : 2;
    return { sl, i, type, k: typeCount[type]++, st: 'off', v: 0, bounced: false, w: 0, vis: false,
      p: new Vector3(sl.x, sl.y, sl.z), r: { x: 0, y: 0, z: 0 },
      yaw: rnd(0, TAU), tx: rnd(-.32, .32), tz: rnd(-.12, .12) };
  });
  insts.forEach((im, t) => { im.count = typeCount[t]; });
  const dirty = [true, true, true];
  function write(c) {
    dummy.position.copy(c.p); dummy.rotation.set(c.r.x, c.r.y, c.r.z);
    dummy.scale.setScalar(c.vis ? 1 : 0); dummy.updateMatrix();
    insts[c.type].setMatrixAt(c.k, dummy.matrix); dirty[c.type] = true;
  }
  pile.forEach(write);
  let have = 0, rattle = 0, rattleOn = false, pileInit = false;
  const restRot = c => { c.r.x = c.tx + Math.PI / 2; c.r.y = c.yaw; c.r.z = c.tz; };
  function placeRest(c) { c.st = 'rest'; c.vis = true; c.p.set(c.sl.x, c.sl.y, c.sl.z); restRot(c); write(c); }
  function hide(c) { c.st = 'off'; c.vis = false; write(c); }
  function dropCoin(c) {
    if (c.i >= have || c.st !== 'pending') return;
    c.st = 'fall'; c.v = -1.5; c.bounced = false; c.w = rnd(8, 14); c.vis = true;
    c.p.set(rnd(-1, 1), rnd(4.2, 4.8), rnd(-.1, .4)); c.r.x = 0; c.r.y = rnd(0, TAU); c.r.z = 0; write(c);
  }
  function popCoin(c, spit) {
    if (c.i < have || c.st === 'off') return;
    hide(c); if (spit) spitCoin();
  }
  function syncPile() {
    const unit = (ctx.target > 0 ? ctx.target : (ctx.due * 4) || 100) / 130;
    let want = clamp(Math.round(ctx.available / unit), 0, pile.length);
    if (ctx.available > 0 && want < 1) want = 1;
    if (!pileInit) { pileInit = true; pile.forEach((c, i) => i < want ? placeRest(c) : hide(c)); have = want; return; }
    if (want > have) {
      const n = want - have, gap = clamp(1100 / n, 22, 110);
      for (let i = have; i < want; i++) { const c = pile[i]; c.st = 'pending'; setTimeout(() => dropCoin(c), (i - have) * gap); }
    } else if (want < have) {
      const n = have - want, gap = clamp(900 / n, 12, 70);
      for (let i = have - 1; i >= want; i--) {
        const c = pile[i], k = have - 1 - i;
        if (c.st === 'pending') { hide(c); continue; }
        setTimeout(() => popCoin(c, k < 8), k * gap);
      }
    }
    have = want;
  }

  /* ---------- state ---------- */
  let ctx = { ratio: 0, available: 0, members: 0, owing: [], due: 0, target: 0, currency, fmt: n => String(n) };
  const P = { ...BASE }, T = { ...BASE };
  let time = 0, last = performance.now() / 1000;
  let moodName = null, nextMoodAt = 0, override = null, fallen = false;
  let sq = 0, sqV = 0, jy = 0, jv = 0, sn = 0, snV = 0;
  const REST_YAW = -.5;
  let yaw = REST_YAW, yawVel = 0, spinTime = 0, dragging = null;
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
  function applyMood(name) { moodName = name; Object.assign(T, BASE, MOODS[name] || {}); }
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
      setTimeout(() => {
        const party = info.full || big;
        jump(party ? 6 : 3);
        if (party) {
          if (!reduce) yawVel += 13;
          setOverride('feast', 3.4, info.full ? 'full' : 'party', extra);
          for (let k = 1; k < 3; k++) setTimeout(() => jump(5), k * 520);
          for (let k = 0; k < 6; k++) setTimeout(() => onFx(k % 2 ? 'sparkle' : 'hearts'), k * 140);
        } else setOverride('feast', 2.4, 'feast', extra);
      }, 560);
    } else {
      jump(4.5); sqV -= 4; rattle = 1;
      const dead = ctx.available <= 0;
      setOverride('ouch', dead ? 1.3 : 3, big || dead ? 'ouchBig' : 'ouch', extra);
      if (dead) setTimeout(() => { if (ctx.available <= 0) fall(); }, 1300);
    }
  }
  function poke(hit) {
    const now = time;
    pokes = pokes.filter(t => now - t < 3.2); pokes.push(now);
    if (fallen) { wake(); return; }
    if (pokes.length >= 5) { pokes = []; setOverride('angry', 3.4, 'angry'); jump(4.5); onFx('steam'); onFx('steam'); return; }
    const p = hit ? hit.object.userData.part : 'body';
    rattle = Math.max(rattle, .8);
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
  canvas.addEventListener('pointerdown', e => {
    dragging = { x: e.clientX, y: e.clientY, lastX: e.clientX, lastT: performance.now(), moved: 0 };
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - dragging.lastX, nowT = performance.now();
    dragging.moved += Math.abs(dx) + Math.abs(e.clientY - dragging.y);
    if (!reduce) { yaw += dx * .012; yawVel = clamp(dx * .012 / Math.max((nowT - dragging.lastT) / 1000, .008), -22, 22); }
    dragging.lastX = e.clientX; dragging.lastT = nowT;
  });
  canvas.addEventListener('pointerup', e => {
    if (!dragging) return;
    if (dragging.moved < 7) {
      rect = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      poke(ray.intersectObjects(pickables, false)[0]); yawVel = 0;
    }
    dragging = null; canvas.style.cursor = 'grab';
  });
  canvas.addEventListener('pointercancel', () => { dragging = null; canvas.style.cursor = 'grab'; });
  window.addEventListener('pointermove', e => {
    rect = canvas.getBoundingClientRect();
    lookT.x = clamp((e.clientX - (rect.left + rect.width / 2)) / 320, -1, 1);
    lookT.y = clamp(-(e.clientY - (rect.top + rect.height * .5)) / 320, -1, 1);
    lastPointer = time;
  }, { passive: true });

  function resize() {
    const w = Math.max(container.clientWidth, 220), h = Math.round(w / ASPECT);
    renderer.setSize(w, h, false);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const vh = 2 * Math.tan(FOV * Math.PI / 360) * BGD;
    bg.scale.set(vh * camera.aspect, vh, 1);
  }
  resize();
  if (typeof ResizeObserver === 'function') new ResizeObserver(resize).observe(container);
  else window.addEventListener('resize', resize);

  /* ---------- frame ---------- */
  function step(dt) {
    time += dt;
    const ease = r => 1 - Math.exp(-r * dt);

    if (override && time > override.until) { override = null; if (!fallen) pickNext(); }
    if (!override && !fallen && time > nextMoodAt) pickNext();
    if (!moodName) pickNext();

    for (const k in BASE) P[k] += (T[k] - P[k]) * ease(8);

    if (time - lastPointer > 4) { lookT.x = 0; lookT.y = 0; }
    const lt = lookOverride && time < lookOverride.until ? lookOverride : lookT;
    look.x += (lt.x - look.x) * ease(7); look.y += (lt.y - look.y) * ease(7);

    nextBlink -= dt;
    if (nextBlink < 0 && blink <= 0 && !flag('zzz')) { blink = .0001; nextBlink = rnd(2, 5.5); }
    if (blink > 0) { blink += dt / .16; if (blink >= 1) blink = 0; }
    const bm = blink > 0 ? 1 - Math.sin(blink * Math.PI) : 1;

    // eyes: bead openness + gaze
    eyes.forEach(E => {
      const o = clamp((E.s < 0 ? P.lidL : P.lidR) * bm, 0, 1);
      let ox = look.x * .03, oy = look.y * .028;
      if (P.away > .05) ox += P.away * .04;
      if (flag('orbit')) { ox += Math.cos(time * 6) * .035; oy += Math.sin(time * 6) * .035; }
      E.rig.position.set(ox, oy, 0);
      E.bead.scale.set(P.eye, Math.max(.06, o) * P.eye, P.eye);
    });

    // glass tint reacts to mood (angry = flushed, faint = pale)
    glass.color.copy(WHITE).lerp(TINT_RED, P.tint * .8).lerp(TINT_PALE, P.pale);

    ears.forEach((E, i) => {
      earFlick[i] = Math.max(0, earFlick[i] - dt * 2.2);
      const fl = Math.sin(earFlick[i] * 18) * earFlick[i] * .5;
      E.g.rotation.set(.45 - P.ear * .35 + fl, 0, -E.s * (.55 - P.ear * .3) + fl * E.s);
    });

    tears.forEach((T2, i) => {
      const ph = (time * .8 + i * .5) % 1;
      T2.t.visible = P.tear > .08;
      T2.t.position.set(T2.s * .5, 1.05 - ph * .38, .9 - ph * .04);
      T2.t.material.opacity = P.tear * (1 - ph) * .85;
    });

    tailG.rotation.y = Math.sin(time * (2 + P.tail * 2.2)) * clamp(P.tail / 3, 0, 1) * .6;

    sniffT -= dt; if (sniffT < 0) { snV += rnd(1.5, 3); sniffT = rnd(2.5, 6); }
    snV += (-160 * sn - 10 * snV) * dt; sn += snV * dt;
    snout.scale.set(1 + sn * .1, 1 + sn * .1, 1 - sn * .3);

    if (flag('rumble')) { rumbleT -= dt; if (rumbleT < 0) { sqV += 2.2; rattle = Math.max(rattle, .4); onFx('grr'); rumbleT = rnd(1.6, 2.8); } }
    if (flag('chew') && Math.random() < dt * 7) sqV += .9;

    fxTimer -= dt;
    if (fxTimer < 0) {
      if (flag('zzz')) { onFx('zzz'); fxTimer = 1.1; }
      else if (flag('steam')) { onFx('steam'); fxTimer = .6; }
      else if (flag('stars')) { onFx('stars'); fxTimer = .7; }
      else if (flag('sweat')) { onFx('sweat'); fxTimer = .5; }
      else if (flag('hearts')) { onFx('hearts'); fxTimer = .35; }
      else { if (Math.random() < .08) onFx('sparkle'); fxTimer = .3; }
    }

    jv -= 22 * dt; jy += jv * dt;
    if (jy < 0) { if (jv < -3) { sqV += -jv * .25; rattle = Math.max(rattle, .6); } jy = 0; jv = 0; }
    sqV += (-140 * sq - 9 * sqV) * dt; sq += sqV * dt;
    const breathe = Math.sin(time * 2.2) * .012 * P.bob;
    body.scale.set(1 + sq * .22 - breathe * .5, 1 - sq * .4 + breathe, 1 + sq * .22 - breathe * .5);

    const fatT = .88 + .22 * clamp(ctx.ratio, 0, 1);
    fat += (fatT - fat) * ease(2.5);
    pig.scale.set(fat, fat * .98, fat);
    pig.position.y = jy + .05;
    pig.rotation.z = P.tilt + (flag('shake') ? Math.sin(time * 55) * .04 : 0);
    body.rotation.x = -look.y * .06;

    fallT += ((fallen ? 1 : 0) - fallT) * ease(fallen ? 5 : 7);
    pivot.rotation.z = -1.5 * fallT;
    root.position.x = -.95 * fallT;

    if (!dragging) {
      const target = REST_YAW + look.x * .4 + P.away * .85;
      const d = wrap(target - yaw);
      yawVel += (14 * d - 4.2 * yawVel) * dt;
      yaw += yawVel * dt;
    }
    yaw = wrap(yaw);
    root.rotation.y = yaw;

    if (Math.abs(yawVel) > 9) spinTime += dt; else spinTime = 0;
    if (spinTime > .6 && !fallen && (!override || override.until - time < 1) && moodName !== 'dizzy' && moodName !== 'feast') { setOverride('dizzy', 3, 'dizzy'); spinTime = 0; }

    // pile coins
    rattle = Math.max(rattle - dt * 1.8, Math.min(1, Math.abs(yawVel) / 14));
    for (let i = 0; i < pile.length; i++) {
      const c = pile[i];
      if (c.st === 'fall') {
        c.v -= 11 * dt; c.p.y += c.v * dt;
        if (c.p.y > 2.05) {
          c.p.x += (0 - c.p.x) * Math.min(1, dt * 5); c.p.z += (-.1 - c.p.z) * Math.min(1, dt * 5);
          if (c.p.y < 3.1) c.r.y *= Math.max(0, 1 - dt * 10); else c.r.y += c.w * dt;
        } else {
          const p = clamp((2.05 - c.p.y) / Math.max(.05, 2.05 - c.sl.y), 0, 1), q = p * p * (3 - 2 * p);
          c.p.x += (c.sl.x - c.p.x) * Math.min(1, dt * 9); c.p.z += (c.sl.z - c.p.z) * Math.min(1, dt * 9);
          c.r.x = (c.tx + Math.PI / 2) * q; c.r.y = c.yaw * q; c.r.z = c.tz * q;
        }
        if (c.p.y <= c.sl.y) {
          c.p.y = c.sl.y;
          if (!c.bounced && -c.v > 2.5) { c.v = -c.v * .28; c.bounced = true; sqV += .5; rattle = Math.max(rattle, .35); }
          else { placeRest(c); sqV += .9; continue; }
        }
        write(c);
      } else if (c.st === 'rest' && rattle > .01) {
        const ph = time * 38 + c.i * 1.7;
        c.p.y = c.sl.y + Math.max(0, Math.sin(ph)) * .05 * rattle;
        c.r.x = c.tx + Math.PI / 2 + Math.sin(ph * 1.3) * .22 * rattle;
        c.r.z = c.tz + Math.cos(ph * .9) * .15 * rattle;
        write(c);
      }
    }
    if (rattle > .01) rattleOn = true;
    else if (rattleOn) { rattleOn = false; pile.forEach(c => { if (c.st === 'rest') { c.p.y = c.sl.y; restRot(c); write(c); } }); }
    dirty.forEach((d, t) => { if (d) { insts[t].instanceMatrix.needsUpdate = true; dirty[t] = false; } });

    // accessories
    const wantShades = flag('shades') ? 1 : 0, wantCrown = ctx.ratio >= 1 && ctx.available > 0 && !fallen ? 1 : 0;
    shadeT += (wantShades - shadeT) * ease(7); crownT += (wantCrown - crownT) * ease(5);
    shades.visible = shadeT > .02; shades.position.y = (1 - shadeT) * .9; shades.scale.setScalar(.6 + .4 * shadeT);
    crown.visible = crownT > .02; crown.scale.setScalar(Math.min(1.25, crownT * (1 + .25 * Math.sin(Math.min(crownT, 1) * Math.PI)))); crown.position.y = 1.8 + (1 - crownT) * .6;
    crown.rotation.z = Math.sin(time * 3) * .05 * crownT;

    // flying coins (world space)
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i], m = c.m; c.t += dt;
      c.v.y -= 16 * dt;
      m.position.x += c.v.x * dt; m.position.y += c.v.y * dt; m.position.z += c.v.z * dt;
      if (!c.landed) m.rotation.y += c.w * dt;
      if (m.position.y < .25 && c.v.y < 0) {
        m.position.y = .25; c.v.y *= -.42; c.v.x *= .72; c.v.z *= .72;
        if (Math.abs(c.v.y) < 1.2) { c.v.y = 0; c.v.x = c.v.z = 0; c.landed = true; }
      }
      if (c.landed) { m.rotation.x += (Math.PI / 2 - m.rotation.x) * Math.min(1, dt * 10); m.position.y = .075; }
      if (c.t > 3) { const s2 = clamp(1 - (c.t - 3) / .4, 0, 1); m.scale.setScalar(s2); if (s2 <= 0) { scene.remove(m); coins.splice(i, 1); } }
    }
  }

  let raf, slowFrames = 0, seen = 0, scaled = false;
  function frame(t) {
    const now = t / 1000; const raw = now - last; const dt = Math.min(raw, .05); last = now;
    // adaptive quality: glass is expensive, so drop to 1x pixels on slow devices
    if (!scaled && ++seen > 20) { if (raw > .045) slowFrames++; if (seen > 80) { if (slowFrames > 30 && renderer.getPixelRatio() > 1) { renderer.setPixelRatio(1); resize(); } scaled = true; } }
    step(dt);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  return {
    update(c) { ctx = { ...ctx, ...c }; syncPile(); if (fallen && ctx.available > 0) wake(); },
    react,
    setCurrency(sym) { if (sym === currency) return; currency = sym; ctx.currency = sym; buildCoinTextures(sym.slice(0, 1)); },
    mood(name) { if (MOODS[name]) { override = null; applyMood(name); say(LINES[name] ? name : [name]); nextMoodAt = time + 8; } },
    destroy() { cancelAnimationFrame(raf); renderer.dispose(); canvas.remove(); }
  };
}
