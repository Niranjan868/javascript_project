const STORAGE_KEY = "libraryManagementBooks";

const bookForm = document.getElementById("bookForm");
const formPanel = document.getElementById("formPanel");
const tableBody = document.getElementById("bookTableBody");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const issueDialog = document.getElementById("issueDialog");

let books = loadBooks();
let toastTimer;

function loadBooks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveBooks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
}

function makeId() {
  return "BK" + Date.now().toString().slice(-8) + Math.floor(Math.random() * 90 + 10);
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function openAddForm() {
  document.getElementById("formTitle").textContent = "Add a book";
  document.getElementById("saveBtn").textContent = "Save Book";
  document.getElementById("editId").value = "";
  bookForm.reset();
  formPanel.hidden = false;
  document.getElementById("bookTitle").focus();
}

function closeForm() {
  formPanel.hidden = true;
  bookForm.reset();
}

function renderBooks() {
  const query = searchInput.value.trim().toLowerCase();
  const filter = statusFilter.value;
  const filtered = books.filter(book => {
    const matchesText = [book.id, book.title, book.author, book.category]
      .some(value => String(value || "").toLowerCase().includes(query));
    const matchesStatus = filter === "all" ||
      (filter === "issued" ? book.issued : !book.issued);
    return matchesText && matchesStatus;
  });

  tableBody.innerHTML = "";
  emptyState.style.display = filtered.length ? "none" : "block";

  filtered.forEach(book => {
    const row = document.createElement("tr");

    const bookCell = document.createElement("td");
    const title = document.createElement("div");
    title.className = "book-title";
    title.textContent = book.title;
    const author = document.createElement("div");
    author.className = "book-author";
    author.textContent = "by " + book.author;
    bookCell.append(title, author);

    const idCell = document.createElement("td");
    idCell.className = "book-id";
    idCell.textContent = book.id;

    const categoryCell = document.createElement("td");
    categoryCell.textContent = book.category || "General";

    const statusCell = document.createElement("td");
    const status = document.createElement("span");
    status.className = "status " + (book.issued ? "issued" : "available");
    status.textContent = book.issued ? "Issued" : "Available";
    statusCell.appendChild(status);
    if (book.issued && book.borrower) {
      const borrower = document.createElement("div");
      borrower.className = "book-author";
      borrower.textContent = "To: " + book.borrower;
      statusCell.appendChild(borrower);
    }

    const actionsCell = document.createElement("td");
    const actions = document.createElement("div");
    actions.className = "actions";
    if (book.issued) {
      actions.appendChild(makeAction("Return", "return", () => returnBook(book.id)));
    } else {
      actions.appendChild(makeAction("Issue", "", () => openIssueDialog(book.id)));
    }
    actions.appendChild(makeAction("Edit", "", () => editBook(book.id)));
    actions.appendChild(makeAction("Delete", "delete", () => deleteBook(book.id)));
    actionsCell.appendChild(actions);

    row.append(bookCell, idCell, categoryCell, statusCell, actionsCell);
    tableBody.appendChild(row);
  });

  document.getElementById("totalBooks").textContent = books.length;
  document.getElementById("availableBooks").textContent = books.filter(book => !book.issued).length;
  document.getElementById("issuedBooks").textContent = books.filter(book => book.issued).length;
}

function makeAction(label, className, callback) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "action-btn " + className;
  button.textContent = label;
  button.addEventListener("click", callback);
  return button;
}

bookForm.addEventListener("submit", event => {
  event.preventDefault();
  const editId = document.getElementById("editId").value;
  const title = document.getElementById("bookTitle").value.trim();
  const author = document.getElementById("bookAuthor").value.trim();
  const category = document.getElementById("bookCategory").value.trim() || "General";

  if (!title || !author) {
    showToast("Please enter the book title and author.");
    return;
  }

  if (editId) {
    const book = books.find(item => item.id === editId);
    if (book) Object.assign(book, { title, author, category });
    showToast("Book details updated.");
  } else {
    books.unshift({ id: makeId(), title, author, category, issued: false, borrower: "" });
    showToast("Book added successfully.");
  }

  saveBooks();
  renderBooks();
  closeForm();
});

function editBook(id) {
  const book = books.find(item => item.id === id);
  if (!book) return;
  document.getElementById("formTitle").textContent = "Edit book";
  document.getElementById("saveBtn").textContent = "Update Book";
  document.getElementById("editId").value = book.id;
  document.getElementById("bookTitle").value = book.title;
  document.getElementById("bookAuthor").value = book.author;
  document.getElementById("bookCategory").value = book.category;
  formPanel.hidden = false;
  document.getElementById("bookTitle").focus();
}

function openIssueDialog(id) {
  const book = books.find(item => item.id === id);
  if (!book) return;
  document.getElementById("issueBookId").value = id;
  document.getElementById("issueBookName").textContent = book.title;
  document.getElementById("studentName").value = "";
  issueDialog.showModal();
}

document.getElementById("issueForm").addEventListener("submit", event => {
  event.preventDefault();
  const id = document.getElementById("issueBookId").value;
  const name = document.getElementById("studentName").value.trim();
  const book = books.find(item => item.id === id);
  if (!book || book.issued || !name) return;
  book.issued = true;
  book.borrower = name;
  saveBooks();
  renderBooks();
  issueDialog.close();
  showToast("Book issued to " + name + ".");
});

function returnBook(id) {
  const book = books.find(item => item.id === id);
  if (!book || !book.issued) return;
  book.issued = false;
  book.borrower = "";
  saveBooks();
  renderBooks();
  showToast("Book returned successfully.");
}

function deleteBook(id) {
  const book = books.find(item => item.id === id);
  if (!book) return;
  if (!confirm('Delete "' + book.title + '" from the library?')) return;
  books = books.filter(item => item.id !== id);
  saveBooks();
  renderBooks();
  showToast("Book deleted.");
}

document.getElementById("showAddBtn").addEventListener("click", openAddForm);
document.getElementById("closeFormBtn").addEventListener("click", closeForm);
document.getElementById("cancelBtn").addEventListener("click", closeForm);
searchInput.addEventListener("input", renderBooks);
statusFilter.addEventListener("change", renderBooks);

renderBooks();
