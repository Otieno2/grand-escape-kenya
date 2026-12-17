/**
 * Grand Escape Kenya - Booking Logic
 * Handles booking requests to the backend API.
 * 
 * ⚠️ IMPORTANT: Connect a verified payment provider (e.g., Stripe, Pesapal, Flutterwave) 
 * before accepting real money or confirming bookings in production.
 */

// ==========================================
// 1. Core Booking API Helper
// ==========================================

/**
 * Creates a new booking request via the API.
 * @param {Object} details - The booking details.
 * @param {string} details.propertyId - The ID of the property/experience.
 * @param {string} details.checkIn - Check-in date (YYYY-MM-DD).
 * @param {string} details.checkOut - Check-out date (YYYY-MM-DD).
 * @param {number} details.guests - Number of guests.
 * @param {number} details.totalPrice - Total price in base currency (KES).
 * @returns {Promise<Object>} The successful booking response from the server.
 */
async function createBooking(details) {
  // A. Basic Input Validation
  if (!details || !details.propertyId) {
    throw new Error("Missing required booking details (propertyId is required).");
  }

  try {
    // B. API Request
    const response = await fetch("/api/bookings", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // Add Authorization header here if your API requires a JWT token:
        // "Authorization": `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify(details)
    });

    // C. Parse Response
    const data = await response.json();

    // D. Error Handling
    if (!response.ok || !data.success) {
      throw new Error(data.message || "Booking request failed. Please try again.");
    }

    return data;

  } catch (error) {
    // Catch network errors (e.g., offline, server down) or thrown errors above
    console.error("Booking API Error:", error);
    
    // Provide user-friendly fallback messages
    if (error.message.includes("Failed to fetch")) {
      throw new Error("Network error. Please check your internet connection and try again.");
    }
    
    throw error; // Re-throw for the UI to handle
  }
}

// ==========================================
// 2. UI Integration Example (How to use this)
// ==========================================

/**
 * Example: Binds the createBooking function to a "Book Now" form submission.
 * Call this function on your property detail page (e.g., property.html).
 */
function initBookingForm() {
  const bookingForm = document.querySelector("#booking-form");
  const submitBtn = document.querySelector("#book-now-btn");
  const messageEl = document.querySelector("#booking-message");

  if (!bookingForm || !submitBtn) return; // Exit if not on a booking page

  bookingForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    // 1. UI Loading State
    submitBtn.disabled = true;
    submitBtn.textContent = "Processing...";
    messageEl.textContent = "";
    messageEl.className = "form-message";

    // 2. Gather Form Data
    const formData = new FormData(bookingForm);
    const bookingDetails = {
      propertyId: bookingForm.dataset.propertyId, // Assumes <form data-property-id="123">
      checkIn: formData.get("checkIn"),
      checkOut: formData.get("checkOut"),
      guests: parseInt(formData.get("guests"), 10) || 1,
      totalPrice: parseInt(bookingForm.dataset.totalPrice, 10)
    };

    try {
      // 3. Call API
      const result = await createBooking(bookingDetails);

      // 4. Success State
      messageEl.textContent = "Booking confirmed! Redirecting to your dashboard...";
      messageEl.classList.add("success");
      
      // Optional: Redirect to a confirmation page or payment gateway
      setTimeout(() => {
        window.location.href = `/booking-confirmation.html?id=${result.bookingId}`;
      }, 1500);

    } catch (error) {
      // 5. Error State
      messageEl.textContent = error.message;
      messageEl.classList.add("error");
      
      // Reset button
      submitBtn.disabled = false;
      submitBtn.textContent = "Confirm Booking";
    }
  });
}

// Auto-initialize if the form exists on the current page
document.addEventListener("DOMContentLoaded", initBookingForm);