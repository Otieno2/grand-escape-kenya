/**
 * Grand Escape Kenya - Search & Listing Logic
 * Handles fetching listings from the API, rendering premium cards, 
 * and managing search/filter interactions.
 */

// ==========================================
// 1. Core API Helper
// ==========================================

/**
 * Fetches listings from the backend based on filter criteria.
 * @param {Object} filters - Key-value pairs of search filters (e.g., { location: 'Nairobi', category: 'hotel' })
 * @returns {Promise<Array>} Array of listing objects.
 */
async function findListings(filters) {
  const queryParams = new URLSearchParams();
  
  // Only append valid, non-empty filters to the URL
  Object.entries(filters).forEach(([key, value]) => {
    if (value && value.trim() !== "") {
      queryParams.set(key, value.trim());
    }
  });

  const queryString = queryParams.toString();
  const url = `/api/listings${queryString ? "?" + queryString : ""}`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Failed to fetch listings. Please try again.");
    }

    return data.listings || [];
  } catch (error) {
    console.error("Search API Error:", error);
    throw new Error(error.message || "Network error. Please check your connection.");
  }
}

// ==========================================
// 2. UI Rendering Logic
// ==========================================

/**
 * Renders an array of listing objects into the DOM.
 * @param {Array} items - The listings to render.
 * @param {HTMLElement} container - The DOM element to append the cards to.
 */
function renderListings(items, container) {
  // Clear existing content
  container.innerHTML = "";

  // Handle Empty State
  if (!items || items.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 60px 20px;">
        <p style="font-size: 18px; color: var(--ink); font-weight: 600; margin-bottom: 8px;">No listings found</p>
        <p style="color: var(--muted); font-size: 14px;">Try adjusting your search or filters to find what you're looking for.</p>
      </div>
    `;
    return;
  }

  // Render Each Card using Premium Template
  items.forEach((item) => {
    // Use GE.format if available (for currency switching), otherwise fallback to raw data
    const formattedPrice = (typeof GE !== "undefined" && GE.format) 
      ? GE.format(item.price_per_night) 
      : `${item.currency || "KES"} ${Number(item.price_per_night).toLocaleString()}`;

    const categoryTag = item.category ? item.category.replace("_", " ").toUpperCase() : "LISTING";
    const imageUrl = item.cover_image || "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=900";

    const cardHTML = `
      <article class="card">
        <div class="card-image-wrap">
          <img src="${imageUrl}" alt="${item.title}" loading="lazy">
          <button class="wishlist-btn" aria-label="Add to wishlist">♡</button>
          ${item.is_featured ? '<span class="card-badge">Top Rated</span>' : ''}
        </div>
        <div class="card-body">
          <small class="tag">${categoryTag}</small>
          <h3>${item.title}</h3>
          <p class="location">${item.town}, ${item.county}</p>
          <div class="price-row">
            <b data-price="${item.price_per_night}">${formattedPrice}</b>
            <span class="per-night">/ night</span>
          </div>
        </div>
      </article>
    `;
    
    container.insertAdjacentHTML("beforeend", cardHTML);
  });

  // Re-attach wishlist functionality to newly created buttons (Event Delegation)
  attachWishlistListeners(container);
}

/**
 * Uses event delegation to handle wishlist clicks on dynamically generated cards.
 */
function attachWishlistListeners(container) {
  container.addEventListener("click", (e) => {
    if (e.target.classList.contains("wishlist-btn")) {
      const btn = e.target;
      if (btn.textContent.trim() === "♡") {
        btn.textContent = "♥";
        btn.style.color = "#e63946";
        btn.style.background = "white";
      } else {
        btn.textContent = "♡";
        btn.style.color = "var(--ink)";
        btn.style.background = "rgba(255, 255, 255, 0.9)";
      }
    }
  });
}

// ==========================================
// 3. Event Listeners & Initialization
// ==========================================

document.addEventListener("DOMContentLoaded", () => {
  const searchForm = document.querySelector("#search-form");
  const resultsContainer = document.querySelector("#listing-results");
  const submitBtn = searchForm?.querySelector("button[type='submit']");

  if (!searchForm || !resultsContainer) return;

  // --- A. Handle Form Submission ---
  searchForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    // 1. Loading State
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.dataset.originalText = submitBtn.textContent;
      submitBtn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="animation: spin 1s linear infinite; margin-right: 8px;"><path d="M21 12a9 9 0 1 1-6.219-8.56"></path></svg> Searching...`;
    }
    resultsContainer.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--muted);">Loading amazing stays...</div>`;

    try {
      // 2. Fetch Data
      const formData = new FormData(searchForm);
      const filters = Object.fromEntries(formData.entries());
      const listings = await findListings(filters);

      // 3. Render Data
      renderListings(listings, resultsContainer);

    } catch (error) {
      // 4. Error State
      resultsContainer.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 60px 20px;">
          <p style="color: #e63946; font-weight: 600;">${error.message}</p>
          <button class="btn outline" onclick="document.querySelector('#search-form').requestSubmit()" style="margin-top: 15px;">Try Again</button>
        </div>
      `;
    } finally {
      // 5. Reset Loading State
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = submitBtn.dataset.originalText || "Search";
      }
    }
  });

  // --- B. Handle Filter Chips (Optional but Recommended) ---
  // If you have .filter-chip buttons, this makes them update the form and search automatically
  const filterChips = document.querySelectorAll(".filter-chip");
  if (filterChips.length > 0) {
    filterChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        // Update UI
        filterChips.forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");

        // Update the hidden or visible category input in the form
        const categoryInput = searchForm.querySelector("select[name='category']");
        if (categoryInput) {
          // Use data-value if present, otherwise derive from text (e.g., "Beachfront" -> "beachfront")
          const value = chip.dataset.value || chip.textContent.toLowerCase().replace(/\s+/g, "_");
          
          // Handle "All" selections
          if (value.includes("all")) {
            categoryInput.value = "";
          } else {
            categoryInput.value = value;
          }
        }

        // Trigger the form submission programmatically
        searchForm.requestSubmit();
      });
    });
  }
});