
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const loginBtn = document.getElementById("loginBtn");
        const loginMessage = document.getElementById("loginMessage");

        loginBtn.disabled = true;
        loginBtn.textContent = "Signing in...";
        loginMessage.textContent = "";

        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email,
            password
        });

        if (error) {
            loginMessage.textContent = error.message;
            loginMessage.className = "login-message error";
            loginBtn.disabled = false;
            loginBtn.textContent = "Sign In";
            return;
        }

        window.location.href = "dashboard.html";
    });
}

// Protect pages that require administrator authentication.
async function checkAuth() {
    const { data: { session } } = await supabaseClient.auth.getSession();

    if (!session) {
        window.location.href = "login.html";
        return null;
    }

    return session;
}

// Sign out administrator.
async function logout() {
    await supabaseClient.auth.signOut();
    window.location.href = "login.html";
}
