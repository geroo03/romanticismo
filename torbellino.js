// La escena 3D de toda la página: un torbellino de rosas que gira desde la entrada hasta la carta.
// Al deslizar, las fotos salen de su centro y cada una va armando el corazón; al final salen todas juntas.
// Necesita three.js (r128). Si algo falla, index.html usa la versión en 2D.
window.crearTorbellino = function ({ lienzo, zona, rosas, petalos, frases, alTocarFoto, alTerminar }) {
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

  const U = { uT: { value: 0 }, uEscala: { value: 1 }, uAbre: { value: 0 }, uForma: { value: 0 }, uBoom: { value: 9 }, uLatido: { value: 1 },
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
    uniform float uT, uEscala, uAbre, uForma, uBoom, uLatido, uOnda, uDist;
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
  const capas = [];
  function puntos(n, llenar, extras, decl, cuerpo) {
    const g = new T.BufferGeometry(), pos = new Float32Array(n * 3), data = new Float32Array(n * 4);
    const ex = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const r = llenar(i); pos.set(r.p, i * 3); data.set(r.d, i * 4); ex.set(r.e, i * 3); }
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('aData', new T.BufferAttribute(data, 4));
    g.setAttribute(extras, new T.BufferAttribute(ex, 3));
    const m = new T.ShaderMaterial({ uniforms: U, vertexShader: vert(decl, cuerpo), fragmentShader: FRAG });
    m.alphaToCoverage = true;
    const o = new T.Points(g, m); o.frustumCulled = false; o.userData.n = n; escena.add(o); capas.push(o); return o;
  }
  const tono = () => { const r = Math.random(); return r < .34 ? 0 : r < .52 ? 1 : r < .72 ? 3 : r < .92 ? 2 : 4; };

  /* ---------- Disco: tres brazos en espiral que caen hacia el centro ---------- */
  puntos(chico ? 1200 : 2600, () => ({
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
  const corazonRosas = puntos(chico ? 540 : 900, i => {
    const t = rnd(0, TAU), borde = i % 3 === 0, k = borde ? rnd(.95, 1.02) : Math.sqrt(Math.random()) * .93, s = Math.sin(t);
    const x = 16 * s * s * s * k * E, y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k * E + 2;
    const z = (Math.random() < .7 ? 1 : -1) * Math.sqrt(Math.max(0, 1 - k * k)) * 6.5 + gauss() * .5;
    const a = rnd(0, TAU), r = rnd(20, 60);
    return { p: [x, y, z], d: [rnd(0, TAU), borde ? (Math.random() < .75 ? 2 : 4) : (Math.random() < .5 ? 0 : 3), rnd(-.25, .25), borde ? rnd(2, 2.9) : rnd(2.9, 4.2)],
      e: [Math.cos(a) * r, rnd(-24, 10), Math.sin(a) * r] };
  }, 'aIni', 'attribute vec3 aIni;', `
      float f = clamp((uForma * 1.25 - fract(aData.x * .159)) / .25, 0., 1.); f = f * f * (3. - 2. * f);
      vec3 s = aIni; float g = (1. - f) * 3.; s.xz = mat2(cos(g), -sin(g), sin(g), cos(g)) * s.xz;
      vec3 h = position * uLatido;
      float d = length(h.xy), o = exp(-pow((d - uOnda * 40.) / 4., 2.)) * (1. - uOnda);
      h += normalize(h + .001) * o * 6.;
      p = mix(s, h, f); p.y += ${ALTO}.;
      tam *= f * uLatido; vLuz = .8 + .035 * position.z + o * .3;`);

  /* ---------- Estallido: rosas que salen del corazón al tocar la última flor ---------- */
  const estallido = puntos(chico ? 340 : 700, () => {
    const u = rnd(-1, 1), a = rnd(0, TAU), s = Math.sqrt(1 - u * u), v = rnd(18, 85);
    return { p: [0, 0, 0], d: [rnd(0, TAU), Math.random() < .3 ? 5 + Math.floor(rnd(0, 3)) : tono(), rnd(-3, 3), rnd(1.6, 4)],
      e: [s * Math.cos(a) * v, u * v + 12, s * Math.sin(a) * v] };
  }, 'aV', 'attribute vec3 aV;', `
      p = aV * (1. - exp(-1.7 * uBoom)); p.y += ${ALTO}. - 3.2 * uBoom * uBoom;
      tam *= smoothstep(0., .12, uBoom) * smoothstep(5., 3., uBoom);`);

  /* ---------- Pétalos que suben en remolino ---------- */
  puntos(chico ? 130 : 300, () => ({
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
      const tex = new T.CanvasTexture(c); tex.wrapS = T.RepeatWrapping; tex.repeat.x = -1; tex.anisotropy = 4; render.initTexture(tex);
      const m = new T.Mesh(new T.CylinderGeometry(R, R, alto, 72, 1, true),
        new T.MeshBasicMaterial({ map: tex, side: T.BackSide, transparent: true, depthWrite: false, opacity: 0 }));
      m.userData = { v: (f % 2 ? -1 : 1) * rnd(.05, .075), f }; m.renderOrder = 1; escena.add(m); anillos.push(m);
    }
  }

  /* ---------- Fotos ---------- */
  const marcos = [];
  function agregarFoto(i, im, texto) { // 0 = la destacada
    if (marcos[i]) return;
    const K = 1.5, c = document.createElement('canvas'); c.width = 512 * K; c.height = 640 * K;
    const g = c.getContext('2d'), w = 472, h = 520; g.scale(K, K);
    g.fillStyle = '#fff8f4'; g.fillRect(0, 0, 512, 640);
    const e = Math.max(w / im.naturalWidth, h / im.naturalHeight), sw = w / e, sh = h / e;
    g.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) * .4, sw, sh, 20, 20, w, h);
    g.fillStyle = '#4a0d22'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let f = 50; do g.font = `700 ${f}px Caveat,"Segoe Print",cursive`; while (g.measureText(texto).width > 470 && --f > 24);
    g.fillText(texto, 256, 590);
    const tex = new T.CanvasTexture(c); tex.minFilter = T.LinearFilter; tex.generateMipmaps = false;
    render.initTexture(tex); // sube a la placa ahora, no cuando aparece: evita el tirón
    const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: false }));
    s.userData = { im }; s.visible = false; s.scale.setScalar(.001); escena.add(s); marcos[i] = s;
  }

  /* ---------- Cámara, gestos y ciclo ---------- */
  let dist = 80, vertical = true, yaw = 0, pitch = 0, vy = 0, t = 0, tf = -1, pr = 0, tope = 9, nivel = 0, lento = 0, cuadros = 0, comido = 0;
  const cam = { d: 60, el: 1.2, az: -1.5 }, delante = new T.Vector3(), lado = new T.Vector3(), foco = new T.Vector3();
  function medir() {
    const w = lienzo.clientWidth, h = lienzo.clientHeight; vertical = h > w;
    pr = Math.min(devicePixelRatio || 1, chico ? 1.5 : 1.75, tope);
    render.setPixelRatio(pr); render.setSize(w, h, false);
    camara.aspect = w / h; camara.updateProjectionMatrix();
    const tan = Math.tan(FOV / 2 * Math.PI / 180);
    dist = Math.max(20 / (tan * camara.aspect), 62); U.uDist.value = dist;
    U.uEscala.value = h * pr / (2 * tan);
  }
  let baja = null, movio = 0;
  zona.style.touchAction = 'none';
  zona.addEventListener('pointerdown', e => { if (tf < 0 || e.target !== zona) return; baja = [e.clientX, e.clientY]; movio = 0; try { zona.setPointerCapture(e.pointerId); } catch (_) {} });
  zona.addEventListener('pointermove', e => {
    if (!baja) return; const dx = e.clientX - baja[0], dy = e.clientY - baja[1]; baja = [e.clientX, e.clientY];
    movio += Math.abs(dx) + Math.abs(dy); vy = dx * .006; yaw += vy; pitch = clamp(pitch + dy * .003, -.35, .6);
  });
  const rayo = new T.Raycaster(), punto = new T.Vector2();
  zona.addEventListener('pointerup', e => {
    if (!baja) return; baja = null; if (movio > 10) return;
    punto.set(e.clientX / lienzo.clientWidth * 2 - 1, 1 - e.clientY / lienzo.clientHeight * 2); rayo.setFromCamera(punto, camara);
    const toque = rayo.intersectObjects(marcos.filter(Boolean))[0];
    toque ? alTocarFoto(toque.object.userData.im) : U.uOnda.value = 0;
  });
  zona.addEventListener('pointercancel', () => { baja = null; });

  hacerFrases(); medir();

  return {
    medir, agregarFoto,
    abrir() { tf = 0; yaw = pitch = vy = 0; U.uOnda.value = 0; U.uBoom.value = 0; },
    cerrar() { tf = -1; baja = null; yaw = pitch = vy = 0; },
    // altura del corazón en la pantalla (px), para poner la última rosa justo en su centro
    corazon() { foco.set(0, ALTO + 1, 0).project(camara); return (1 - foco.y) / 2 * lienzo.clientHeight; },
    // puerta: pantalla de entrada; p: foto que está al frente (con decimales); n: cuántas hay; v: velocidad del scroll
    cuadro(dt, { puerta, p, n, v }) {
      const fin = tf >= 0;
      if (fin) { if (tf < 5 && tf + dt >= 5) alTerminar(); tf += dt; }
      t += dt; cuadros++;
      // si no llega a ~48 cuadros por segundo: baja la resolución, después saca rosas y por último baja otra vez
      lento = mix(lento || dt, dt, .05);
      if (lento > .021 && cuadros > 50 && nivel < 3) {
        nivel++; cuadros = 0; lento = 0;
        if (nivel === 2) capas.forEach(o => o.geometry.setDrawRange(0, Math.floor(o.userData.n * .65)));
        else { tope = nivel === 1 ? 1.25 : 1; medir(); }
      }
      U.uT.value += dt * (1 + Math.min(4, Math.abs(v) * 2.2)); // deslizar acelera el remolino
      U.uAbre.value = clamp(t / 3.2);
      U.uOnda.value = Math.min(1, U.uOnda.value + dt / 1.3);
      U.uBoom.value = Math.min(9, U.uBoom.value + dt);
      const forma = fin ? 1 : clamp((p - .35) / Math.max(1, n - .5)), k7 = 1 - Math.exp(-dt * 5);
      U.uForma.value = mix(U.uForma.value, forma, k7);
      corazonRosas.visible = U.uForma.value > .004; estallido.visible = U.uBoom.value < 5; // lo que no se ve, no se dibuja
      const listo = suave(clamp((U.uForma.value - .8) / .2)), l = (t * 1.1) % 1; // dos golpes por latido
      const golpe = Math.exp(-Math.pow((l - .1) / .06, 2)) + .6 * Math.exp(-Math.pow((l - .32) / .07, 2));
      U.uLatido.value = 1 + .07 * golpe * listo;
      brillo.scale.setScalar(34 + 26 * U.uForma.value + 12 * golpe * listo);

      // cada foto que entra al corazón deja una onda en las rosas
      const van = Math.floor(clamp(p - .7, -1, n - 1)); if (!fin && van > comido) U.uOnda.value = 0; comido = van;

      // cámara: desde la entrada se mira el remolino por dentro; al deslizar baja y lo rodea
      if (!baja) { yaw += vy; vy *= Math.exp(-dt * 3); yaw *= Math.exp(-dt * .35); pitch *= Math.exp(-dt * .5); }
      const s = clamp((p + .9) / n), cierre = clamp(p - n + 2);
      const D = puerta ? dist * .62 : fin ? dist * (1 - .5 * Math.exp(-Math.pow((tf - .5) / .45, 2))) : dist * mix(.86, 1, s);
      const EL = puerta ? 1.12 : fin ? (vertical ? .36 : .3) : mix(.62, .33, s);
      const AZ = puerta ? -.9 : fin ? Math.sin(tf * .22) * .22 : Math.sin(p * 1.25 + 1.1) * .5 * (1 - cierre);
      const kc = 1 - Math.exp(-dt * (fin ? 4 : 1.9));
      cam.d = mix(cam.d, D, kc); cam.el = mix(cam.el, EL, kc); cam.az = mix(cam.az, AZ, kc);
      const el = cam.el + pitch, az = cam.az + yaw, my = vertical ? 2 : 0;
      camara.position.set(Math.sin(az) * Math.cos(el) * cam.d, my + Math.sin(el) * cam.d, Math.cos(az) * Math.cos(el) * cam.d);
      camara.lookAt(0, my, 0); camara.updateMatrixWorld();

      const tan = Math.tan(FOV / 2 * Math.PI / 180), cerca = cam.d * .42, altoV = 2 * tan * cerca, anchoV = altoV * camara.aspect;
      const grande = Math.min(anchoV * .8, altoV * .66 / 1.25);
      camara.getWorldDirection(delante); lado.setFromMatrixColumn(camara.matrixWorld, 0);
      foco.copy(camara.position).addScaledVector(delante, cerca);
      const total = marcos.length, R = vertical ? 17 : 31, ancho = vertical ? 10.5 : 12.5;
      marcos.forEach((f, i) => {
        if (fin) { // todas juntas, en órbita alrededor del corazón
          const m = clamp((tf - .5 - i * .2) / 1), a = i / total * TAU + tf * .2 + (1 - sale(m)) * 2.5, r = R * sale(m);
          // en vertical forman una hélice: aprovechan el alto de la pantalla
          const y = vertical ? (i ? mix(-4, 27, ((i * 3) % total) / Math.max(1, total - 1)) : 9) : i ? 5 + Math.sin(i * 2.4) * 7 : 5;
          f.position.set(Math.cos(a) * r, mix(ALTO, y, sale(m)) + Math.sin(t * .8 + i) * .8, Math.sin(a) * r);
          f.material.rotation = Math.sin(t * .6 + i * 1.7) * .09;
          const k = Math.max(.001, rebota(m)) * ancho * (i ? 1 : 1.3); // la primera es la foto destacada
          f.scale.set(k, k * 1.25, 1); f.visible = m > 0; f.renderOrder = 0; f.material.depthTest = true; f.material.transparent = false;
          f.material.color.setScalar(clamp(.78 + .22 * Math.sin(a), .55, 1)); return;
        }
        // al deslizar: sube en espiral desde el fondo del remolino, se queda al frente y entra al corazón
        const u = p - (i - 1), e = suave(clamp(1 - Math.abs(u))), sale1 = u > 0;
        f.visible = i > 0 && !puerta && e > .002; if (!f.visible) return;
        const vuelta = (1 - e) * 4.2, r = Math.sin(Math.PI * e) * cerca * .34;
        f.position.set(0, sale1 ? ALTO : -20, 0).lerp(foco, e)
          .addScaledVector(lado, Math.sin(vuelta) * r).addScaledVector(camara.up, (1 - Math.cos(vuelta)) * r * .3);
        f.scale.set(1, 1.25, 1).multiplyScalar(mix(sale1 ? .4 : 1.5, grande, e * e) + .001);
        f.material.rotation = (sale1 ? 1 : -1) * (1 - e) * 1.6 + Math.sin(t * .9 + i) * .02 + clamp(v * .05, -.12, .12);
        f.material.depthTest = e < .5; f.material.transparent = e >= .5; // al frente se dibuja encima de todo
        f.renderOrder = e < .5 ? 0 : 5; f.material.color.setScalar(1);
      });
      const filas = vertical ? [39, 30, 21, -30] : [29, 21, 12, 3];
      anillos.forEach((m, i) => { m.rotation.y += m.userData.v * dt; m.position.y = filas[i];
        m.material.opacity = mix(m.material.opacity, fin && tf > 1 + i * .35 ? .85 : 0, 1 - Math.exp(-dt * 2.5)); m.visible = m.material.opacity > .01; });
      render.render(escena, camara);
    },
  };
};
