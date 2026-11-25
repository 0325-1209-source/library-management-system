
let books = [];
let isbnSet = new HashSet();
let categoryTree = new CategoryTree();
let bookGraph = new BookGraph();

const tableBody = document.getElementById("booksTable");
const bookModal = document.getElementById("bookModal");
const bookForm = document.getElementById("bookForm");
const searchInput = document.getElementById("searchBooks");

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

/* =========================================
   BOOKHAVEN CUSTOM NOTIFICATIONS
========================================= */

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

    document.getElementById("bhNotificationOK").addEventListener("click", () => {
        closeNotification();
    });
}

let notificationTimeout = null;
let confirmationResolver = null;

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
        confirmationResolver(false);
        confirmationResolver = null;
    }

    overlay.dataset.confirmation = "";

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

    document.getElementById("bhNotificationOK").addEventListener("click", closeNotification);

    const duration = 3500;

    progress.style.setProperty("--bh-duration", `${duration}ms`);
    progress.style.display = "block";

    overlay.classList.add("active");

    notificationTimeout = setTimeout(() => {
        closeNotification();
    }, duration);
}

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

        document.getElementById("bhNotificationCancel").addEventListener("click", () => {
            closeNotification();
        });

        document.getElementById("bhNotificationConfirm").addEventListener("click", () => {
            const currentResolve = confirmationResolver;
            confirmationResolver = null;

            overlay.classList.remove("active");
            delete overlay.dataset.confirmation;

            if (currentResolve) currentResolve(true);
        });
    });
}

document.addEventListener("keydown", event => {
    const overlay = document.getElementById("bhNotificationOverlay");

    if (!overlay || !overlay.classList.contains("active")) return;

    if (event.key === "Escape") {
        closeNotification();
    }
});

/* =========================================
   BOOK MANAGEMENT
========================================= */

async function loadBooks() {
    const { data, error } = await supabaseClient
        .from("books")
        .select("*")
        .order("title");

    if (error) {
        showMessage("Unable to load books: " + error.message, "error");
        return;
    }

    books = data.map(item => {
        const book = new Book(
            item.id,
            item.title,
            item.author,
            item.isbn,
            item.category,
            item.quantity,
            item.available
        );

        book.publicationYear = item.publication_year;

        return book;
    });

    rebuildDataStructures();
    renderBooks();
    updateStatistics();
}

function rebuildDataStructures() {
    isbnSet = new HashSet();
    categoryTree = new CategoryTree();
    bookGraph = new BookGraph();

    books.forEach(book => {
        if (book.isbn) isbnSet.add(book.isbn);
        categoryTree.addCategory(book.category);
        bookGraph.addBook(book);
    });

    // Connect books belonging to the same category.
    for (let i = 0; i < books.length; i++) {
        for (let j = i + 1; j < books.length; j++) {
            if (
                (books[i].category || "").toLowerCase() ===
                (books[j].category || "").toLowerCase()
            ) {
                bookGraph.connectBooks(books[i], books[j]);
            }
        }
    }
}

function renderBooks(list = books) {
    if (list.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="8">No books found.</td>
            </tr>
        `;
        return;
    }

    tableBody.innerHTML = list.map(book => `
        <tr>
            <td>${escapeHTML(book.title)}</td>
            <td>${escapeHTML(book.author)}</td>
            <td>${escapeHTML(book.isbn || "—")}</td>
            <td>${escapeHTML(book.publicationYear || "—")}</td>
            <td>${escapeHTML(book.category)}</td>
            <td>${book.quantity}</td>
            <td>
                <span class="availability-status ${book.available === 0 ? "unavailable" : ""}">
                    ${book.available}
                </span>
            </td>
            <td>
                <button class="action-btn edit-btn" data-edit="${book.id}">
                    Edit
                </button>
                <button class="action-btn delete-btn" data-delete="${book.id}">
                    Delete
                </button>
            </td>
        </tr>
    `).join("");
}

function updateStatistics() {
    const totalTitles = books.length;
    const totalCopies = books.reduce(
        (sum, book) => sum + book.quantity, 0
    );
    const availableCopies = books.reduce(
        (sum, book) => sum + book.available, 0
    );

    document.getElementById("totalTitles").textContent = totalTitles;
    document.getElementById("totalCopies").textContent = totalCopies;
    document.getElementById("availableCopies").textContent = availableCopies;
}

function openModal(book = null) {
    bookForm.reset();

    document.getElementById("bookId").value = book?.id ?? "";
    document.getElementById("bookTitle").value = book?.title ?? "";
    document.getElementById("bookAuthor").value = book?.author ?? "";
    document.getElementById("bookISBN").value = book?.isbn ?? "";
    document.getElementById("bookYear").value = book?.publicationYear ?? "";
    document.getElementById("bookCategory").value = book?.category ?? "";
    document.getElementById("bookQuantity").value = book?.quantity ?? 1;

    document.getElementById("modalTitle").textContent =
        book ? "Edit Book" : "Add New Book";

    bookModal.classList.add("show");
}

function closeModal() {
    bookModal.classList.remove("show");
}

function isDuplicateISBN(isbn, currentId = null) {
    if (!isbn) return false;

    const existingISBNs = new HashSet();

    books.forEach(book => {
        if (String(book.id) !== String(currentId)) {
            existingISBNs.add(book.isbn);
        }
    });

    return existingISBNs.has(isbn);
}

async function saveBook(event) {
    event.preventDefault();

    const id = document.getElementById("bookId").value;
    const title = document.getElementById("bookTitle").value.trim();
    const author = document.getElementById("bookAuthor").value.trim();
    const isbn = document.getElementById("bookISBN").value.trim() || null;
    const publicationYear = Number(document.getElementById("bookYear").value);
    const category = document.getElementById("bookCategory").value.trim();
    const quantity = Number(document.getElementById("bookQuantity").value);

    if (
        !title ||
        !author ||
        !category ||
        !Number.isInteger(publicationYear) ||
        publicationYear < 1 ||
        publicationYear > 2100 ||
        !Number.isInteger(quantity) ||
        quantity < 1
    ) {
        showMessage("Please enter valid book information.", "warning");
        return;
    }

    if (isDuplicateISBN(isbn, id || null)) {
        showMessage("A book with this ISBN already exists.", "warning");
        return;
    }

    let available = quantity;

    if (id) {
        const oldBook = books.find(book => String(book.id) === String(id));

        if (!oldBook) {
            showMessage("Book not found.", "error");
            return;
        }

        const borrowedCopies = oldBook.quantity - oldBook.available;

        if (quantity < borrowedCopies) {
            showMessage(
                `You cannot set the quantity below ${borrowedCopies}, because those copies are currently borrowed.`,
                "warning"
            );
            return;
        }

        available = quantity - borrowedCopies;
    }

    const bookData = {
        title,
        author,
        isbn,
        publication_year: publicationYear,
        category,
        quantity,
        available
    };

    let result;

    if (id) {
        result = await supabaseClient
            .from("books")
            .update(bookData)
            .eq("id", id);
    } else {
        result = await supabaseClient
            .from("books")
            .insert([bookData]);
    }

    if (result.error) {
        showMessage("Unable to save book: " + result.error.message, "error");
        return;
    }

    closeModal();
    await loadBooks();

    showMessage(
        id ? "Book updated successfully." : "Book added successfully.",
        "success"
    );
}

async function deleteBook(id) {
    const book = books.find(item => String(item.id) === String(id));

    if (!book) return;

    const confirmed = await showConfirmation(
        `Are you sure you want to delete "${book.title}"?`,
        {
            title: "DELETE BOOK RECORD?",
            confirmText: "DELETE",
            cancelText: "CANCEL",
            danger: true
        }
    );

    if (!confirmed) return;

    const { error } = await supabaseClient
        .from("books")
        .delete()
        .eq("id", id);

    if (error) {
        showMessage(
            "Unable to delete this book. It may have existing borrowing records.\n\n" +
            error.message,
            "error"
        );
        return;
    }

    await loadBooks();
    showMessage("Book deleted successfully.", "success");
}

function searchBooks() {
    const keyword = searchInput.value.toLowerCase().trim();

    const filtered = books.filter(book =>
        book.title.toLowerCase().includes(keyword) ||
        book.author.toLowerCase().includes(keyword) ||
        (book.isbn || "").toLowerCase().includes(keyword) ||
        String(book.publicationYear || "").includes(keyword) ||
        (book.category || "").toLowerCase().includes(keyword)
    );

    renderBooks(filtered);
}

document.addEventListener("DOMContentLoaded", async () => {
    createNotificationSystem();

    const session = await checkAuth();

    if (!session) return;

    document.getElementById("addBookBtn").addEventListener("click", () => {
        openModal();
    });

    document.getElementById("closeModalBtn").addEventListener("click", closeModal);
    document.getElementById("cancelBookBtn").addEventListener("click", closeModal);

    bookForm.addEventListener("submit", saveBook);
    searchInput.addEventListener("input", searchBooks);

    tableBody.addEventListener("click", event => {
        const editId = event.target.dataset.edit;
        const deleteId = event.target.dataset.delete;

        if (editId) {
            const book = books.find(item => String(item.id) === editId);
            openModal(book);
        }

        if (deleteId) {
            deleteBook(deleteId);
        }
    });

    document.getElementById("logoutBtn").addEventListener("click", logout);

    await loadBooks();
});
