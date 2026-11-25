
/* ========================================
   NOTIFICATION SYSTEM
======================================== */

function createNotificationSystem() {
    if (document.getElementById("bhNotificationStyles")) return;

    const styles = document.createElement("style");
    styles.id = "bhNotificationStyles";

    styles.textContent = `
        .bh-notification-overlay {
            position: fixed;
            inset: 0;
            z-index: 9999;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            background: rgba(35, 25, 18, 0.58);
            backdrop-filter: blur(3px);
        }

        .bh-notification-modal {
            width: 100%;
            max-width: 420px;
            background: #F4EBD9;
            border: 1px solid rgba(68, 45, 28, 0.3);
            box-shadow: 0 18px 55px rgba(0, 0, 0, 0.25);
            animation: bhNotificationAppear 0.2s ease-out;
        }

        .bh-notification-header {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 18px 18px 18px 22px;
            background: #442D1C;
            color: #F4EBD9;
        }

        .bh-notification-indicator {
            width: 9px;
            height: 9px;
            flex-shrink: 0;
            background: #E8D1A7;
        }

        .bh-notification-modal.success .bh-notification-indicator {
            background: #9DAD75;
        }

        .bh-notification-modal.error .bh-notification-indicator {
            background: #C66B5C;
        }

        .bh-notification-modal.warning .bh-notification-indicator {
            background: #D6A64F;
        }

        .bh-notification-title {
            flex: 1;
            margin: 0;
            font-family: Georgia, serif;
            font-size: 18px;
            font-weight: 500;
            letter-spacing: 0.2px;
        }

        .bh-notification-close {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 30px;
            height: 30px;
            padding: 0;
            border: none;
            background: transparent;
            color: #F4EBD9;
            font-family: Arial, sans-serif;
            font-size: 25px;
            font-weight: 300;
            line-height: 1;
            cursor: pointer;
            transition: background 0.2s, color 0.2s;
        }

        .bh-notification-close:hover {
            background: rgba(244, 235, 217, 0.15);
            color: #E8D1A7;
        }

        .bh-notification-body {
            padding: 24px 22px;
            color: #442D1C;
            font-family: Arial, sans-serif;
            font-size: 14px;
            line-height: 1.65;
        }

        .bh-notification-actions {
            display: flex;
            justify-content: flex-end;
            gap: 10px;
            padding: 0 22px 22px;
        }

        .bh-notification-button {
            min-height: 40px;
            padding: 0 18px;
            border: 1px solid #442D1C;
            background: transparent;
            color: #442D1C;
            font-family: Arial, sans-serif;
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 1px;
            cursor: pointer;
            transition: background 0.2s, color 0.2s;
        }

        .bh-notification-button:hover {
            background: #E8D1A7;
        }

        .bh-notification-button.primary {
            border-color: #743014;
            background: #743014;
            color: #F4EBD9;
        }

        .bh-notification-button.primary:hover {
            background: #442D1C;
        }

        @keyframes bhNotificationAppear {
            from {
                opacity: 0;
                transform: translateY(10px);
            }

            to {
                opacity: 1;
                transform: translateY(0);
            }
        }

        @media (max-width: 480px) {
            .bh-notification-modal {
                max-width: 100%;
            }

            .bh-notification-actions {
                flex-direction: column-reverse;
            }

            .bh-notification-button {
                width: 100%;
            }
        }
    `;

    document.head.appendChild(styles);
}

let notificationResolve = null;

function closeNotification(result = false) {
    const overlay = document.getElementById("bhNotificationOverlay");

    if (overlay) {
        overlay.remove();
    }

    if (notificationResolve) {
        const resolve = notificationResolve;
        notificationResolve = null;
        resolve(result);
    }
}

function createNotificationHeader(titleText) {
    const header = document.createElement("div");
    header.className = "bh-notification-header";

    const indicator = document.createElement("span");
    indicator.className = "bh-notification-indicator";

    const title = document.createElement("h3");
    title.className = "bh-notification-title";
    title.textContent = titleText;

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "bh-notification-close";
    closeButton.innerHTML = "&times;";
    closeButton.setAttribute("aria-label", "Close notification");

    closeButton.addEventListener("click", () => {
        closeNotification(false);
    });

    header.append(indicator, title, closeButton);

    return header;
}

function showMessage(message, type = "info") {
    createNotificationSystem();
    closeNotification();

    const titles = {
        success: "SUCCESS",
        error: "ERROR",
        warning: "ATTENTION",
        info: "NOTICE"
    };

    const overlay = document.createElement("div");
    overlay.id = "bhNotificationOverlay";
    overlay.className = "bh-notification-overlay";

    const modal = document.createElement("div");
    modal.className = `bh-notification-modal ${type}`;

    const header = createNotificationHeader(
        titles[type] || titles.info
    );

    const body = document.createElement("div");
    body.className = "bh-notification-body";
    body.textContent = message;

    modal.append(header, body);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
}

function showSuccess(message) {
    showMessage(message, "success");
}

function showError(message) {
    showMessage(message, "error");
}

function showConfirmation(message, options = {}) {
    createNotificationSystem();
    closeNotification();

    const {
        title = "CONFIRM ACTION",
        confirmText = "CONFIRM",
        cancelText = "CANCEL"
    } = options;

    return new Promise(resolve => {
        notificationResolve = resolve;

        const overlay = document.createElement("div");
        overlay.id = "bhNotificationOverlay";
        overlay.className = "bh-notification-overlay";

        const modal = document.createElement("div");
        modal.className = "bh-notification-modal warning";

        const header = createNotificationHeader(title);

        const body = document.createElement("div");
        body.className = "bh-notification-body";
        body.textContent = message;

        const actions = document.createElement("div");
        actions.className = "bh-notification-actions";

        const cancelButton = document.createElement("button");
        cancelButton.type = "button";
        cancelButton.className = "bh-notification-button";
        cancelButton.textContent = cancelText;

        cancelButton.addEventListener("click", () => {
            closeNotification(false);
        });

        const confirmButton = document.createElement("button");
        confirmButton.type = "button";
        confirmButton.className = "bh-notification-button primary";
        confirmButton.textContent = confirmText;

        confirmButton.addEventListener("click", () => {
            closeNotification(true);
        });

        actions.append(cancelButton, confirmButton);
        modal.append(header, body, actions);
        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        overlay.addEventListener("click", event => {
            if (event.target === overlay) {
                closeNotification(false);
            }
        });
    });
}


/* ========================================
   GLOBAL VARIABLES
======================================== */

let activeReturns = [];


/* ========================================
   HELPER FUNCTIONS
======================================== */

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

function getLocalDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatDate(dateString) {
    if (!dateString) return "—";

    const date = new Date(`${dateString}T00:00:00`);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric"
    });
}

function isOverdue(dueDate) {
    return dueDate < getLocalDateString();
}


/* ========================================
   LOAD ACTIVE RETURNS
======================================== */

async function loadActiveReturns() {
    const { data, error } = await supabaseClient
        .from("borrow_transactions")
        .select(`
            id,
            borrower_id,
            book_id,
            borrow_date,
            due_date,
            status,
            borrower:borrowers(full_name),
            book:books(title)
        `)
        .eq("status", "Borrowed")
        .order("due_date", { ascending: true });

    if (error) {
        console.error("Error loading return records:", error);

        document.getElementById("returnsTable").innerHTML = `
            <tr>
                <td colspan="6" class="empty-message">
                    Unable to load borrowing records.
                </td>
            </tr>
        `;

        showError("Unable to load borrowing records. Please try again.");
        return;
    }

    activeReturns = data || [];

    renderReturns();
    updateReturnStatistics();
}


/* ========================================
   RENDER RETURNS
======================================== */

function renderReturns(records = activeReturns) {
    const table = document.getElementById("returnsTable");

    if (!records.length) {
        table.innerHTML = `
            <tr>
                <td colspan="6" class="empty-message">
                    No books are currently awaiting return.
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = records.map(transaction => {
        const overdue = isOverdue(transaction.due_date);

        return `
            <tr>
                <td>${escapeHTML(transaction.book?.title || "Unknown book")}</td>
                <td>${escapeHTML(transaction.borrower?.full_name || "Unknown borrower")}</td>
                <td>${formatDate(transaction.borrow_date)}</td>
                <td>${formatDate(transaction.due_date)}</td>
                <td>
                    <span class="return-status ${overdue ? "overdue" : "on-time"}">
                        ${overdue ? "Overdue" : "On Time"}
                    </span>
                </td>
                <td>
                    <button
                        class="return-btn"
                        data-return-id="${Number(transaction.id)}"
                    >
                        Process Return
                    </button>
                </td>
            </tr>
        `;
    }).join("");
}


/* ========================================
   UPDATE RETURN STATISTICS
======================================== */

async function updateReturnStatistics() {
    const today = getLocalDateString();

    const overdueCount = activeReturns.filter(transaction =>
        isOverdue(transaction.due_date)
    ).length;

    document.getElementById("activeReturnsCount").textContent =
        activeReturns.length;

    document.getElementById("overdueReturnsCount").textContent =
        overdueCount;

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const { count, error } = await supabaseClient
        .from("borrow_transactions")
        .select("id", { count: "exact", head: true })
        .eq("status", "Returned")
        .gte("returned_at", startOfDay.toISOString())
        .lte("returned_at", endOfDay.toISOString());

    if (error) {
        console.error("Error loading today's returns:", error);
        document.getElementById("returnedTodayCount").textContent = "—";
    } else {
        document.getElementById("returnedTodayCount").textContent = count ?? 0;
    }
}


/* ========================================
   PROCESS RETURN
======================================== */

async function processReturn(transactionId, button) {
    const transaction = activeReturns.find(
        item => item.id === transactionId
    );

    if (!transaction) {
        showError(
            "This borrowing record could not be found. Refresh the page and try again."
        );
        return;
    }

    const bookTitle = transaction.book?.title || "this book";
    const borrowerName = transaction.borrower?.full_name || "this borrower";

    const confirmed = await showConfirmation(
        `Confirm the return of "${bookTitle}" from ${borrowerName}?`,
        {
            title: "CONFIRM BOOK RETURN",
            confirmText: "PROCESS RETURN",
            cancelText: "CANCEL"
        }
    );

    if (!confirmed) return;

    button.disabled = true;
    button.textContent = "Processing...";

    try {
        // Retrieve the latest book quantity before updating it.
        const { data: book, error: bookError } = await supabaseClient
            .from("books")
            .select("id, quantity, available")
            .eq("id", transaction.book_id)
            .single();

        if (bookError || !book) {
            throw new Error("Unable to retrieve the book record.");
        }

        if (book.available >= book.quantity) {
            throw new Error(
                "The book's available quantity is already at its maximum. Check the book inventory before processing this return."
            );
        }

        // Mark the borrowing transaction as returned.
        const returnedAt = new Date().toISOString();

        const { data: updatedTransaction, error: transactionError } =
            await supabaseClient
                .from("borrow_transactions")
                .update({
                    status: "Returned",
                    returned_at: returnedAt
                })
                .eq("id", transactionId)
                .eq("status", "Borrowed")
                .select("id")
                .maybeSingle();

        if (transactionError) {
            throw transactionError;
        }

        if (!updatedTransaction) {
            throw new Error(
                "This borrowing record has already been processed. Refresh the page to see the latest status."
            );
        }

        // Restore one available copy, provided the inventory has not changed.
        const { data: updatedBook, error: updateBookError } =
            await supabaseClient
                .from("books")
                .update({
                    available: book.available + 1
                })
                .eq("id", book.id)
                .eq("available", book.available)
                .lt("available", book.quantity)
                .select("id")
                .maybeSingle();

        if (updateBookError || !updatedBook) {
            // Restore the transaction to Borrowed if inventory could not be updated.
            const { error: rollbackError } = await supabaseClient
                .from("borrow_transactions")
                .update({
                    status: "Borrowed",
                    returned_at: null
                })
                .eq("id", transactionId)
                .eq("status", "Returned");

            if (rollbackError) {
                console.error("Return rollback failed:", rollbackError);
                throw new Error(
                    "The book quantity could not be updated, and the transaction rollback also failed. Please check this record before trying again."
                );
            }

            throw new Error(
                "The book quantity could not be updated. The transaction was restored to Borrowed. Refresh the page and try again."
            );
        }

        showSuccess("Book return processed successfully.");

        await loadActiveReturns();

    } catch (error) {
        console.error("Error processing return:", error);

        showError(
            error.message || "An error occurred while processing the return."
        );

        button.disabled = false;
        button.textContent = "Process Return";
    }
}


/* ========================================
   SEARCH RETURNS
======================================== */

function searchReturns() {
    const searchTerm = document
        .getElementById("searchReturns")
        .value
        .trim()
        .toLowerCase();

    const filteredRecords = activeReturns.filter(transaction => {
        const bookTitle = transaction.book?.title || "";
        const borrowerName = transaction.borrower?.full_name || "";

        return (
            bookTitle.toLowerCase().includes(searchTerm) ||
            borrowerName.toLowerCase().includes(searchTerm)
        );
    });

    renderReturns(filteredRecords);
}


/* ========================================
   INITIALIZATION
======================================== */

document.addEventListener("DOMContentLoaded", async () => {
    createNotificationSystem();

    const session = await checkAuth();

    if (!session) return;

    document.getElementById("logoutBtn").addEventListener("click", logout);

    document.getElementById("searchReturns").addEventListener(
        "input",
        searchReturns
    );

    document.getElementById("returnsTable").addEventListener(
        "click",
        event => {
            const button = event.target.closest("[data-return-id]");

            if (!button) return;

            const transactionId = Number(button.dataset.returnId);

            processReturn(transactionId, button);
        }
    );

    await loadActiveReturns();
});
