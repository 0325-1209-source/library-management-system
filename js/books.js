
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

function showMessage(message) {
    alert(message);
}

async function loadBooks() {
    const { data, error } = await supabaseClient
        .from("books")
        .select("*")
        .order("title");

    if (error) {
        showMessage("Unable to load books: " + error.message);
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
    renderRelatedBooks();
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
                books[i].category.toLowerCase() ===
                books[j].category.toLowerCase()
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

function renderRelatedBooks() {
    let section = document.getElementById("relatedBooks");

    if (!section) {
        section = document.createElement("section");
        section.id = "relatedBooks";
        document.querySelector(".books-section").after(section);
    }

    const categoryNames = categoryTree.getCategories();

    section.innerHTML = `
        <h3>Book Categories</h3>
        ${
            categoryNames.length
                ? categoryNames.map(category => {
                    const count = books.filter(
                        book => book.category === category
                    ).length;

                    return `<p><strong>${escapeHTML(category)}</strong> — ${count} book title(s)</p>`;
                }).join("")
                : "<p>No categories available.</p>"
        }
        <h3 style="margin-top: 20px;">Related Books</h3>
        <p>Books are grouped by category. Select a book in the collection to see related titles.</p>
    `;
}

function showRelatedBooks(bookId) {
    const book = books.find(item => String(item.id) === String(bookId));
    if (!book) return;

    const relatedIds = bookGraph.getRelatedBooks(book.id);

    const related = books.filter(item =>
        relatedIds.includes(item.id)
    );

    const section = document.getElementById("relatedBooks");

    section.innerHTML = `
        <h3>Related Books: ${escapeHTML(book.title)}</h3>
        ${
            related.length
                ? related.map(item =>
                    `<p>${escapeHTML(item.title)} — ${escapeHTML(item.author)}</p>`
                ).join("")
                : "<p>No other books in this category.</p>"
        }
    `;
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
        showMessage("Please enter valid book information.");
        return;
    }

    if (isDuplicateISBN(isbn, id || null)) {
        showMessage("A book with this ISBN already exists.");
        return;
    }

    let available = quantity;

    if (id) {
        const oldBook = books.find(book => String(book.id) === String(id));

        if (!oldBook) {
            showMessage("Book not found.");
            return;
        }

        const borrowedCopies = oldBook.quantity - oldBook.available;

        if (quantity < borrowedCopies) {
            showMessage(
                `You cannot set the quantity below ${borrowedCopies}, because those copies are currently borrowed.`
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
        showMessage("Unable to save book: " + result.error.message);
        return;
    }

    closeModal();
    await loadBooks();

    showMessage(id ? "Book updated successfully." : "Book added successfully.");
}

async function deleteBook(id) {
    const book = books.find(item => String(item.id) === String(id));

    if (!book) return;

    if (!confirm(`Are you sure you want to delete "${book.title}"?`)) {
        return;
    }

    const { error } = await supabaseClient
        .from("books")
        .delete()
        .eq("id", id);

    if (error) {
        showMessage(
            "Unable to delete this book. It may have existing borrowing records.\n\n" +
            error.message
        );
        return;
    }

    await loadBooks();
    showMessage("Book deleted successfully.");
}

function searchBooks() {
    const keyword = searchInput.value.toLowerCase().trim();

    const filtered = books.filter(book =>
        book.title.toLowerCase().includes(keyword) ||
        book.author.toLowerCase().includes(keyword) ||
        (book.isbn || "").toLowerCase().includes(keyword) ||
        String(book.publicationYear || "").includes(keyword) ||
        book.category.toLowerCase().includes(keyword)
    );

    renderBooks(filtered);
}

document.addEventListener("DOMContentLoaded", async () => {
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

    tableBody.addEventListener("dblclick", event => {
        const row = event.target.closest("tr");
        if (!row) return;

        const editButton = row.querySelector("[data-edit]");
        if (editButton) {
            showRelatedBooks(editButton.dataset.edit);
        }
    });

    document.getElementById("logoutBtn").addEventListener("click", logout);

    await loadBooks();
});
