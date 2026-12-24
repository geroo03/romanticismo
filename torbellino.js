// Final en 3D: un torbellino de rosas que cae hacia el centro, un corazón de rosas,
// las fotos en órbita y las frases girando de fondo. Lo usa index.html al tocar la rosa.
// Necesita three.js (r128). Si algo falla, index.html muestra el final en 2D.
window.crearTorbellino = function ({ lienzo, rosas, petalos, fotos, frases, alTocarFoto, alTerminar }) {
  const T = THREE, TAU = Math.PI * 2, FOV = 50, NIEBLA = '#6d1230';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 0.577;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const suave = t => t * t * (3 - 2 * t);
  const sale = t => 1 - Math.pow(1 - t, 3);
  const rebota = t => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2);

  const render = new T.WebGLRenderer({ canvas: lienzo, alpha: true, antialias: true, powerPreference: 'high-performance' });
  render.setClearColor(0, 0);
  const escena = new T.Scene(), camara = new T.PerspectiveCamera(FOV, 1, 0.5, 400);
  const chico = Math.min(innerWidth, innerHeight) < 600;

  /* ---------- Sprites de rosas y pétalos en una sola textura (4 x 2) ---------- */
  const hoja = document.createElement('canvas'); hoja.width = 1024; hoja.height = 512;
  const hg = hoja.getContext('2d');
  [...rosas, petalos[0], petalos[2], petalos[4]].forEach((im, i) =>
    hg.drawImage(im, (i % 4) * 256 + 6, (i >> 2) * 256 + 6, 244, 244));
  const atlas = new T.CanvasTexture(hoja); atlas.flipY = false;

  const U = { uT: { value: 0 }, uEscala: { value: 1 }, uAbre: { value: 0 }, uLatido: { value: 1 },
    uOnda: { value: 1 }, uAtlas: { value: atlas }, uNiebla: { value: new T.Color(NIEBLA) }, uDist: { value: 80 } };
  const FRAG = `
    uniform sampler2D uAtlas; uniform vec3 uNiebla;
    varying float vTile, vGiro, vPliegue, vLuz, vNiebla;
    void main() {
      vec2 c = gl_PointCoord - .5;
      float s = sin(vGiro), k = cos(vGiro);
      c = mat2(k, -s, s, k) * c; c.x /= vPliegue;
      if (abs(c.x) > .5 || abs(c.y) > .5) discard;
      vec4 t = texture2D(uAtlas, (vec2(mod(vTile, 4.), floor(vTile / 4.)) + c + .5) / vec2(4., 2.));
      if (t.a < .35) discard;
      gl_FragColor = vec4(mix(uNiebla, t.rgb * vLuz, vNiebla), t.a);
    }`;
  // aData: fase, sprite, velocidad de giro, tamaño
  const vert = (decl, cuerpo) => `
    attribute vec4 aData; ${decl}
    uniform float uT, uEscala, uAbre, uLatido, uOnda, uDist;
    varying float vTile, vGiro, vPliegue, vLuz, vNiebla;
    void main() {
      vec3 p = position; float tam = aData.w;
      vTile = aData.y; vGiro = aData.x + uT * aData.z; vPliegue = 1.; vLuz = 1.;
      ${cuerpo}
      vec4 mv = modelViewMatrix * vec4(p, 1.);
      vNiebla = clamp(1.25 - (-mv.z - uDist) / 70., .3, 1.);
      gl_PointSize = tam * uEscala / max(1., -mv.z);
      gl_Position = projectionMatrix * mv;
    }`;
  function puntos(n, llenar, extras, decl, cuerpo) {
    const g = new T.BufferGeometry(), pos = new Float32Array(n * 3), data = new Float32Array(n * 4);
    const ex = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const r = llenar(i); pos.set(r.p, i * 3); data.set(r.d, i * 4); ex.set(r.e, i * 3); }
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('aData', new T.BufferAttribute(data, 4));
    g.setAttribute(extras, new T.BufferAttribute(ex, 3));
    const m = new T.ShaderMaterial({ uniforms: U, vertexShader: vert(decl, cuerpo), fragmentShader: FRAG });
    m.alphaToCoverage = true;
    const o = new T.Points(g, m); o.frustumCulled = false; escena.add(o); return o;
  }
  const tono = () => { const r = Math.random(); return r < .34 ? 0 : r < .52 ? 1 : r < .72 ? 3 : r < .92 ? 2 : 4; };

  /* ---------- Disco: tres brazos en espiral que caen hacia el centro ---------- */
  puntos(chico ? 1500 : 2600, () => ({
    p: [0, 0, 0], d: [rnd(0, TAU), tono(), rnd(-.5, .5), Math.random() < .06 ? rnd(4.4, 5.6) : rnd(1.7, 3.5)],
    e: [Math.random(), Math.floor(rnd(0, 3)) / 3 * TAU + gauss() * .42, gauss()],
  }), 'aD', 'attribute vec3 aD;', `
      float k = fract(aD.x - uT * .02);
      float r = mix(5., 46., pow(k, .8));
      float a = aD.y + uT * .16 + 17. / (r * .32 + 2.);
      float abre = clamp(uAbre * 1.5 - k * .5, 0., 1.); abre = 1. - pow(1. - abre, 3.);
      float hondo = exp(-(r - 5.) / 7.);
      float onda = exp(-pow((r - uOnda * 60.) / 5., 2.)) * (1. - uOnda);
      r *= abre; a -= (1. - abre) * 4.;
      p = vec3(cos(a) * r, -12. + aD.z * (1. + r * .025) - 13. * hondo + onda * 7., sin(a) * r);
      tam *= smoothstep(0., .07, k) * smoothstep(1., .88, k) * (.2 + .8 * abre);
      vLuz = .78 + .3 * (1. - k) + onda * .4;`);

  /* ---------- Corazón de rosas: se arma desde el torbellino y late ---------- */
  const E = .8, ALTO = 7;
  puntos(chico ? 620 : 900, i => {
    const t = rnd(0, TAU), borde = i % 3 === 0, k = borde ? rnd(.95, 1.02) : Math.sqrt(Math.random()) * .93, s = Math.sin(t);
    const x = 16 * s * s * s * k * E, y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k * E + 2;
    const z = (Math.random() < .7 ? 1 : -1) * Math.sqrt(Math.max(0, 1 - k * k)) * 6.5 + gauss() * .5;
    const a = rnd(0, TAU), r = rnd(20, 60);
    return { p: [x, y, z], d: [rnd(0, TAU), borde ? (Math.random() < .75 ? 2 : 4) : (Math.random() < .5 ? 0 : 3), rnd(-.25, .25), borde ? rnd(2, 2.9) : rnd(2.9, 4.2)],
      e: [Math.cos(a) * r, rnd(-24, 10), Math.sin(a) * r] };
  }, 'aIni', 'attribute vec3 aIni;', `
      float f = clamp((uAbre - .35 - fract(aData.x * .159) * .25) / .4, 0., 1.); f = f * f * (3. - 2. * f);
      vec3 s = aIni; float g = (1. - f) * 3.; s.xz = mat2(cos(g), -sin(g), sin(g), cos(g)) * s.xz;
      vec3 h = position * uLatido;
      float d = length(h.xy), o = exp(-pow((d - uOnda * 40.) / 4., 2.)) * (1. - uOnda);
      h += normalize(h + .001) * o * 6.;
      p = mix(s, h, f); p.y += ${ALTO}.;
      tam *= f * uLatido; vLuz = .8 + .035 * position.z + o * .3;`);

  /* ---------- Pétalos que suben en remolino ---------- */
  puntos(chico ? 170 : 300, () => ({
    p: [0, 0, 0], d: [rnd(0, TAU), 5 + Math.floor(rnd(0, 3)), rnd(-1.2, 1.2), rnd(.8, 1.8)],
    e: [Math.random(), rnd(0, TAU), rnd(6, 34)],
  }), 'aD', 'attribute vec3 aD;', `
      float k = fract(aD.x + uT * .045);
      float a = aD.y + uT * .35 + k * 5., r = aD.z * (.45 + k * .75);
      p = vec3(cos(a) * r, -26. + k * 72., sin(a) * r);
      vPliegue = .3 + .7 * abs(sin(uT * 1.6 + aData.x));
      tam *= smoothstep(0., .1, k) * smoothstep(1., .85, k) * smoothstep(.3, .8, uAbre);`);

  /* ---------- Resplandor detrás del corazón ---------- */
  const rc = document.createElement('canvas'); rc.width = rc.height = 128;
  { const g = rc.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    q.addColorStop(0, 'rgba(255,190,205,.75)'); q.addColorStop(.4, 'rgba(255,110,145,.28)'); q.addColorStop(1, 'rgba(255,90,130,0)');
    g.fillStyle = q; g.fillRect(0, 0, 128, 128); }
  const brillo = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(rc), transparent: true, depthWrite: false, opacity: .6, blending: T.AdditiveBlending }));
  brillo.position.y = ALTO; brillo.renderOrder = 2; escena.add(brillo);

  /* ---------- Frases: anillos vistos desde adentro, siempre al fondo ---------- */
  const anillos = [];
  function hacerFrases() {
    const R = 44, vuelta = TAU * R, W = chico ? 2048 : 4096, px = W / vuelta, filas = 4;
    for (let f = 0; f < filas; f++) {
      const alto = chico ? 5.4 : 4.6, c = document.createElement('canvas'); c.width = W; c.height = 128;
      const g = c.getContext('2d'), esc = 128 / (alto * px);
      g.scale(1 / esc, 1); g.font = '700 84px Caveat,"Segoe Print",cursive'; g.textBaseline = 'middle'; g.textAlign = 'center';
      g.fillStyle = f % 2 ? '#ffd3dc' : '#fff4ef';
      const largo = W * esc, orden = frases.map((_, i) => frases[(i + f * 2) % frases.length]);
      const usadas = []; let suma = 0;
      for (let i = 0; i < 40; i++) { const t = orden[i % orden.length], w = g.measureText(t).width + 130; if (suma + w > largo) break; usadas.push([t, w]); suma += w; }
      const aire = (largo - suma) / Math.max(1, usadas.length); let x = 0;
      for (const [t, w] of usadas) { g.fillText(t, x + (w + aire) / 2, 66); g.fillText('♥', x + w + aire - 4, 66); x += w + aire; }
      const tex = new T.CanvasTexture(c); tex.wrapS = T.RepeatWrapping; tex.repeat.x = -1; tex.anisotropy = 4;
      const m = new T.Mesh(new T.CylinderGeometry(R, R, alto, 72, 1, true),
        new T.MeshBasicMaterial({ map: tex, side: T.BackSide, transparent: true, depthWrite: false, opacity: 0 }));
      m.userData = { v: (f % 2 ? -1 : 1) * rnd(.05, .075), f }; m.renderOrder = 1; escena.add(m); anillos.push(m);
    }
  }

  /* ---------- Fotos ---------- */
  const marcos = [];
  function hacerFotos() {
    fotos.forEach((f, i) => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 640;
      const g = c.getContext('2d'), im = f.im, w = 468, h = 540;
      g.fillStyle = '#fff8f4'; g.fillRect(0, 0, 512, 640);
      const e = Math.max(w / im.naturalWidth, h / im.naturalHeight), sw = w / e, sh = h / e;
      g.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) * .4, sw, sh, 22, 22, w, h);
      g.drawImage(rosas[i % 5], 206, 556, 100, 100);
      const tex = new T.CanvasTexture(c); tex.minFilter = T.LinearMipmapLinearFilter; tex.anisotropy = 4;
      const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: false }));
      s.userData = { i, foto: f }; s.scale.setScalar(.001); escena.add(s); marcos.push(s);
    });
  }

  /* ---------- Cámara, gestos y ciclo ---------- */
  let dist = 80, vertical = true, yaw = 0, pitch = 0, vy = 0, t = 0, inicio = 0, pr = 1, lento = 0, cuadros = 0;
  function medir() {
    const w = innerWidth, h = innerHeight; vertical = h > w;
    pr = Math.min(devicePixelRatio || 1, chico ? 2 : 1.75, pr === 1 && cuadros ? 1 : 9);
    render.setPixelRatio(pr); render.setSize(w, h, false);
    camara.aspect = w / h; camara.updateProjectionMatrix();
    const tan = Math.tan(FOV / 2 * Math.PI / 180);
    dist = Math.max(20 / (tan * camara.aspect), 62); U.uDist.value = dist;
    U.uEscala.value = h * pr / (2 * tan);
  }
  let baja = null, movio = 0;
  lienzo.style.touchAction = 'none';
  lienzo.addEventListener('pointerdown', e => { baja = [e.clientX, e.clientY]; movio = 0; try { lienzo.setPointerCapture(e.pointerId); } catch (_) {} });
  lienzo.addEventListener('pointermove', e => {
    if (!baja) return; const dx = e.clientX - baja[0], dy = e.clientY - baja[1]; baja = [e.clientX, e.clientY];
    movio += Math.abs(dx) + Math.abs(dy); vy = dx * .006; yaw += vy; pitch = clamp(pitch + dy * .003, -.35, .6);
  });
  const rayo = new T.Raycaster(), punto = new T.Vector2();
  lienzo.addEventListener('pointerup', e => {
    baja = null; if (movio > 10) return;
    punto.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); rayo.setFromCamera(punto, camara);
    const toque = rayo.intersectObjects(marcos)[0];
    toque ? alTocarFoto(toque.object.userData.foto) : U.uOnda.value = 0;
  });
  lienzo.addEventListener('pointercancel', () => { baja = null; });

  hacerFrases(); hacerFotos(); medir();

  return {
    medir,
    abrir() { t = 0; yaw = pitch = vy = 0; U.uAbre.value = 0; U.uOnda.value = 1; medir(); },
    cuadro(dt) {
      if (t < 6 && t + dt >= 6) alTerminar();
      t += dt; cuadros++;
      // si el teléfono no llega, baja la resolución una sola vez
      if (t > 2 && t < 6) { lento = mix(lento || dt, dt, .05); if (lento > .034 && pr > 1.01 && cuadros > 90) { pr = 1; medir(); } }
      U.uT.value += dt;
      const abre = clamp(t / 4.6); U.uAbre.value = abre;
      U.uOnda.value = Math.min(1, U.uOnda.value + dt / 1.3);
      const l = (t * 1.1) % 1; // dos golpes por latido
      const golpe = Math.exp(-Math.pow((l - .1) / .06, 2)) + .6 * Math.exp(-Math.pow((l - .32) / .07, 2));
      U.uLatido.value = 1 + .07 * golpe * suave(clamp((t - 3.5) / 1));
      brillo.scale.setScalar((58 + 12 * golpe) * sale(clamp((t - 1) / 3)) + .001);

      // la cámara nace dentro del torbellino, mirando desde arriba, y se aleja girando
      if (!baja) { yaw += vy; vy *= Math.exp(-dt * 3); yaw *= Math.exp(-dt * .35); pitch *= Math.exp(-dt * .5); }
      const e = suave(clamp(t / 5)), d = mix(16, dist, e), el = mix(1.35, vertical ? .36 : .3, e) + pitch;
      const az = mix(-3.2, 0, e) + yaw + Math.sin(t * .22) * .22 * e, my = vertical ? 2 : 0;
      camara.position.set(Math.sin(az) * Math.cos(el) * d, my + Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d);
      camara.lookAt(0, my, 0);

      const n = marcos.length, R = vertical ? 17 : 31, ancho = vertical ? 10.5 : 12.5;
      marcos.forEach((s, i) => {
        const m = clamp((t - 3 - i * .22) / .9), a = i / n * TAU + t * .2 + (1 - sale(m)) * 2.5, r = R * mix(.15, 1, sale(m));
        // en vertical forman una hélice: aprovechan el alto de la pantalla
        const alto = vertical ? (i ? mix(-4, 27, ((i * 3) % n) / Math.max(1, n - 1)) : 9) : i ? 5 + Math.sin(i * 2.4) * 7 : 5;
        s.position.set(Math.cos(a) * r, mix(-18, alto, sale(m)) + Math.sin(t * .8 + i) * .8, Math.sin(a) * r);
        s.material.rotation = Math.sin(t * .6 + i * 1.7) * .09;
        const k = Math.max(.001, rebota(m)) * ancho * (i ? 1 : 1.3); // la primera es la foto destacada
        s.scale.set(k, k * 1.25, 1); s.visible = m > 0;
        const lejos = clamp(.78 + .22 * Math.sin(a), .55, 1); s.material.color.setScalar(lejos);
      });
      const filas = vertical ? [39, 30, 21, -30] : [29, 21, 12, 3];
      anillos.forEach((m, i) => { m.rotation.y += m.userData.v * dt; m.position.y = filas[i]; m.material.opacity = .85 * clamp((t - 3.4 - i * .35) / 1.4); });
      render.render(escena, camara);
    },
  };
};
