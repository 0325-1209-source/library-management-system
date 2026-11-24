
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
        alert("Please enter the borrower's full name.");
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
        alert("Unable to save borrower. Please try again.");
        return;
    }

    alert(id
        ? "Borrower updated successfully."
        : "Borrower added successfully."
    );

    closeModal();
    await loadBorrowers();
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

    const confirmed = confirm(
        `Are you sure you want to delete ${borrower.full_name}?`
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
            alert(
                "This borrower cannot be deleted because they have existing borrowing transactions."
            );
        } else {
            alert("Unable to delete borrower. Please try again.");
        }

        return;
    }

    alert("Borrower deleted successfully.");

    await loadBorrowers();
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
