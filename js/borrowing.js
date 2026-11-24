
let borrowers = [];
let availableBooks = [];
let activeLoans = [];


// ========================================
// QUEUE DATA STRUCTURE
// First In, First Out (FIFO)
// ========================================

class BorrowingQueue {
    constructor() {
        this.items = [];
    }

    enqueue(request) {
        this.items.push(request);
    }

    dequeue() {
        return this.items.shift();
    }

    isEmpty() {
        return this.items.length === 0;
    }

    size() {
        return this.items.length;
    }

    getAll() {
        return [...this.items];
    }
}


// ========================================
// STACK DATA STRUCTURE
// Last In, First Out (LIFO)
// ========================================

class BorrowingActionStack {
    constructor() {
        this.items = [];
    }

    push(action) {
        this.items.push(action);
    }

    pop() {
        return this.items.pop();
    }

    isEmpty() {
        return this.items.length === 0;
    }

    size() {
        return this.items.length;
    }

    peek() {
        return this.items[this.items.length - 1] || null;
    }
}


const borrowingQueue = new BorrowingQueue();
const borrowingHistory = new BorrowingActionStack();

let isProcessingQueue = false;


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
// DATE HELPERS
// ========================================

function getLocalDateString() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatDate(date) {
    if (!date) return "—";

    return new Date(`${date}T00:00:00`).toLocaleDateString();
}


// ========================================
// LOAD BORROWERS AND BOOKS
// ========================================

async function loadBorrowingOptions() {
    const [borrowerResult, bookResult] = await Promise.all([
        supabaseClient
            .from("borrowers")
            .select("id, full_name")
            .order("full_name"),

        supabaseClient
            .from("books")
            .select("id, title, author, available")
            .gt("available", 0)
            .order("title")
    ]);

    if (borrowerResult.error || bookResult.error) {
        console.error(
            "Error loading borrowing options:",
            borrowerResult.error || bookResult.error
        );

        alert("Unable to load borrowers or available books.");
        return;
    }

    borrowers = borrowerResult.data || [];
    availableBooks = bookResult.data || [];

    renderBorrowerOptions();
    renderBookOptions();
}


// ========================================
// BORROWER DROPDOWN
// ========================================

function renderBorrowerOptions() {
    const select = document.getElementById("borrowerSelect");

    select.innerHTML = `
        <option value="">Select a borrower</option>
    `;

    if (borrowers.length === 0) {
        select.innerHTML = `
            <option value="">No registered borrowers</option>
        `;
        return;
    }

    borrowers.forEach(borrower => {
        select.innerHTML += `
            <option value="${borrower.id}">
                ${escapeHTML(borrower.full_name)}
            </option>
        `;
    });
}


// ========================================
// BOOK DROPDOWN
// ========================================

function renderBookOptions() {
    const select = document.getElementById("bookSelect");

    select.innerHTML = `
        <option value="">Select an available book</option>
    `;

    if (availableBooks.length === 0) {
        select.innerHTML = `
            <option value="">No available books</option>
        `;
        return;
    }

    availableBooks.forEach(book => {
        select.innerHTML += `
            <option value="${book.id}">
                ${escapeHTML(book.title)} (${book.available} available)
            </option>
        `;
    });
}


// ========================================
// ADD REQUEST TO QUEUE
// ========================================

function addToBorrowingQueue(event) {
    event.preventDefault();

    const borrowerId = document.getElementById("borrowerSelect").value;
    const bookId = document.getElementById("bookSelect").value;
    const dueDate = document.getElementById("dueDate").value;

    if (!borrowerId || !bookId || !dueDate) {
        alert("Please complete all borrowing fields.");
        return;
    }

    if (dueDate <= getLocalDateString()) {
        alert("The due date must be later than today.");
        return;
    }

    const borrower = borrowers.find(
        item => String(item.id) === String(borrowerId)
    );

    const book = availableBooks.find(
        item => String(item.id) === String(bookId)
    );

    if (!borrower || !book) {
        alert("The selected borrower or book is no longer available.");
        return;
    }

    const request = {
        borrowerId: borrower.id,
        borrowerName: borrower.full_name,
        bookId: book.id,
        bookTitle: book.title,
        dueDate: dueDate
    };

    borrowingQueue.enqueue(request);

    document.getElementById("borrowingForm").reset();

    document.getElementById("dueDate").min = getLocalDateString();

    renderQueue();
    updateStatistics();

    processBorrowingQueue();
}


// ========================================
// DISPLAY QUEUE
// ========================================

function renderQueue() {
    const table = document.getElementById("queueTable");
    const requests = borrowingQueue.getAll();

    document.getElementById("queueCount").textContent =
        `${requests.length} ${requests.length === 1 ? "request" : "requests"}`;

    if (requests.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="5" class="empty-message">
                    No pending requests.
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = requests.map((request, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${escapeHTML(request.borrowerName)}</td>
            <td>${escapeHTML(request.bookTitle)}</td>
            <td>${formatDate(request.dueDate)}</td>
            <td>
                <span class="status-badge status-queued">
                    Queued
                </span>
            </td>
        </tr>
    `).join("");
}


// ========================================
// PROCESS BORROWING QUEUE
// ========================================

async function processBorrowingQueue() {
    if (isProcessingQueue) {
        return;
    }

    isProcessingQueue = true;

    const button = document.getElementById("queueBorrowingBtn");
    button.disabled = true;

    try {
        while (!borrowingQueue.isEmpty()) {
            const request = borrowingQueue.dequeue();

            renderQueue();
            updateStatistics();

            const success = await processBorrowingRequest(request);

            if (success) {
                alert(
                    `${request.bookTitle} was successfully borrowed by ${request.borrowerName}.`
                );
            }
        }
    } finally {
        isProcessingQueue = false;
        button.disabled = false;

        renderQueue();
        updateStatistics();

        await Promise.all([
            loadBorrowingOptions(),
            loadActiveBorrowings()
        ]);
    }
}


// ========================================
// PROCESS ONE BORROWING REQUEST
// ========================================

async function processBorrowingRequest(request) {

    // Verify that the borrower still exists.
    const { data: borrower, error: borrowerError } = await supabaseClient
        .from("borrowers")
        .select("id")
        .eq("id", request.borrowerId)
        .maybeSingle();

    if (borrowerError || !borrower) {
        alert("Borrowing failed: The selected borrower no longer exists.");
        return false;
    }

    // Fetch the latest available quantity.
    const { data: book, error: bookError } = await supabaseClient
        .from("books")
        .select("id, title, available")
        .eq("id", request.bookId)
        .maybeSingle();

    if (bookError || !book || book.available < 1) {
        alert(
            `Borrowing failed: ${request.bookTitle} is no longer available.`
        );
        return false;
    }

    // Create the borrowing transaction.
    const { data: transaction, error: transactionError } =
        await supabaseClient
            .from("borrow_transactions")
            .insert([{
                borrower_id: request.borrowerId,
                book_id: request.bookId,
                borrow_date: getLocalDateString(),
                due_date: request.dueDate,
                status: "Borrowed"
            }])
            .select("id")
            .single();

    if (transactionError) {
        console.error("Borrowing transaction error:", transactionError);
        alert("Unable to create the borrowing transaction.");
        return false;
    }

    // Decrease the available book quantity.
    const { data: updatedBook, error: updateError } = await supabaseClient
        .from("books")
        .update({
            available: book.available - 1
        })
        .eq("id", request.bookId)
        .eq("available", book.available)
        .select("id")
        .maybeSingle();

    if (updateError || !updatedBook) {
        // Roll back the transaction if the quantity update fails.
        const { error: rollbackError } = await supabaseClient
            .from("borrow_transactions")
            .delete()
            .eq("id", transaction.id);

        if (rollbackError) {
            console.error("Transaction rollback error:", rollbackError);
        }

        alert(
            "Borrowing could not be completed. The book availability may have changed. Please try again."
        );

        return false;
    }

    // Store the successful borrowing in the Stack.
    borrowingHistory.push({
        transactionId: transaction.id,
        bookId: request.bookId
    });

    updateUndoButton();

    return true;
}


// ========================================
// LOAD ACTIVE BORROWINGS
// ========================================

async function loadActiveBorrowings() {
    const table = document.getElementById("activeBorrowingsTable");

    table.innerHTML = `
        <tr>
            <td colspan="5" class="empty-message">
                Loading borrowings...
            </td>
        </tr>
    `;

    const { data, error } = await supabaseClient
        .from("borrow_transactions")
        .select(`
            id,
            borrow_date,
            due_date,
            status,
            returned_at,
            borrower:borrowers(full_name),
            book:books(title)
        `)
        .eq("status", "Borrowed")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Error loading active borrowings:", error);

        table.innerHTML = `
            <tr>
                <td colspan="5" class="empty-message">
                    Unable to load borrowing records.
                </td>
            </tr>
        `;

        return;
    }

    activeLoans = data || [];

    renderActiveBorrowings();
    updateStatistics();
}


// ========================================
// DISPLAY ACTIVE BORROWINGS
// ========================================

function renderActiveBorrowings() {
    const table = document.getElementById("activeBorrowingsTable");

    if (activeLoans.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="5" class="empty-message">
                    No active borrowings.
                </td>
            </tr>
        `;
        return;
    }

    const today = getLocalDateString();

    table.innerHTML = activeLoans.map(loan => {
        const isOverdue = loan.due_date < today;

        return `
            <tr>
                <td>
                    ${escapeHTML(loan.borrower?.full_name || "Unknown")}
                </td>

                <td>
                    ${escapeHTML(loan.book?.title || "Unknown")}
                </td>

                <td>${formatDate(loan.borrow_date)}</td>

                <td>${formatDate(loan.due_date)}</td>

                <td>
                    <span class="status-badge ${
                        isOverdue ? "status-overdue" : "status-borrowed"
                    }">
                        ${isOverdue ? "Overdue" : "Borrowed"}
                    </span>
                </td>
            </tr>
        `;
    }).join("");
}


// ========================================
// UNDO LAST BORROWING
// Uses Stack: Last In, First Out
// ========================================

async function undoLastBorrowing() {
    if (borrowingHistory.isEmpty()) {
        alert("There is no borrowing action to undo.");
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to undo the most recent borrowing?"
    );

    if (!confirmed) {
        return;
    }

    const button = document.getElementById("undoBorrowingBtn");
    button.disabled = true;

    try {
        const lastAction = borrowingHistory.peek();

        // Check that the transaction is still active.
        const { data: transaction, error: transactionError } =
            await supabaseClient
                .from("borrow_transactions")
                .select("id, book_id, status, returned_at")
                .eq("id", lastAction.transactionId)
                .maybeSingle();

        if (transactionError || !transaction ||
            transaction.status !== "Borrowed" ||
            transaction.returned_at) {

            alert(
                "This borrowing can no longer be undone because its transaction has changed."
            );

            borrowingHistory.pop();
            return;
        }

        // Fetch current book availability.
        const { data: book, error: bookError } = await supabaseClient
            .from("books")
            .select("id, available, quantity")
            .eq("id", lastAction.bookId)
            .maybeSingle();

        if (bookError || !book) {
            alert("Unable to find the associated book.");
            return;
        }

        // Restore one available copy.
        const { data: updatedBook, error: updateError } =
            await supabaseClient
                .from("books")
                .update({
                    available: book.available + 1
                })
                .eq("id", book.id)
                .eq("available", book.available)
                .lte("quantity", book.quantity)
                .select("id")
                .maybeSingle();

        if (updateError || !updatedBook) {
            alert("Unable to restore book availability. Please try again.");
            return;
        }

        // Delete the borrowing transaction.
        const { error: deleteError } = await supabaseClient
            .from("borrow_transactions")
            .delete()
            .eq("id", lastAction.transactionId)
            .eq("status", "Borrowed");

        if (deleteError) {
            console.error("Undo transaction error:", deleteError);

            // Attempt to restore the previous book quantity.
            const { error: rollbackError } = await supabaseClient
                .from("books")
                .update({
                    available: book.available
                })
                .eq("id", book.id)
                .eq("available", book.available + 1);

            if (rollbackError) {
                console.error("Undo rollback error:", rollbackError);
            }

            alert("Unable to undo the borrowing transaction.");
            return;
        }

        borrowingHistory.pop();

        alert("The most recent borrowing has been undone.");

        updateUndoButton();

        await Promise.all([
            loadBorrowingOptions(),
            loadActiveBorrowings()
        ]);

    } finally {
        updateUndoButton();
    }
}


// ========================================
// UPDATE STATISTICS
// ========================================

function updateStatistics() {
    const today = getLocalDateString();

    const overdueCount = activeLoans.filter(
        loan => loan.due_date < today
    ).length;

    document.getElementById("activeBorrowings").textContent =
        activeLoans.length;

    document.getElementById("overdueBorrowings").textContent =
        overdueCount;

    document.getElementById("queuedRequests").textContent =
        borrowingQueue.size();

    document.getElementById("queueCount").textContent =
        `${borrowingQueue.size()} ${
            borrowingQueue.size() === 1 ? "request" : "requests"
        }`;
}


// ========================================
// UNDO BUTTON STATE
// ========================================

function updateUndoButton() {
    document.getElementById("undoBorrowingBtn").disabled =
        borrowingHistory.isEmpty() || isProcessingQueue;
}


// ========================================
// INITIALIZE PAGE
// ========================================

document.addEventListener("DOMContentLoaded", async () => {

    const session = await checkAuth();

    if (!session) {
        return;
    }

    document.getElementById("logoutBtn")
        .addEventListener("click", logout);

    document.getElementById("borrowingForm")
        .addEventListener("submit", addToBorrowingQueue);

    document.getElementById("undoBorrowingBtn")
        .addEventListener("click", undoLastBorrowing);

    document.getElementById("currentDate").textContent =
        new Date().toLocaleDateString(undefined, {
            year: "numeric",
            month: "long",
            day: "numeric"
        });

    document.getElementById("dueDate").min = getLocalDateString();

    await Promise.all([
        loadBorrowingOptions(),
        loadActiveBorrowings()
    ]);

    renderQueue();
    updateStatistics();
    updateUndoButton();
});
