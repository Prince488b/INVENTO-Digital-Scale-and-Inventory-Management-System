
const loginForm = document.getElementById("loginForm");

const loginMessage = document.getElementById("loginMessage");

const loginButton = document.getElementById("loginButton");

const loginButtonLabel = document.getElementById("loginButtonLabel");


loginForm.addEventListener("submit", async function (event) {

    // Prevent the browser from refreshing the page.
    event.preventDefault();

    // Get the entered email and password.
    const email = document.getElementById("email").value.trim();

    const password = document.getElementById("password").value;

    // Hide previous messages.
    loginMessage.classList.add("d-none");

    // Disable the button while login is processing.
    loginButton.disabled = true;
    loginButtonLabel.textContent = "Signing in...";

    try {

        // Send login details to Flask.
        const response = await fetch("/api/auth/login", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            credentials: "same-origin",

            body: JSON.stringify({
                email: email,
                password: password
            })

        });

        const data = await response.json();

        // Check whether login was successful.
        if (!response.ok) {

            throw new Error(
                data.error || "Login failed. Please try again."
            );

        }

        // Display success message.
        loginMessage.textContent = "Login successful! Opening dashboard...";

        loginMessage.className = "alert alert-success";

        // Open dashboard.
        window.location.href = "/dashboard";

    } catch (error) {

        // Display error message.
        loginMessage.textContent = error.message;

        loginMessage.className = "alert alert-danger";

        // Allow another login attempt.
        loginButton.disabled = false;
        loginButtonLabel.textContent = "Sign In";

    }

});
