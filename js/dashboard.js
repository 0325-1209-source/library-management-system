
document.addEventListener("DOMContentLoaded", async () => {
    const session = await checkAuth();
    if (!session) return;

    document.getElementById("logoutBtn").addEventListener("click", logout);

    document.getElementById("currentDate").textContent =
        new Date().toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric"
        });

    const { data: books, error: booksError } = await supabaseClient
        .from("books")
        .select("quantity, available");

    const { count: borrowerCount, error: borrowerError } = await supabaseClient
        .from("borrowers")
        .select("*", { count: "exact", head: true });

    const { count: borrowedCount, error: borrowedError } = await supabaseClient
        .from("borrow_transactions")
        .select("*", { count: "exact", head: true })
        .eq("status", "Borrowed");

    if (booksError || borrowerError || borrowedError) {
        console.error("Dashboard error:", booksError || borrowerError || borrowedError);
        return;
    }

    const totalTitles = books.length;
    const totalBooks = books.reduce((sum, book) => sum + book.quantity, 0);
    const availableBooks = books.reduce((sum, book) => sum + book.available, 0);

    document.getElementById("totalTitles").textContent = totalTitles;
    document.getElementById("totalBooks").textContent = totalBooks;
    document.getElementById("availableBooks").textContent = availableBooks;
    document.getElementById("borrowedBooks").textContent = borrowedCount || 0;
    document.getElementById("totalBorrowers").textContent = borrowerCount || 0;

    const { data: transactions, error: transactionError } = await supabaseClient
        .from("borrow_transactions")
        .select(`
            id,
            borrow_date,
            due_date,
            status,
            borrower:borrowers(full_name),
            book:books(title)
        `)
        .order("created_at", { ascending: false })
        .limit(5);

    const tableBody = document.getElementById("recentTransactions");

    if (transactionError) {
        console.error("Transaction error:", transactionError);
        tableBody.innerHTML = `
            <tr><td colspan="5" class="empty-message">Unable to load transactions.</td></tr>
        `;
        return;
    }

    if (!transactions || transactions.length === 0) {
        tableBody.innerHTML = `
            <tr><td colspan="5" class="empty-message">No transactions recorded yet.</td></tr>
        `;
        return;
    }

    tableBody.innerHTML = transactions.map(transaction => {
        const overdue =
            transaction.status === "Borrowed" &&
            transaction.due_date < new Date().toISOString().split("T")[0];

        const status = overdue ? "Overdue" : transaction.status;
        const statusClass = overdue
            ? "status-overdue"
            : transaction.status === "Returned"
                ? "status-returned"
                : "status-borrowed";

        return `
            <tr>
                <td>${escapeHTML(transaction.borrower?.full_name || "Unknown")}</td>
                <td>${escapeHTML(transaction.book?.title || "Unknown")}</td>
                <td>${formatDate(transaction.borrow_date)}</td>
                <td>${formatDate(transaction.due_date)}</td>
                <td><span class="status-badge ${statusClass}">${status}</span></td>
            </tr>
        `;
    }).join("");
});

function formatDate(date) {
    if (!date) return "—";

    return new Date(date + "T00:00:00").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
    });
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}
