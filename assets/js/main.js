/* Good Wonder Works: header, starfield, intro and scroll animations.
   Animations use GSAP when it loaded and motion is welcome; the page reads fine without either. */
(function () {
  "use strict";

  var docEl = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);

  // ---------- small things ----------
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 24); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // ---------- screenshot gallery and lightbox ----------
  var track = document.querySelector("[data-gallery]");
  if (track) {
    var step = function (dir) {
      var fig = track.querySelector("figure");
      var gap = parseFloat(getComputedStyle(track).columnGap) || 18;
      track.scrollBy({ left: dir * (fig ? fig.getBoundingClientRect().width + gap : 400), behavior: reduceMotion ? "auto" : "smooth" });
    };
    var prev = document.querySelector("[data-gallery-prev]");
    var next = document.querySelector("[data-gallery-next]");
    if (prev) prev.addEventListener("click", function () { step(-1); });
    if (next) next.addEventListener("click", function () { step(1); });
    var syncNav = function () {
      if (prev) prev.disabled = track.scrollLeft < 4;
      if (next) next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 4;
    };
    track.addEventListener("scroll", syncNav, { passive: true });
    window.addEventListener("resize", syncNav);
    syncNav();
  }

  var box = document.querySelector("[data-lightbox]");
  if (box && typeof box.showModal === "function") {
    var boxImg = box.querySelector("img");
    document.querySelectorAll("[data-full]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var img = btn.querySelector("img");
        boxImg.src = btn.getAttribute("data-full");
        boxImg.alt = img ? img.alt : "";
        box.showModal();
      });
    });
    box.addEventListener("click", function (e) { if (e.target === box) box.close(); });
  }

  // ---------- starfield ----------
  function starfield(canvas) {
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var stars = [], shooting = null, nextShot = 0;
    var w = 0, h = 0, dpr = 1, raf = 0, visible = true;
    var px = 0, py = 0, tx = 0, ty = 0;
    var TINTS = ["255,255,255", "222,228,255", "200,210,255", "255,226,170"];

    function build() {
      var rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.min(380, Math.round(w * h / 3200));
      stars = [];
      for (var i = 0; i < n; i++) {
        var z = Math.pow(Math.random(), 1.8);
        stars.push({
          x: Math.random() * w, y: Math.random() * h, z: z,
          r: 0.35 + z * 1.35, a: 0.35 + z * 0.65,
          tw: 0.6 + Math.random() * 2.2, ph: Math.random() * 6.28,
          c: TINTS[Math.random() < 0.08 ? 3 : Math.floor(Math.random() * 3)]
        });
      }
      if (reduceMotion) draw(0);
    }

    function draw(t) {
      ctx.clearRect(0, 0, w, h);
      px += (tx - px) * 0.05;
      py += (ty - py) * 0.05;
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        if (!reduceMotion) {
          s.x += 0.012 + s.z * 0.05;
          if (s.x > w + 4) s.x = -4;
        }
        var tw = reduceMotion ? 1 : 0.65 + 0.35 * Math.sin(t * 0.001 * s.tw + s.ph);
        var x = s.x + px * s.z * 18, y = s.y + py * s.z * 12;
        ctx.globalAlpha = s.a * tw;
        ctx.fillStyle = "rgb(" + s.c + ")";
        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, 6.2832);
        ctx.fill();
        if (s.z > 0.8) {
          ctx.globalAlpha = s.a * tw * 0.18;
          ctx.beginPath();
          ctx.arc(x, y, s.r * 3.2, 0, 6.2832);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      if (reduceMotion) return;
      if (!shooting && t > nextShot) {
        var fromLeft = Math.random() < 0.5;
        shooting = {
          x: fromLeft ? Math.random() * w * 0.4 : w * (0.6 + Math.random() * 0.4),
          y: Math.random() * h * 0.35, vx: (fromLeft ? 1 : -1) * (7 + Math.random() * 4),
          vy: 2.2 + Math.random() * 1.6, life: 0
        };
      }
      if (shooting) {
        var sx = shooting.x, sy = shooting.y;
        var g = ctx.createLinearGradient(sx, sy, sx - shooting.vx * 14, sy - shooting.vy * 14);
        g.addColorStop(0, "rgba(255,236,190,0.95)");
        g.addColorStop(1, "rgba(255,236,190,0)");
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - shooting.vx * 14, sy - shooting.vy * 14);
        ctx.stroke();
        shooting.x += shooting.vx;
        shooting.y += shooting.vy;
        if (++shooting.life > 70) {
          shooting = null;
          nextShot = t + 4000 + Math.random() * 7000;
        }
      }
    }

    function loop(t) {
      if (!visible || document.hidden) { raf = 0; return; }
      draw(t);
      raf = requestAnimationFrame(loop);
    }
    function start() {
      if (!raf && !reduceMotion && visible && !document.hidden) raf = requestAnimationFrame(loop);
    }

    nextShot = performance.now() + 2500;
    build();
    if ("ResizeObserver" in window) new ResizeObserver(build).observe(canvas);
    else window.addEventListener("resize", build);
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; start(); }).observe(canvas);
    document.addEventListener("visibilitychange", start);
    window.addEventListener("pointermove", function (e) {
      tx = e.clientX / window.innerWidth - 0.5;
      ty = e.clientY / window.innerHeight - 0.5;
    }, { passive: true });
    start();
  }
  starfield(document.querySelector("[data-stars]"));

  // ---------- without GSAP or with reduced motion: show everything as is ----------
  if (!hasGsap || reduceMotion) {
    docEl.classList.remove("js-anim");
    return;
  }

  var gsap = window.gsap;
  gsap.registerPlugin(window.ScrollTrigger);
  // keep animations on real time even when frames are slow, so the intro never drags on a busy device
  gsap.ticker.lagSmoothing(0);

  // ---------- hero intro ----------
  var intro = gsap.timeline({ defaults: { ease: "power3.out" } });
  intro
    .fromTo("[data-intro='mark']", { autoAlpha: 0, scale: 0.82, y: 30 }, { autoAlpha: 1, scale: 1, y: 0, duration: 1.3 })
    .fromTo("[data-beacon]", { autoAlpha: 0 },
      { autoAlpha: 1, duration: 0.4, stagger: { each: 0.14, from: "center" } }, "-=0.7")
    .fromTo("[data-beacon] .cone", { scaleY: 0, transformOrigin: "50% 100%" },
      { scaleY: 1, duration: 0.9, stagger: { each: 0.14, from: "center" }, ease: "back.out(1.7)" }, "<")
    .fromTo("[data-beacon] .glow", { scale: 0, transformOrigin: "50% 50%" },
      { scale: 1, duration: 0.6, stagger: { each: 0.14, from: "center" }, ease: "back.out(3)" }, "<")
    .fromTo("[data-intro='word'] > span", { yPercent: 110, autoAlpha: 0 },
      { yPercent: 0, autoAlpha: 1, duration: 0.9, stagger: 0.1 }, "-=0.9")
    .fromTo("[data-intro='gww']", { autoAlpha: 0, letterSpacing: "1.4em" },
      { autoAlpha: 1, letterSpacing: "0.7em", duration: 1.1 }, "-=0.6")
    .fromTo("[data-intro='fade']", { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.12 }, "-=0.8");
  docEl.classList.remove("js-anim");

  // beacons breathe once they are lit
  gsap.utils.toArray("[data-beacon] .cone").forEach(function (cone, i) {
    gsap.to(cone, {
      opacity: 0.62, duration: 1.6 + (i % 3) * 0.35, repeat: -1, yoyo: true,
      ease: "sine.inOut", delay: 2 + i * 0.2
    });
  });

  // the mark leans a little toward the pointer
  var mark = document.querySelector("[data-tilt]");
  if (mark && window.matchMedia("(hover: hover)").matches) {
    var rx = gsap.quickTo(mark, "rotationX", { duration: 0.8, ease: "power3" });
    var ry = gsap.quickTo(mark, "rotationY", { duration: 0.8, ease: "power3" });
    gsap.set(mark, { transformPerspective: 900 });
    window.addEventListener("pointermove", function (e) {
      ry((e.clientX / window.innerWidth - 0.5) * 14);
      rx((e.clientY / window.innerHeight - 0.5) * -10);
    }, { passive: true });
  }

  // hero content drifts up and fades as you scroll away
  gsap.to("[data-hero-inner]", {
    yPercent: -12, autoAlpha: 0.15, ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true }
  });

  // ---------- scroll reveals ----------
  gsap.utils.toArray("[data-reveal]").forEach(function (el) {
    var kind = el.getAttribute("data-reveal");
    var from = { autoAlpha: 0, y: 44 };
    if (kind === "pop") from = { autoAlpha: 0, y: 60, rotation: -2.5, scale: 0.96 };
    if (kind === "left") from = { autoAlpha: 0, x: -50 };
    if (kind === "right") from = { autoAlpha: 0, x: 50 };
    gsap.from(el, Object.assign(from, {
      duration: 1, ease: kind === "pop" ? "back.out(1.4)" : "power3.out",
      scrollTrigger: { trigger: el, start: "top 86%", once: true }
    }));
  });

  gsap.utils.toArray("[data-stagger]").forEach(function (group) {
    gsap.from(group.children, {
      autoAlpha: 0, y: 34, duration: 0.8, stagger: 0.12, ease: "power3.out",
      scrollTrigger: { trigger: group, start: "top 85%", once: true }
    });
  });

  // numbers count up
  gsap.utils.toArray("[data-count]").forEach(function (el) {
    var end = parseFloat(el.getAttribute("data-count"));
    var suffix = el.getAttribute("data-suffix") || "";
    var obj = { v: 0 };
    el.textContent = "0" + suffix;
    gsap.to(obj, {
      v: end, duration: 1.6, ease: "power2.out",
      scrollTrigger: { trigger: el, start: "top 90%", once: true },
      onUpdate: function () { el.textContent = Math.round(obj.v) + suffix; }
    });
  });

  // parallax layers
  gsap.utils.toArray("[data-parallax]").forEach(function (el) {
    var amount = parseFloat(el.getAttribute("data-parallax")) || 10;
    gsap.fromTo(el, { yPercent: -amount }, {
      yPercent: amount, ease: "none",
      scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true }
    });
  });

  // amber thread stitches itself across as you scroll
  gsap.utils.toArray("[data-stitch]").forEach(function (svg) {
    svg.querySelectorAll(".stitch-reveal").forEach(function (path) {
      var len = path.getTotalLength();
      gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
      gsap.to(path, {
        strokeDashoffset: 0, ease: "none",
        scrollTrigger: { trigger: svg, start: "top 92%", end: "bottom 45%", scrub: 0.6 }
      });
    });
  });

  // the Patchkeeper globe turns a little as it passes
  gsap.utils.toArray("[data-spin]").forEach(function (el) {
    gsap.fromTo(el, { rotation: -14 }, {
      rotation: 14, ease: "none",
      scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true }
    });
  });

  // images change the page height as they load; measure the triggers again once everything is in
  window.addEventListener("load", function () { window.ScrollTrigger.refresh(); });
})();
