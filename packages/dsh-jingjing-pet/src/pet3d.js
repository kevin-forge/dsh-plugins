/* The reference artwork, rendered by Three.js as a live 2.5D card.
 *
 * The 1:1 illustration is embedded as a WebP data URL at build time, so the
 * pet stays offline. Three.js draws it on a textured plane with a perspective
 * camera; a slow float and a gentle pointer-follow tilt give the card depth.
 * A second transparent plane carries the closed eyelids for blink, living in
 * the same group so it stays locked to the artwork's transform.
 * The layered Mix & Match artwork remains available as a switchable mode. */

const JJ_THREE_FOV = 18;
const JJ_REFERENCE_ASPECT = 884 / 1200;

function ThreePet({ blink = false } = {}) {
  const hostRef = React.useRef(null);
  const canvasRef = React.useRef(null);
  const [failed, setFailed] = React.useState(false);
  const blinkRef = React.useRef(false);
  const blinkApiRef = React.useRef(null);
  blinkRef.current = !!blink;

  React.useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return undefined;
    if (typeof THREE === 'undefined' || typeof JJ_REFERENCE_IMAGE !== 'string') {
      setFailed(true);
      return undefined;
    }

    let disposed = false;
    let renderer = null;
    let scene = null;
    let camera = null;
    let group = null;
    let geometry = null;
    let material = null;
    let texture = null;
    let mesh = null;
    let lidMaterial = null;
    let lidTexture = null;
    let lidMesh = null;
    let lidReady = false;
    let raf = 0;
    let running = false;
    let startTime = 0;
    let imageAspect = JJ_REFERENCE_ASPECT;
    let pointerTargetX = 0;
    let pointerTargetY = 0;
    let pointerX = 0;
    let pointerY = 0;
    let resizeObserver = null;
    let windowResizeHandler = null;
    let visibilityHandler = null;
    let pointerMoveHandler = null;
    let pointerLeaveHandler = null;
    let blurHandler = null;
    let contextLostHandler = null;
    let reduceMotion = false;
    let ready = false;
    let inView = true;
    let pointerMoveFrame = 0;
    let pendingPointerEvent = null;
    let intersectionObserver = null;

    function stopLoop() {
      running = false;
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }

    function applyBlink() {
      if (!lidMesh) return;
      const next = !!(blinkRef.current && lidReady);
      if (host && host.dataset) host.dataset.blink = next ? 'on' : 'off';
      if (lidMesh.visible === next) return;
      lidMesh.visible = next;
      /* Reduced motion / off-screen rendering is on demand, so repaint now. */
      if (!running && !disposed && ready) {
        try { renderer.render(scene, camera); } catch (error) { /* renderer may already be gone */ }
      }
    }
    blinkApiRef.current = applyBlink;

    function dispose() {
      if (disposed) return;
      disposed = true;
      stopLoop();
      if (pointerMoveFrame) {
        cancelAnimationFrame(pointerMoveFrame);
        pointerMoveFrame = 0;
      }
      pendingPointerEvent = null;
      if (intersectionObserver) {
        intersectionObserver.disconnect();
        intersectionObserver = null;
      }
      if (resizeObserver) resizeObserver.disconnect();
      if (windowResizeHandler) window.removeEventListener('resize', windowResizeHandler);
      if (pointerMoveHandler) window.removeEventListener('pointermove', pointerMoveHandler);
      if (pointerLeaveHandler) document.documentElement.removeEventListener('pointerleave', pointerLeaveHandler);
      if (blurHandler) window.removeEventListener('blur', blurHandler);
      if (visibilityHandler) document.removeEventListener('visibilitychange', visibilityHandler);
      if (contextLostHandler) canvas.removeEventListener('webglcontextlost', contextLostHandler);
      if (texture) texture.dispose();
      if (lidTexture) lidTexture.dispose();
      if (material) material.dispose();
      if (lidMaterial) lidMaterial.dispose();
      if (geometry) geometry.dispose();
      if (renderer) {
        try { renderer.dispose(); } catch (error) { /* renderer may already be gone */ }
        try { if (typeof renderer.forceContextLoss === 'function') renderer.forceContextLoss(); } catch (error) { /* context release is best-effort */ }
      }
      if (scene) scene.clear();
      texture = null;
      lidTexture = null;
      material = null;
      lidMaterial = null;
      geometry = null;
      mesh = null;
      lidMesh = null;
      lidReady = false;
      group = null;
      scene = null;
      camera = null;
      renderer = null;
      blinkApiRef.current = null;
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
      if (host && host.dataset) {
        delete host.dataset.three;
        delete host.dataset.blink;
      }
    }

    function fail() {
      if (disposed) return;
      dispose();
      setFailed(true);
    }

    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
      });
    } catch (error) {
      setFailed(true);
      return undefined;
    }

    try {
      reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(JJ_THREE_FOV, 1, 0.1, 20);
      camera.position.set(0, 0, 3.2);
      group = new THREE.Group();
      scene.add(group);
      geometry = new THREE.PlaneGeometry(1, 1);
      material = new THREE.MeshBasicMaterial({
        transparent: true,
        alphaTest: 0.01,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      });
      mesh = new THREE.Mesh(geometry, material);
      mesh.scale.set(imageAspect, 1, 1);
      group.add(mesh);

      /* Closed lids: a transparent plane drawn over the artwork. It shares the
       * geometry (and disposal) and inherits the card's float and tilt. */
      lidMaterial = new THREE.MeshBasicMaterial({
        transparent: true,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      });
      lidMesh = new THREE.Mesh(geometry, lidMaterial);
      lidMesh.scale.set(imageAspect, 1, 1);
      lidMesh.renderOrder = 1;
      lidMesh.visible = false;
      group.add(lidMesh);

      const resize = () => {
        if (disposed) return;
        const width = Math.max(1, host.clientWidth || 176);
        const height = Math.max(1, host.clientHeight || 220);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height, false);
        const aspect = width / height;
        camera.aspect = aspect;
        const halfTan = Math.tan((JJ_THREE_FOV * Math.PI / 180) / 2);
        const fitHeight = 0.5 / halfTan;
        /* Fit the whole card inside the box: fill height, or fill width if the
         * box is narrower than the artwork. */
        camera.position.z = fitHeight * Math.max(1, imageAspect / aspect);
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
      };

      const loop = (timestamp) => {
        if (disposed || !running) return;
        if (!startTime) startTime = timestamp;
        const elapsed = (timestamp - startTime) / 1000;
        pointerX += (pointerTargetX - pointerX) * 0.09;
        pointerY += (pointerTargetY - pointerY) * 0.09;
        if (reduceMotion) {
          group.rotation.set(0, 0, 0);
          group.position.set(0, 0, 0);
        } else {
          group.rotation.y = Math.sin(elapsed * 0.42) * 0.04 + pointerX * 0.13;
          group.rotation.x = Math.sin(elapsed * 0.58 + 0.7) * 0.017 - pointerY * 0.06;
          group.rotation.z = Math.sin(elapsed * 0.31) * 0.01;
          group.position.y = Math.sin(elapsed * 0.8) * 0.008;
        }
        renderer.render(scene, camera);
        raf = requestAnimationFrame(loop);
      };

      const startLoop = () => {
        if (disposed || !ready || document.hidden || !inView) return;
        if (reduceMotion) {
          renderer.render(scene, camera);
          return;
        }
        if (running) return;
        running = true;
        if (!startTime) startTime = performance.now();
        raf = requestAnimationFrame(loop);
      };

      contextLostHandler = (event) => {
        if (event && typeof event.preventDefault === 'function') event.preventDefault();
        fail();
      };
      canvas.addEventListener('webglcontextlost', contextLostHandler, false);

      visibilityHandler = () => {
        if (document.hidden) {
          pointerTargetX = 0;
          pointerTargetY = 0;
          stopLoop();
        } else startLoop();
      };
      document.addEventListener('visibilitychange', visibilityHandler);

      if (typeof IntersectionObserver !== 'undefined') {
        intersectionObserver = new IntersectionObserver((entries) => {
          const entry = entries[entries.length - 1];
          inView = !!(entry && entry.isIntersecting);
          if (!inView) {
            pointerTargetX = 0;
            pointerTargetY = 0;
            stopLoop();
          } else if (!document.hidden) {
            startLoop();
          }
        }, { threshold: 0 });
        intersectionObserver.observe(host);
      }

      const resetPointer = () => {
        pendingPointerEvent = null;
        if (pointerMoveFrame) {
          cancelAnimationFrame(pointerMoveFrame);
          pointerMoveFrame = 0;
        }
        pointerTargetX = 0;
        pointerTargetY = 0;
      };
      pointerMoveHandler = (event) => {
        if (reduceMotion || document.hidden || !inView) return;
        pendingPointerEvent = event;
        if (pointerMoveFrame) return;
        pointerMoveFrame = window.requestAnimationFrame(() => {
          pointerMoveFrame = 0;
          const pending = pendingPointerEvent;
          pendingPointerEvent = null;
          if (!pending || disposed || document.hidden || !inView) return;
          const rect = host.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const rawX = (pending.clientX - (rect.left + rect.width / 2)) / (rect.width * 0.85);
          const rawY = (pending.clientY - (rect.top + rect.height * 0.46)) / (rect.height * 0.85);
          /* Respond near the pet only; a cursor far away on the page must not keep
           * the card permanently twisted. */
          const falloff = Math.max(0, 1 - Math.hypot(rawX, rawY) / 2.2);
          pointerTargetX = Math.max(-1, Math.min(1, rawX)) * falloff;
          pointerTargetY = Math.max(-1, Math.min(1, rawY)) * falloff;
        });
      };
      window.addEventListener('pointermove', pointerMoveHandler, { passive: true });
      pointerLeaveHandler = resetPointer;
      document.documentElement.addEventListener('pointerleave', pointerLeaveHandler);
      blurHandler = resetPointer;
      window.addEventListener('blur', blurHandler);

      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(host);
      } else {
        windowResizeHandler = resize;
        window.addEventListener('resize', windowResizeHandler);
      }
      resize();

      const loader = new THREE.TextureLoader();
      loader.load(JJ_REFERENCE_IMAGE, (loaded) => {
        if (disposed) {
          loaded.dispose();
          return;
        }
        texture = loaded;
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.generateMipmaps = true;
        texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        if (texture.image && texture.image.width && texture.image.height) {
          imageAspect = texture.image.width / texture.image.height;
          mesh.scale.set(imageAspect, 1, 1);
          lidMesh.scale.set(imageAspect, 1, 1);
        }
        material.map = texture;
        material.needsUpdate = true;
        ready = true;
        if (host.dataset) host.dataset.three = 'ready';
        resize();
        startLoop();
        applyBlink();
      }, undefined, () => fail());

      if (typeof JJ_REFERENCE_EYES_CLOSED_IMAGE === 'string') {
        loader.load(JJ_REFERENCE_EYES_CLOSED_IMAGE, (loaded) => {
          if (disposed) {
            loaded.dispose();
            return;
          }
          lidTexture = loaded;
          lidTexture.colorSpace = THREE.SRGBColorSpace;
          lidTexture.minFilter = THREE.LinearMipmapLinearFilter;
          lidTexture.magFilter = THREE.LinearFilter;
          lidTexture.generateMipmaps = true;
          lidTexture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
          lidMaterial.map = lidTexture;
          lidMaterial.needsUpdate = true;
          lidReady = true;
          applyBlink();
        }, undefined, () => { /* keep the card usable without blinking */ });
      }
    } catch (error) {
      fail();
    }

    return () => {
      dispose();
    };
  }, []);

  React.useEffect(() => {
    if (blinkApiRef.current) blinkApiRef.current();
  }, [blink]);

  if (failed) {
    return h('div', { className: 'jj-three jj-three--fallback', 'aria-hidden': true, 'data-renderer': 'img' },
      h('img', {
        className: 'jj-three-img',
        src: JJ_REFERENCE_IMAGE,
        alt: '',
        draggable: false,
        decoding: 'async',
      }));
  }

  return h('div', {
    className: 'jj-three',
    ref: hostRef,
    'aria-hidden': true,
    'data-renderer': 'three',
  }, h('canvas', {
    className: 'jj-three-canvas',
    ref: canvasRef,
    'aria-hidden': true,
  }));
}

/* The fully modeled 3D character. It is still a Three.js canvas, but instead
 * of a flat card it renders the rigged chibi built in whale3d.js: real hair
 * volumes, separate arms/legs, a tail, and an idle/jog/action animation loop.
 * If WebGL or the embedded textures fail, it falls back to the 1:1 artwork. */
function Whale3D({ actionKind, actionId, actionDuration, blink = false }) {
  const hostRef = React.useRef(null);
  const canvasRef = React.useRef(null);
  const liveRef = React.useRef({});
  const blinkApiRef = React.useRef(null);
  const [failed, setFailed] = React.useState(false);
  liveRef.current = { actionKind, actionId, actionDuration, blink: !!blink };

  React.useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return undefined;
    if (typeof THREE === 'undefined'
      || typeof jjWhaleViewWeights !== 'function'
      || typeof jjWhaleIdleTurn !== 'function'
      || typeof JJ_WHALE_FRONT_IMAGE !== 'string'
      || typeof JJ_WHALE_FRONT_UP_IMAGE !== 'string'
      || typeof JJ_WHALE_RIGHT_IMAGE !== 'string'
      || typeof JJ_WHALE_LEFT_IMAGE !== 'string'
      || typeof JJ_WHALE_BACK_IMAGE !== 'string'
      || typeof JJ_WHALE_FRONT_EYES_CLOSED_IMAGE !== 'string') {
      setFailed(true);
      return undefined;
    }

    let disposed = false;
    let ready = false;
    let renderer = null;
    let scene = null;
    let camera = null;
    let root = null;
    let geometry = null;
    const textures = {};
    const materials = {};
    const meshes = {};
    let raf = 0;
    let running = false;
    let startTime = 0;
    let pausedAt = 0;
    let pointerTargetX = 0;
    let pointerTargetY = 0;
    let pointerX = 0;
    let pointerY = 0;
    let resizeObserver = null;
    let windowResizeHandler = null;
    let visibilityHandler = null;
    let pointerMoveHandler = null;
    let pointerLeaveHandler = null;
    let blurHandler = null;
    let contextLostHandler = null;
    let reduceMotion = false;
    let texturesWaiting = 0;
    let inView = true;
    let pointerMoveFrame = 0;
    let pendingPointerEvent = null;
    let intersectionObserver = null;

    const animation = {
      gait: 0,
      idleW: 1,
      runW: 0,
      danceW: 0,
      cuteW: 0,
      bounceW: 0,
      armsUpW: 0,
      actionStart: 0,
      lastActionToken: '',
      lastTime: 0,
    };

    function stopLoop() {
      running = false;
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }

    function dispose() {
      if (disposed) return;
      disposed = true;
      stopLoop();
      if (pointerMoveFrame) {
        cancelAnimationFrame(pointerMoveFrame);
        pointerMoveFrame = 0;
      }
      pendingPointerEvent = null;
      if (intersectionObserver) {
        intersectionObserver.disconnect();
        intersectionObserver = null;
      }
      if (resizeObserver) resizeObserver.disconnect();
      if (windowResizeHandler) window.removeEventListener('resize', windowResizeHandler);
      if (pointerMoveHandler) window.removeEventListener('pointermove', pointerMoveHandler);
      if (pointerLeaveHandler) document.documentElement.removeEventListener('pointerleave', pointerLeaveHandler);
      if (blurHandler) window.removeEventListener('blur', blurHandler);
      if (visibilityHandler) document.removeEventListener('visibilitychange', visibilityHandler);
      if (contextLostHandler) canvas.removeEventListener('webglcontextlost', contextLostHandler);
      if (root && scene) scene.remove(root);
      if (geometry) geometry.dispose();
      for (const key of Object.keys(materials)) {
        try { materials[key].dispose(); } catch (error) { /* best effort */ }
      }
      for (const key of Object.keys(textures)) {
        try { textures[key].dispose(); } catch (error) { /* best effort */ }
      }
      if (renderer) {
        try { renderer.dispose(); } catch (error) { /* renderer may already be gone */ }
        try { if (typeof renderer.forceContextLoss === 'function') renderer.forceContextLoss(); } catch (error) { /* context release is best-effort */ }
      }
      if (scene) scene.clear();
      for (const key of Object.keys(materials)) materials[key] = null;
      for (const key of Object.keys(textures)) textures[key] = null;
      for (const key of Object.keys(meshes)) meshes[key] = null;
      root = null;
      geometry = null;
      scene = null;
      camera = null;
      renderer = null;
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
      if (host && host.dataset) delete host.dataset.three;
      if (host && host.dataset) delete host.dataset.blink;
      blinkApiRef.current = null;
    }

    function fail() {
      if (disposed) return;
      dispose();
      setFailed(true);
    }

    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
      });
    } catch (error) {
      setFailed(true);
      return undefined;
    }

    try {
      reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(JJ_WHALE_FOV, 1, 0.1, 20);

      function setPlane(key, weight) {
        const material = materials[key];
        const mesh = meshes[key];
        if (!material || !mesh) return;
        const opacity = Math.max(0, Math.min(1, weight));
        material.opacity = opacity;
        mesh.visible = opacity > 0.0001;
      }

      function setStaticPose() {
        setPlane('front', 1);
        setPlane('frontUp', 0);
        setPlane('right', 0);
        setPlane('back', 0);
        setPlane('left', 0);
        setPlane('frontClosed', liveRef.current.blink ? 1 : 0);
        if (host.dataset) host.dataset.blink = liveRef.current.blink ? 'on' : 'off';
        if (root) {
          root.position.set(0, 0, 0);
          root.rotation.set(0, 0, 0);
          root.scale.set(1, 1, 1);
        }
      }

      function applyBlink() {
        if (disposed || !ready) return;
        if (running) return; // the animation loop reads liveRef on its next frame
        if (reduceMotion) {
          setStaticPose();
          renderer.render(scene, camera);
        }
      }
      blinkApiRef.current = applyBlink;

      function updateVisual(elapsed, dt) {
        const live = liveRef.current;
        const action = live.actionKind || null;
        const actionToken = action
          ? `${action}:${live.actionId == null ? '' : live.actionId}`
          : '';
        if (actionToken && actionToken !== animation.lastActionToken) {
          animation.lastActionToken = actionToken;
          animation.actionStart = elapsed;
        } else if (!actionToken) {
          animation.lastActionToken = '';
        }

        const actionElapsed = action ? Math.max(0, elapsed - animation.actionStart) : 0;
        const actionDuration = Math.max(0.1, Number(live.actionDuration) || 1.6);
        const step = Math.min(0.1, Math.max(0, dt));
        const ease = 1 - Math.exp(-step * 10);

        const idleTarget = action ? 0 : 1;
        animation.idleW += (idleTarget - animation.idleW) * ease;
        animation.runW += ((action === 'run' ? 1 : 0) - animation.runW) * ease;
        animation.danceW += ((action === 'dance' ? 1 : 0) - animation.danceW) * ease;
        animation.cuteW += ((action === 'cute' ? 1 : 0) - animation.cuteW) * ease;
        animation.bounceW += ((action === 'bounce' ? 1 : 0) - animation.bounceW) * ease;
        animation.armsUpW += (((action === 'cute' || action === 'bounce') ? 1 : 0) - animation.armsUpW) * ease;

        const gaitSpeed = 4.3 * animation.idleW
          + 8.4 * animation.runW
          + 5.1 * animation.danceW
          + 1.3 * animation.cuteW
          + 0.9 * animation.bounceW;
        animation.gait += step * Math.max(0, gaitSpeed);
        const gait = animation.gait;

        const autoYaw = Math.sin(elapsed * 0.52) * 0.34;
        const idleTurn = jjWhaleIdleTurn(elapsed);
        const danceYaw = action === 'dance'
          ? Math.PI * 2 * jjWhaleSmooth(jjWhaleClamp(actionElapsed / actionDuration, 0, 1))
          : 0;
        const yaw = (autoYaw + idleTurn) * animation.idleW + danceYaw + pointerX * 0.10;
        const weights = jjWhaleViewWeights(yaw);
        const armsUp = jjWhaleClamp(animation.armsUpW, 0, 1);

        const frontWeight = weights[0] * (1 - armsUp);
        setPlane('front', frontWeight);
        setPlane('frontUp', weights[0] * armsUp);
        setPlane('right', weights[1]);
        setPlane('back', weights[2]);
        setPlane('left', weights[3]);
        /* Closed lids belong to the front view only; they fade with its
         * weight and stay off in arms-up and side/back views. */
        const blinkOn = !!(live.blink && frontWeight > 0.001);
        setPlane('frontClosed', live.blink ? frontWeight : 0);
        if (host.dataset && host.dataset.blink !== (blinkOn ? 'on' : 'off')) {
          host.dataset.blink = blinkOn ? 'on' : 'off';
        }

        const gaitBob = (0.0045 * animation.idleW
          + 0.010 * animation.runW
          + 0.0075 * animation.danceW) * (0.5 - 0.5 * Math.cos(gait * 2));
        const jump = action === 'bounce'
          ? 0.05 * Math.sin(Math.PI * jjWhaleClamp(actionElapsed / actionDuration, 0, 1))
          : 0;
        const cuteHop = 0.003 * animation.cuteW * Math.max(0, Math.sin(gait * 2));
        if (root) {
          root.position.set(0, gaitBob + jump + cuteHop, 0);
          root.rotation.x = 0.055 * animation.runW
            + 0.018 * animation.idleW * Math.sin(gait * 0.5)
            + 0.02 * animation.cuteW * Math.sin(gait * 0.5)
            - pointerY * 0.045;
          root.rotation.y = pointerX * 0.07;
          root.rotation.z = 0.014 * animation.idleW * Math.sin(gait * 0.5)
            + pointerX * -0.015
            + 0.02 * animation.cuteW * Math.sin(gait * 0.5);
          const breathe = 1
            + 0.004 * animation.idleW * Math.sin(elapsed * 1.8)
            + 0.006 * animation.danceW * Math.sin(gait * 2);
          root.scale.set(breathe, breathe, 1);
        }
      }

      const resize = () => {
        if (disposed) return;
        const width = Math.max(1, host.clientWidth || 176);
        const height = Math.max(1, host.clientHeight || 220);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height, false);
        const aspect = width / height;
        camera.aspect = aspect;
        const halfTan = Math.tan((JJ_WHALE_FOV * Math.PI / 180) / 2);
        const fitHeight = 0.5 / halfTan;
        camera.position.set(0, 0, fitHeight * Math.max(1, JJ_WHALE_ASPECT / aspect));
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();
        if (ready) renderer.render(scene, camera);
      };

      const loop = (timestamp) => {
        if (disposed || !running) return;
        if (!startTime) startTime = timestamp;
        const elapsed = (timestamp - startTime) / 1000;
        const previous = animation.lastTime || timestamp;
        const dt = Math.min(0.08, Math.max(0, (timestamp - previous) / 1000));
        animation.lastTime = timestamp;
        pointerX += (pointerTargetX - pointerX) * 0.09;
        pointerY += (pointerTargetY - pointerY) * 0.09;
        updateVisual(elapsed, dt);
        renderer.render(scene, camera);
        raf = requestAnimationFrame(loop);
      };

      const startLoop = () => {
        if (disposed || !ready || document.hidden || !inView) return;
        if (reduceMotion) {
          setStaticPose();
          renderer.render(scene, camera);
          return;
        }
        if (running) return;
        running = true;
        animation.lastTime = 0;
        if (!startTime) startTime = performance.now();
        raf = requestAnimationFrame(loop);
      };

      contextLostHandler = (event) => {
        if (event && typeof event.preventDefault === 'function') event.preventDefault();
        fail();
      };
      canvas.addEventListener('webglcontextlost', contextLostHandler, false);

      visibilityHandler = () => {
        if (document.hidden) {
          pointerTargetX = 0;
          pointerTargetY = 0;
          if (!pausedAt) pausedAt = performance.now();
          stopLoop();
        } else {
          if (pausedAt) {
            startTime += performance.now() - pausedAt;
            pausedAt = 0;
          }
          startLoop();
        }
      };
      document.addEventListener('visibilitychange', visibilityHandler);

      if (typeof IntersectionObserver !== 'undefined') {
        intersectionObserver = new IntersectionObserver((entries) => {
          const entry = entries[entries.length - 1];
          inView = !!(entry && entry.isIntersecting);
          if (!inView) {
            pointerTargetX = 0;
            pointerTargetY = 0;
            stopLoop();
          } else if (!document.hidden) {
            startLoop();
          }
        }, { threshold: 0 });
        intersectionObserver.observe(host);
      }

      const resetPointer = () => {
        pendingPointerEvent = null;
        if (pointerMoveFrame) {
          cancelAnimationFrame(pointerMoveFrame);
          pointerMoveFrame = 0;
        }
        pointerTargetX = 0;
        pointerTargetY = 0;
      };
      pointerMoveHandler = (event) => {
        if (reduceMotion || document.hidden || !inView) return;
        pendingPointerEvent = event;
        if (pointerMoveFrame) return;
        pointerMoveFrame = window.requestAnimationFrame(() => {
          pointerMoveFrame = 0;
          const pending = pendingPointerEvent;
          pendingPointerEvent = null;
          if (!pending || disposed || document.hidden || !inView) return;
          const rect = host.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const rawX = (pending.clientX - (rect.left + rect.width / 2)) / (rect.width * 0.85);
          const rawY = (pending.clientY - (rect.top + rect.height * 0.46)) / (rect.height * 0.85);
          const falloff = Math.max(0, 1 - Math.hypot(rawX, rawY) / 2.2);
          pointerTargetX = Math.max(-1, Math.min(1, rawX)) * falloff;
          pointerTargetY = Math.max(-1, Math.min(1, rawY)) * falloff;
        });
      };
      window.addEventListener('pointermove', pointerMoveHandler, { passive: true });
      pointerLeaveHandler = resetPointer;
      document.documentElement.addEventListener('pointerleave', pointerLeaveHandler);
      blurHandler = resetPointer;
      window.addEventListener('blur', blurHandler);

      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(host);
      } else {
        windowResizeHandler = resize;
        window.addEventListener('resize', windowResizeHandler);
      }
      resize();

      const loader = new THREE.TextureLoader();
      const sources = {
        front: JJ_WHALE_FRONT_IMAGE,
        frontUp: JJ_WHALE_FRONT_UP_IMAGE,
        right: JJ_WHALE_RIGHT_IMAGE,
        left: JJ_WHALE_LEFT_IMAGE,
        back: JJ_WHALE_BACK_IMAGE,
        frontClosed: JJ_WHALE_FRONT_EYES_CLOSED_IMAGE,
      };
      const sourceKeys = Object.keys(sources);
      texturesWaiting = sourceKeys.length;

      const onTexture = (kind, texture) => {
        if (disposed) {
          texture.dispose();
          return;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.generateMipmaps = true;
        texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        textures[kind] = texture;
        texturesWaiting -= 1;
        if (texturesWaiting > 0) return;
        if (!sourceKeys.every((key) => textures[key])) {
          fail();
          return;
        }
        try {
          root = new THREE.Group();
          root.name = 'jingjing-3d';
          geometry = new THREE.PlaneGeometry(JJ_WHALE_ASPECT, 1);
          const layers = [
            ['front', textures.front, 0],
            ['right', textures.right, 1],
            ['back', textures.back, 2],
            ['left', textures.left, 3],
            ['frontUp', textures.frontUp, 4],
            ['frontClosed', textures.frontClosed, 5],
          ];
          for (const [key, texture, order] of layers) {
            const material = new THREE.MeshBasicMaterial({
              map: texture,
              transparent: true,
              opacity: 0,
              depthTest: false,
              depthWrite: false,
              toneMapped: false,
            });
            const mesh = new THREE.Mesh(geometry, material);
            mesh.visible = false;
            mesh.renderOrder = order;
            root.add(mesh);
            materials[key] = material;
            meshes[key] = mesh;
          }
          scene.add(root);
          ready = true;
          if (host.dataset) host.dataset.three = 'ready';
          if (reduceMotion) setStaticPose();
          else updateVisual(0, 0);
          resize();
          startLoop();
        } catch (error) {
          fail();
        }
      };
      const onTextureError = () => fail();
      for (const key of sourceKeys) loader.load(sources[key], (texture) => onTexture(key, texture), undefined, onTextureError);
    } catch (error) {
      fail();
    }

    return () => {
      dispose();
    };
  }, []);

  React.useEffect(() => {
    if (blinkApiRef.current) blinkApiRef.current();
  }, [blink]);

  if (failed) {
    return h('div', {
      className: 'jj-three jj-three--3d jj-three--fallback',
      'aria-hidden': true,
      'data-renderer': 'img',
    }, h('img', {
      className: 'jj-three-img',
      src: JJ_WHALE_FRONT_IMAGE,
      alt: '',
      draggable: false,
      decoding: 'async',
    }));
  }

  return h('div', {
    className: 'jj-three jj-three--3d',
    ref: hostRef,
    'aria-hidden': true,
    'data-renderer': 'three',
    'data-model': '3d',
  }, h('canvas', {
    className: 'jj-three-canvas',
    ref: canvasRef,
    'aria-hidden': true,
  }));
}

function WhaleGallery3D({ actionKind, actionId, actionDuration, blink = false }) {
  const hostRef = React.useRef(null);
  const canvasRef = React.useRef(null);
  const liveRef = React.useRef({});
  const blinkApiRef = React.useRef(null);
  const [failed, setFailed] = React.useState(false);
  liveRef.current = { actionKind, actionId, actionDuration, blink: !!blink };

  React.useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return undefined;
    if (typeof THREE === 'undefined'
      || typeof jjGalleryRotationLayers !== 'function'
      || typeof jjGalleryRotationWeights !== 'function'
      || typeof jjGalleryFrontPose !== 'function'
      || typeof jjGalleryIdleTurn !== 'function'
      || typeof jjGallerySmooth !== 'function'
      || typeof jjGalleryClamp !== 'function'
      || typeof JJ_GALLERY_TITLE_IMAGE !== 'string'
      || typeof JJ_GALLERY_FRONT_TITLE_EYES_CLOSED_IMAGE !== 'string'
      || typeof JJ_GALLERY_FRONT_IDS === 'undefined'
      || typeof JJ_GALLERY_TURN_IDS === 'undefined'
      || typeof JJ_GALLERY_FRONT_IMAGES === 'undefined'
      || typeof JJ_GALLERY_TURN_IMAGES === 'undefined'
      || !Array.isArray(JJ_GALLERY_FRONT_IDS)
      || !Array.isArray(JJ_GALLERY_TURN_IDS)
      || !Array.isArray(JJ_GALLERY_FRONT_IMAGES)
      || !Array.isArray(JJ_GALLERY_TURN_IMAGES)
      || JJ_GALLERY_FRONT_IDS.length !== 5
      || JJ_GALLERY_TURN_IDS.length !== 15
      || JJ_GALLERY_FRONT_IMAGES.length !== 5
      || JJ_GALLERY_TURN_IMAGES.length !== 15) {
      setFailed(true);
      return undefined;
    }

    const textureKeys = [...JJ_GALLERY_FRONT_IDS, ...JJ_GALLERY_TURN_IDS, 'titleClosed'];
    const textureIndex = {};
    for (let index = 0; index < textureKeys.length; index += 1) textureIndex[textureKeys[index]] = index;
    const closedIndex = textureIndex.titleClosed;

    let disposed = false;
    let ready = false;
    let renderer = null;
    let scene = null;
    let camera = null;
    let root = null;
    let geometry = null;
    const textures = {};
    const materials = [];
    const meshes = [];
    const opacities = new Float32Array(textureKeys.length);
    const targets = new Float32Array(textureKeys.length);
    let raf = 0;
    let running = false;
    let startTime = 0;
    let pausedAt = 0;
    let pointerTargetX = 0;
    let pointerTargetY = 0;
    let pointerX = 0;
    let pointerY = 0;
    let resizeObserver = null;
    let windowResizeHandler = null;
    let visibilityHandler = null;
    let pointerMoveHandler = null;
    let pointerLeaveHandler = null;
    let blurHandler = null;
    let contextLostHandler = null;
    let reduceMotion = false;
    let texturesWaiting = 0;
    let inView = true;
    let pointerMoveFrame = 0;
    let pendingPointerEvent = null;
    let intersectionObserver = null;

    const animation = {
      gait: 0,
      idleW: 1,
      runW: 0,
      danceW: 0,
      cuteW: 0,
      bounceW: 0,
      actionStart: 0,
      lastActionToken: '',
      lastTime: 0,
    };

    function stopLoop() {
      running = false;
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }

    function dispose() {
      if (disposed) return;
      disposed = true;
      stopLoop();
      if (pointerMoveFrame) {
        cancelAnimationFrame(pointerMoveFrame);
        pointerMoveFrame = 0;
      }
      pendingPointerEvent = null;
      if (intersectionObserver) {
        intersectionObserver.disconnect();
        intersectionObserver = null;
      }
      if (resizeObserver) resizeObserver.disconnect();
      if (windowResizeHandler) window.removeEventListener('resize', windowResizeHandler);
      if (pointerMoveHandler) window.removeEventListener('pointermove', pointerMoveHandler);
      if (pointerLeaveHandler) document.documentElement.removeEventListener('pointerleave', pointerLeaveHandler);
      if (blurHandler) window.removeEventListener('blur', blurHandler);
      if (visibilityHandler) document.removeEventListener('visibilitychange', visibilityHandler);
      if (contextLostHandler) canvas.removeEventListener('webglcontextlost', contextLostHandler);
      if (root && scene) scene.remove(root);
      if (geometry) geometry.dispose();
      for (const material of materials) {
        try { material.dispose(); } catch (error) { /* best effort */ }
      }
      for (const key of Object.keys(textures)) {
        try { textures[key].dispose(); } catch (error) { /* best effort */ }
      }
      if (renderer) {
        try { renderer.dispose(); } catch (error) { /* renderer may already be gone */ }
        try { if (typeof renderer.forceContextLoss === 'function') renderer.forceContextLoss(); } catch (error) { /* context release is best-effort */ }
      }
      if (scene) scene.clear();
      materials.length = 0;
      meshes.length = 0;
      for (const key of Object.keys(textures)) textures[key] = null;
      root = null;
      geometry = null;
      scene = null;
      camera = null;
      renderer = null;
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
      if (host && host.dataset) delete host.dataset.three;
      if (host && host.dataset) delete host.dataset.blink;
      blinkApiRef.current = null;
    }

    function fail() {
      if (disposed) return;
      dispose();
      setFailed(true);
    }

    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
      });
    } catch (error) {
      setFailed(true);
      return undefined;
    }

    try {
      reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(JJ_GALLERY_FOV, 1, 0.1, 20);

      function setPlane(index, weight) {
        const material = materials[index];
        const mesh = meshes[index];
        if (!material || !mesh) return;
        const opacity = Math.max(0, Math.min(1, weight));
        material.opacity = opacity;
        mesh.visible = opacity > 0.0001;
      }

      function setStaticPose() {
        for (let index = 0; index < textureKeys.length; index += 1) {
          const weight = textureKeys[index] === 'title' ? 1
            : index === closedIndex && liveRef.current.blink ? 1 : 0;
          opacities[index] = weight;
          setPlane(index, weight);
        }
        if (host.dataset) host.dataset.blink = liveRef.current.blink ? 'on' : 'off';
        if (root) {
          root.position.set(0, 0, 0);
          root.rotation.set(0, 0, 0);
          root.scale.set(1, 1, 1);
        }
      }

      function applyBlink() {
        if (disposed || !ready) return;
        if (running) return; // the animation loop reads liveRef on its next frame
        if (reduceMotion) {
          setStaticPose();
          renderer.render(scene, camera);
        }
      }
      blinkApiRef.current = applyBlink;

      function updateVisual(elapsed, dt) {
        const live = liveRef.current;
        const action = live.actionKind || null;
        const actionToken = action
          ? `${action}:${live.actionId == null ? '' : live.actionId}`
          : '';
        if (actionToken && actionToken !== animation.lastActionToken) {
          animation.lastActionToken = actionToken;
          animation.actionStart = elapsed;
        } else if (!actionToken) {
          animation.lastActionToken = '';
        }

        const actionElapsed = action ? Math.max(0, elapsed - animation.actionStart) : 0;
        const actionDuration = Math.max(0.1, Number(live.actionDuration) || 1.6);
        const step = Math.min(0.1, Math.max(0, dt));
        const ease = 1 - Math.exp(-step * 14);

        const idleTarget = action ? 0 : 1;
        animation.idleW += (idleTarget - animation.idleW) * ease;
        animation.runW += ((action === 'run' ? 1 : 0) - animation.runW) * ease;
        animation.danceW += ((action === 'dance' ? 1 : 0) - animation.danceW) * ease;
        animation.cuteW += ((action === 'cute' ? 1 : 0) - animation.cuteW) * ease;
        animation.bounceW += ((action === 'bounce' ? 1 : 0) - animation.bounceW) * ease;

        const idleTurn = jjGalleryIdleTurn(elapsed);
        const idleTurning = !action && idleTurn > 0 && animation.idleW > 0.5;
        const spinning = idleTurning || action === 'dance';
        const danceYaw = action === 'dance'
          ? Math.PI * 2 * jjGallerySmooth(jjGalleryClamp(actionElapsed / actionDuration, 0, 1))
          : 0;
        const yaw = idleTurning ? idleTurn : action === 'dance' ? danceYaw : 0;

        targets.fill(0);
        let blinkOn = false;
        let rotationBase = -1;
        let rotationNext = -1;
        if (spinning) {
          const layers = jjGalleryRotationLayers(yaw);
          rotationBase = layers.base;
          rotationNext = layers.next;
          const baseKey = JJ_GALLERY_TURN_IDS[layers.base];
          const nextKey = JJ_GALLERY_TURN_IDS[layers.next];
          if (Object.prototype.hasOwnProperty.call(textureIndex, baseKey)) {
            targets[textureIndex[baseKey]] = 1;
          }
          if (layers.blend > 0 && Object.prototype.hasOwnProperty.call(textureIndex, nextKey)) {
            targets[textureIndex[nextKey]] = layers.blend;
          }
        } else {
          const targetKey = jjGalleryFrontPose(action);
          if (Object.prototype.hasOwnProperty.call(textureIndex, targetKey)) {
            targets[textureIndex[targetKey]] = 1;
          }
          /* Blink only on the resting front title. Any turn (idle or dance)
           * takes the spinning branch, so the closed lids are cancelled. */
          if (targetKey === 'title' && live.blink) {
            blinkOn = true;
            targets[closedIndex] = 1;
          }
        }
        if (host.dataset && host.dataset.blink !== (blinkOn ? 'on' : 'off')) {
          host.dataset.blink = blinkOn ? 'on' : 'off';
        }
        for (let index = 0; index < textureKeys.length; index += 1) {
          const next = opacities[index] + (targets[index] - opacities[index]) * ease;
          opacities[index] = next;
          setPlane(index, next);
        }

        /* Keep the rotation base opaque and draw the incoming frame above it.
         * That turns the crossfade into a color blend without making the pet
         * see-through while adjacent angles overlap. */
        for (const key of JJ_GALLERY_TURN_IDS) {
          const mesh = meshes[textureIndex[key]];
          if (mesh) mesh.renderOrder = 5;
        }
        if (rotationBase >= 0) {
          const baseMesh = meshes[textureIndex[JJ_GALLERY_TURN_IDS[rotationBase]]];
          const nextMesh = meshes[textureIndex[JJ_GALLERY_TURN_IDS[rotationNext]]];
          if (baseMesh) baseMesh.renderOrder = 10;
          if (nextMesh) nextMesh.renderOrder = 11;
        }

        const gaitSpeed = 4.3 * animation.idleW
          + 8.4 * animation.runW
          + 5.1 * animation.danceW
          + 1.3 * animation.cuteW
          + 0.9 * animation.bounceW;
        animation.gait += step * Math.max(0, gaitSpeed);
        const gait = animation.gait;

        const gaitBob = (0.0045 * animation.idleW
          + 0.010 * animation.runW
          + 0.0075 * animation.danceW) * (0.5 - 0.5 * Math.cos(gait * 2));
        const jump = action === 'bounce'
          ? 0.05 * Math.sin(Math.PI * jjGalleryClamp(actionElapsed / actionDuration, 0, 1))
          : 0;
        const cuteHop = 0.003 * animation.cuteW * Math.max(0, Math.sin(gait * 2));
        if (root) {
          root.position.set(0, gaitBob + jump + cuteHop, 0);
          root.rotation.x = 0.055 * animation.runW
            + 0.018 * animation.idleW * Math.sin(gait * 0.5)
            + 0.02 * animation.cuteW * Math.sin(gait * 0.5)
            - pointerY * 0.045;
          root.rotation.y = pointerX * 0.07;
          root.rotation.z = 0.014 * animation.idleW * Math.sin(gait * 0.5)
            + pointerX * -0.015
            + 0.02 * animation.cuteW * Math.sin(gait * 0.5);
          const breathe = 1
            + 0.004 * animation.idleW * Math.sin(elapsed * 1.8)
            + 0.006 * animation.danceW * Math.sin(gait * 2);
          root.scale.set(breathe, breathe, 1);
        }
      }

      const resize = () => {
        if (disposed) return;
        const width = Math.max(1, host.clientWidth || 176);
        const height = Math.max(1, host.clientHeight || 220);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height, false);
        const aspect = width / height;
        camera.aspect = aspect;
        const halfTan = Math.tan((JJ_GALLERY_FOV * Math.PI / 180) / 2);
        const fitHeight = 0.5 / halfTan;
        camera.position.set(0, 0, fitHeight * Math.max(1, JJ_GALLERY_ASPECT / aspect));
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();
        if (ready) renderer.render(scene, camera);
      };

      const loop = (timestamp) => {
        if (disposed || !running) return;
        if (!startTime) startTime = timestamp;
        const elapsed = (timestamp - startTime) / 1000;
        const previous = animation.lastTime || timestamp;
        const dt = Math.min(0.08, Math.max(0, (timestamp - previous) / 1000));
        animation.lastTime = timestamp;
        pointerX += (pointerTargetX - pointerX) * 0.09;
        pointerY += (pointerTargetY - pointerY) * 0.09;
        updateVisual(elapsed, dt);
        renderer.render(scene, camera);
        raf = requestAnimationFrame(loop);
      };

      const startLoop = () => {
        if (disposed || !ready || document.hidden || !inView) return;
        if (reduceMotion) {
          setStaticPose();
          renderer.render(scene, camera);
          return;
        }
        if (running) return;
        running = true;
        animation.lastTime = 0;
        if (!startTime) startTime = performance.now();
        raf = requestAnimationFrame(loop);
      };

      contextLostHandler = (event) => {
        if (event && typeof event.preventDefault === 'function') event.preventDefault();
        fail();
      };
      canvas.addEventListener('webglcontextlost', contextLostHandler, false);

      visibilityHandler = () => {
        if (document.hidden) {
          pointerTargetX = 0;
          pointerTargetY = 0;
          if (!pausedAt) pausedAt = performance.now();
          stopLoop();
        } else {
          if (pausedAt) {
            startTime += performance.now() - pausedAt;
            pausedAt = 0;
          }
          startLoop();
        }
      };
      document.addEventListener('visibilitychange', visibilityHandler);

      if (typeof IntersectionObserver !== 'undefined') {
        intersectionObserver = new IntersectionObserver((entries) => {
          const entry = entries[entries.length - 1];
          inView = !!(entry && entry.isIntersecting);
          if (!inView) {
            pointerTargetX = 0;
            pointerTargetY = 0;
            stopLoop();
          } else if (!document.hidden) {
            startLoop();
          }
        }, { threshold: 0 });
        intersectionObserver.observe(host);
      }

      const resetPointer = () => {
        pendingPointerEvent = null;
        if (pointerMoveFrame) {
          cancelAnimationFrame(pointerMoveFrame);
          pointerMoveFrame = 0;
        }
        pointerTargetX = 0;
        pointerTargetY = 0;
      };
      pointerMoveHandler = (event) => {
        if (reduceMotion || document.hidden || !inView) return;
        pendingPointerEvent = event;
        if (pointerMoveFrame) return;
        pointerMoveFrame = window.requestAnimationFrame(() => {
          pointerMoveFrame = 0;
          const pending = pendingPointerEvent;
          pendingPointerEvent = null;
          if (!pending || disposed || document.hidden || !inView) return;
          const rect = host.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const rawX = (pending.clientX - (rect.left + rect.width / 2)) / (rect.width * 0.85);
          const rawY = (pending.clientY - (rect.top + rect.height * 0.46)) / (rect.height * 0.85);
          const falloff = Math.max(0, 1 - Math.hypot(rawX, rawY) / 2.2);
          pointerTargetX = Math.max(-1, Math.min(1, rawX)) * falloff;
          pointerTargetY = Math.max(-1, Math.min(1, rawY)) * falloff;
        });
      };
      window.addEventListener('pointermove', pointerMoveHandler, { passive: true });
      pointerLeaveHandler = resetPointer;
      document.documentElement.addEventListener('pointerleave', pointerLeaveHandler);
      blurHandler = resetPointer;
      window.addEventListener('blur', blurHandler);

      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(host);
      } else {
        windowResizeHandler = resize;
        window.addEventListener('resize', windowResizeHandler);
      }
      resize();

      const loader = new THREE.TextureLoader();
      const sources = {};
      for (let index = 0; index < JJ_GALLERY_FRONT_IDS.length; index += 1) {
        sources[JJ_GALLERY_FRONT_IDS[index]] = JJ_GALLERY_FRONT_IMAGES[index];
      }
      for (let index = 0; index < JJ_GALLERY_TURN_IDS.length; index += 1) {
        sources[JJ_GALLERY_TURN_IDS[index]] = JJ_GALLERY_TURN_IMAGES[index];
      }
      sources.titleClosed = JJ_GALLERY_FRONT_TITLE_EYES_CLOSED_IMAGE;
      const sourceKeys = textureKeys;
      texturesWaiting = sourceKeys.length;

      const onTexture = (kind, texture) => {
        if (disposed) {
          texture.dispose();
          return;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.generateMipmaps = true;
        texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        textures[kind] = texture;
        texturesWaiting -= 1;
        if (texturesWaiting > 0) return;
        if (!sourceKeys.every((key) => textures[key])) {
          fail();
          return;
        }
        try {
          root = new THREE.Group();
          root.name = 'jingjing-gallery-3d';
          geometry = new THREE.PlaneGeometry(JJ_GALLERY_ASPECT, 1);
          for (let order = 0; order < sourceKeys.length; order += 1) {
            const key = sourceKeys[order];
            const material = new THREE.MeshBasicMaterial({
              map: textures[key],
              transparent: true,
              opacity: 0,
              depthTest: false,
              depthWrite: false,
              toneMapped: false,
            });
            const mesh = new THREE.Mesh(geometry, material);
            mesh.visible = false;
            mesh.renderOrder = order;
            root.add(mesh);
            materials.push(material);
            meshes.push(mesh);
          }
          scene.add(root);
          for (let index = 0; index < textureKeys.length; index += 1) {
            const weight = textureKeys[index] === 'title' ? 1 : 0;
            opacities[index] = weight;
            setPlane(index, weight);
          }
          ready = true;
          if (host.dataset) host.dataset.three = 'ready';
          if (reduceMotion) {
            setStaticPose();
          } else {
            updateVisual(0, 0);
          }
          resize();
          startLoop();
        } catch (error) {
          fail();
        }
      };
      const onTextureError = () => fail();
      for (const key of sourceKeys) loader.load(sources[key], (texture) => onTexture(key, texture), undefined, onTextureError);
    } catch (error) {
      fail();
    }

    return () => {
      dispose();
    };
  }, []);

  React.useEffect(() => {
    if (blinkApiRef.current) blinkApiRef.current();
  }, [blink]);

  if (failed) {
    return h('div', {
      className: 'jj-three jj-three--3d jj-three--gallery jj-three--fallback',
      'aria-hidden': true,
      'data-renderer': 'img',
    }, h('img', {
      className: 'jj-three-img',
      src: JJ_GALLERY_TITLE_IMAGE,
      alt: '',
      draggable: false,
      decoding: 'async',
    }));
  }

  return h('div', {
    className: 'jj-three jj-three--3d jj-three--gallery',
    ref: hostRef,
    'aria-hidden': true,
    'data-renderer': 'three',
    'data-model': 'gallery-3d',
  }, h('canvas', {
    className: 'jj-three-canvas',
    ref: canvasRef,
    'aria-hidden': true,
  }));
}

function PetPortrait({
  artMode = 'original',
  expression,
  blink,
  palette,
  logo,
  actionKind,
  actionId,
  actionDuration,
}) {
  if (artMode === 'handdrawn') {
    return h(PetSprite, { expression, blink, palette, logo });
  }
  if (artMode === 'card') {
    return h(ThreePet, { blink: !!blink });
  }
  if (artMode === 'gallery') {
    return h(WhaleGallery3D, { actionKind, actionId, actionDuration, blink: !!blink });
  }
  return h(Whale3D, { actionKind, actionId, actionDuration, blink: !!blink });
}
