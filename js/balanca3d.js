/* Balança da justiça em 3D (three.js) — GUARDADA, não usada na página hoje.
   Para voltar a usar:
   1. no HTML, dentro da seção desejada:  <canvas id="scale3d" role="img" aria-label="Balança da justiça"></canvas>
   2. antes deste arquivo:                <script src="js/three.min.js"></script>
   3. este bloco espera, no mesmo escopo, $, clamp, lerp, mouse (posição do cursor) e .hero como contêiner;
      a cada quadro chame scale3d.frame(performance.now(), progresso0a1) e, no resize, scale3d.resize().
   Estilos usados (eram do index.html):
   #scale3d { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; transition: opacity 1.8s; }
   #scale3d.on { opacity: 1; }
*/
  /* =====================================================================
     BALANÇA DA JUSTIÇA EM 3D (three.js)
     Latão polido sob luz de estúdio. O travessão oscila e se equilibra;
     o cursor inclina a balança, que sempre volta ao centro.
     ===================================================================== */
  const hero = $(".hero"), canvas = $("#scale3d");
  const scale3d = (() => {
    let ok = false;
    try { ok = !!window.THREE && !!(canvas.getContext("webgl2") || canvas.getContext("webgl")); } catch (e) {}
    if (!ok) return null;
    const T = THREE;
    let renderer;
    try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" }); } catch (e) { return null; }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;

    // estúdio escuro com faixas de luz quente: são elas que desenham o brilho no latão
    const studio = new T.Scene();
    studio.background = new T.Color(0x0b1522);
    const box = (w, h, k, pos, tint = 0xffffff) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(tint).multiplyScalar(k), side: T.DoubleSide })); m.position.set(...pos); m.lookAt(0, 1.6, 0); studio.add(m); };
    box(1.6, 10, 9, [-6, 3, 3], 0xffe2b8);
    box(1.0, 10, 6, [6, 3, 2], 0xfff0dc);
    box(9, 3, 2.2, [0, 9, 0]);
    box(3, 8, 1.4, [0, 3, -7], 0x9fb6d6);
    box(14, 14, .25, [0, -1, 0], 0x6e5a40);
    const pmrem = new T.PMREMGenerator(renderer);
    const scene = new T.Scene();
    scene.environment = pmrem.fromScene(studio, 0.02).texture;
    const camera = new T.PerspectiveCamera(30, 1, .05, 100);

    const key = new T.SpotLight(0xffe7c4, 60, 30, .5, .6, 1.4);
    key.position.set(-3.5, 8, 4.5); key.target.position.set(0, 1.4, 0); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0003; key.shadow.radius = 4;
    scene.add(key, key.target);
    scene.add(new T.HemisphereLight(0x9fb6d6, 0x2a2015, .35));

    const floor = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ opacity: .45 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

    // materiais: latão polido, latão envelhecido e pedestal de mármore negro
    const tex = (() => { const c = document.createElement("canvas"); c.width = 8; c.height = 512; const g = c.getContext("2d"); for (let y = 0; y < 512; y++) { const v = 120 + Math.random() * 70; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, 8, 1); } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t; })();
    const brass = new T.MeshPhysicalMaterial({ color: 0xd9b26a, metalness: 1, roughness: .22, roughnessMap: tex, clearcoat: .4, clearcoatRoughness: .2, envMapIntensity: 1.2 });
    const brassOld = new T.MeshPhysicalMaterial({ color: 0xa88449, metalness: 1, roughness: .36, envMapIntensity: 1.0 });
    const marbleTex = (() => {
      const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d");
      g.fillStyle = "#0d0f12"; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(214,200,170,${.03 + Math.random() * .1})`; g.lineWidth = .5 + Math.random() * 1.8; g.beginPath(); let x = Math.random() * 512, y = Math.random() * 512; g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (Math.random() - .3) * 90; y += (Math.random() - .5) * 70; g.lineTo(x, y); } g.stroke(); }
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; return t;
    })();
    const marble = new T.MeshPhysicalMaterial({ map: marbleTex, roughness: .3, metalness: 0, clearcoat: .6, clearcoatRoughness: .18, envMapIntensity: .35 });

    const all = new T.Group(); scene.add(all);
    const lathe = (pts, mat, seg = 96) => { const m = new T.Mesh(new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg), mat); m.castShadow = true; m.receiveShadow = true; return m; };

    // pedestal de mármore + base torneada em latão
    const plinth = new T.Mesh(new T.CylinderGeometry(1.15, 1.2, .26, 96), marble); plinth.position.y = .13; plinth.castShadow = plinth.receiveShadow = true; all.add(plinth);
    const base = lathe([[0, .26], [.86, .26], [.86, .3], [.78, .33], [.74, .4], [.52, .46], [.46, .54], [.3, .6], [.2, .7], [.16, .82], [.12, .9], [0, .9]], brass); all.add(base);
    // coluna com anéis
    const column = lathe([[0, .88], [.1, .88], [.085, 1.0], [.075, 2.6], [.1, 2.66], [.0, 2.66]], brass, 64); all.add(column);
    [1.05, 1.9, 2.55].forEach((y) => { const r = new T.Mesh(new T.TorusGeometry(.095, .022, 16, 48), brass); r.rotation.x = Math.PI / 2; r.position.y = y; r.castShadow = true; all.add(r); });
    const capital = lathe([[0, 2.64], [.16, 2.66], [.2, 2.72], [.14, 2.8], [.06, 2.83], [0, 2.83]], brass, 64); all.add(capital);
    const PIVOT_Y = 2.9;
    const finial = new T.Mesh(new T.SphereGeometry(.085, 32, 20), brass); finial.position.y = 3.12; finial.castShadow = true; all.add(finial);
    const spire = new T.Mesh(new T.ConeGeometry(.04, .2, 24), brass); spire.position.y = 3.27; all.add(spire);
    const fork = new T.Mesh(new T.TorusGeometry(.11, .018, 12, 40, Math.PI), brass); fork.position.y = PIVOT_Y; fork.rotation.z = 0; all.add(fork);

    // travessão (gira no pivô)
    const beam = new T.Group(); beam.position.y = PIVOT_Y; all.add(beam);
    const ARM = 1.32;
    const half = (s) => { const g = new T.CylinderGeometry(.026, .05, ARM, 32); g.rotateZ(Math.PI / 2 * s); g.translate(s * ARM / 2, 0, 0); const m = new T.Mesh(g, brass); m.castShadow = true; return m; };
    beam.add(half(1), half(-1));
    const hub = new T.Mesh(new T.CylinderGeometry(.075, .075, .07, 32), brass); hub.rotation.x = Math.PI / 2; beam.add(hub);
    const hubRing = new T.Mesh(new T.TorusGeometry(.075, .012, 10, 32), brassOld); hubRing.position.z = .04; beam.add(hubRing);
    [-1, 1].forEach((s) => { const tip = new T.Mesh(new T.SphereGeometry(.045, 24, 16), brass); tip.position.x = s * ARM; beam.add(tip); });
    const pointer = new T.Mesh(new T.ConeGeometry(.022, .32, 16), brass); pointer.position.y = .2; beam.add(pointer);

    // pratos com correntes de elos
    const CHAIN = 1.25, PAN_R = .5;
    const linkGeo = new T.TorusGeometry(.032, .0075, 8, 18);
    function makePan(s) {
      const g = new T.Group(); g.position.x = s * ARM; beam.add(g);
      const hook = new T.Mesh(new T.TorusGeometry(.04, .009, 10, 24), brass); hook.position.y = -.04; g.add(hook);
      // todos os elos de um prato numa única malha instanciada (leve para a placa de vídeo)
      const mats = [], o = new T.Object3D();
      [90, 210, 330].forEach((deg) => {
        const a = deg * Math.PI / 180, end = new T.Vector3(Math.cos(a) * PAN_R * .96, -CHAIN, Math.sin(a) * PAN_R * .96), start = new T.Vector3(0, -.07, 0);
        const dir = end.clone().sub(start), len = dir.length(), n = Math.round(len / .074);
        const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize());
        for (let i = 0; i < n; i++) {
          o.position.copy(start).addScaledVector(dir, (i + .5) / n);
          o.quaternion.copy(q); o.rotateX(Math.PI / 2); if (i % 2) o.rotateZ(Math.PI / 2); o.scale.set(1, 1.35, 1);
          o.updateMatrix(); mats.push(o.matrix.clone());
        }
      });
      const links = new T.InstancedMesh(linkGeo, brassOld, mats.length);
      mats.forEach((m, i) => links.setMatrixAt(i, m)); links.castShadow = true; g.add(links);
      const pan = lathe([[0, -.13], [.22, -.12], [.38, -.085], [.47, -.04], [.51, 0], [.52, .012], [.505, .016], [.46, -.03], [.37, -.075], [.22, -.105], [0, -.115]], brass, 96);
      pan.material = brass; pan.position.y = -CHAIN; pan.children.forEach(() => {}); g.add(pan);
      const lip = new T.Mesh(new T.TorusGeometry(.515, .012, 10, 96), brass); lip.rotation.x = Math.PI / 2; lip.position.y = -CHAIN + .012; g.add(lip);
      return g;
    }
    const panL = makePan(-1), panR = makePan(1);

    // sombra de contato suave sob o pedestal
    const aoTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(0,0,0,.75)"); gr.addColorStop(.6, "rgba(0,0,0,.35)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return new T.CanvasTexture(c); })();
    const ao = new T.Mesh(new T.PlaneGeometry(3.4, 3.4), new T.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false })); ao.rotation.x = -Math.PI / 2; ao.position.y = .002; scene.add(ao);

    let W = 0, H = 0, mobile = false;
    function resize() {
      const r = hero.getBoundingClientRect(); W = r.width; H = r.height; mobile = W < 980;
      renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
    }
    resize();

    // física simples: travessão como mola amortecida; pratos como pêndulos
    let th = .42, thV = 0, phL = 0, phLV = 0, phR = 0, phRV = 0, yaw = 0, last = performance.now();
    let target = 0;
    function frame(now, p) {
      const dt = Math.min(.033, (now - last) / 1000); last = now;
      const mx = (mouse.x / innerWidth - .5) * 2;
      target = reduz ? 0 : clamp(mx, -1, 1) * .16;
      const acc = -26 * (th - target) - 2.4 * thV;
      thV += acc * dt; th += thV * dt;
      // pratos ficam na vertical (compensam o travessão) e balançam pela inércia
      const pend = (ph, v) => { const a = -9.8 / CHAIN * Math.sin(ph) - 1.6 * v - acc * .45; return a; };
      phLV += pend(phL, phLV) * dt; phL += phLV * dt;
      phRV += pend(phR, phRV) * dt; phR += phRV * dt;
      beam.rotation.z = th;
      panL.rotation.z = -th + phL; panR.rotation.z = -th + phR;
      yaw = lerp(yaw, (reduz ? 0 : mx * .22) + Math.sin(now / 4200) * .12, .03);
      all.rotation.y = -.35 + yaw + p * .5;

      // câmera: aproxima e sobe um pouco conforme a página rola
      // a balança inteira (≈4,4 de largura) sempre cabe na tela, inclusive em telas estreitas
      const aspect = W / H, tablet = mobile && aspect > .6;
      const dist = Math.max(10.4, 4.6 / (2 * Math.tan(15 * Math.PI / 180) * aspect)) * (tablet ? 1.3 : 1);
      camera.position.set(Math.sin(p * .5) * 1.2, 2.05 + p * 1.1, dist - p * 1.6);
      camera.lookAt(0, mobile ? 1.5 : 1.6, 0);
      if (mobile) camera.setViewOffset(W, H, 0, -H * (tablet ? .3 : .25), W, H);
      else camera.setViewOffset(W, H, -W * .25, 0, W, H);
      renderer.render(scene, camera);
    }
    return { frame, resize };
  })();
  if (!scale3d) hero.classList.add("no-gl"); else requestAnimationFrame(() => canvas.classList.add("on"));
