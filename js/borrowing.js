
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
   BORROWING QUEUE - FIFO
   Internal processing queue for direct
   librarian borrowing submissions.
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


/* ========================================
   INITIALIZATION
======================================== */

document.addEventListener("DOMContentLoaded", initializeBorrowingPage);

async function initializeBorrowingPage() {
    createNotificationSystem();

    try {
        const session = await checkAuth();

        if (!session) return;

        const logoutButton = document.getElementById("logoutBtn");

        if (logoutButton) {
            logoutButton.addEventListener("click", logout);
        }

        const currentDateElement = document.getElementById("currentDate");

        if (currentDateElement) {
            currentDateElement.textContent =
                new Date().toLocaleDateString("en-US", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric"
                });
        }

        const dueDateInput = document.getElementById("dueDate");

        if (dueDateInput) {
            dueDateInput.min = getLocalDateString();
        }

        const borrowingForm = document.getElementById("borrowingForm");

        if (borrowingForm) {
            borrowingForm.addEventListener("submit", handleBorrowingSubmit);
        }

        const undoButton = document.getElementById("undoBorrowingBtn");

        if (undoButton) {
            undoButton.addEventListener("click", undoLastBorrowing);
        }

        await loadBorrowers();
        await loadBooks();
        await loadActiveBorrowings();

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

    if (!select) return;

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

    if (!select) return;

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

    const dueDateInput = document.getElementById("dueDate");

    if (dueDateInput) {
        dueDateInput.min = getLocalDateString();
    }

    processBorrowingQueue();
}


/* ========================================
   PROCESS BORROWING QUEUE - FIFO
======================================== */

async function processBorrowingQueue() {
    if (isProcessingQueue) return;

    isProcessingQueue = true;

    const submitButton =
        document.getElementById("queueBorrowingBtn") ||
        document.getElementById("registerBorrowingBtn");

    if (submitButton) {
        submitButton.disabled = true;
    }

    try {
        while (!borrowingQueue.isEmpty()) {
            const request = borrowingQueue.dequeue();

            try {
                await processBorrowingRequest(request);

                showSuccess(
                    `The book "${request.bookTitle}" has been successfully borrowed by ${request.borrowerName}.`
                );

            } catch (error) {
                console.error("Borrowing request failed:", error);

                showError(
                    `Unable to process the borrowing for "${request.bookTitle}". ${error.message}`
                );
            }
        }

    } finally {
        isProcessingQueue = false;

        if (submitButton) {
            submitButton.disabled = false;
        }

        try {
            await loadBooks();
            await loadActiveBorrowings();
            updateStatistics();

        } catch (error) {
            console.error("Unable to refresh borrowing data:", error);
            showError("The borrowing record was processed, but the page could not refresh its data.");
        }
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

    if (!table) return;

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

    const activeElement = document.getElementById("activeBorrowings");
    const overdueElement = document.getElementById("overdueBorrowings");
    const undoButton = document.getElementById("undoBorrowingBtn");

    if (activeElement) {
        activeElement.textContent = activeTransactions.length;
    }

    if (overdueElement) {
        overdueElement.textContent = overdueCount;
    }

    if (undoButton) {
        undoButton.disabled = borrowingHistory.isEmpty();
    }
}


/* ========================================
   UNDO LAST BORROWING - LIFO
======================================== */

async function undoLastBorrowing() {
    if (borrowingHistory.isEmpty()) {
        showError("There is no borrowing action to undo.");
        return;
    }

    const confirmed = await showConfirmation(
        "Are you sure you want to undo the most recent borrowing?",
        {
            title: "UNDO BORROWING",
            confirmText: "UNDO",
            cancelText: "CANCEL"
        }
    );

    if (!confirmed) return;

    const undoButton = document.getElementById("undoBorrowingBtn");

    if (undoButton) {
        undoButton.disabled = true;
    }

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

        showSuccess("The most recent borrowing has been successfully undone.");

    } catch (error) {
        console.error("Undo borrowing failed:", error);

        // Restore the action to the stack if undo did not complete.
        borrowingHistory.push(action);

        showError(error.message || "Unable to undo the borrowing.");

    } finally {
        updateStatistics();
    }
}
