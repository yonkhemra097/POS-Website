const firebaseConfig = {
   
};

let db;
let stockItems = [];
let customerOrders = [];
let users = [];
let cart = [];
let currentUser = "";
let isManager = false;
let globalPhotoBase64 = "";
let userLoginTimes = {};

const managerUsernames = ["yonkhemra", "yon khemra", "Yon khemra","Yonkhemra"];
const managerPassword = "210826";

const loginAudio = document.getElementById("login-audio");
const purchaseAudio = document.getElementById("purchase-audio");

const sizeOptions = {
  shoes: Array.from({ length: 26 }, (_, i) => (i + 20).toString()),
  Shirt: ["XS", "S", "M", "L", "XL", "XXL", "3XL"],
  pants: ["S", "M", "L", "XL"],
};

try {
  firebase.initializeApp(firebaseConfig);
  db = firebase.database();
} catch (e) {
  console.warn("Firebase not initialized. Using local fallback.");
}

function getTodayString() {
  return new Date().toISOString().split("T")[0];
}

function formatTime(date) {
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function loadLoginTimes() {
  const saved = localStorage.getItem("userLoginTimes");
  const today = getTodayString();
  const data = saved ? JSON.parse(saved) : {};
  userLoginTimes = data[today] || {};
}

function saveLoginTimes() {
  const today = getTodayString();
  const allData = JSON.parse(localStorage.getItem("userLoginTimes") || "{}");
  allData[today] = userLoginTimes;
  localStorage.setItem("userLoginTimes", JSON.stringify(allData));
}

function loadSavedSession() {
  const saved = localStorage.getItem("userSession");
  if (saved) {
    try {
      const session = JSON.parse(saved);
      if (session.username && typeof session.isManager === "boolean") {
        currentUser = session.username;
        isManager = session.isManager;
      }
    } catch (e) {
      console.warn("Invalid session data");
    }
  }
}

function saveSession() {
  localStorage.setItem(
    "userSession",
    JSON.stringify({ username: currentUser, isManager: isManager })
  );
}

function clearSession() {
  currentUser = "";
  isManager = false;
  localStorage.removeItem("userSession");
}

function loadData() {
  if (!db) return;

  // Realtime listeners
  db.ref("stock").on("value", (snap) => {
    stockItems = snap.exists() ? Object.values(snap.val() || {}) : [];
    renderAvailableItems();
    renderStockItemsTable();
  });

  db.ref("orders").on("value", (snap) => {
    customerOrders = snap.exists() ? Object.values(snap.val() || {}) : [];
    renderSalesTable();
    renderOrdersTable();
    updateOrderCount();
  });

  db.ref("users").on("value", (snap) => {
    users = snap.exists() ? Object.values(snap.val() || {}) : [];
    if (currentUser && !isManager) {
      const stillExists = users.some(
        (u) => u.username.toLowerCase() === currentUser.toLowerCase()
      );
      if (!stillExists) {
        clearSession();
        location.reload();
      }
    }
    renderUsersTable();
  });

  db.ref("globalPhoto").on("value", (snap) => {
    globalPhotoBase64 = snap.exists() ? snap.val() : "";
  });
}

function saveStock() {
  if (db)
    db.ref("stock").set(Object.fromEntries(stockItems.map((i) => [i.id, i])));
}

function saveOrders() {
  if (db)
    db.ref("orders").set(
      Object.fromEntries(customerOrders.map((o) => [o.id, o]))
    );
}

function saveUsers() {
  if (db)
    db.ref("users").set(Object.fromEntries(users.map((u) => [u.username, u])));
}

function saveGlobalPhoto() {
  if (db) db.ref("globalPhoto").set(globalPhotoBase64);
}

const navSell = document.getElementById("nav-sell");
const navSaveUser = document.getElementById("nav-save-user");
const navInput = document.getElementById("nav-input");
const navStockItems = document.getElementById("nav-stock-items");
const navStoreData = document.getElementById("nav-store-data");
const navTotalCustomer = document.getElementById("nav-total-customer");
const loginSection = document.getElementById("login-section");
const dashboard = document.getElementById("dashboard");
const content = document.getElementById("content");
const sellSection = document.getElementById("sell-section");
const saveUserSection = document.getElementById("save-user-section");
const inputSection = document.getElementById("input-section");
const stockItemsSection = document.getElementById("stock-items-section");
const storeDataSection = document.getElementById("store-data-section");
const totalCustomerSection = document.getElementById("total-customer-section");
const loginForm = document.getElementById("login-form");
const stockForm = document.getElementById("stock-form");
const availableItems = document.getElementById("available-items");
const cartItems = document.getElementById("cart-items");
const orderTotal = document.getElementById("order-total");
const completeSale = document.getElementById("complete-sale");
const customerName = document.getElementById("customer-name");
const salesTableBody = document.getElementById("sales-table-body");
const ordersTableBody = document.getElementById("orders-table-body");
const stockItemsTableBody = document.getElementById("stock-items-table-body");
const orderCount = document.getElementById("order-count");
const notification = document.getElementById("notification");
const usersTableBody = document.getElementById("users-table-body");
const allOrdersTotal = document.getElementById("all-orders-total");
const logoutBtn = document.getElementById("logout-btn");

async function init() {
  loadSavedSession();
  loadLoginTimes();
  loadData();

  if (currentUser) {
    const lowerCurrent = currentUser.toLowerCase();
    if (isManager) {
      if (!managerUsernames.includes(lowerCurrent)) {
        clearSession();
      }
    } else {
      const user = users.find((u) => u.username.toLowerCase() === lowerCurrent);
      if (!user) {
        clearSession();
      }
    }
  }

  if (currentUser) {
    loginSection.classList.add("hidden");
    dashboard.classList.remove("hidden");
    content.classList.remove("hidden");
    logoutBtn.style.display = "block";
    if (!isManager) {
      navSaveUser.classList.add("hidden");
      navInput.classList.add("hidden");
      navTotalCustomer.classList.add("hidden");
      navStockItems.classList.add("hidden");
    }
    showSection("sell-section");
  } else {
    loginSection.classList.remove("hidden");
    dashboard.classList.add("hidden");
    content.classList.add("hidden");
    logoutBtn.style.display = "none";
  }
}

function showSection(sectionId) {
  [
    sellSection,
    saveUserSection,
    inputSection,
    stockItemsSection,
    storeDataSection,
    totalCustomerSection,
  ].forEach((sec) => sec.classList.add("hidden"));
  document.getElementById(sectionId).classList.remove("hidden");

  [
    navSell,
    navSaveUser,
    navInput,
    navStockItems,
    navStoreData,
    navTotalCustomer,
  ].forEach((btn) => {
    btn.classList.replace("bg-primary", "bg-white");
    btn.classList.replace("bg-secondary", "bg-white");
    btn.classList.replace("bg-accent", "bg-white");
    btn.classList.replace("bg-dark", "bg-white");
    btn.classList.replace("bg-green-600", "bg-white");
    btn.classList.replace("text-white", "text-primary");
  });

  if (sectionId === "sell-section") navSell.classList.replace("bg-white", "bg-accent");
  else if (sectionId === "save-user-section") navSaveUser.classList.replace("bg-white", "bg-primary");
  else if (sectionId === "input-section") navInput.classList.replace("bg-white", "bg-secondary");
  else if (sectionId === "stock-items-section") navStockItems.classList.replace("bg-white", "bg-green-600");
  else if (sectionId === "store-data-section") navStoreData.classList.replace("bg-white", "bg-dark");
  else if (sectionId === "total-customer-section") navTotalCustomer.classList.replace("bg-white", "bg-dark");
}

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const usernameInput = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value;
  const now = new Date();
  const timeStr = formatTime(now);

  if (!userLoginTimes[usernameInput]) userLoginTimes[usernameInput] = [];
  if (!userLoginTimes[usernameInput].includes(timeStr)) {
    userLoginTimes[usernameInput].push(timeStr);
    saveLoginTimes();
  }

  const lowerUsername = usernameInput.toLowerCase();

  // Manager check first
  if (managerUsernames.includes(lowerUsername)) {
    if (password === managerPassword) {
      currentUser = usernameInput;
      isManager = true;
      completeLogin();
    } else {
      showNotification("Invalid manager password!", "error");
    }
    return;
  }

  // Normal user
  const user = users.find((u) => u.username.toLowerCase() === lowerUsername);

  if (user) {
    if (user.password === password) {
      currentUser = user.username;
      isManager = false;
      completeLogin();
    } else {
      showNotification("Invalid password!", "error");
    }
  } else {
    if (password.length >= 6 && usernameInput.length > 0) {
      if (users.some((u) => u.username.toLowerCase() === lowerUsername)) {
        showNotification("Username already exists!", "error");
        return;
      }
      const newUser = { username: usernameInput, password };
      users.push(newUser);
      saveUsers();
      currentUser = usernameInput;
      isManager = false;
      completeLogin();
    } else {
      showNotification("Password must be at least 6 characters!", "error");
    }
  }
});

function completeLogin() {
  loginSection.classList.add("hidden");
  dashboard.classList.remove("hidden");
  content.classList.remove("hidden");
  logoutBtn.style.display = "block";

  if (!isManager) {
    navSaveUser.classList.add("hidden");
    navInput.classList.add("hidden");
    navTotalCustomer.classList.add("hidden");
    navStockItems.classList.add("hidden");
  }

  showSection("sell-section");
  showNotification("Login successful!", "success");

  if (isManager) {
    loginAudio.currentTime = 0;
    loginAudio.play().catch((e) => console.warn("Audio play failed"));
  }

  saveSession();
}

logoutBtn.addEventListener("click", () => {
  clearSession();
  loginSection.classList.remove("hidden");
  dashboard.classList.add("hidden");
  content.classList.add("hidden");
  logoutBtn.style.display = "none";
  document.getElementById("username").value = "";
  document.getElementById("password").value = "";
  showNotification("Logged out successfully!", "success");
});

navSell.addEventListener("click", () => {
  renderAvailableItems();
  customerName.value = isManager ? "" : currentUser;
  customerName.disabled = !isManager;
  showSection("sell-section");
});

navSaveUser.addEventListener("click", () => {
  renderUsersTable();
  showSection("save-user-section");
});

navInput.addEventListener("click", () => showSection("input-section"));

navStockItems.addEventListener("click", () => {
  renderStockItemsTable();
  showSection("stock-items-section");
});

navStoreData.addEventListener("click", () => {
  renderSalesTable();
  showSection("store-data-section");
});

navTotalCustomer.addEventListener("click", () => {
  renderOrdersTable();
  showSection("total-customer-section");
});

stockForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const newItem = {
    id: document.getElementById("item-id").value,
    name: document.getElementById("item-name").value,
    type: document.getElementById("item-type").value,
    qty: parseInt(document.getElementById("item-qty").value),
    price: parseFloat(document.getElementById("item-price").value),
    image: document.getElementById("item-image").value,
  };
  if (
    !newItem.id ||
    !newItem.name ||
    !newItem.type ||
    newItem.qty < 1 ||
    newItem.price < 0.01 ||
    !newItem.image
  ) {
    showNotification("Please fill all fields correctly!", "error");
    return;
  }
  const existing = stockItems.find((i) => i.id === newItem.id);
  if (existing) {
    existing.qty += newItem.qty;
    existing.price = newItem.price;
    existing.name = newItem.name;
    existing.type = newItem.type;
    existing.image = newItem.image;
    showNotification("Item updated!", "success");
  } else {
    stockItems.push(newItem);
    showNotification("Item added to stock!", "success");
  }
  stockForm.reset();
  saveStock();
  renderAvailableItems();
  renderStockItemsTable();
});

function renderStockItemsTable() {
  stockItemsTableBody.innerHTML = "";
  stockItems.forEach((item) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td class="py-3 px-4">${item.id}</td>
      <td class="py-3 px-4">${item.name}</td>
      <td class="py-3 px-4">${item.type || "—"}</td>
      <td class="py-3 px-4">${item.qty}</td>
      <td class="py-3 px-4">$${item.price.toFixed(2)}</td>
      <td class="py-3 px-4">
        <img src="${item.image}" class="w-10 h-10 object-contain rounded" />
      </td>
      <td class="py-3 px-4">
        <button class="edit-stock-btn edit-btn" data-id="${item.id}">
          <i class="fas fa-edit"></i>
        </button>
        <button class="delete-stock-btn delete-btn" data-id="${item.id}">
          <i class="fas fa-trash"></i>
        </button>
      </td>
    `;
    stockItemsTableBody.appendChild(row);
  });

  document.querySelectorAll(".edit-stock-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const id = e.target.closest("button").dataset.id;
      const item = stockItems.find((i) => i.id === id);
      if (!item) return;
      document.getElementById("item-id").value = item.id;
      document.getElementById("item-name").value = item.name;
      document.getElementById("item-type").value = item.type || "";
      document.getElementById("item-qty").value = item.qty;
      document.getElementById("item-price").value = item.price;
      document.getElementById("item-image").value = item.image;
      showSection("input-section");
    });
  });

  document.querySelectorAll(".delete-stock-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const id = e.target.closest("button").dataset.id;
      if (!confirm("Delete this stock item permanently?")) return;
      stockItems = stockItems.filter((i) => i.id !== id);
      saveStock();
      renderStockItemsTable();
      renderAvailableItems();
      showNotification("Stock item deleted!", "success");
    });
  });
}

function renderUsersTable() {
  usersTableBody.innerHTML = "";
  users.forEach((user) => {
    const loginTimes = userLoginTimes[user.username] || [];
    const timesStr = loginTimes.length ? loginTimes.join(", ") : "—";
    const row = document.createElement("tr");
    row.innerHTML = `
      <td class="py-3 px-4">${user.username}</td>
      <td class="py-3 px-4">${user.password}</td>
      <td class="py-3 px-4 text-sm text-gray-600">${timesStr}</td>
      <td class="py-3 px-4">
        <button class="edit-btn" data-username="${user.username}"><i class="fas fa-edit"></i></button>
        <button class="delete-btn" data-username="${user.username}"><i class="fas fa-trash"></i></button>
      </td>
    `;
    usersTableBody.appendChild(row);
  });

  document.querySelectorAll(".edit-btn").forEach((btn) => {
    btn.addEventListener("click", (e) =>
      editUser(e.target.closest("button").dataset.username)
    );
  });

  document.querySelectorAll(".delete-btn").forEach((btn) => {
    btn.addEventListener("click", (e) =>
      deleteUser(e.target.closest("button").dataset.username)
    );
  });
}

function editUser(username) {
  const user = users.find((u) => u.username === username);
  if (!user) return;
  const form = document.createElement("div");
  form.className = "fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4";
  form.innerHTML = `
    <div class="bg-white rounded-xl w-full max-w-md p-6">
      <h3 class="text-2xl font-bold mb-4">Edit User: ${username}</h3>
      <div class="mb-4">
        <label class="block text-gray-700 mb-2">New Password</label>
        <input type="password" id="edit-user-password" class="w-full px-4 py-2 border border-gray-300 rounded-lg" value="${user.password}">
      </div>
      <div class="flex justify-end">
        <button id="cancel-edit-user" class="bg-gray-200 px-3 py-1 rounded mr-2">Cancel</button>
        <button id="save-edit-user" class="bg-green-200 px-3 py-1 rounded">Save</button>
      </div>
    </div>
  `;
  document.body.appendChild(form);

  document.getElementById("cancel-edit-user").addEventListener("click", () => form.remove());
  document.getElementById("save-edit-user").addEventListener("click", () => {
    const newPass = document.getElementById("edit-user-password").value;
    if (newPass.length < 6) {
      showNotification("Password must be at least 6 characters!", "error");
      return;
    }
    user.password = newPass;
    saveUsers();
    renderUsersTable();
    form.remove();
    showNotification("User updated!", "success");
  });
}

function deleteUser(username) {
  if (!confirm("Delete this user? Cannot undo.")) return;
  users = users.filter((u) => u.username !== username);
  delete userLoginTimes[username];
  saveLoginTimes();
  saveUsers();
  renderUsersTable();
  showNotification("User deleted!", "success");
}

function renderAvailableItems() {
  availableItems.innerHTML = "";
  stockItems.forEach((item) => {
    let sizeSelectHTML = "";
    if (sizeOptions[item.type]) {
      const sizes = sizeOptions[item.type];
      sizeSelectHTML = `
        <select class="size-select px-2 py-1 border border-gray-300 rounded" data-id="${item.id}">
          ${sizes.map((s) => `<option value="${s}">${s}</option>`).join("")}
        </select>
      `;
    } else {
      sizeSelectHTML = `<input type="hidden" class="size-select" data-id="${item.id}" value="">`;
    }

    const card = document.createElement("div");
    card.className = "bg-white rounded-xl p-4 border border-gray-200 card";
    card.innerHTML = `
      <img src="${item.image}" alt="${item.name}" class="product-image mb-3">
      <h3 class="font-bold text-lg mb-1">${item.name}</h3>
      <span class="item-type-badge">${item.type}</span>
      <p class="text-gray-600 mb-2">ID: ${item.id}</p>
      <div class="flex justify-between items-center mb-2">
        <span class="text-green-600 font-semibold">In Stock: ${item.qty}</span>
        <span class="text-lg font-bold text-primary">$${item.price.toFixed(2)}</span>
      </div>
      <div class="size-qty-row">
        ${sizeSelectHTML}
        <input type="number" min="1" max="${item.qty}" value="1" class="qty-input w-16 px-2 py-1 border border-gray-300 rounded text-center" data-id="${item.id}">
      </div>
      <button class="add-to-cart-btn btn-primary text-white w-full px-3 py-1 rounded text-sm" data-id="${item.id}">
        <i class="fas fa-cart-plus mr-1"></i>Add
      </button>
    `;
    availableItems.appendChild(card);
  });

  document.querySelectorAll(".add-to-cart-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const id = e.target.closest("button").dataset.id;
      const input = e.target.closest(".card").querySelector(".qty-input");
      const sizeSelect = e.target.closest(".card").querySelector(".size-select");
      const size = sizeSelect ? sizeSelect.value : "";
      addToCart(id, parseInt(input.value), size);
    });
  });

  document.querySelectorAll(".qty-input").forEach((input) => {
    input.addEventListener("change", (e) => {
      let v = parseInt(e.target.value);
      const max = parseInt(e.target.max);
      if (v < 1) v = 1;
      if (v > max) v = max;
      e.target.value = v;
    });
  });
}

function addToCart(id, qty, size = "") {
  const item = stockItems.find((i) => i.id === id);
  if (!item || qty > item.qty) {
    showNotification("Not enough stock!", "error");
    return;
  }
  const key = `${id}-${size}`;
  const exists = cart.find((i) => `${i.id}-${i.size}` === key);
  if (exists) {
    exists.qty += qty;
  } else {
    cart.unshift({ ...item, qty, size });
  }
  renderCart();
  showNotification("Added to cart!", "success");
}

function renderCart() {
  cartItems.innerHTML = cart.length
    ? ""
    : '<p class="text-gray-500 text-center py-4">Your cart is empty</p>';
  let total = 0;
  cart.forEach((item) => {
    const sub = item.qty * item.price;
    total += sub;
    const el = document.createElement("div");
    el.className = "flex items-center border-b border-gray-200 py-3";
    const sizeDisplay = item.size ? ` (Size: ${item.size})` : "";
    el.innerHTML = `
      <img src="${item.image}" class="product-image w-12 h-12 mr-3">
      <div class="flex-1">
        <h4 class="font-semibold">${item.name}${sizeDisplay} (${item.type})</h4>
        <p class="text-gray-600 text-sm">ID: ${item.id}</p>
      </div>
      <div class="flex items-center">
        <button class="decrease-qty bg-gray-200 w-8 h-8 rounded-full flex items-center justify-center mr-2" data-id="${item.id}" data-size="${item.size}">-</button>
        <span class="w-10 text-center">${item.qty}</span>
        <button class="increase-qty bg-gray-200 w-8 h-8 rounded-full flex items-center justify-center ml-2" data-id="${item.id}" data-size="${item.size}">+</button>
      </div>
      <div class="ml-4 text-right">
        <p class="font-semibold">$${item.price.toFixed(2)}</p>
        <p class="text-gray-600 text-sm">$${sub.toFixed(2)}</p>
      </div>
      <button class="remove-item text-red-500 ml-4" data-id="${item.id}" data-size="${item.size}"><i class="fas fa-trash"></i></button>
    `;
    cartItems.insertBefore(el, cartItems.firstChild);
  });
  orderTotal.textContent = `$${total.toFixed(2)}`;

  document.querySelectorAll(".decrease-qty").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const id = e.target.closest("button").dataset.id;
      const size = e.target.closest("button").dataset.size || "";
      const key = `${id}-${size}`;
      const item = cart.find((i) => `${i.id}-${i.size}` === key);
      if (item && item.qty > 1) {
        item.qty--;
        renderCart();
      } else if (item && item.qty === 1) {
        cart = cart.filter((i) => `${i.id}-${i.size}` !== key);
        renderCart();
      }
    });
  });

  document.querySelectorAll(".increase-qty").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const id = e.target.closest("button").dataset.id;
      const size = e.target.closest("button").dataset.size || "";
      const key = `${id}-${size}`;
      const item = cart.find((i) => `${i.id}-${i.size}` === key);
      const stockItem = stockItems.find((s) => s.id === id);
      if (item && stockItem && item.qty < stockItem.qty) {
        item.qty++;
        renderCart();
      } else {
        showNotification("Not enough stock!", "error");
      }
    });
  });

  document.querySelectorAll(".remove-item").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const id = e.target.closest("button").dataset.id;
      const size = e.target.closest("button").dataset.size || "";
      const key = `${id}-${size}`;
      cart = cart.filter((i) => `${i.id}-${i.size}` !== key);
      renderCart();
    });
  });
}

completeSale.addEventListener("click", () => {
  if (!cart.length) return showNotification("Cart is empty!", "error");

  const modal = document.createElement("div");
  modal.className = "fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4";
  modal.innerHTML = `
    <div class="bg-white rounded-xl w-full max-w-2xl p-6">
      <h3 class="text-2xl font-bold mb-4">Customer Information</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label class="block text-gray-700 mb-2">Full Name *</label>
          <input type="text" id="cust-fullname" class="w-full px-4 py-2 border border-gray-300 rounded-lg" required>
        </div>
        <div>
          <label class="block text-gray-700 mb-2">Location</label>
          <input type="text" id="cust-location" class="w-full px-4 py-2 border border-gray-300 rounded-lg">
        </div>
        <div>
          <label class="block text-gray-700 mb-2">Email</label>
          <input type="email" id="cust-email" class="w-full px-4 py-2 border border-gray-300 rounded-lg">
        </div>
        <div>
          <label class="block text-gray-700 mb-2">Phone Number</label>
          <input type="tel" id="cust-phone" class="w-full px-4 py-2 border border-gray-300 rounded-lg">
        </div>
      </div>
      <div class="flex justify-end mt-6">
        <button id="cancel-cust-info" class="bg-gray-200 px-4 py-2 rounded mr-2">Cancel</button>
        <button id="submit-cust-info" class="bg-green-600 text-white px-4 py-2 rounded">Submit</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  document.getElementById("cancel-cust-info").addEventListener("click", () => modal.remove());
  document.getElementById("submit-cust-info").addEventListener("click", () => {
    const fullName = document.getElementById("cust-fullname").value.trim();
    if (!fullName) {
      showNotification("Full Name is required!", "error");
      return;
    }
    const customerInfo = {
      fullName,
      location: document.getElementById("cust-location").value.trim(),
      email: document.getElementById("cust-email").value.trim(),
      phone: document.getElementById("cust-phone").value.trim(),
    };

    const merged = {};
    cart.forEach((i) => {
      const key = `${i.id}-${i.size}`;
      if (merged[key]) merged[key].qty += i.qty;
      else merged[key] = { ...i };
    });
    const items = Object.values(merged);
    const total = items.reduce((sum, i) => sum + i.qty * i.price, 0);

    const order = {
      id: "ORD" + Date.now().toString().slice(-6),
      username: currentUser,
      customerInfo,
      items,
      total,
      date: new Date().toISOString(),
    };

    items.forEach((i) => {
      const s = stockItems.find((si) => si.id === i.id);
      if (s) s.qty -= i.qty;
    });

    customerOrders.push(order);
    cart = [];
    customerName.value = isManager ? "" : currentUser;
    renderCart();
    renderAvailableItems();
    renderSalesTable();
    renderOrdersTable();
    updateOrderCount();
    saveStock();
    saveOrders();
    showNotification("Sale completed!", "success");

    if (isManager) {
      purchaseAudio.currentTime = 0;
      purchaseAudio.play().catch((e) => console.warn("Audio play failed"));
    }

    modal.remove();
  });
});

function renderSalesTable() {
  const displayedOrders = isManager
    ? customerOrders
    : customerOrders.filter((o) => o.username === currentUser);

  salesTableBody.innerHTML = "";
  displayedOrders.forEach((order) => {
    const info = order.customerInfo || {};
    const fullName = info.fullName || "—";
    const location = info.location || "—";
    const email = info.email || "—";
    const phone = info.phone || "—";
    const itemNames = order.items
      .map((i) => `${i.name}${i.size ? " (Size: " + i.size + ")" : ""} (x${i.qty})`)
      .join(", ");
    const formattedDate = new Date(order.date).toLocaleDateString();

    const row = document.createElement("tr");
    row.innerHTML = `
      <td class="py-3 px-4">
        <div><strong>Full Name:</strong> ${fullName}</div>
        <div><strong>Location:</strong> ${location}</div>
        <div><strong>Email:</strong> ${email}</div>
        <div><strong>Phone:</strong> ${phone}</div>
      </td>
      <td class="py-3 px-4">${itemNames}</td>
      <td class="py-3 px-4 font-semibold">$${order.total.toFixed(2)}</td>
      <td class="py-3 px-4">${formattedDate}</td>
      <td class="py-3 px-4">
        <button class="edit-btn" data-id="${order.id}"><i class="fas fa-edit"></i></button>
        <button class="delete-btn" data-id="${order.id}"><i class="fas fa-trash"></i></button>
      </td>
    `;
    salesTableBody.appendChild(row);
  });

  document.querySelectorAll(".edit-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => editOrder(e.target.closest("button").dataset.id));
  });

  document.querySelectorAll(".delete-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => deleteOrder(e.target.closest("button").dataset.id));
  });
}

function renderOrdersTable() {
  ordersTableBody.innerHTML = "";
  const totalAllOrders = customerOrders.reduce((sum, order) => sum + order.total, 0);
  allOrdersTotal.textContent = `$${totalAllOrders.toFixed(2)}`;

  customerOrders.forEach((order) => {
    const custName = order.customerInfo?.fullName || "—";
    const itemNames = order.items
      .map((i) => `${i.name}${i.size ? " (Size: " + i.size + ")" : ""} (x${i.qty})`)
      .join(", ");

    const row = document.createElement("tr");
    row.innerHTML = `
      <td class="py-3 px-4">${custName}</td>
      <td class="py-3 px-4">${itemNames}</td>
      <td class="py-3 px-4 font-semibold">$${order.total.toFixed(2)}</td>
      <td class="py-3 px-4">${new Date(order.date).toLocaleDateString()}</td>
      <td class="py-3 px-4">
        <button class="edit-btn" data-id="${order.id}"><i class="fas fa-edit"></i></button>
        <button class="delete-btn" data-id="${order.id}"><i class="fas fa-trash"></i></button>
      </td>
    `;
    ordersTableBody.appendChild(row);
  });

  document.querySelectorAll(".edit-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => editOrder(e.target.closest("button").dataset.id));
  });

  document.querySelectorAll(".delete-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => deleteOrder(e.target.closest("button").dataset.id));
  });
}

function editOrder(id) {
  const order = customerOrders.find((o) => o.id === id);
  if (!order) return;

  const modal = document.createElement("div");
  modal.className = "fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4";
  const info = order.customerInfo || {};
  modal.innerHTML = `
    <div class="bg-white rounded-xl w-full max-w-3xl p-6">
      <h3 class="text-2xl font-bold mb-4">Edit Order #${id}</h3>
      <h4 class="font-bold mb-2">Customer Info</h4>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <label class="block text-gray-700 mb-2">Full Name *</label>
          <input type="text" id="edit-fullname" class="w-full px-4 py-2 border border-gray-300 rounded-lg" value="${info.fullName || ""}" required>
        </div>
        <div>
          <label class="block text-gray-700 mb-2">Location</label>
          <input type="text" id="edit-location" class="w-full px-4 py-2 border border-gray-300 rounded-lg" value="${info.location || ""}">
        </div>
        <div>
          <label class="block text-gray-700 mb-2">Email</label>
          <input type="email" id="edit-email" class="w-full px-4 py-2 border border-gray-300 rounded-lg" value="${info.email || ""}">
        </div>
        <div>
          <label class="block text-gray-700 mb-2">Phone</label>
          <input type="tel" id="edit-phone" class="w-full px-4 py-2 border border-gray-300 rounded-lg" value="${info.phone || ""}">
        </div>
      </div>
      <h4 class="font-bold mb-2">Order Items:</h4>
      <div id="edit-items-container" class="mb-4 max-h-60 overflow-y-auto">
        ${order.items
          .map(
            (i, idx) => `
          <div class="flex items-center border rounded-lg p-2 mb-2">
            <div class="flex-1">
              <p class="font-medium">${i.name} (${i.type})</p>
              <p class="text-sm text-gray-600">ID: ${i.id}</p>
              ${i.size ? `<p class="text-sm text-blue-600">Size: ${i.size}</p>` : ""}
            </div>
            <div class="flex items-center">
              <button class="decrease-edit-qty bg-gray-200 w-8 h-8 rounded-full flex items-center justify-center mr-2" data-index="${idx}">-</button>
              <input type="number" min="1" value="${i.qty}" class="edit-qty w-16 px-2 py-1 border border-gray-300 rounded text-center" data-index="${idx}">
              <button class="increase-edit-qty bg-gray-200 w-8 h-8 rounded-full flex items-center justify-center ml-2" data-index="${idx}">+</button>
            </div>
            <div class="ml-4 text-right">
              <p class="font-semibold">$${i.price.toFixed(2)}</p>
              <p class="text-gray-600 text-sm">$${ (i.qty * i.price).toFixed(2) }</p>
            </div>
            <button class="remove-edit-item text-red-500 ml-4" data-index="${idx}"><i class="fas fa-trash"></i></button>
          </div>
        `
          )
          .join("")}
      </div>
      <div class="flex justify-between items-center">
        <p class="font-bold text-lg">Order Total: <span id="edit-order-total">$${order.total.toFixed(2)}</span></p>
        <div>
          <button id="cancel-edit" class="bg-gray-200 px-3 py-1 rounded mr-2">Cancel</button>
          <button id="save-edit" class="bg-green-200 px-3 py-1 rounded">Save</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const container = document.getElementById("edit-items-container");
  const totalEl = document.getElementById("edit-order-total");

  function updateTotal() {
    let t = 0;
    container.querySelectorAll(".edit-qty").forEach((input) => {
      const idx = parseInt(input.dataset.index);
      const qty = parseInt(input.value) || 1;
      t += qty * order.items[idx].price;
    });
    totalEl.textContent = `$${t.toFixed(2)}`;
  }

  container.querySelectorAll(".decrease-edit-qty").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const idx = parseInt(e.target.closest("button").dataset.index);
      const input = container.querySelector(`.edit-qty[data-index="${idx}"]`);
      if (parseInt(input.value) > 1) {
        input.value = parseInt(input.value) - 1;
        updateTotal();
      }
    });
  });

  container.querySelectorAll(".increase-edit-qty").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const idx = parseInt(e.target.closest("button").dataset.index);
      const input = container.querySelector(`.edit-qty[data-index="${idx}"]`);
      input.value = parseInt(input.value) + 1;
      updateTotal();
    });
  });

  container.querySelectorAll(".edit-qty").forEach((input) => {
    input.addEventListener("change", () => {
      let v = parseInt(input.value);
      if (isNaN(v) || v < 1) v = 1;
      input.value = v;
      updateTotal();
    });
  });

  container.querySelectorAll(".remove-edit-item").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const idx = parseInt(e.target.closest("button").dataset.index, 10);
      if (!isNaN(idx) && idx >= 0 && idx < order.items.length) {
        order.items.splice(idx, 1);
        modal.remove();
        editOrder(id);
      }
    });
  });

  document.getElementById("cancel-edit").addEventListener("click", () => modal.remove());

  document.getElementById("save-edit").addEventListener("click", () => {
    const fullName = document.getElementById("edit-fullname").value.trim();
    if (!fullName) {
      showNotification("Full Name is required!", "error");
      return;
    }
    order.customerInfo = {
      fullName,
      location: document.getElementById("edit-location").value.trim(),
      email: document.getElementById("edit-email").value.trim(),
      phone: document.getElementById("edit-phone").value.trim(),
    };
    container.querySelectorAll(".edit-qty").forEach((input) => {
      const idx = parseInt(input.dataset.index);
      order.items[idx].qty = parseInt(input.value) || 1;
    });
    order.total = parseFloat(totalEl.textContent.replace("$", ""));
    renderSalesTable();
    renderOrdersTable();
    saveOrders();
    modal.remove();
    showNotification("Order updated!", "success");
  });
}

function deleteOrder(id) {
  if (!confirm("Delete this order? Cannot undo.")) return;
  customerOrders = customerOrders.filter((o) => o.id !== id);
  renderSalesTable();
  renderOrdersTable();
  updateOrderCount();
  saveOrders();
  showNotification("Order deleted!", "success");
}

function updateOrderCount() {
  orderCount.textContent = customerOrders.length;
}

function showNotification(msg, type) {
  notification.textContent = msg;
  notification.className = `notification ${type} show`;
  setTimeout(() => notification.classList.remove("show"), 3000);
}

window.addEventListener("DOMContentLoaded", init);