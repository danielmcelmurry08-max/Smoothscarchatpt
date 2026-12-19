/* Micro-transitions — SmoothScar, Dec 19 2026 (preview build).
   Four JS-driven effects, all progressive enhancement:
   1. Magnetic primary CTAs (.btn) — button leans toward the cursor,
      its label leans further; springs back on leave. Fine pointers only.
   2. Tab pill glide (.about-tabs) — a pill behind the active tab whose
      leading edge moves first and whose trailing edge catches up.
   3. Skeleton handoff — lazy images sit on a shimmer until they load,
      then settle from a soft blur into the real image (no hard swap).
   4. Velocity tilt — the before/after slider divider swings a few
      degrees in proportion to drag speed, then settles upright.
   5. Carousel depth — in the horizontal swipe strips, the card
      nearest the centre stays full scale, sharp and opaque while
      cards further out shrink slightly, soften and dim.
   The mobile menu's origin-aware grow and the quote button's
   button-to-progress fill are pure CSS in modern.css (the fill is
   switched by the .is-sending class that quote.js already toggles
   around its in-flight state).
   If the visitor prefers reduced motion, this file does nothing and
   modern.css disables its keyframes — the page renders exactly as
   before. Nothing here hides content: every starting state is applied
   by this script, only to elements it can animate. */
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var finePointer = window.matchMedia('(pointer: fine)').matches;

  /* 1. Magnetic buttons -------------------------------------------- */
  if (finePointer) {
    document.querySelectorAll('.btn').forEach(function (btn) {
      /* Wrap a lone text node so the label can lean further than the
         button body. Text content is unchanged. */
      var label = null;
      if (btn.childNodes.length === 1 && btn.firstChild.nodeType === 3 &&
          btn.firstChild.textContent.trim()) {
        label = document.createElement('span');
        label.className = 'btn-label';
        label.textContent = btn.firstChild.textContent;
        btn.replaceChild(label, btn.firstChild);
      }
      var raf = null;
      btn.addEventListener('pointermove', function (event) {
        if (event.pointerType !== 'mouse') return;
        var rect = btn.getBoundingClientRect();
        var dx = (event.clientX - rect.left) / rect.width - 0.5;
        var dy = (event.clientY - rect.top) / rect.height - 0.5;
        if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = null;
          btn.classList.add('magnet-on');
          btn.classList.remove('magnet-off');
          btn.style.transform =
            'translate(' + (dx * 10).toFixed(1) + 'px,' + (dy * 7 - 1).toFixed(1) + 'px)';
          if (label) {
            label.style.transform =
              'translate(' + (dx * 7).toFixed(1) + 'px,' + (dy * 5).toFixed(1) + 'px)';
          }
        });
      });
      btn.addEventListener('pointerleave', function () {
        if (raf) { cancelAnimationFrame(raf); raf = null; }
        btn.classList.remove('magnet-on');
        btn.classList.add('magnet-off');
        btn.style.transform = '';
        if (label) label.style.transform = '';
      });
    });
  }

  /* 2. Tab pill glide (About page story / Q&A tabs) ----------------- */
  var tablist = document.querySelector('.about-tabs');
  if (tablist) {
    var pill = document.createElement('span');
    pill.className = 'tab-pill';
    pill.setAttribute('aria-hidden', 'true');
    tablist.insertBefore(pill, tablist.firstChild);
    tablist.classList.add('has-pill');
    var placePill = function (animate) {
      var active = tablist.querySelector('[role="tab"][aria-selected="true"]');
      if (!active) return;
      if (!animate) pill.style.transition = 'none';
      pill.style.left = active.offsetLeft + 'px';
      pill.style.top = active.offsetTop + 'px';
      pill.style.width = active.offsetWidth + 'px';
      pill.style.height = active.offsetHeight + 'px';
      if (!animate) {
        /* Force the no-transition placement to land before re-arming. */
        void pill.offsetWidth;
        pill.style.transition = '';
      }
    };
    placePill(false);
    new MutationObserver(function () { placePill(true); }).observe(tablist, {
      attributes: true, subtree: true, attributeFilter: ['aria-selected']
    });
    window.addEventListener('resize', function () { placePill(false); });
    window.addEventListener('load', function () { placePill(false); });
  }

  /* 3. Skeleton handoff for lazy images ----------------------------- */
  document.querySelectorAll('img[loading="lazy"]').forEach(function (img) {
    if (img.closest('.compare-layer')) return; /* comparison photos: leave alone */
    img.classList.add('skel-img');
    var reveal = function () {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { img.classList.add('skel-loaded'); });
      });
    };
    if (img.complete && img.naturalWidth > 0) reveal();
    else {
      img.addEventListener('load', reveal, { once: true });
      img.addEventListener('error', function () {
        img.classList.add('skel-loaded');
      }, { once: true });
    }
  });

  /* 3b. Pulse to confirm success ------------------------------------
     On the inquiry confirmation pages, draw a check + one pulse in
     front of the received heading. Decorative only (aria-hidden);
     the heading text is untouched. */
  var heading = document.querySelector('main h1');
  if (heading && heading.textContent.trim() === 'Your inquiry is received.') {
    var badge = document.createElement('span');
    badge.className = 'confirm-check';
    badge.setAttribute('aria-hidden', 'true');
    badge.innerHTML = '<svg viewBox="0 0 64 64"><circle class="ring" cx="32" cy="32" r="28"/><path class="tick" d="M20 33.5 28.5 42 45 24"/></svg>';
    heading.parentNode.insertBefore(badge, heading);
  }

  /* 4. Velocity tilt on the before/after slider divider ------------- */
  document.querySelectorAll('.result-range').forEach(function (range) {
    var host = range.closest('.slider-option, .mobile-slider');
    var line = host && host.querySelector('.slider-line');
    if (!line) return;
    var lastValue = Number(range.value);
    var lastTime = performance.now();
    var settleTimer = null;
    range.addEventListener('input', function () {
      var now = performance.now();
      var dt = Math.max(now - lastTime, 1);
      var velocity = (Number(range.value) - lastValue) / dt; /* % per ms */
      lastValue = Number(range.value);
      lastTime = now;
      var tilt = Math.max(-7, Math.min(7, velocity * 22));
      line.style.transition = 'transform .08s linear';
      line.style.transform = 'rotate(' + tilt.toFixed(2) + 'deg)';
      if (settleTimer) clearTimeout(settleTimer);
      settleTimer = setTimeout(function () {
        line.style.transition = 'transform .45s cubic-bezier(.2,.9,.3,1.3)';
        line.style.transform = 'rotate(0deg)';
      }, 90);
    });
  });

  /* 5. Carousel depth — testimonial / quote swipe strips -------------
     Where .testimonial-cards / .manufacturer-quotes are a real
     horizontal strip (on wide screens they are a static grid and
     nothing scrolls, so the effect never engages there), the card
     nearest the strip's centre sits full scale, sharp and opaque;
     cards further out shrink slightly, soften and dim. Depth is a
     continuous function of distance from centre, recomputed on rAF
     during any scroll — swipe, wheel, keyboard or programmatic — so
     the blur has already faded away before a card reaches the centre
     and text is never blurred at reading position. Card centres are
     measured from getBoundingClientRect centres, which the centre-
     origin scale transform does not move, so there is no feedback
     loop. Only transform / opacity / filter are written: no layout
     shift, and the strip stays fully swipeable and focusable. */
  document.querySelectorAll('.testimonial-cards, .manufacturer-quotes').forEach(function (strip) {
    var cards = Array.prototype.slice.call(strip.children);
    if (cards.length < 2) return;
    var ticking = false;
    var clearDepth = function () {
      cards.forEach(function (card) {
        card.classList.remove('depth-card');
        card.style.transform = '';
        card.style.opacity = '';
        card.style.filter = '';
      });
    };
    var update = function () {
      ticking = false;
      if (strip.scrollWidth <= strip.clientWidth + 4) { clearDepth(); return; }
      var stripRect = strip.getBoundingClientRect();
      var viewCentre = strip.scrollLeft + strip.clientWidth / 2;
      cards.forEach(function (card) {
        var rect = card.getBoundingClientRect();
        var centre = rect.left + rect.width / 2 - stripRect.left + strip.scrollLeft;
        var r = Math.min(1, Math.abs(centre - viewCentre) / (strip.clientWidth / 2));
        card.classList.add('depth-card');
        card.style.transform = 'scale(' + (1 - 0.07 * r).toFixed(4) + ')';
        card.style.opacity = (1 - 0.22 * r).toFixed(3);
        card.style.filter = r < 0.02 ? '' : 'blur(' + (2.5 * r).toFixed(2) + 'px)';
      });
    };
    var request = function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    };
    strip.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    window.addEventListener('load', request);
    request();
  });
})();
