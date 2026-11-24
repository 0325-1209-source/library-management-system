
/* ========================================
   BORROWING QUEUE - FIFO
======================================== */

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

    get size() {
        return this.items.length;
    }

    getAll() {
        return [...this.items];
    }

    isEmpty() {
        return this.items.length === 0;
    }
}


/* ========================================
   BORROWING ACTION STACK - LIFO
======================================== */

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

    get size() {
        return this.items.length;
    }

    isEmpty() {
        return this.items.length === 0;
    }
}


/* ========================================
   GLOBAL VARIABLES
======================================== */

const borrowingQueue = new BorrowingQueue();
const borrowingHistory = new BorrowingActionStack();

let borrowers = [];
let books = [];
let activeTransactions = [];
let isProcessingQueue = false;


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
            "'": "&#39;"
        };

        return entities[character];
    });
}

function getLocalDateString() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(`${value}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
        return escapeHTML(value);
    }

    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric"
    });
}

function showError(message) {
    alert(message);
}


/* ========================================
   INITIALIZATION
======================================== */

document.addEventListener("DOMContentLoaded", initializeBorrowingPage);

async function initializeBorrowingPage() {
    try {
        const session = await checkAuth();

        if (!session) return;

        const logoutButton = document.getElementById("logoutBtn");

        if (logoutButton) {
            logoutButton.addEventListener("click", logout);
        }

        document.getElementById("currentDate").textContent =
            new Date().toLocaleDateString("en-US", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric"
            });

        const dueDateInput = document.getElementById("dueDate");
        dueDateInput.min = getLocalDateString();

        document.getElementById("borrowingForm")
            .addEventListener("submit", handleBorrowingSubmit);

        document.getElementById("undoBorrowingBtn")
            .addEventListener("click", undoLastBorrowing);

        await loadBorrowers();
        await loadBooks();
        await loadActiveBorrowings();

        renderQueue();
        updateStatistics();

    } catch (error) {
        console.error("Borrowing page initialization failed:", error);
        showError("Unable to load the borrowing page. Please refresh and try again.");
    }
}


/* ========================================
   LOAD BORROWERS
======================================== */

async function loadBorrowers() {
    const { data, error } = await supabaseClient
        .from("borrowers")
        .select("id, full_name")
        .order("full_name", { ascending: true });

    if (error) {
        console.error("Error loading borrowers:", error);
        throw error;
    }

    borrowers = data || [];

    const select = document.getElementById("borrowerSelect");

    select.innerHTML = '<option value="">Select a borrower</option>';

    borrowers.forEach(borrower => {
        const option = document.createElement("option");

        option.value = borrower.id;
        option.textContent = borrower.full_name;

        select.appendChild(option);
    });
}


/* ========================================
   LOAD AVAILABLE BOOKS
======================================== */

async function loadBooks() {
    const { data, error } = await supabaseClient
        .from("books")
        .select("id, title, author, quantity, available")
        .gt("available", 0)
        .order("title", { ascending: true });

    if (error) {
        console.error("Error loading books:", error);
        throw error;
    }

    books = data || [];

    const select = document.getElementById("bookSelect");

    select.innerHTML = '<option value="">Select an available book</option>';

    books.forEach(book => {
        const option = document.createElement("option");

        option.value = book.id;
        option.textContent =
            `${book.title} — ${book.author} (${book.available} available)`;

        select.appendChild(option);
    });
}


/* ========================================
   HANDLE BORROWING FORM
======================================== */

function handleBorrowingSubmit(event) {
    event.preventDefault();

    const borrowerId = document.getElementById("borrowerSelect").value;
    const bookId = document.getElementById("bookSelect").value;
    const dueDate = document.getElementById("dueDate").value;

    if (!borrowerId || !bookId || !dueDate) {
        showError("Please complete all borrowing fields.");
        return;
    }

    if (dueDate < getLocalDateString()) {
        showError("The due date cannot be earlier than today.");
        return;
    }

    const borrower = borrowers.find(
        item => String(item.id) === String(borrowerId)
    );

    const book = books.find(
        item => String(item.id) === String(bookId)
    );

    if (!borrower || !book) {
        showError("The selected borrower or book is no longer available.");
        return;
    }

    borrowingQueue.enqueue({
        borrowerId: borrower.id,
        borrowerName: borrower.full_name,
        bookId: book.id,
        bookTitle: book.title,
        dueDate: dueDate
    });

    document.getElementById("borrowingForm").reset();
    document.getElementById("dueDate").min = getLocalDateString();

    renderQueue();
    updateStatistics();

    processBorrowingQueue();
}


/* ========================================
   RENDER BORROWING QUEUE
======================================== */

function renderQueue() {
    const table = document.getElementById("queueTable");
    const requests = borrowingQueue.getAll();

    document.getElementById("queueCount").textContent =
        `${requests.length} ${requests.length === 1 ? "request" : "requests"}`;

    table.innerHTML = "";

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

    requests.forEach((request, index) => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${escapeHTML(request.borrowerName)}</td>
            <td>${escapeHTML(request.bookTitle)}</td>
            <td>${formatDate(request.dueDate)}</td>
            <td>
                <span class="status-badge status-queued">Queued</span>
            </td>
        `;

        table.appendChild(row);
    });
}


/* ========================================
   PROCESS QUEUE - FIFO
======================================== */

async function processBorrowingQueue() {
    if (isProcessingQueue) return;

    isProcessingQueue = true;

    const submitButton = document.getElementById("queueBorrowingBtn");
    submitButton.disabled = true;

    try {
        while (!borrowingQueue.isEmpty()) {
            const request = borrowingQueue.dequeue();

            renderQueue();
            updateStatistics();

            try {
                await processBorrowingRequest(request);
            } catch (error) {
                console.error("Borrowing request failed:", error);

                showError(
                    `Unable to process the borrowing request for "${request.bookTitle}". ${error.message}`
                );
            }
        }
    } finally {
        isProcessingQueue = false;
        submitButton.disabled = false;

        await loadBooks();
        await loadActiveBorrowings();

        renderQueue();
        updateStatistics();
    }
}


/* ========================================
   PROCESS ONE BORROWING REQUEST
======================================== */

async function processBorrowingRequest(request) {
    const { data: book, error: bookError } = await supabaseClient
        .from("books")
        .select("id, title, quantity, available")
        .eq("id", request.bookId)
        .single();

    if (bookError || !book) {
        throw new Error("The selected book could not be found.");
    }

    if (book.available < 1) {
        throw new Error("There are no available copies of this book.");
    }

    const { data: transaction, error: transactionError } =
        await supabaseClient
            .from("borrow_transactions")
            .insert({
                borrower_id: request.borrowerId,
                book_id: request.bookId,
                borrow_date: getLocalDateString(),
                due_date: request.dueDate,
                status: "Borrowed"
            })
            .select("id, borrower_id, book_id, borrow_date, due_date, status")
            .single();

    if (transactionError || !transaction) {
        throw new Error(
            transactionError?.message || "Could not create the borrowing record."
        );
    }

    const newAvailable = Number(book.available) - 1;

    const { data: updatedBook, error: updateError } = await supabaseClient
        .from("books")
        .update({ available: newAvailable })
        .eq("id", book.id)
        .eq("available", book.available)
        .select("id")
        .maybeSingle();

    if (updateError || !updatedBook) {
        await supabaseClient
            .from("borrow_transactions")
            .delete()
            .eq("id", transaction.id);

        throw new Error(
            "The book inventory changed or could not be updated. Please try again."
        );
    }

    borrowingHistory.push({
        transactionId: transaction.id,
        bookId: book.id
    });
}


/* ========================================
   LOAD ACTIVE BORROWINGS
======================================== */

async function loadActiveBorrowings() {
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
        .order("borrow_date", { ascending: false });

    if (error) {
        console.error("Error loading active borrowings:", error);
        throw error;
    }

    activeTransactions = data || [];

    renderActiveBorrowings();
    updateStatistics();
}


/* ========================================
   RENDER ACTIVE BORROWINGS
======================================== */

function renderActiveBorrowings() {
    const table = document.getElementById("activeBorrowingsTable");

    table.innerHTML = "";

    if (activeTransactions.length === 0) {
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

    activeTransactions.forEach(transaction => {
        const isOverdue = transaction.due_date < today;

        const statusClass = isOverdue
            ? "status-overdue"
            : "status-borrowed";

        const statusText = isOverdue
            ? "Overdue"
            : "Borrowed";

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${escapeHTML(transaction.borrower?.full_name || "Unknown borrower")}</td>
            <td>${escapeHTML(transaction.book?.title || "Unknown book")}</td>
            <td>${formatDate(transaction.borrow_date)}</td>
            <td>${formatDate(transaction.due_date)}</td>
            <td>
                <span class="status-badge ${statusClass}">
                    ${statusText}
                </span>
            </td>
        `;

        table.appendChild(row);
    });
}


/* ========================================
   UPDATE STATISTICS
======================================== */

function updateStatistics() {
    const today = getLocalDateString();

    const overdueCount = activeTransactions.filter(
        transaction => transaction.due_date < today
    ).length;

    document.getElementById("activeBorrowings").textContent =
        activeTransactions.length;

    document.getElementById("overdueBorrowings").textContent =
        overdueCount;

    document.getElementById("queuedRequests").textContent =
        borrowingQueue.size;

    document.getElementById("undoBorrowingBtn").disabled =
        borrowingHistory.isEmpty();
}


/* ========================================
   UNDO LAST BORROWING - LIFO
======================================== */

async function undoLastBorrowing() {
    if (borrowingHistory.isEmpty()) {
        showError("There is no borrowing action to undo.");
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to undo the most recent borrowing?"
    );

    if (!confirmed) return;

    const undoButton = document.getElementById("undoBorrowingBtn");
    undoButton.disabled = true;

    const action = borrowingHistory.pop();

    try {
        const { data: transaction, error: transactionError } =
            await supabaseClient
                .from("borrow_transactions")
                .select("id, book_id, status")
                .eq("id", action.transactionId)
                .eq("status", "Borrowed")
                .maybeSingle();

        if (transactionError || !transaction) {
            throw new Error(
                "This borrowing record no longer exists or has already been returned."
            );
        }

        const { data: book, error: bookError } = await supabaseClient
            .from("books")
            .select("id, quantity, available")
            .eq("id", transaction.book_id)
            .single();

        if (bookError || !book) {
            throw new Error("The related book could not be found.");
        }

        if (Number(book.available) >= Number(book.quantity)) {
            throw new Error("The book inventory is already at its maximum quantity.");
        }

        const restoredAvailable = Number(book.available) + 1;

        const { data: updatedBook, error: updateError } =
            await supabaseClient
                .from("books")
                .update({ available: restoredAvailable })
                .eq("id", book.id)
                .eq("available", book.available)
                .select("id")
                .maybeSingle();

        if (updateError || !updatedBook) {
            throw new Error("Could not restore the book's available quantity.");
        }

        const { error: deleteError } = await supabaseClient
            .from("borrow_transactions")
            .delete()
            .eq("id", transaction.id)
            .eq("status", "Borrowed");

        if (deleteError) {
            await supabaseClient
                .from("books")
                .update({ available: book.available })
                .eq("id", book.id)
                .eq("available", restoredAvailable);

            throw new Error("Could not remove the borrowing record.");
        }

        await loadBooks();
        await loadActiveBorrowings();

        showError("The most recent borrowing has been undone.");

    } catch (error) {
        console.error("Undo borrowing failed:", error);

        // Restore the action to the stack if undo did not complete.
        borrowingHistory.push(action);

        showError(error.message || "Unable to undo the borrowing.");

    } finally {
        updateStatistics();
    }
}
