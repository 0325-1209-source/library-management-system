
let borrowers = [];


// ========================================
// HTML ESCAPING
// ========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}


// ========================================
// BOOKHAVEN CUSTOM NOTIFICATIONS
// ========================================

function createNotificationSystem() {
    if (document.getElementById("bhNotificationStyles")) return;

    const styles = document.createElement("style");
    styles.id = "bhNotificationStyles";

    styles.textContent = `
        .bh-notification-overlay {
            position: fixed;
            inset: 0;
            z-index: 99999;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px;
            background: rgba(35, 24, 17, 0.62);
            backdrop-filter: blur(4px);
            -webkit-backdrop-filter: blur(4px);
            opacity: 0;
            visibility: hidden;
            transition: opacity 0.2s ease, visibility 0.2s ease;
        }

        .bh-notification-overlay.active {
            opacity: 1;
            visibility: visible;
        }

        .bh-notification-dialog {
            position: relative;
            width: 100%;
            max-width: 440px;
            background: #F4EBD9;
            border: 1px solid #442D1C;
            box-shadow: 0 20px 65px rgba(0, 0, 0, 0.3);
            transform: translateY(12px);
            transition: transform 0.2s ease;
            font-family: Arial, sans-serif;
        }

        .bh-notification-overlay.active .bh-notification-dialog {
            transform: translateY(0);
        }

        .bh-notification-header {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 20px 24px;
            background: #442D1C;
            color: #F4EBD9;
        }

        .bh-notification-indicator {
            width: 9px;
            height: 9px;
            flex-shrink: 0;
            background: #E8D1A7;
        }

        .bh-notification-dialog.success .bh-notification-indicator {
            background: #A7B58A;
        }

        .bh-notification-dialog.error .bh-notification-indicator {
            background: #C76B58;
        }

        .bh-notification-dialog.warning .bh-notification-indicator {
            background: #D4A44B;
        }

        .bh-notification-title {
            margin: 0;
            font-family: Georgia, serif;
            font-size: 17px;
            font-weight: 600;
            letter-spacing: 0.2px;
        }

        .bh-notification-body {
            padding: 28px 24px;
        }

        .bh-notification-message {
            margin: 0;
            color: #442D1C;
            font-size: 14px;
            line-height: 1.75;
            white-space: pre-line;
            overflow-wrap: anywhere;
        }

        .bh-notification-footer {
            display: flex;
            justify-content: flex-end;
            gap: 10px;
            padding: 16px 24px;
            border-top: 1px solid rgba(68, 45, 28, 0.18);
            background: rgba(232, 209, 167, 0.2);
        }

        .bh-notification-button {
            min-width: 100px;
            padding: 11px 20px;
            border: 1px solid #442D1C;
            border-radius: 0;
            background: transparent;
            color: #442D1C;
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 1px;
            text-transform: uppercase;
            cursor: pointer;
            transition: background 0.2s ease, color 0.2s ease;
        }

        .bh-notification-button:hover {
            background: #E8D1A7;
        }

        .bh-notification-button.primary {
            background: #743014;
            border-color: #743014;
            color: #F4EBD9;
        }

        .bh-notification-button.primary:hover {
            background: #442D1C;
            border-color: #442D1C;
        }

        .bh-notification-button.danger {
            background: #743014;
            border-color: #743014;
            color: #F4EBD9;
        }

        .bh-notification-button.danger:hover {
            background: #442D1C;
        }

        .bh-notification-progress {
            position: absolute;
            bottom: 0;
            left: 0;
            width: 100%;
            height: 3px;
            background: #E8D1A7;
            transform-origin: left;
        }

        .bh-notification-overlay.active .bh-notification-progress {
            animation: bhNotificationCountdown var(--bh-duration, 3500ms) linear forwards;
        }

        @keyframes bhNotificationCountdown {
            from { transform: scaleX(1); }
            to { transform: scaleX(0); }
        }

        @media (max-width: 480px) {
            .bh-notification-overlay {
                padding: 16px;
            }

            .bh-notification-header {
                padding: 18px;
            }

            .bh-notification-body {
                padding: 24px 18px;
            }

            .bh-notification-footer {
                padding: 14px 18px;
            }

            .bh-notification-button {
                flex: 1;
                min-width: 0;
            }
        }

        @media (prefers-reduced-motion: reduce) {
            .bh-notification-overlay,
            .bh-notification-dialog,
            .bh-notification-button {
                transition: none;
            }

            .bh-notification-progress {
                animation: none !important;
            }
        }
    `;

    document.head.appendChild(styles);

    const overlay = document.createElement("div");
    overlay.id = "bhNotificationOverlay";
    overlay.className = "bh-notification-overlay";

    overlay.innerHTML = `
        <div
            class="bh-notification-dialog"
            id="bhNotificationDialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bhNotificationTitle"
            aria-describedby="bhNotificationMessage"
        >
            <div class="bh-notification-header">
                <span class="bh-notification-indicator"></span>
                <h3 class="bh-notification-title" id="bhNotificationTitle">
                    NOTIFICATION
                </h3>
            </div>

            <div class="bh-notification-body">
                <p class="bh-notification-message" id="bhNotificationMessage"></p>
            </div>

            <div class="bh-notification-footer" id="bhNotificationFooter">
                <button
                    type="button"
                    class="bh-notification-button primary"
                    id="bhNotificationOK"
                >
                    OK
                </button>
            </div>

            <div class="bh-notification-progress" id="bhNotificationProgress"></div>
        </div>
    `;

    document.body.appendChild(overlay);

    overlay.addEventListener("click", event => {
        if (event.target === overlay && !overlay.dataset.confirmation) {
            closeNotification();
        }
    });

    document.getElementById("bhNotificationOK")
        .addEventListener("click", closeNotification);
}

let notificationTimeout = null;
let confirmationResolver = null;


// ========================================
// SHOW NOTIFICATION
// ========================================

function showMessage(message, type = "info") {
    createNotificationSystem();

    const overlay = document.getElementById("bhNotificationOverlay");
    const dialog = document.getElementById("bhNotificationDialog");
    const title = document.getElementById("bhNotificationTitle");
    const messageElement = document.getElementById("bhNotificationMessage");
    const footer = document.getElementById("bhNotificationFooter");
    const progress = document.getElementById("bhNotificationProgress");

    clearTimeout(notificationTimeout);

    if (confirmationResolver) {
        const resolve = confirmationResolver;
        confirmationResolver = null;
        resolve(false);
    }

    delete overlay.dataset.confirmation;

    const notificationTypes = {
        success: "SUCCESS",
        error: "ERROR",
        warning: "WARNING",
        info: "NOTIFICATION"
    };

    dialog.className = "bh-notification-dialog " +
        (notificationTypes[type] ? type : "info");

    title.textContent = notificationTypes[type] || "NOTIFICATION";
    messageElement.textContent = String(message);

    footer.innerHTML = `
        <button
            type="button"
            class="bh-notification-button primary"
            id="bhNotificationOK"
        >
            OK
        </button>
    `;

    document.getElementById("bhNotificationOK")
        .addEventListener("click", closeNotification);

    const duration = 3500;

    progress.style.setProperty("--bh-duration", `${duration}ms`);
    progress.style.display = "block";

    overlay.classList.add("active");

    notificationTimeout = setTimeout(closeNotification, duration);
}


// ========================================
// CLOSE NOTIFICATION
// ========================================

function closeNotification() {
    const overlay = document.getElementById("bhNotificationOverlay");

    if (!overlay) return;

    clearTimeout(notificationTimeout);

    if (confirmationResolver) {
        const resolve = confirmationResolver;
        confirmationResolver = null;
        resolve(false);
    }

    overlay.classList.remove("active");
    delete overlay.dataset.confirmation;
}


// ========================================
// CUSTOM CONFIRMATION
// ========================================

function showConfirmation(message, options = {}) {
    createNotificationSystem();

    const overlay = document.getElementById("bhNotificationOverlay");
    const dialog = document.getElementById("bhNotificationDialog");
    const title = document.getElementById("bhNotificationTitle");
    const messageElement = document.getElementById("bhNotificationMessage");
    const footer = document.getElementById("bhNotificationFooter");
    const progress = document.getElementById("bhNotificationProgress");

    clearTimeout(notificationTimeout);

    if (confirmationResolver) {
        const previousResolve = confirmationResolver;
        confirmationResolver = null;
        previousResolve(false);
    }

    overlay.dataset.confirmation = "true";

    dialog.className = "bh-notification-dialog warning";

    title.textContent = options.title || "CONFIRM ACTION";
    messageElement.textContent = String(message);

    progress.style.display = "none";

    footer.innerHTML = `
        <button
            type="button"
            class="bh-notification-button"
            id="bhNotificationCancel"
        >
            ${escapeHTML(options.cancelText || "CANCEL")}
        </button>

        <button
            type="button"
            class="bh-notification-button ${options.danger ? "danger" : "primary"}"
            id="bhNotificationConfirm"
        >
            ${escapeHTML(options.confirmText || "CONFIRM")}
        </button>
    `;

    overlay.classList.add("active");

    return new Promise(resolve => {
        confirmationResolver = resolve;

        document.getElementById("bhNotificationCancel")
            .addEventListener("click", closeNotification);

        document.getElementById("bhNotificationConfirm")
            .addEventListener("click", () => {
                const currentResolve = confirmationResolver;
                confirmationResolver = null;

                overlay.classList.remove("active");
                delete overlay.dataset.confirmation;

                if (currentResolve) currentResolve(true);
            });
    });
}


// ========================================
// KEYBOARD CONTROLS
// ========================================

document.addEventListener("keydown", event => {
    const overlay = document.getElementById("bhNotificationOverlay");

    if (!overlay || !overlay.classList.contains("active")) return;

    if (event.key === "Escape") {
        closeNotification();
    }
});


// ========================================
// LOAD BORROWERS
// ========================================

async function loadBorrowers() {
    const table = document.getElementById("borrowersTable");

    table.innerHTML = `
        <tr>
            <td colspan="5" class="empty-message">
                Loading borrowers...
            </td>
        </tr>
    `;

    const { data, error } = await supabaseClient
        .from("borrowers")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Error loading borrowers:", error);

        table.innerHTML = `
            <tr>
                <td colspan="5" class="empty-message">
                    Unable to load borrower records.
                </td>
            </tr>
        `;

        showMessage("Unable to load borrower records: " + error.message, "error");

        return;
    }

    borrowers = data || [];

    renderBorrowers();
    updateStatistics();
}


// ========================================
// DISPLAY BORROWERS
// ========================================

function renderBorrowers(list = borrowers) {
    const table = document.getElementById("borrowersTable");

    if (list.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="5" class="empty-message">
                    No borrower records found.
                </td>
            </tr>
        `;

        return;
    }

    table.innerHTML = list.map(borrower => `
        <tr>
            <td>${escapeHTML(borrower.full_name)}</td>

            <td>
                ${escapeHTML(borrower.email || "—")}
            </td>

            <td>
                ${escapeHTML(borrower.phone || "—")}
            </td>

            <td>
                ${borrower.created_at
                    ? escapeHTML(
                        new Date(borrower.created_at).toLocaleDateString()
                    )
                    : "—"}
            </td>

            <td>
                <button
                    class="edit-btn"
                    data-action="edit"
                    data-id="${borrower.id}"
                >
                    Edit
                </button>

                <button
                    class="delete-btn"
                    data-action="delete"
                    data-id="${borrower.id}"
                >
                    Delete
                </button>
            </td>
        </tr>
    `).join("");
}


// ========================================
// BORROWER STATISTICS
// ========================================

function updateStatistics() {
    document.getElementById("totalBorrowers").textContent =
        borrowers.length;

    document.getElementById("borrowersWithEmail").textContent =
        borrowers.filter(borrower => borrower.email?.trim()).length;

    document.getElementById("borrowersWithPhone").textContent =
        borrowers.filter(borrower => borrower.phone?.trim()).length;
}


// ========================================
// OPEN MODAL
// ========================================

function openModal(borrower = null) {
    const modal = document.getElementById("borrowerModal");
    const form = document.getElementById("borrowerForm");

    form.reset();

    if (borrower) {
        document.getElementById("modalTitle").textContent =
            "Edit Borrower";

        document.getElementById("borrowerId").value = borrower.id;
        document.getElementById("borrowerName").value =
            borrower.full_name || "";

        document.getElementById("borrowerEmail").value =
            borrower.email || "";

        document.getElementById("borrowerPhone").value =
            borrower.phone || "";
    } else {
        document.getElementById("modalTitle").textContent =
            "Add New Borrower";

        document.getElementById("borrowerId").value = "";
    }

    modal.classList.add("show");
}


// ========================================
// CLOSE MODAL
// ========================================

function closeModal() {
    document.getElementById("borrowerModal").classList.remove("show");
    document.getElementById("borrowerForm").reset();
}


// ========================================
// SAVE BORROWER
// ========================================

async function saveBorrower(event) {
    event.preventDefault();

    const id = document.getElementById("borrowerId").value;

    const fullName = document.getElementById("borrowerName")
        .value.trim();

    const email = document.getElementById("borrowerEmail")
        .value.trim();

    const phone = document.getElementById("borrowerPhone")
        .value.trim();

    if (!fullName) {
        showMessage("Please enter the borrower's full name.", "warning");
        return;
    }

    const borrowerData = {
        full_name: fullName,
        email: email || null,
        phone: phone || null
    };

    let result;

    if (id) {
        result = await supabaseClient
            .from("borrowers")
            .update(borrowerData)
            .eq("id", id);
    } else {
        result = await supabaseClient
            .from("borrowers")
            .insert([borrowerData]);
    }

    if (result.error) {
        console.error("Error saving borrower:", result.error);
        showMessage("Unable to save borrower. Please try again.", "error");
        return;
    }

    closeModal();
    await loadBorrowers();

    showMessage(
        id
            ? "Borrower updated successfully."
            : "Borrower added successfully.",
        "success"
    );
}


// ========================================
// DELETE BORROWER
// ========================================

async function deleteBorrower(id) {
    const borrower = borrowers.find(
        item => String(item.id) === String(id)
    );

    if (!borrower) {
        return;
    }

    const confirmed = await showConfirmation(
        `Are you sure you want to delete ${borrower.full_name}?`,
        {
            title: "DELETE BORROWER RECORD?",
            confirmText: "DELETE",
            cancelText: "CANCEL",
            danger: true
        }
    );

    if (!confirmed) {
        return;
    }

    const { error } = await supabaseClient
        .from("borrowers")
        .delete()
        .eq("id", id);

    if (error) {
        console.error("Error deleting borrower:", error);

        if (error.code === "23503") {
            showMessage(
                "This borrower cannot be deleted because they have existing borrowing transactions.",
                "warning"
            );
        } else {
            showMessage(
                "Unable to delete borrower. Please try again.",
                "error"
            );
        }

        return;
    }

    await loadBorrowers();

    showMessage("Borrower deleted successfully.", "success");
}


// ========================================
// SEARCH BORROWERS
// ========================================

function searchBorrowers() {
    const searchTerm = document.getElementById("searchBorrowers")
        .value.trim().toLowerCase();

    const filteredBorrowers = borrowers.filter(borrower => {
        return (
            (borrower.full_name || "").toLowerCase().includes(searchTerm) ||
            (borrower.email || "").toLowerCase().includes(searchTerm) ||
            (borrower.phone || "").toLowerCase().includes(searchTerm)
        );
    });

    renderBorrowers(filteredBorrowers);
}


// ========================================
// INITIALIZE PAGE
// ========================================

document.addEventListener("DOMContentLoaded", async () => {

    createNotificationSystem();

    const session = await checkAuth();

    if (!session) {
        return;
    }

    document.getElementById("logoutBtn").addEventListener("click", logout);

    document.getElementById("addBorrowerBtn")
        .addEventListener("click", () => openModal());

    document.getElementById("closeModalBtn")
        .addEventListener("click", closeModal);

    document.getElementById("cancelBorrowerBtn")
        .addEventListener("click", closeModal);

    document.getElementById("borrowerForm")
        .addEventListener("submit", saveBorrower);

    document.getElementById("searchBorrowers")
        .addEventListener("input", searchBorrowers);

    document.getElementById("borrowersTable")
        .addEventListener("click", event => {

            const button = event.target.closest("button[data-action]");

            if (!button) {
                return;
            }

            const action = button.dataset.action;
            const id = button.dataset.id;

            if (action === "edit") {
                const borrower = borrowers.find(
                    item => String(item.id) === String(id)
                );

                if (borrower) {
                    openModal(borrower);
                }
            }

            if (action === "delete") {
                deleteBorrower(id);
            }
        });

    document.getElementById("borrowerModal")
        .addEventListener("click", event => {
            if (event.target.id === "borrowerModal") {
                closeModal();
            }
        });

    await loadBorrowers();
});
