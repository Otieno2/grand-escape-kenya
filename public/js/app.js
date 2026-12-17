/**
 * Grand Escape Kenya - Main Application Logic
 * Handles currency conversion, mobile navigation, scroll animations, and UI interactions.
 */

// ==========================================
// 1. Global Currency Manager
// ==========================================
const GE = {
  currency: "KES",
  rates: {
    KES: 1,
    USD: 0.0077,
    GBP: 0.006,
    EUR: 0.0071
  },
  
  // Formats a number based on the selected currency
  format(n) {
    const amount = Number(n) * this.rates[this.currency];
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency: this.currency,
      maximumFractionDigits: 0
    }).format(amount);
  },

  // Updates all elements with data-price attribute
  setCurrency(c) {
    if (!this.rates[c]) return;
    this.currency = c;
    
    document.querySelectorAll("[data-price]").forEach(el => {
      el.textContent = this.format(el.dataset.price);
    });
  }
};

// ==========================================
// 2. DOM Initialization
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  
  // --- A. Currency Switcher ---
  const currencySelect = document.querySelector("[data-currency]");
  if (currencySelect) {
    currencySelect.addEventListener("change", (e) => {
      GE.setCurrency(e.target.value);
    });
  }

  // --- B. Mobile Menu Toggle ---
  const menuToggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav");
  
  if (menuToggle && nav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("open");
      // Update accessibility attribute
      menuToggle.setAttribute("aria-expanded", isOpen);
    });
  }

  // --- C. Scroll Reveal Animations ---
  // Fades and slides up elements with the [data-animate] attribute
  const animatedElements = document.querySelectorAll("[data-animate]");
  
  if (animatedElements.length > 0 && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target); // Only animate once per page load
        }
      });
    }, {
      threshold: 0.15, // Trigger when 15% of the element is visible
      rootMargin: "0px 0px -50px 0px" // Trigger slightly before it hits the bottom of the viewport
    });

    animatedElements.forEach((el) => observer.observe(el));
  }

  // --- D. Wishlist Heart Toggle ---
  // Allows users to "save" properties visually
  const wishlistButtons = document.querySelectorAll(".wishlist-btn");
  
  wishlistButtons.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault(); // Prevent any default link behavior
      
      if (btn.textContent.trim() === "♡") {
        btn.textContent = "♥";
        btn.style.color = "#e63946"; // Premium red for active state
        btn.style.background = "white";
      } else {
        btn.textContent = "♡";
        btn.style.color = "var(--ink)";
        btn.style.background = "rgba(255, 255, 255, 0.9)";
      }
    });
  });

});