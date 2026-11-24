
class LibraryItem {
    constructor(title) {
        if (new.target === LibraryItem) {
            throw new Error("LibraryItem is an abstract class.");
        }

        this.title = title;
    }

    getDetails() {
        throw new Error("getDetails() must be implemented.");
    }
}

class Book extends LibraryItem {
    #author;
    #isbn;
    #category;
    #quantity;
    #available;

    constructor(id, title, author, isbn, category, quantity, available) {
        super(title);

        this.id = id;
        this.#author = author;
        this.#isbn = isbn;
        this.#category = category;
        this.#quantity = Number(quantity);
        this.#available = Number(available);
    }

    get author() { return this.#author; }
    get isbn() { return this.#isbn; }
    get category() { return this.#category; }
    get quantity() { return this.#quantity; }
    get available() { return this.#available; }

    getDetails() {
        return `${this.title} by ${this.#author}`;
    }
}

class Person {
    #name;
    #email;

    constructor(name, email) {
        this.#name = name;
        this.#email = email;
    }

    getDetails() {
        return `Person: ${this.#name}`;
    }
}

class Borrower extends Person {
    getDetails() {
        return `Borrower: ${super.getDetails()}`;
    }
}

class Librarian extends Person {
    getDetails() {
        return `Librarian: ${super.getDetails()}`;
    }
}

window.Book = Book;
window.Person = Person;
window.Borrower = Borrower;
window.Librarian = Librarian;
window.LibraryItem = LibraryItem;
