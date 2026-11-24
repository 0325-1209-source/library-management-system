
// ==========================================
// TRANSACTION LINKED LIST
// ==========================================

class TransactionNode {
    constructor(transaction) {
        this.transaction = transaction;
        this.next = null;
    }
}

class TransactionLinkedList {
    constructor() {
        this.head = null;
        this.tail = null;
        this.size = 0;
    }

    append(transaction) {
        const node = new TransactionNode(transaction);

        if (!this.head) {
            this.head = node;
            this.tail = node;
        } else {
            this.tail.next = node;
            this.tail = node;
        }

        this.size++;
    }

    toArray() {
        const transactions = [];
        let current = this.head;

        while (current) {
            transactions.push(current.transaction);
            current = current.next;
        }

        return transactions;
    }

    getSize() {
        return this.size;
    }

    clear() {
        this.head = null;
        this.tail = null;
        this.size = 0;
    }
}

// ==========================================
// GLOBAL VARIABLES
// ==========================================

const transactionHistory = new TransactionLinkedList();

let allTransactions = [];

// ==========================================
// ELEMENTS
// ==========================================

const transactionsTable = document.getElementById("transactionsTable");
const transactionSearch = document.getElementById("transactionSearch");
const statusFilter = document.getElementById("statusFilter");

const totalTransactions = document.getElementById("totalTransactions");
const borrowedTransactions = document.getElementById("borrowedTransactions");
const returnedTransactions = document.getElementById("returnedTransactions");
const overdueTransactions = document.getElementById("overdueTransactions");

const transactionCount = document.getElementById("transactionCount");
const currentDate = document.getElementById("currentDate");

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function formatDate(date) {
    if (!date) return "—";

    const parsedDate = new Date(`${date}T00:00:00`);

    if (Number.isNaN(parsedDate.getTime())) {
        return "—";
    }

    return parsedDate.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric"
    });
}

function getTransactionStatus(transaction) {
    if (transaction.status === "Returned") {
        return "Returned";
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dueDate = new Date(`${transaction.due_date}T00:00:00`);

    if (
        transaction.status === "Borrowed" &&
        !Number.isNaN(dueDate.getTime()) &&
        dueDate < today
    ) {
        return "Overdue";
    }

    return transaction.status;
}

// ==========================================
// LOAD TRANSACTIONS
// ==========================================

async function loadTransactions() {
    transactionsTable.innerHTML = `
        <tr>
            <td colspan="7" class="empty-message">
                Loading transactions...
            </td>
        </tr>
    `;

    const { data, error } = await supabaseClient
        .from("borrow_transactions")
        .select(`
            id,
            borrow_date,
            due_date,
            returned_at,
            status,
            borrower:borrowers(full_name),
            book:books(title)
        `)
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Error loading transactions:", error);

        transactionsTable.innerHTML = `
            <tr>
                <td colspan="7" class="empty-message">
                    Unable to load transaction records.
                </td>
            </tr>
        `;

        return;
    }

    transactionHistory.clear();

    allTransactions = (data || []).map(transaction => ({
        ...transaction,
        displayStatus: getTransactionStatus(transaction)
    }));

    allTransactions.forEach(transaction => {
        transactionHistory.append(transaction);
    });

    updateStatistics();
    renderTransactions();
}

// ==========================================
// UPDATE STATISTICS
// ==========================================

function updateStatistics() {
    const total = transactionHistory.getSize();

    const borrowed = allTransactions.filter(
        transaction => transaction.displayStatus === "Borrowed"
    ).length;

    const returned = allTransactions.filter(
        transaction => transaction.displayStatus === "Returned"
    ).length;

    const overdue = allTransactions.filter(
        transaction => transaction.displayStatus === "Overdue"
    ).length;

    totalTransactions.textContent = total;
    borrowedTransactions.textContent = borrowed;
    returnedTransactions.textContent = returned;
    overdueTransactions.textContent = overdue;
}

// ==========================================
// RENDER TRANSACTIONS
// ==========================================

function renderTransactions() {
    const searchTerm = transactionSearch.value.trim().toLowerCase();
    const selectedStatus = statusFilter.value;

    const filteredTransactions = allTransactions.filter(transaction => {
        const borrowerName = transaction.borrower?.full_name || "";
        const bookTitle = transaction.book?.title || "";

        const matchesSearch =
            borrowerName.toLowerCase().includes(searchTerm) ||
            bookTitle.toLowerCase().includes(searchTerm);

        const matchesStatus =
            selectedStatus === "all" ||
            transaction.displayStatus === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    if (filteredTransactions.length === 0) {
        transactionsTable.innerHTML = `
            <tr>
                <td colspan="7" class="empty-message">
                    No matching transactions found.
                </td>
            </tr>
        `;

        transactionCount.textContent = "0 transactions";
        return;
    }

    transactionsTable.innerHTML = filteredTransactions.map(transaction => {
        const status = transaction.displayStatus;

        let statusClass = "status-borrowed";

        if (status === "Returned") {
            statusClass = "status-returned";
        } else if (status === "Overdue") {
            statusClass = "status-overdue";
        }

        const returnDate = transaction.returned_at
            ? formatDate(transaction.returned_at.slice(0, 10))
            : "—";

        return `
            <tr>
                <td>#${escapeHTML(transaction.id)}</td>
                <td>${escapeHTML(transaction.borrower?.full_name || "Unknown")}</td>
                <td>${escapeHTML(transaction.book?.title || "Unknown")}</td>
                <td>${formatDate(transaction.borrow_date)}</td>
                <td>${formatDate(transaction.due_date)}</td>
                <td>${returnDate}</td>
                <td>
                    <span class="transaction-status ${statusClass}">
                        ${escapeHTML(status)}
                    </span>
                </td>
            </tr>
        `;
    }).join("");

    transactionCount.textContent =
        `${filteredTransactions.length} ${
            filteredTransactions.length === 1 ? "transaction" : "transactions"
        }`;
}

// ==========================================
// SEARCH AND FILTER
// ==========================================

transactionSearch.addEventListener("input", renderTransactions);
statusFilter.addEventListener("change", renderTransactions);

// ==========================================
// DATE
// ==========================================

if (currentDate) {
    currentDate.textContent = new Date().toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
    });
}

// ==========================================
// INITIALIZATION
// ==========================================

async function initializeTransactionsPage() {
    const session = await checkAuth();

    if (!session) return;

    const logoutButton = document.getElementById("logoutBtn");

    if (logoutButton) {
        logoutButton.addEventListener("click", logout);
    }

    await loadTransactions();
}

initializeTransactionsPage();
