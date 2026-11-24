
let activeReturns = [];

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

        alert("Unable to load borrowing records. Please try again.");
        return;
    }

    activeReturns = data || [];

    renderReturns();
    updateReturnStatistics();
}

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

async function processReturn(transactionId, button) {
    const transaction = activeReturns.find(
        item => item.id === transactionId
    );

    if (!transaction) {
        alert("This borrowing record could not be found. Refresh the page and try again.");
        return;
    }

    const bookTitle = transaction.book?.title || "this book";
    const borrowerName = transaction.borrower?.full_name || "this borrower";

    const confirmed = confirm(
        `Confirm the return of "${bookTitle}" from ${borrowerName}?`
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

        alert("Book return processed successfully.");

        await loadActiveReturns();

    } catch (error) {
        console.error("Error processing return:", error);
        alert(error.message || "An error occurred while processing the return.");

        button.disabled = false;
        button.textContent = "Process Return";
    }
}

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

document.addEventListener("DOMContentLoaded", async () => {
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
