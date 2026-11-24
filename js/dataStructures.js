
class HashSet {
    constructor() {
        this.items = new Set();
    }

    add(value) {
        if (!value) return true;

        if (this.items.has(value)) {
            return false;
        }

        this.items.add(value);
        return true;
    }

    has(value) {
        return this.items.has(value);
    }

    delete(value) {
        this.items.delete(value);
    }

    clear() {
        this.items.clear();
    }
}

class TreeNode {
    constructor(value) {
        this.value = value;
        this.children = [];
    }
}

class CategoryTree {
    constructor() {
        this.root = new TreeNode("Library");
    }

    addCategory(category) {
        if (!category) return;

        const exists = this.root.children.some(
            node => node.value === category
        );

        if (!exists) {
            this.root.children.push(new TreeNode(category));
        }
    }

    getCategories() {
        return this.root.children.map(node => node.value);
    }
}

class BookGraph {
    constructor() {
        this.connections = new Map();
    }

    addBook(book) {
        if (!this.connections.has(book.id)) {
            this.connections.set(book.id, new Set());
        }
    }

    connectBooks(book1, book2) {
        if (book1.id === book2.id) return;

        this.addBook(book1);
        this.addBook(book2);

        this.connections.get(book1.id).add(book2.id);
        this.connections.get(book2.id).add(book1.id);
    }

    getRelatedBooks(bookId) {
        return Array.from(this.connections.get(bookId) || []);
    }
}

window.HashSet = HashSet;
window.CategoryTree = CategoryTree;
window.BookGraph = BookGraph;
