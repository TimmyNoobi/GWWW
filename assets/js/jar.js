/* A tiny taste of WonderJar: drop elements into a glass jar, watch them bump, and find the two reactions
   (Water + Fire = Steam, Fire + Earth = Lava). Physics by Matter.js, loaded only when the jar scrolls near. */
(function () {
  "use strict";

  var root = document.querySelector("[data-jar]");
  if (!root) return;

  var canvas = root.querySelector("canvas");
  var ctx = canvas.getContext("2d");
  var statusEl = root.querySelector("[data-jar-status]");
  var IMG_BASE = root.getAttribute("data-jar");
  var MATTER_SRC = root.getAttribute("data-matter");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Everything is laid out in a fixed logical space and scaled to the canvas size.
  var W = 400, H = 520;
  var JAR = { left: 62, right: 338, top: 108, bottom: 488, r: 70 };
  var R = 25;                 // ball radius
  var DROP_Y = 46;            // where a new ball appears (above the rim)
  var MAX_BALLS = 34;
  var STEP = 1000 / 60;
  var INK = "#2a1840";

  var ELEMENTS = {
    water: { label: "Water" },
    fire: { label: "Fire" },
    earth: { label: "Earth" },
    air: { label: "Air" }
  };
  var REACTIONS = {
    "fire+water": { name: "Steam", colors: ["#ffffff", "#e8f0fb", "#cfdcee"], rise: true },
    "earth+fire": { name: "Lava", colors: ["#ff4d1a", "#ff8a1f", "#ffd23f"], rise: false }
  };

  var images = {};
  var M, engine;
  var balls = [], dying = [], particles = [], labels = [];
  var selected = "water";
  var aimX = W / 2, showAim = false;
  var lastDrop = 0, last = 0, acc = 0, raf = 0, running = false, visible = false, busyUntil = 0;
  var found = {};
  var started = false;

  Object.keys(ELEMENTS).forEach(function (k) {
    var img = new Image();
    img.src = IMG_BASE + "ball-" + k + ".png";
    images[k] = img;
  });

  // ---------- canvas sizing ----------
  function fit() {
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    if (!running) draw(performance.now());
  }
  if ("ResizeObserver" in window) new ResizeObserver(fit).observe(canvas);
  else window.addEventListener("resize", fit);

  function toLogicalX(clientX) {
    var rect = canvas.getBoundingClientRect();
    return (clientX - rect.left) * W / rect.width;
  }
  function clampX(x) {
    return Math.max(JAR.left + R + 3, Math.min(JAR.right - R - 3, x));
  }

  // ---------- physics ----------
  function loadMatter() {
    if (window.Matter) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = MATTER_SRC;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function buildWorld() {
    M = window.Matter;
    engine = M.Engine.create();
    engine.gravity.y = 1;
    var t = 80, wall = { isStatic: true, friction: 0.08, restitution: 0.25 };
    var bodies = [
      // walls rise far above the rim so nothing can leave the jar
      M.Bodies.rectangle(JAR.left - t / 2, (JAR.bottom - JAR.r - 600) / 2, t, JAR.bottom - JAR.r + 600, wall),
      M.Bodies.rectangle(JAR.right + t / 2, (JAR.bottom - JAR.r - 600) / 2, t, JAR.bottom - JAR.r + 600, wall),
      M.Bodies.rectangle((JAR.left + JAR.right) / 2, JAR.bottom + t / 2, JAR.right - JAR.left - 2 * JAR.r + 4, t, wall)
    ];
    // the jar's rounded bottom corners, as short straight segments along each arc
    arcSegments(JAR.left + JAR.r, JAR.bottom - JAR.r, Math.PI, Math.PI / 2, 5, t, wall, bodies);
    arcSegments(JAR.right - JAR.r, JAR.bottom - JAR.r, Math.PI / 2, 0, 5, t, wall, bodies);
    M.Composite.add(engine.world, bodies);
    M.Events.on(engine, "collisionStart", onCollide);
  }

  function arcSegments(cx, cy, a0, a1, n, t, opts, out) {
    for (var i = 0; i < n; i++) {
      var ta = a0 + (a1 - a0) * (i / n), tb = a0 + (a1 - a0) * ((i + 1) / n);
      var ax = cx + JAR.r * Math.cos(ta), ay = cy + JAR.r * Math.sin(ta);
      var bx = cx + JAR.r * Math.cos(tb), by = cy + JAR.r * Math.sin(tb);
      var mx = (ax + bx) / 2, my = (ay + by) / 2;
      var len = Math.hypot(bx - ax, by - ay) + 6;
      var nx = mx - cx, ny = my - cy, nl = Math.hypot(nx, ny);
      var body = M.Bodies.rectangle(mx + nx / nl * t / 2, my + ny / nl * t / 2, len, t,
        Object.assign({ angle: Math.atan2(by - ay, bx - ax) }, opts));
      out.push(body);
    }
  }

  function drop(kind, x) {
    if (!engine) return;
    var now = performance.now();
    if (now - lastDrop < 90) return;
    lastDrop = now;
    var b = M.Bodies.circle(clampX(x), DROP_Y, R, {
      restitution: 0.45, friction: 0.04, frictionStatic: 0.3, frictionAir: 0.006, density: 0.002
    });
    b.gww = { kind: kind, born: now, gone: false };
    M.Body.setAngularVelocity(b, (Math.random() - 0.5) * 0.25);
    M.Composite.add(engine.world, b);
    balls.push(b);
    if (balls.length > MAX_BALLS) remove(balls[0], 0);
    wake();
  }

  function remove(b, delay) {
    if (b.gww.gone) return;
    b.gww.gone = true;
    b.gww.dieAt = performance.now() + (delay || 0);
    balls.splice(balls.indexOf(b), 1);
    dying.push(b);
  }

  function onCollide(ev) {
    ev.pairs.forEach(function (p) {
      var a = p.bodyA, b = p.bodyB;
      if (!a.gww || !b.gww || a.gww.gone || b.gww.gone) return;
      var rx = REACTIONS[[a.gww.kind, b.gww.kind].sort().join("+")];
      if (rx) react(a, b, rx);
    });
  }

  function react(a, b, rx) {
    var x = (a.position.x + b.position.x) / 2, y = (a.position.y + b.position.y) / 2;
    remove(a, 0);
    remove(b, 0);
    burst(x, y, rx);
    labels.push({ text: rx.name + "!", x: x, y: y - 10, born: performance.now() });
    if (!found[rx.name]) {
      found[rx.name] = true;
      var chip = root.querySelector('[data-find="' + rx.name + '"]');
      if (chip) {
        chip.classList.add("is-found");
        chip.textContent = rx.name;
      }
      var count = Object.keys(found).length, total = Object.keys(REACTIONS).length;
      statusEl.textContent = count < total
        ? "You discovered " + rx.name + "! One more reaction is hiding in this jar."
        : "You found both! The full game has 138 discoveries waiting.";
    }
  }

  function burst(x, y, rx) {
    var n = reduceMotion ? 10 : 26;
    for (var i = 0; i < n; i++) {
      var ang = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 3.2;
      particles.push({
        x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - (rx.rise ? 1.2 : 2),
        size: 4 + Math.random() * 7, life: 0, max: 50 + Math.random() * 30,
        color: rx.colors[i % rx.colors.length], rise: rx.rise
      });
    }
  }

  function shake() {
    if (!engine) return;
    balls.forEach(function (b) {
      M.Body.setVelocity(b, { x: (Math.random() - 0.5) * 9, y: -5 - Math.random() * 9 });
      M.Body.setAngularVelocity(b, (Math.random() - 0.5) * 0.4);
    });
    root.classList.remove("is-shaking");
    void root.offsetWidth;
    root.classList.add("is-shaking");
    wake();
  }

  function empty() {
    balls.slice().forEach(function (b, i) { remove(b, i * 25); });
    wake();
  }

  // ---------- drawing ----------
  function jarPath() {
    ctx.beginPath();
    ctx.moveTo(JAR.left, JAR.top);
    ctx.lineTo(JAR.left, JAR.bottom - JAR.r);
    ctx.arcTo(JAR.left, JAR.bottom, JAR.left + JAR.r, JAR.bottom, JAR.r);
    ctx.lineTo(JAR.right - JAR.r, JAR.bottom);
    ctx.arcTo(JAR.right, JAR.bottom, JAR.right, JAR.bottom - JAR.r, JAR.r);
    ctx.lineTo(JAR.right, JAR.top);
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawBall(b, now) {
    var g = b.gww, s = Math.min(1, (now - g.born) / 160);
    s = 1 - Math.pow(1 - s, 3);
    if (g.gone) s *= Math.max(0, 1 - (now - g.dieAt) / 220);
    if (s <= 0) return;
    var img = images[g.kind];
    ctx.save();
    ctx.translate(b.position.x, b.position.y);
    ctx.rotate(b.angle);
    ctx.scale(s, s);
    if (img.complete && img.naturalWidth) ctx.drawImage(img, -R - 1, -R - 1, 2 * R + 2, 2 * R + 2);
    ctx.restore();
  }

  function draw(now) {
    ctx.clearRect(0, 0, W, H);

    // glass body
    jarPath();
    ctx.lineTo(JAR.right, JAR.top);
    ctx.lineTo(JAR.left, JAR.top);
    ctx.closePath();
    ctx.fillStyle = "rgba(255,255,255,0.34)";
    ctx.fill();

    // aim guide
    if (showAim && engine) {
      var x = clampX(aimX), img = images[selected];
      ctx.save();
      ctx.setLineDash([6, 9]);
      ctx.strokeStyle = "rgba(42,24,64,0.28)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, DROP_Y + R + 6);
      ctx.lineTo(x, JAR.bottom - 10);
      ctx.stroke();
      ctx.restore();
      ctx.globalAlpha = 0.55;
      if (img.complete && img.naturalWidth) ctx.drawImage(img, x - R, DROP_Y - R, 2 * R, 2 * R);
      ctx.globalAlpha = 1;
    }

    for (var i = 0; i < balls.length; i++) drawBall(balls[i], now);
    for (i = 0; i < dying.length; i++) drawBall(dying[i], now);

    // particles
    for (i = 0; i < particles.length; i++) {
      var p = particles[i], k = 1 - p.life / p.max;
      ctx.globalAlpha = Math.max(0, k);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (p.rise ? 1 + (1 - k) : k), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // glass outline, rim and shine (drawn over the balls)
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    jarPath();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.stroke();
    jarPath();
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 3;
    ctx.stroke();
    roundRect(JAR.left - 18, JAR.top - 22, JAR.right - JAR.left + 36, 26, 13);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(JAR.left + 24, JAR.top + 34);
    ctx.lineTo(JAR.left + 24, JAR.bottom - JAR.r - 20);
    ctx.stroke();
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(JAR.left + 24, JAR.bottom - JAR.r + 2);
    ctx.lineTo(JAR.left + 24, JAR.bottom - JAR.r + 14);
    ctx.stroke();

    // floating reaction names
    ctx.textAlign = "center";
    ctx.font = "700 30px Fredoka, ui-rounded, system-ui, sans-serif";
    for (i = 0; i < labels.length; i++) {
      var l = labels[i], t = (now - l.born) / 1300;
      ctx.globalAlpha = Math.max(0, 1 - t * t);
      var ly = l.y - 60 * t;
      ctx.lineWidth = 7;
      ctx.strokeStyle = INK;
      ctx.strokeText(l.text, l.x, ly);
      ctx.fillStyle = "#ffd23f";
      ctx.fillText(l.text, l.x, ly);
    }
    ctx.globalAlpha = 1;
  }

  // ---------- loop ----------
  function settled(now) {
    if (now < busyUntil || dying.length || particles.length || labels.length || showAim) return false;
    for (var i = 0; i < balls.length; i++) if (balls[i].speed > 0.05 || balls[i].angularSpeed > 0.01) return false;
    return true;
  }

  function frame(now) {
    if (!visible || document.hidden) { running = false; return; }
    var dt = Math.min(now - last, 50);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      M.Engine.update(engine, STEP);
      acc -= STEP;
    }
    // particles and labels
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life += dt / STEP;
      p.vy += p.rise ? -0.03 : 0.16;
      p.vx *= 0.97;
      p.x += p.vx;
      p.y += p.vy;
      if (p.life >= p.max) particles.splice(i, 1);
    }
    for (i = labels.length - 1; i >= 0; i--) if (now - labels[i].born > 1300) labels.splice(i, 1);
    for (i = dying.length - 1; i >= 0; i--) {
      if (now - dying[i].gww.dieAt > 220) {
        M.Composite.remove(engine.world, dying[i]);
        dying.splice(i, 1);
      }
    }
    draw(now);
    if (settled(now)) { running = false; return; }
    raf = requestAnimationFrame(frame);
  }

  function wake() {
    busyUntil = performance.now() + 800;
    if (running || !engine || !visible || document.hidden) return;
    running = true;
    last = performance.now();
    acc = 0;
    raf = requestAnimationFrame(frame);
  }

  // ---------- input ----------
  canvas.addEventListener("pointermove", function (e) {
    aimX = toLogicalX(e.clientX);
    if (e.pointerType === "mouse") { showAim = true; wake(); }
  });
  canvas.addEventListener("pointerleave", function () { showAim = false; wake(); });
  canvas.addEventListener("pointerdown", function (e) {
    aimX = toLogicalX(e.clientX);
    drop(selected, aimX);
  });
  canvas.addEventListener("focus", function () { showAim = true; wake(); });
  canvas.addEventListener("blur", function () { showAim = false; wake(); });
  canvas.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      aimX = clampX(aimX + (e.key === "ArrowLeft" ? -24 : 24));
      wake();
      e.preventDefault();
    } else if (e.key === "Enter" || e.key === " ") {
      drop(selected, aimX);
      e.preventDefault();
    }
  });

  var picks = root.querySelectorAll("[data-el]");
  picks.forEach(function (btn) {
    btn.addEventListener("click", function () {
      selected = btn.getAttribute("data-el");
      picks.forEach(function (b) { b.setAttribute("aria-checked", String(b === btn)); });
    });
  });
  var shakeBtn = root.querySelector("[data-jar-shake]");
  var emptyBtn = root.querySelector("[data-jar-empty]");
  if (shakeBtn) shakeBtn.addEventListener("click", shake);
  if (emptyBtn) emptyBtn.addEventListener("click", empty);

  document.addEventListener("visibilitychange", wake);

  // ---------- start when the jar comes near the screen ----------
  function intro() {
    if (reduceMotion) return;
    var seq = [["earth", 140], ["air", 260], ["earth", 210], ["water", 120], ["air", 300], ["water", 230]];
    seq.forEach(function (s, i) {
      setTimeout(function () { lastDrop = 0; drop(s[0], s[1]); }, 250 + i * 260);
    });
  }

  var io = new IntersectionObserver(function (entries) {
    visible = entries[0].isIntersecting;
    if (visible && !started) {
      started = true;
      loadMatter().then(function () {
        buildWorld();
        root.classList.add("is-ready");
        wake();
        intro();
      }, function () {
        statusEl.textContent = "The jar could not load. Try refreshing the page.";
      });
    }
    wake();
  }, { rootMargin: "200px 0px" });
  io.observe(canvas);

  fit();
})();
