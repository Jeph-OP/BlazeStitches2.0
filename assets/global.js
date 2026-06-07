/* =========================================================
   Minimal — global behaviors
   ========================================================= */
(function () {
  'use strict';

  /* ---------- Money formatting (respects the store's money_format) ---------- */
  function formatMoney(cents, format) {
    if (typeof cents === 'string') cents = cents.replace('.', '');
    format = format || '${{amount}}';
    var placeholder = /\{\{\s*(\w+)\s*\}\}/;
    function fmt(number, precision, thousands, decimal) {
      precision = (precision == null) ? 2 : precision;
      thousands = thousands || ',';
      decimal = decimal || '.';
      if (isNaN(number) || number == null) return '0';
      number = (number / 100).toFixed(precision);
      var parts = number.split('.');
      var dollars = parts[0].replace(/(\d)(?=(\d\d\d)+(?!\d))/g, '$1' + thousands);
      var rest = parts[1] ? decimal + parts[1] : '';
      return dollars + rest;
    }
    var match = format.match(placeholder);
    var token = match ? match[1] : 'amount';
    var value;
    switch (token) {
      case 'amount_no_decimals': value = fmt(cents, 0); break;
      case 'amount_with_comma_separator': value = fmt(cents, 2, '.', ','); break;
      case 'amount_no_decimals_with_comma_separator': value = fmt(cents, 0, '.', ','); break;
      case 'amount_with_space_separator': value = fmt(cents, 2, ' ', '.'); break;
      case 'amount_no_decimals_with_space_separator': value = fmt(cents, 0, ' ', ''); break;
      case 'amount_with_apostrophe_separator': value = fmt(cents, 2, "'", '.'); break;
      default: value = fmt(cents, 2);
    }
    return format.replace(placeholder, value);
  }

  /* ---------- Announcement bar rotation ---------- */
  function initAnnouncementBar() {
    document.querySelectorAll('[data-announcement-bar]').forEach(function (bar) {
      var items = Array.prototype.slice.call(bar.querySelectorAll('.announcement-bar__item'));
      if (items.length <= 1) return;

      var index = 0;
      var interval = parseInt(bar.getAttribute('data-rotate-speed'), 10) || 5000;
      var timer = null;

      function show(i) {
        index = (i + items.length) % items.length;
        items.forEach(function (el, n) { el.classList.toggle('is-active', n === index); });
      }
      function next() { show(index + 1); }
      function prev() { show(index - 1); }
      function start() { stop(); timer = setInterval(next, interval); }
      function stop() { if (timer) clearInterval(timer); }

      var prevBtn = bar.querySelector('[data-announcement-prev]');
      var nextBtn = bar.querySelector('[data-announcement-next]');
      if (prevBtn) prevBtn.addEventListener('click', function () { prev(); start(); });
      if (nextBtn) nextBtn.addEventListener('click', function () { next(); start(); });

      bar.addEventListener('mouseenter', stop);
      bar.addEventListener('mouseleave', start);

      show(0);
      start();
    });
  }

  /* ---------- Mobile navigation ---------- */
  function initMobileNav() {
    var toggle = document.querySelector('[data-mobile-toggle]');
    var nav = document.querySelector('[data-mobile-nav]');
    if (!toggle || !nav) return;
    var close = nav.querySelector('[data-mobile-close]');

    function open() { nav.classList.add('is-open'); document.body.style.overflow = 'hidden'; toggle.setAttribute('aria-expanded', 'true'); }
    function shut() { nav.classList.remove('is-open'); document.body.style.overflow = ''; toggle.setAttribute('aria-expanded', 'false'); }

    toggle.addEventListener('click', open);
    if (close) close.addEventListener('click', shut);
    nav.addEventListener('click', function (e) { if (e.target === nav) shut(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(); });
  }

  /* ---------- Accordion ---------- */
  function initAccordions() {
    document.querySelectorAll('[data-accordion]').forEach(function (accordion) {
      var triggers = accordion.querySelectorAll('.accordion__trigger');
      triggers.forEach(function (trigger) {
        var panel = document.getElementById(trigger.getAttribute('aria-controls'));
        if (!panel) return;
        trigger.addEventListener('click', function () {
          var expanded = trigger.getAttribute('aria-expanded') === 'true';
          trigger.setAttribute('aria-expanded', String(!expanded));
          panel.style.maxHeight = expanded ? null : panel.scrollHeight + 'px';
        });
        if (trigger.getAttribute('aria-expanded') === 'true') {
          panel.style.maxHeight = panel.scrollHeight + 'px';
        }
      });
    });
  }

  /* ---------- Product gallery (thumbnails + zoom) ---------- */
  function initProductGallery() {
    document.querySelectorAll('[data-product-gallery]').forEach(function (gallery) {
      var slides = Array.prototype.slice.call(gallery.querySelectorAll('.product-gallery__slide'));
      var thumbs = Array.prototype.slice.call(gallery.querySelectorAll('.product-gallery__thumb'));
      var stage = gallery.querySelector('.product-gallery__main');

      function activate(id) {
        slides.forEach(function (s) { s.classList.toggle('is-active', s.getAttribute('data-media-id') === id); });
        thumbs.forEach(function (t) { t.classList.toggle('is-active', t.getAttribute('data-media-id') === id); });
      }

      thumbs.forEach(function (thumb) {
        thumb.addEventListener('click', function () { activate(thumb.getAttribute('data-media-id')); });
      });

      // Zoom on hover for the active image
      if (stage) {
        stage.addEventListener('mousemove', function (e) {
          var active = stage.querySelector('.product-gallery__slide.is-active .product-gallery__zoom');
          if (!active) return;
          var rect = stage.getBoundingClientRect();
          var x = ((e.clientX - rect.left) / rect.width) * 100;
          var y = ((e.clientY - rect.top) / rect.height) * 100;
          active.style.transformOrigin = x + '% ' + y + '%';
        });
        stage.addEventListener('mouseenter', function () { stage.classList.add('is-zooming'); });
        stage.addEventListener('mouseleave', function () { stage.classList.remove('is-zooming'); });
      }

      // Expose variant -> image sync
      gallery._galleryActivate = activate;
    });
  }

  /* ---------- Quantity selector ---------- */
  function initQuantity() {
    document.querySelectorAll('[data-quantity]').forEach(function (wrap) {
      var input = wrap.querySelector('input');
      if (!input) return;
      var plusBtn = wrap.querySelector('[data-quantity-change="1"]');
      var scope = wrap.closest('.variant-group, .cart-item');
      var errEl = scope ? scope.querySelector('[data-quantity-error]') : null;

      function getMax() {
        var m = parseInt(input.getAttribute('data-max'), 10);
        return (!isNaN(m) && m >= 0) ? m : null;
      }
      function getMin() {
        var n = parseInt(input.getAttribute('min'), 10);
        return isNaN(n) ? 1 : n;
      }

      // clamp = true clamps the value to the stock max (used on user input / variant change).
      // On initial load we only validate/warn so we never silently change a server-set cart quantity.
      function enforce(clamp) {
        var max = getMax();
        var min = getMin();
        var val = parseInt(input.value, 10);
        if (isNaN(val)) val = min;
        if (clamp) {
          if (max !== null && val > max) val = max;
          if (val < min) val = min;
          input.value = val;
        }
        var atOrOverMax = max !== null && val >= max;
        if (plusBtn) plusBtn.disabled = atOrOverMax;
        if (errEl) {
          if (atOrOverMax && max > 0) {
            errEl.textContent = 'Only ' + max + ' left in stock';
            errEl.hidden = false;
          } else {
            errEl.textContent = '';
            errEl.hidden = true;
          }
        }
      }

      // Exposed so variant selection can re-clamp when stock limits change.
      wrap._enforce = function () { enforce(true); };

      wrap.querySelectorAll('[data-quantity-change]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (btn.disabled) return;
          var step = parseInt(btn.getAttribute('data-quantity-change'), 10);
          var val = parseInt(input.value, 10) || getMin();
          input.value = val + step;
          enforce(true);
          input.dispatchEvent(new Event('change', { bubbles: true }));
        });
      });
      input.addEventListener('change', function () { enforce(true); });

      enforce(false);
    });
  }

  /* ---------- Product variant selection ---------- */
  function initVariantSelection() {
    document.querySelectorAll('[data-product-form]').forEach(function (form) {
      var dataEl = document.getElementById(form.getAttribute('data-variants-id'));
      if (!dataEl) return;
      var variants;
      try { variants = JSON.parse(dataEl.textContent); } catch (e) { return; }

      var optionInputs = Array.prototype.slice.call(form.querySelectorAll('[data-option-input]'));
      var idInput = form.querySelector('[data-variant-id]');
      var priceEl = document.querySelector('[data-product-price]');
      var addBtn = form.querySelector('[data-add-to-cart]');
      var addBtnText = addBtn ? addBtn.querySelector('[data-add-text]') : null;
      var stickyPrice = document.querySelector('[data-sticky-price]');
      var gallery = document.querySelector('[data-product-gallery]');
      var qtyInput = form.querySelector('input[name="quantity"]');

      function variantMax(v) {
        // Limit only applies when inventory is tracked AND backorders are denied.
        if (v && v.inventory_management && v.inventory_policy === 'deny') {
          return Math.max(0, v.inventory_quantity);
        }
        return null;
      }

      function selectedOptions() {
        var opts = {};
        optionInputs.forEach(function (input) {
          if (input.type === 'radio') {
            if (input.checked) opts[input.getAttribute('data-option-position')] = input.value;
          } else {
            opts[input.getAttribute('data-option-position')] = input.value;
          }
        });
        return opts;
      }

      function findVariant(opts) {
        return variants.find(function (v) {
          return v.options.every(function (val, i) { return opts[String(i + 1)] === val; });
        });
      }

      function update() {
        var opts = selectedOptions();
        // Products with only a default variant have no option inputs — use the single variant directly.
        var variant = optionInputs.length === 0 ? variants[0] : findVariant(opts);

        // Update selected-value labels (e.g. color name)
        optionInputs.forEach(function (input) {
          if (input.type === 'radio' && input.checked) {
            var label = form.querySelector('[data-selected-for="' + input.getAttribute('data-option-position') + '"]');
            if (label) label.textContent = input.value;
          }
        });

        if (!variant) {
          if (idInput) idInput.value = '';
          if (addBtn) { addBtn.setAttribute('disabled', 'disabled'); }
          if (addBtnText) addBtnText.textContent = addBtn.getAttribute('data-unavailable-text') || 'Unavailable';
          return;
        }

        if (idInput) idInput.value = variant.id;

        // Use Shopify's money-formatted string so currency settings are always respected.
        if (priceEl) priceEl.textContent = variant.price_formatted;
        if (stickyPrice) stickyPrice.textContent = variant.price_formatted;

        if (addBtn) {
          if (variant.available) {
            addBtn.removeAttribute('disabled');
            if (addBtnText) addBtnText.textContent = addBtn.getAttribute('data-add-text-default') || 'Add to cart';
          } else {
            addBtn.setAttribute('disabled', 'disabled');
            if (addBtnText) addBtnText.textContent = addBtn.getAttribute('data-soldout-text') || 'Sold out';
          }
        }

        // Apply the variant's stock limit to the quantity stepper
        if (qtyInput) {
          var max = variantMax(variant);
          if (max === null) { qtyInput.removeAttribute('data-max'); }
          else { qtyInput.setAttribute('data-max', max); }
          var qtyWrap = qtyInput.closest('[data-quantity]');
          if (qtyWrap && qtyWrap._enforce) qtyWrap._enforce();
        }

        // Sync gallery image to variant featured media
        if (variant.featured_media_id && gallery && gallery._galleryActivate) {
          gallery._galleryActivate(String(variant.featured_media_id));
        }

        // Update URL
        if (window.history.replaceState) {
          var url = new URL(window.location.href);
          url.searchParams.set('variant', variant.id);
          window.history.replaceState({}, '', url.toString());
        }
      }

      optionInputs.forEach(function (input) {
        input.addEventListener('change', update);
      });

      update();
    });
  }

  /* ---------- Cart page: live (AJAX) quantity + totals ---------- */
  function initCartAjax() {
    var form = document.querySelector('[data-cart-form]');
    if (!form || typeof window.fetch !== 'function') return;
    var moneyFormat = form.getAttribute('data-money-format') || '${{amount}}';
    var subtotalEl = document.querySelector('[data-cart-subtotal]');
    var changeUrl = (window.Shopify && window.Shopify.routes && window.Shopify.routes.root ? window.Shopify.routes.root : '/') + 'cart/change.js';

    function updateCartCount(count) {
      var bubble = document.querySelector('.cart-count-bubble');
      if (!bubble) return;
      var span = bubble.querySelector('span');
      if (count > 0) {
        if (!span) { span = document.createElement('span'); bubble.appendChild(span); }
        span.textContent = count;
      } else if (span) {
        span.remove();
      }
    }

    function changeLine(line, qty) {
      fetch(changeUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ line: line, quantity: qty })
      })
        .then(function (r) { return r.json(); })
        .then(function (cart) {
          // Removing a line reindexes the cart — reload to keep the DOM in sync.
          if (qty === 0) { window.location.reload(); return; }
          if (subtotalEl) subtotalEl.innerHTML = formatMoney(cart.total_price, moneyFormat);
          var item = cart.items[line - 1];
          if (item) {
            document.querySelectorAll('[data-line-price="' + line + '"]').forEach(function (el) {
              el.innerHTML = formatMoney(item.final_line_price, moneyFormat);
            });
          }
          updateCartCount(cart.item_count);
        })
        .catch(function () { /* network issue — the manual "Update cart" button still works */ });
    }

    form.querySelectorAll('input[data-cart-line]').forEach(function (input) {
      var timer = null;
      input.addEventListener('change', function () {
        var line = parseInt(input.getAttribute('data-cart-line'), 10);
        var qty = parseInt(input.value, 10);
        if (isNaN(qty) || qty < 0) qty = 0;
        clearTimeout(timer);
        timer = setTimeout(function () { changeLine(line, qty); }, 250);
      });
    });
  }

  /* ---------- Product cards: tap to reveal quick-add on touch ---------- */
  function initProductCardTap() {
    document.querySelectorAll('.product-card').forEach(function (card) {
      card.addEventListener('click', function (e) {
        // Links and buttons keep their normal behavior; tapping elsewhere reveals the CTA.
        if (e.target.closest('a, button')) return;
        card.classList.toggle('is-active');
      });
    });
  }

  /* ---------- Sticky add-to-cart bar (mobile) ---------- */
  function initStickyAtc() {
    var bar = document.querySelector('[data-sticky-atc]');
    var anchor = document.querySelector('[data-atc-anchor]');
    if (!bar || !anchor || !('IntersectionObserver' in window)) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        // Show the sticky bar only once the button has scrolled ABOVE the viewport
        // (entry below the fold is also "not intersecting", but we must not show it then).
        var scrolledPast = entry.boundingClientRect.bottom < 0;
        bar.classList.toggle('is-visible', !entry.isIntersecting && scrolledPast);
      });
    });
    observer.observe(anchor);

    // Sticky bar button scrolls to / submits the main form
    var stickyBtn = bar.querySelector('[data-sticky-add]');
    var mainForm = document.querySelector('[data-product-form]');
    if (stickyBtn && mainForm) {
      stickyBtn.addEventListener('click', function () {
        if (typeof mainForm.requestSubmit === 'function') { mainForm.requestSubmit(); }
        else { mainForm.submit(); }
      });
    }
  }

  /* ---------- Hero slideshow (fade, autoplay, arrows, dots, swipe) ---------- */
  function initSlideshows() {
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    document.querySelectorAll('[data-slideshow]').forEach(function (root) {
      var slides = Array.prototype.slice.call(root.querySelectorAll('[data-slide]'));
      if (slides.length === 0) return;

      var dots = Array.prototype.slice.call(root.querySelectorAll('[data-slideshow-dot]'));
      var prevBtn = root.querySelector('[data-slideshow-prev]');
      var nextBtn = root.querySelector('[data-slideshow-next]');
      var autoplay = parseInt(root.getAttribute('data-autoplay'), 10) || 0;
      if (reduceMotion) autoplay = 0;
      var index = 0;
      var timer = null;

      function show(i) {
        index = (i + slides.length) % slides.length;
        slides.forEach(function (s, n) { s.classList.toggle('is-active', n === index); });
        dots.forEach(function (d, n) {
          var active = n === index;
          d.classList.toggle('is-active', active);
          if (active) { d.setAttribute('aria-selected', 'true'); } else { d.removeAttribute('aria-selected'); }
        });
      }
      function next() { show(index + 1); }
      function prev() { show(index - 1); }
      function start() { stop(); if (autoplay > 0 && slides.length > 1) timer = setInterval(next, autoplay); }
      function stop() { if (timer) { clearInterval(timer); timer = null; } }
      function restart() { start(); }

      if (nextBtn) nextBtn.addEventListener('click', function () { next(); restart(); });
      if (prevBtn) prevBtn.addEventListener('click', function () { prev(); restart(); });
      dots.forEach(function (d, n) { d.addEventListener('click', function () { show(n); restart(); }); });

      // Pause on hover
      root.addEventListener('mouseenter', stop);
      root.addEventListener('mouseleave', start);
      document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });

      // Touch / swipe
      var startX = null;
      root.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; stop(); }, { passive: true });
      root.addEventListener('touchend', function (e) {
        if (startX !== null) {
          var dx = e.changedTouches[0].clientX - startX;
          if (Math.abs(dx) > 40) { if (dx < 0) { next(); } else { prev(); } }
        }
        startX = null;
        start();
      }, { passive: true });

      // Keyboard
      root.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { next(); restart(); }
        else if (e.key === 'ArrowLeft') { prev(); restart(); }
      });

      show(0);
      start();
    });
  }

  /* ---------- Carousel (auto-scroll, arrows, dots, swipe) ---------- */
  function initCarousels() {
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    document.querySelectorAll('[data-carousel]').forEach(function (root) {
      var track = root.querySelector('[data-carousel-track]');
      if (!track) return;
      var slides = Array.prototype.slice.call(track.children);
      if (slides.length === 0) return;

      var prevBtn = root.querySelector('[data-carousel-prev]');
      var nextBtn = root.querySelector('[data-carousel-next]');
      var dotsWrap = root.querySelector('[data-carousel-dots]');
      var autoplay = parseInt(root.getAttribute('data-autoplay'), 10) || 0;
      if (reduceMotion) autoplay = 0;
      var timer = null;
      var dots = [];

      function step() {
        if (slides.length > 1) {
          return slides[1].getBoundingClientRect().left - slides[0].getBoundingClientRect().left;
        }
        return track.clientWidth;
      }
      function perView() { return Math.max(1, Math.round(track.clientWidth / step())); }
      function pageCount() { return Math.max(1, Math.ceil(slides.length / perView())); }
      function currentPage() {
        return Math.min(pageCount() - 1, Math.round(track.scrollLeft / (perView() * step())));
      }
      function goTo(page) {
        var pc = pageCount();
        if (page < 0) page = pc - 1;
        if (page > pc - 1) page = 0;
        track.scrollTo({ left: Math.min(page * perView() * step(), track.scrollWidth), behavior: 'smooth' });
      }
      function next() { goTo(currentPage() + 1); }
      function prev() { goTo(currentPage() - 1); }

      function buildDots() {
        if (!dotsWrap) return;
        dotsWrap.innerHTML = '';
        dots = [];
        var n = pageCount();
        if (n <= 1) return;
        for (var i = 0; i < n; i++) {
          (function (idx) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'carousel__dot';
            b.setAttribute('aria-label', 'Go to page ' + (idx + 1));
            b.addEventListener('click', function () { goTo(idx); restart(); });
            dotsWrap.appendChild(b);
            dots.push(b);
          })(i);
        }
        updateDots();
      }
      function updateDots() {
        var p = currentPage();
        dots.forEach(function (d, i) { d.classList.toggle('is-active', i === p); });
      }

      function start() { stop(); if (autoplay > 0 && pageCount() > 1) timer = setInterval(next, autoplay); }
      function stop() { if (timer) { clearInterval(timer); timer = null; } }
      function restart() { start(); }

      if (nextBtn) nextBtn.addEventListener('click', function () { next(); restart(); });
      if (prevBtn) prevBtn.addEventListener('click', function () { prev(); restart(); });

      var scrollDebounce;
      track.addEventListener('scroll', function () {
        clearTimeout(scrollDebounce);
        scrollDebounce = setTimeout(updateDots, 80);
      });

      // Pause on hover / touch interaction
      root.addEventListener('mouseenter', stop);
      root.addEventListener('mouseleave', start);
      track.addEventListener('touchstart', stop, { passive: true });
      track.addEventListener('touchend', function () { restart(); }, { passive: true });
      document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });

      var resizeDebounce;
      window.addEventListener('resize', function () {
        clearTimeout(resizeDebounce);
        resizeDebounce = setTimeout(buildDots, 150);
      });

      buildDots();
      start();
    });
  }

  /* ---------- Init ---------- */
  function init() {
    initAnnouncementBar();
    initMobileNav();
    initAccordions();
    initProductGallery();
    initQuantity();
    initVariantSelection();
    initStickyAtc();
    initSlideshows();
    initCarousels();
    initCartAjax();
    initProductCardTap();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
