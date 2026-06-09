/* =========================================================
   Minimal — global behaviors
   ========================================================= */
(function () {
  'use strict';

  /* ---------- HTML escaping for values injected into innerHTML ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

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

    function updateShippingBar(totalPrice) {
      var bar = document.querySelector('[data-shipping-bar]');
      if (!bar) return;
      var threshold = parseInt(bar.getAttribute('data-threshold'), 10);
      if (!threshold || isNaN(threshold)) return;
      var pct = Math.min(100, (totalPrice / threshold) * 100);
      var fill = bar.querySelector('[data-shipping-fill]');
      var msg = bar.querySelector('[data-shipping-msg]');
      if (fill) fill.style.width = pct + '%';
      if (msg) {
        var remaining = threshold - totalPrice;
        if (remaining > 0) {
          msg.innerHTML = (bar.getAttribute('data-prefix') || '') +
            ' <strong>' + formatMoney(remaining, moneyFormat) + '</strong> ' +
            (bar.getAttribute('data-suffix') || '');
        } else {
          msg.textContent = bar.getAttribute('data-success') || '';
        }
      }
    }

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
          updateShippingBar(cart.total_price);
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

  /* ---------- Collection filters ---------- */
  function initCollectionFilters() {
    var form = document.querySelector('[data-collection-filters]');
    if (!form) return;

    // Auto-submit when a filter checkbox or the sort dropdown changes.
    form.querySelectorAll('[data-auto-submit]').forEach(function (el) {
      el.addEventListener('change', function () {
        // Drop the page param so filtering returns to page 1.
        var pageInput = form.querySelector('input[name="page"]');
        if (pageInput) pageInput.remove();
        form.submit();
      });
    });

    // Mobile: toggle the filter panel open/closed.
    var toggle = form.querySelector('[data-filter-toggle]');
    var panel = form.querySelector('[data-filter-panel]');
    if (toggle && panel) {
      toggle.addEventListener('click', function () {
        var open = panel.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }
  }

  /* ---------- Search overlay ---------- */
  function initSearchOverlay() {
    var overlay = document.querySelector('[data-search-overlay]');
    if (!overlay) return;
    var toggle = document.querySelector('[data-search-toggle]');
    var input = overlay.querySelector('[data-search-input]');

    function open() {
      overlay.classList.add('is-open');
      overlay.setAttribute('aria-hidden', 'false');
      if (toggle) toggle.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      if (input) setTimeout(function () { input.focus(); }, 60);
    }
    function close() {
      overlay.classList.remove('is-open');
      overlay.setAttribute('aria-hidden', 'true');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }

    if (toggle) toggle.addEventListener('click', open);
    overlay.querySelectorAll('[data-search-close]').forEach(function (el) {
      el.addEventListener('click', close);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && overlay.classList.contains('is-open')) close();
    });
  }

  /* ---------- Slide-out cart drawer ---------- */
  // Shared reference so quick-view and upsell buttons can add to cart + open the drawer.
  var CartDrawer = null;

  function initCartDrawer() {
    var drawer = document.querySelector('[data-cart-drawer]');
    if (!drawer || typeof window.fetch !== 'function') return;

    var moneyFormat = drawer.getAttribute('data-money-format') || '${{amount}}';
    var body = drawer.querySelector('[data-cart-drawer-body]');
    var foot = drawer.querySelector('[data-cart-drawer-foot]');
    var subtotalEl = drawer.querySelector('[data-cart-drawer-subtotal]');
    var rootUrl = (window.Shopify && Shopify.routes && Shopify.routes.root) ? Shopify.routes.root : '/';
    var lastFocus = null;
    var collectionsUrl = drawer.getAttribute('data-collections-url') || (rootUrl + 'collections/all');
    var showRecs = drawer.getAttribute('data-recommendations') !== 'false';
    var labels = {
      empty: drawer.getAttribute('data-label-empty') || 'Your cart is empty.',
      cont: drawer.getAttribute('data-label-continue') || 'Continue shopping',
      remove: drawer.getAttribute('data-label-remove') || 'Remove',
      adding: drawer.getAttribute('data-label-adding') || 'Adding…',
      recommendations: drawer.getAttribute('data-label-recommendations') || 'You may also like'
    };

    function open() {
      lastFocus = document.activeElement;
      drawer.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      var closeBtn = drawer.querySelector('.cart-drawer__close');
      if (closeBtn) setTimeout(function () { closeBtn.focus(); }, 60);
    }
    function close() {
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    function updateCartCount(count) {
      var bubble = document.querySelector('.cart-count-bubble');
      if (!bubble) return;
      var span = bubble.querySelector('span');
      if (count > 0) {
        if (!span) { span = document.createElement('span'); bubble.appendChild(span); }
        span.textContent = count;
      } else if (span) { span.remove(); }
    }

    function thumb(url) {
      if (!url) return '';
      return url + (url.indexOf('?') > -1 ? '&' : '?') + 'width=160';
    }

    function render(cart) {
      updateCartCount(cart.item_count);
      if (!cart.items || cart.items.length === 0) {
        body.innerHTML = '<div class="cart-drawer__empty"><p>' + esc(labels.empty) + '</p>' +
          '<a class="btn btn--outline" href="' + collectionsUrl + '" data-cart-drawer-close>' + esc(labels.cont) + '</a></div>';
        if (foot) foot.hidden = true;
        return;
      }
      var html = '';
      cart.items.forEach(function (item, i) {
        var line = i + 1;
        html += '<div class="cart-drawer__item" data-drawer-line="' + line + '">' +
          '<a href="' + item.url + '" class="cart-drawer__item-media">' +
            (item.image ? '<img src="' + thumb(item.image) + '" alt="" loading="lazy">' : '') +
          '</a>' +
          '<div class="cart-drawer__item-info">' +
            '<a href="' + item.url + '" class="cart-drawer__item-title">' + esc(item.product_title) + '</a>' +
            (item.variant_title ? '<div class="cart-drawer__item-variant">' + esc(item.variant_title) + '</div>' : '') +
            '<div class="cart-drawer__item-bottom">' +
              '<div class="cart-drawer__qty">' +
                '<button type="button" data-drawer-qty="-1" aria-label="Decrease quantity">−</button>' +
                '<span>' + item.quantity + '</span>' +
                '<button type="button" data-drawer-qty="1" aria-label="Increase quantity">+</button>' +
              '</div>' +
              '<span class="cart-drawer__item-price">' + formatMoney(item.final_line_price, moneyFormat) + '</span>' +
            '</div>' +
            '<button type="button" class="cart-drawer__item-remove" data-drawer-remove>' + esc(labels.remove) + '</button>' +
          '</div>' +
        '</div>';
      });
      body.innerHTML = html + '<div class="cart-drawer__upsell" data-cart-upsell hidden></div>';
      if (foot) foot.hidden = false;
      if (subtotalEl) subtotalEl.innerHTML = formatMoney(cart.total_price, moneyFormat);
      renderUpsell(cart);
    }

    function renderUpsell(cart) {
      if (!showRecs) return;
      var holder = body.querySelector('[data-cart-upsell]');
      if (!holder || !cart.items || cart.items.length === 0) return;
      var seed = cart.items[0].product_id;
      fetch(rootUrl + 'recommendations/products.json?product_id=' + seed + '&limit=4&intent=related', { headers: { 'Accept': 'application/json' } })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          var inCart = {};
          cart.items.forEach(function (it) { inCart[it.product_id] = true; });
          var recs = (data.products || []).filter(function (p) { return !inCart[p.id]; }).slice(0, 3);
          if (!recs.length) return;
          var html = '<p class="cart-drawer__upsell-title">' + esc(labels.recommendations) + '</p><div class="cart-drawer__upsell-list">';
          recs.forEach(function (p) {
            var variantId = (p.variants && p.variants[0]) ? p.variants[0].id : null;
            var img = (p.featured_image || (p.images && p.images[0])) || '';
            html += '<div class="cart-drawer__upsell-item">' +
              '<a href="' + p.url + '" class="cart-drawer__upsell-media">' + (img ? '<img src="' + thumb(img) + '" alt="" loading="lazy">' : '') + '</a>' +
              '<div class="cart-drawer__upsell-info">' +
                '<a href="' + p.url + '" class="cart-drawer__upsell-name">' + esc(p.title) + '</a>' +
                '<span class="cart-drawer__upsell-price">' + formatMoney(p.price, moneyFormat) + '</span>' +
              '</div>' +
              (variantId ? '<button type="button" class="cart-drawer__upsell-add" data-upsell-add="' + variantId + '" aria-label="Add ' + esc(p.title) + '">+</button>' : '') +
            '</div>';
          });
          html += '</div>';
          holder.innerHTML = html;
          holder.hidden = false;
        })
        .catch(function () {});
    }

    function addItem(id, qty) {
      return fetch(rootUrl + 'cart/add.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ id: id, quantity: qty || 1 })
      })
        .then(function (r) { if (!r.ok) return r.json().then(function (e) { throw e; }); return r.json(); })
        .then(function () { return fetchCart(); })
        .then(function (cart) { render(cart); open(); return cart; });
    }

    function fetchCart() {
      return fetch(rootUrl + 'cart.js', { headers: { 'Accept': 'application/json' } }).then(function (r) { return r.json(); });
    }

    function changeLine(line, qty) {
      fetch(rootUrl + 'cart/change.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ line: line, quantity: qty })
      }).then(function (r) { return r.json(); }).then(render).catch(function () {});
    }

    // Delegated close (backdrop, close button, dynamic links)
    drawer.addEventListener('click', function (e) {
      if (e.target.closest('[data-cart-drawer-close]')) close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) close();
    });

    // Delegated quantity / remove inside the item list
    body.addEventListener('click', function (e) {
      var stepBtn = e.target.closest('[data-drawer-qty]');
      var removeBtn = e.target.closest('[data-drawer-remove]');
      var upsellBtn = e.target.closest('[data-upsell-add]');
      if (upsellBtn) {
        upsellBtn.setAttribute('disabled', 'disabled');
        addItem(parseInt(upsellBtn.getAttribute('data-upsell-add'), 10), 1)
          .catch(function () {})
          .then(function () { if (upsellBtn) upsellBtn.removeAttribute('disabled'); });
        return;
      }
      if (stepBtn) {
        var row = stepBtn.closest('[data-drawer-line]');
        var line = parseInt(row.getAttribute('data-drawer-line'), 10);
        var cur = parseInt(row.querySelector('.cart-drawer__qty span').textContent, 10) || 0;
        changeLine(line, Math.max(0, cur + parseInt(stepBtn.getAttribute('data-drawer-qty'), 10)));
      } else if (removeBtn) {
        var row2 = removeBtn.closest('[data-drawer-line]');
        changeLine(parseInt(row2.getAttribute('data-drawer-line'), 10), 0);
      }
    });

    // Header cart icon opens the drawer instead of navigating
    var cartLink = document.querySelector('.cart-count-bubble');
    if (cartLink) {
      cartLink.addEventListener('click', function (e) {
        // Let ctrl/cmd/shift/middle-click open the cart page in a new tab as normal.
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
        e.preventDefault();
        open();
        fetchCart().then(render).catch(function () {});
      });
    }

    // Intercept add-to-cart form submissions → AJAX add, then open drawer
    document.querySelectorAll('[data-product-form]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var addBtn = form.querySelector('[data-add-to-cart]');
        var addText = addBtn ? addBtn.querySelector('[data-add-text]') : null;
        var prevText = addText ? addText.textContent : '';
        if (addBtn) addBtn.setAttribute('disabled', 'disabled');
        if (addText) addText.textContent = labels.adding;

        fetch(rootUrl + 'cart/add.js', {
          method: 'POST',
          headers: { 'Accept': 'application/json' },
          body: new FormData(form)
        })
          .then(function (r) {
            if (!r.ok) return r.json().then(function (err) { throw err; });
            return r.json();
          })
          .then(function () { return fetchCart(); })
          .then(function (cart) {
            render(cart);
            open();
          })
          .catch(function () {
            // On failure, fall back to a normal navigation so the user is never stuck.
            form.submit();
          })
          .then(function () {
            if (addBtn) addBtn.removeAttribute('disabled');
            if (addText) addText.textContent = prevText;
          });
      });
    });

    // Expose for quick-view / other modules.
    CartDrawer = { open: open, addItem: addItem, fetchCart: fetchCart, render: render };
  }

  /* ---------- Predictive search ---------- */
  function initPredictiveSearch() {
    var overlay = document.querySelector('[data-search-overlay]');
    if (!overlay || typeof window.fetch !== 'function') return;
    var input = overlay.querySelector('[data-search-input]');
    var results = overlay.querySelector('[data-search-results]');
    if (!input || !results) return;
    var rootUrl = (window.Shopify && Shopify.routes && Shopify.routes.root) ? Shopify.routes.root : '/';
    var timer = null, lastQ = '';
    var labelViewAll = results.getAttribute('data-label-viewall') || 'View all results';
    var labelNoResults = results.getAttribute('data-label-noresults') || 'No results found';

    function sized(url, w) { return url ? url + (url.indexOf('?') > -1 ? '&' : '?') + 'width=' + w : ''; }

    function run(q) {
      var url = rootUrl + 'search/suggest.json?q=' + encodeURIComponent(q) +
        '&resources[type]=product&resources[limit]=6&resources[options][unavailable_products]=last';
      fetch(url, { headers: { 'Accept': 'application/json' } })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          var products = (data.resources && data.resources.results && data.resources.results.products) || [];
          if (!products.length) {
            results.innerHTML = '<p class="search-overlay__empty">' + esc(labelNoResults) + ' “' + esc(q) + '”</p>';
            results.classList.add('is-active');
            return;
          }
          var html = '<ul class="search-suggest">';
          products.forEach(function (p) {
            var img = (p.featured_image && p.featured_image.url) ? p.featured_image.url : (p.image || '');
            html += '<li><a class="search-suggest__item" href="' + p.url + '">' +
              '<span class="search-suggest__media">' + (img ? '<img src="' + sized(img, 120) + '" alt="" loading="lazy">' : '') + '</span>' +
              '<span class="search-suggest__title">' + esc(p.title) + '</span></a></li>';
          });
          html += '</ul><a class="search-suggest__all" href="' + rootUrl + 'search?q=' + encodeURIComponent(q) + '">' + esc(labelViewAll) + '</a>';
          results.innerHTML = html;
          results.classList.add('is-active');
        })
        .catch(function () {});
    }

    input.addEventListener('input', function () {
      var q = input.value.trim();
      if (q === lastQ) return;
      lastQ = q;
      clearTimeout(timer);
      if (q.length < 2) { results.innerHTML = ''; results.classList.remove('is-active'); return; }
      timer = setTimeout(function () { run(q); }, 220);
    });
  }

  /* ---------- Scroll reveal ---------- */
  function initScrollReveal() {
    if (!('IntersectionObserver' in window)) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var main = document.getElementById('MainContent');
    if (!main) return;
    var els = Array.prototype.slice.call(main.querySelectorAll('.shopify-section'));
    if (!els.length) return;
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-revealed'); obs.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.04 });
    els.forEach(function (el) { el.classList.add('reveal-init'); obs.observe(el); });
  }

  /* ---------- Quick view modal ---------- */
  function initQuickView() {
    var modal = document.querySelector('[data-quick-view-modal]');
    if (!modal || typeof window.fetch !== 'function') return;
    var content = modal.querySelector('[data-quick-view-content]');
    var moneyFormat = modal.getAttribute('data-money-format') || '${{amount}}';
    var rootUrl = (window.Shopify && Shopify.routes && Shopify.routes.root) ? Shopify.routes.root : '/';
    var lastFocus = null;
    var L = {
      add: modal.getAttribute('data-label-add') || 'Add to cart',
      soldout: modal.getAttribute('data-label-soldout') || 'Sold out',
      adding: modal.getAttribute('data-label-adding') || 'Adding…',
      loading: modal.getAttribute('data-label-loading') || 'Loading…',
      error: modal.getAttribute('data-label-error') || 'Could not load product.',
      details: modal.getAttribute('data-label-details') || 'View full details'
    };

    function open() { lastFocus = document.activeElement; modal.classList.add('is-open'); modal.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; }
    function close() { modal.classList.remove('is-open'); modal.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
    function sized(url, w) { return url ? url + (url.indexOf('?') > -1 ? '&' : '?') + 'width=' + w : ''; }

    modal.addEventListener('click', function (e) { if (e.target.closest('[data-quick-view-close]')) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('is-open')) close(); });

    function load(handle) {
      open();
      content.innerHTML = '<div class="quick-view__loading">' + esc(L.loading) + '</div>';
      fetch(rootUrl + 'products/' + handle + '.js', { headers: { 'Accept': 'application/json' } })
        .then(function (r) { return r.json(); })
        .then(render)
        .catch(function () { content.innerHTML = '<div class="quick-view__loading">' + esc(L.error) + '</div>'; });
    }

    function render(product) {
      var current = product.variants.filter(function (v) { return v.available; })[0] || product.variants[0];
      var img = (product.featured_image || (product.images && product.images[0])) || '';
      var hasOptions = !(product.variants.length === 1 && product.variants[0].title === 'Default Title');
      var optionsHtml = '';
      if (hasOptions) {
        product.options.forEach(function (optName, oi) {
          var values = [];
          product.variants.forEach(function (v) { if (values.indexOf(v.options[oi]) < 0) values.push(v.options[oi]); });
          var isColor = /colou?r/i.test(optName);
          optionsHtml += '<div class="qv-option" data-qv-option="' + oi + '"><span class="qv-option__label">' + esc(optName) + '</span><div class="qv-option__values">';
          values.forEach(function (val) {
            var checked = val === current.options[oi] ? 'checked' : '';
            if (isColor) {
              optionsHtml += '<label class="qv-color" title="' + esc(val) + '"><input type="radio" name="qv-opt-' + oi + '" value="' + esc(val) + '" ' + checked + '><span class="qv-color__chip" style="background:' + val.toLowerCase().replace(/[^a-z0-9#]/g, '') + '"></span></label>';
            } else {
              optionsHtml += '<label class="qv-pill"><input type="radio" name="qv-opt-' + oi + '" value="' + esc(val) + '" ' + checked + '><span>' + esc(val) + '</span></label>';
            }
          });
          optionsHtml += '</div></div>';
        });
      }
      content.innerHTML =
        '<div class="quick-view__media">' + (img ? '<img src="' + sized(img, 800) + '" alt="' + esc(product.title) + '">' : '') + '</div>' +
        '<div class="quick-view__panel">' +
          (product.vendor ? '<p class="quick-view__vendor">' + esc(product.vendor) + '</p>' : '') +
          '<h2 class="quick-view__title">' + esc(product.title) + '</h2>' +
          '<p class="quick-view__price" data-qv-price>' + formatMoney(current.price, moneyFormat) + '</p>' +
          optionsHtml +
          '<button type="button" class="btn btn--full" data-qv-add>' + (current.available ? esc(L.add) : esc(L.soldout)) + '</button>' +
          '<a class="quick-view__full" href="' + product.url + '">' + esc(L.details) + '</a>' +
        '</div>';

      var priceEl = content.querySelector('[data-qv-price]');
      var addBtn = content.querySelector('[data-qv-add]');

      function matchExact() {
        var opts = [];
        content.querySelectorAll('[data-qv-option]').forEach(function (group) {
          var c = group.querySelector('input:checked');
          opts.push(c ? c.value : null);
        });
        return product.variants.find(function (v) { return v.options.every(function (val, i) { return opts[i] === val; }); });
      }
      function update() {
        if (hasOptions) { var v = matchExact(); if (v) current = v; }
        if (priceEl) priceEl.textContent = formatMoney(current.price, moneyFormat);
        if (addBtn) {
          if (current.available) { addBtn.removeAttribute('disabled'); addBtn.textContent = L.add; }
          else { addBtn.setAttribute('disabled', 'disabled'); addBtn.textContent = L.soldout; }
        }
      }
      content.querySelectorAll('input[type=radio]').forEach(function (inp) { inp.addEventListener('change', update); });
      update();

      if (addBtn) addBtn.addEventListener('click', function () {
        if (!current.available || !CartDrawer) return;
        addBtn.setAttribute('disabled', 'disabled'); addBtn.textContent = L.adding;
        CartDrawer.addItem(current.id, 1)
          .then(function () { close(); })
          .catch(function () {})
          .then(function () { addBtn.removeAttribute('disabled'); addBtn.textContent = L.add; });
      });
    }

    document.querySelectorAll('[data-quick-view]').forEach(function (btn) {
      btn.addEventListener('click', function (e) { e.preventDefault(); load(btn.getAttribute('data-quick-view')); });
    });
  }

  /* ---------- Localization (country/currency) ---------- */
  function initLocalization() {
    document.querySelectorAll('[data-localization-select]').forEach(function (sel) {
      sel.addEventListener('change', function () { if (sel.form) sel.form.submit(); });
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
    initCollectionFilters();
    initSearchOverlay();
    initCartDrawer();
    initPredictiveSearch();
    initScrollReveal();
    initQuickView();
    initLocalization();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
