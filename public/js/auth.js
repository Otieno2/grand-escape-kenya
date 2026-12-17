/**
 * Grand Escape Kenya - Authentication Logic
 * Handles form submission, API requests, password visibility, and UI feedback.
 */

document.addEventListener("DOMContentLoaded", () => {
  // ==========================================
  // 1. UI Enhancements
  // ==========================================
  
  // A. Password Visibility Toggle
  const togglePasswordBtn = document.querySelector(".toggle-password");
  const passwordInput = document.querySelector('input[name="password"]');
  
  if (togglePasswordBtn && passwordInput) {
    togglePasswordBtn.addEventListener("click", () => {
      const isPassword = passwordInput.getAttribute("type") === "password";
      passwordInput.setAttribute("type", isPassword ? "text" : "password");
      togglePasswordBtn.textContent = isPassword ? "🙈" : "👁️"; // Switch icon
      togglePasswordBtn.setAttribute("aria-label", isPassword ? "Hide password" : "Show password");
    });
  }

  // B. Partner Account Type Toggle (Checks URL for ?type=partner)
  const urlParams = new URLSearchParams(window.location.search);
  const accountTypeContainer = document.getElementById("account-type-container");
  
  if (urlParams.get("type") === "partner" && accountTypeContainer) {
    accountTypeContainer.style.display = "flex";
    const partnerRadio = accountTypeContainer.querySelector('input[value="partner"]');
    if (partnerRadio) partnerRadio.checked = true;
  }

  // ==========================================
  // 2. Form Submission Logic
  // ==========================================
  
  const form = document.querySelector("#register-form") || document.querySelector("#login-form");
  const messageEl = document.querySelector("#form-message");
  
  if (!form) return; // Exit if we're not on an auth page

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    
    // Clear previous messages and reset styles
    messageEl.textContent = "Processing...";
    messageEl.className = "form-message";
    
    const isRegister = form.id === "register-form";
    const endpoint = isRegister ? "/api/register" : "/api/login";
    
    // Gather form data
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());

    // Optional: Append account type if it exists (for partner registration)
    const accountType = form.querySelector('input[name="accountType"]:checked');
    if (accountType) {
      data.accountType = accountType.value;
    }

    try {
      // Make API request
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Authentication failed. Please check your details.");
      }

      // Success State
      messageEl.textContent = isRegister ? "Account created successfully! Redirecting..." : "Welcome back! Redirecting...";
      messageEl.classList.add("success");
      
      // Brief delay for UX before redirecting
      setTimeout(() => {
        window.location.href = "/"; // Redirect to homepage or dashboard
      }, 1500);

    } catch (error) {
      // Error State
      console.error("Auth Error:", error);
      messageEl.textContent = error.message;
      messageEl.classList.add("error");
      
      // Shake animation for visual feedback on error (optional but premium)
      form.style.animation = "shake 0.4s ease-in-out";
      setTimeout(() => { form.style.animation = ""; }, 400);
    }
  });
});