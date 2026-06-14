/**
 * KOVR Shopify Theme JS
 * Pure Vanilla JavaScript implementation of theme interactions
 */

document.addEventListener('DOMContentLoaded', () => {
  initHeader();
  initDrawersAndModals();
  initAccordions();
  initAjaxCart();
  initQuickView();
  initProductPage();
});

/* ==========================================================================
   1. HEADER & NAVIGATION
   ========================================================================== */
function initHeader() {
  const header = document.querySelector('.site-header');
  if (!header) return;

  // Sticky header class switch on scroll
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      header.classList.add('site-header--scrolled');
      header.classList.remove('site-header--transparent');
    } else {
      if (header.dataset.transparent === 'true') {
        header.classList.add('site-header--transparent');
        header.classList.remove('site-header--scrolled');
      }
    }
  });

  // Mobile menu drawer
  const trigger = document.querySelector('[data-mobile-menu-trigger]');
  const mobileMenu = document.getElementById('MobileMenuDrawer');
  const closeBtn = document.querySelector('[data-mobile-menu-close]');
  const overlay = document.querySelector('.drawer-overlay');

  if (trigger && mobileMenu) {
    trigger.addEventListener('click', () => {
      mobileMenu.classList.add('is-open');
      overlay.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    });
  }

  const closeMobile = () => {
    if (mobileMenu) mobileMenu.classList.remove('is-open');
    overlay.classList.remove('is-open');
    document.body.style.overflow = '';
  };

  if (closeBtn) closeBtn.addEventListener('click', closeMobile);
  if (overlay) overlay.addEventListener('click', closeMobile);
}

/* ==========================================================================
   2. DRAWERS & MODALS GLOBAL
   ========================================================================== */
function initDrawersAndModals() {
  const overlay = document.querySelector('.drawer-overlay');
  
  // Close any active modal/drawer on ESC key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.drawer.is-open, .modal.is-open').forEach(el => {
        el.classList.remove('is-open');
      });
      if (overlay) overlay.classList.remove('is-open');
      document.body.style.overflow = '';
    }
  });

  // Global close buttons
  document.querySelectorAll('[data-drawer-close], [data-modal-close]').forEach(btn => {
    btn.addEventListener('click', () => {
      const parent = btn.closest('.drawer, .modal');
      if (parent) parent.classList.remove('is-open');
      if (overlay) overlay.classList.remove('is-open');
      document.body.style.overflow = '';
    });
  });
}

/* ==========================================================================
   3. ACCORDIONS
   ========================================================================== */
function initAccordions() {
  const headers = document.querySelectorAll('.accordion__header');
  headers.forEach(header => {
    header.addEventListener('click', () => {
      const expanded = header.getAttribute('aria-expanded') === 'true';
      const content = header.nextElementSibling;
      
      header.setAttribute('aria-expanded', !expanded);
      
      if (!expanded) {
        content.style.height = 'auto';
        const height = content.clientHeight + 'px';
        content.style.height = '0';
        // force reflow
        content.offsetHeight;
        content.style.height = height;
        content.addEventListener('transitionend', function handler() {
          content.style.height = 'auto';
          content.removeEventListener('transitionend', handler);
        });
      } else {
        content.style.height = content.clientHeight + 'px';
        content.offsetHeight; // force reflow
        content.style.height = '0';
      }
    });
  });
}

/* ==========================================================================
   4. AJAX CART DRAWER
   ========================================================================== */
function initAjaxCart() {
  const cartDrawer = document.getElementById('CartDrawer');
  const overlay = document.querySelector('.drawer-overlay');
  const cartIconBtn = document.querySelector('[data-cart-drawer-trigger]');

  if (cartIconBtn && cartDrawer) {
    cartIconBtn.addEventListener('click', (e) => {
      e.preventDefault();
      openCartDrawer();
    });
  }

  // Intercept standard Add to Cart forms
  document.body.addEventListener('submit', (e) => {
    const form = e.target.closest('[data-ajax-cart-form]');
    if (form) {
      e.preventDefault();
      const formData = new FormData(form);
      addToCart(formData);
    }
  });

  // Quantity updates in cart drawer
  document.body.addEventListener('click', (e) => {
    const qtyBtn = e.target.closest('[data-qty-change]');
    if (qtyBtn) {
      const input = qtyBtn.parentElement.querySelector('[data-qty-input]');
      const key = qtyBtn.dataset.itemKey;
      let qty = parseInt(input.value);
      if (qtyBtn.dataset.qtyChange === 'plus') {
        qty++;
      } else {
        qty = Math.max(0, qty - 1);
      }
      updateCartItem(key, qty);
    }

    const removeBtn = e.target.closest('[data-cart-remove]');
    if (removeBtn) {
      e.preventDefault();
      const key = removeBtn.dataset.itemKey;
      updateCartItem(key, 0);
    }
  });
}

function openCartDrawer() {
  const cartDrawer = document.getElementById('CartDrawer');
  const overlay = document.querySelector('.drawer-overlay');
  if (cartDrawer) {
    refreshCartDrawer();
    cartDrawer.classList.add('is-open');
    if (overlay) overlay.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }
}

function addToCart(formData) {
  // Add section rendering query param to payload to get the updated cart drawer markup directly
  formData.append('sections', 'cart-drawer');
  formData.append('sections_url', window.location.pathname);

  const submitBtn = document.querySelector('[data-add-to-cart-submit]');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerText = 'Adding...';
  }

  fetch('/cart/add.js', {
    method: 'POST',
    body: formData
  })
  .then(response => response.json())
  .then(data => {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerText = 'Add to Cart';
    }
    // Update drawer HTML and Open
    updateDrawerHtml(data.sections);
    openCartDrawer();
  })
  .catch(error => {
    console.error('Error adding to cart:', error);
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerText = 'Add to Cart';
    }
  });
}

function updateCartItem(key, qty) {
  const data = {
    id: key,
    quantity: qty,
    sections: 'cart-drawer',
    sections_url: window.location.pathname
  };

  fetch('/cart/change.js', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(data)
  })
  .then(response => response.json())
  .then(cartData => {
    updateDrawerHtml(cartData.sections);
  })
  .catch(error => {
    console.error('Error updating cart item:', error);
  });
}

function refreshCartDrawer() {
  fetch('/cart?sections=cart-drawer')
  .then(response => response.json())
  .then(data => {
    updateDrawerHtml(data);
  });
}

function updateDrawerHtml(sectionsObj) {
  const htmlStr = sectionsObj['cart-drawer'];
  if (!htmlStr) return;

  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlStr, 'text/html');
  
  // Replace cart drawer content inside the actual DOM
  const newContent = doc.querySelector('.drawer__content');
  const newFooter = doc.querySelector('.drawer__footer');
  const newHeaderCount = doc.querySelector('[data-cart-count-value]');

  if (newContent) document.querySelector('#CartDrawer .drawer__content').innerHTML = newContent.innerHTML;
  if (newFooter) document.querySelector('#CartDrawer .drawer__footer').innerHTML = newFooter.innerHTML;
  
  // Update Header cart counts
  const currentCountEl = document.querySelector('.header__cart-count');
  if (currentCountEl && newHeaderCount) {
    const count = parseInt(newHeaderCount.innerText);
    currentCountEl.innerText = count;
    currentCountEl.style.display = count === 0 ? 'none' : 'flex';
  }
}

/* ==========================================================================
   5. QUICK VIEW MODAL
   ========================================================================== */
function initQuickView() {
  const qvModal = document.getElementById('QuickViewModal');
  const overlay = document.querySelector('.drawer-overlay');

  document.body.addEventListener('click', (e) => {
    const qvTrigger = e.target.closest('[data-quick-view-trigger]');
    if (qvTrigger) {
      e.preventDefault();
      const productHandle = qvTrigger.dataset.productHandle;
      if (!productHandle) return;

      qvTrigger.innerText = 'Loading...';

      fetch(`/products/${productHandle}?view=quickview`)
      .then(response => response.text())
      .then(html => {
        qvTrigger.innerText = 'Quick Add';
        const contentContainer = qvModal.querySelector('.modal__content');
        if (contentContainer) {
          contentContainer.innerHTML = html;
          qvModal.classList.add('is-open');
          if (overlay) overlay.classList.add('is-open');
          document.body.style.overflow = 'hidden';
          
          // Re-initialize selectors for this dynamic product markup
          initProductSelectors(qvModal);
        }
      })
      .catch(error => {
        console.error('Error fetching quick view:', error);
        qvTrigger.innerText = 'Quick Add';
      });
    }
  });
}

/* ==========================================================================
   6. PRODUCT PAGE INTERACTION
   ========================================================================== */
function initProductPage() {
  const container = document.querySelector('.product-single');
  if (container) {
    initProductSelectors(container);
    initStickyCart(container);
  }
}

function initProductSelectors(container) {
  const variantData = JSON.parse(container.querySelector('[data-variant-json]')?.textContent || '[]');
  const selectNode = container.querySelector('[data-main-variant-select]');
  const swatchInputs = container.querySelectorAll('.swatch-input');

  if (!selectNode || swatchInputs.length === 0) return;

  swatchInputs.forEach(input => {
    input.addEventListener('change', () => {
      // Find selected values
      const selectedOptions = Array.from(container.querySelectorAll('.swatch-input:checked')).map(el => el.value);
      
      // Match with variant
      const matchedVariant = variantData.find(v => {
        return v.options.every((opt, index) => opt === selectedOptions[index]);
      });

      const buyBtn = container.querySelector('[data-add-to-cart-submit]');
      const priceVal = container.querySelector('[data-price-val]');
      const priceCompare = container.querySelector('[data-price-compare-val]');

      if (matchedVariant) {
        selectNode.value = matchedVariant.id;
        
        // Update price
        if (priceVal) {
          priceVal.innerText = formatMoney(matchedVariant.price);
        }
        if (priceCompare) {
          if (matchedVariant.compare_at_price > matchedVariant.price) {
            priceCompare.innerText = formatMoney(matchedVariant.compare_at_price);
            priceCompare.style.display = 'inline';
          } else {
            priceCompare.style.display = 'none';
          }
        }

        // Update add-to-cart button state
        if (matchedVariant.available) {
          if (buyBtn) {
            buyBtn.disabled = false;
            buyBtn.innerText = 'Add to Cart';
          }
        } else {
          if (buyBtn) {
            buyBtn.disabled = true;
            buyBtn.innerText = 'Sold Out';
          }
        }

        // Trigger dynamic gallery updates if variant has image
        if (matchedVariant.featured_image) {
          const featuredImgUrl = matchedVariant.featured_image.src;
          const mainImg = container.querySelector('.product-gallery__item');
          if (mainImg) mainImg.src = featuredImgUrl;
        }

        // Low stock warning message toggle
        const stockMsg = container.querySelector('[data-low-stock-msg]');
        if (stockMsg) {
          // Mock low stock logic
          if (matchedVariant.inventory_quantity <= 3 && matchedVariant.available) {
            stockMsg.style.display = 'block';
          } else {
            stockMsg.style.display = 'none';
          }
        }

      } else {
        if (buyBtn) {
          buyBtn.disabled = true;
          buyBtn.innerText = 'Unavailable';
        }
      }
    });
  });

  // Size Guide trigger in variant selector
  const sizeGuideBtn = container.querySelector('[data-size-guide-trigger]');
  const sizeGuideModal = document.getElementById('SizeGuideModal');
  const overlay = document.querySelector('.drawer-overlay');

  if (sizeGuideBtn && sizeGuideModal) {
    sizeGuideBtn.addEventListener('click', (e) => {
      e.preventDefault();
      sizeGuideModal.classList.add('is-open');
      if (overlay) overlay.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    });
  }
}

function initStickyCart(container) {
  const buyBtn = container.querySelector('[data-add-to-cart-submit]');
  const stickyCart = document.querySelector('.sticky-cart');
  if (!buyBtn || !stickyCart) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) {
        stickyCart.classList.add('is-visible');
      } else {
        stickyCart.classList.remove('is-visible');
      }
    });
  }, {
    rootMargin: '-80px 0px 0px 0px'
  });

  observer.observe(buyBtn);

  // Sync sticky cart checkout click with main form
  const stickyBuyBtn = stickyCart.querySelector('.sticky-cart__buy-btn');
  if (stickyBuyBtn) {
    stickyBuyBtn.addEventListener('click', () => {
      buyBtn.click();
    });
  }
}

/* ==========================================================================
   7. HELPER UTILS
   ========================================================================== */
function formatMoney(cents) {
  // Simple Shopify money formatter mock
  const price = (cents / 100).toFixed(2);
  return `${price} EGP`;
}
