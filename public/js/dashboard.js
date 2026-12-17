
/* =========================================
   GRAND ESCAPE KENYA - DASHBOARD JAVASCRIPT
   ========================================= */

// 1. Mobile navigation
const menuToggle = document.querySelector(".menu-toggle");
const sidebar = document.querySelector(".sidebar");

if (menuToggle && sidebar) {
    menuToggle.addEventListener("click", () => {
        sidebar.classList.toggle("open");
    });
}

// 2. Logout
const logoutButtons = document.querySelectorAll(".logout-btn");

logoutButtons.forEach(button => {
    button.addEventListener("click", async () => {
        const confirmed = window.confirm("Are you sure you want to log out?");

        if (!confirmed) return;

        try {
            const response = await fetch("/api/logout", {
                method: "POST",
                credentials: "same-origin"
            });

            if (response.ok) {
                window.location.href = "/login.html";
            } else {
                alert("Unable to log out. Please try again.");
            }
        } catch (error) {
            console.error("Logout error:", error);
            alert("A connection error occurred.");
        }
    });
});

// 3. Load the signed-in user
async function loadCurrentUser() {
    try {
        const response = await fetch("/api/me", {
            credentials: "same-origin"
        });

        if (response.status === 401) {
            window.location.href = "/login.html";
            return null;
        }

        if (!response.ok) {
            throw new Error("Unable to load account");
        }

        const data = await response.json();
        const user = data.user || data;

        document.querySelectorAll("[data-user-name]").forEach(element => {
            element.textContent = user.fullName || user.name || "User";
        });

        document.querySelectorAll("[data-user-email]").forEach(element => {
            element.textContent = user.email || "";
        });

        return user;
    } catch (error) {
        console.error("Account loading error:", error);
        return null;
    }
}

// 4. Display the current year
document.querySelectorAll("[data-current-year]").forEach(element => {
    element.textContent = new Date().getFullYear();
});

// 5. Load user information when the page opens
loadCurrentUser();
