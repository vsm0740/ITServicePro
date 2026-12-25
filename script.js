
/* =========================================
   ITSERVICEPRO - JAVASCRIPT
========================================= */

const $ = id => document.getElementById(id);

let tickets = JSON.parse(localStorage.getItem("it_tickets")) || [];
let requests = JSON.parse(localStorage.getItem("it_requests")) || [];
let assets = JSON.parse(localStorage.getItem("it_assets")) || [];
let clients = JSON.parse(localStorage.getItem("it_clients")) || [];
let articles = JSON.parse(localStorage.getItem("it_articles")) || [];

let currentPage = "dashboard";
let modalType = "";
let editingId = null;
let authMode = "login";

let activities = JSON.parse(localStorage.getItem("it_activities")) || [];

let currentUser = JSON.parse(localStorage.getItem("it_user")) || null;

const pageDetails = {
    dashboard: ["Dashboard", "Welcome to your IT services workspace."],
    catalog: ["Service Catalog", "Explore available IT services."],
    tickets: ["Ticket Management", "Manage and track support tickets."],
    requests: ["Service Requests", "Manage submitted service requests."],
    assets: ["Asset Management", "Monitor your IT assets."],
    clients: ["Client Management", "Manage client information."],
    knowledge: ["Knowledge Base", "Find helpful technical solutions."],
    reports: ["Reports & Analytics", "Analyze service performance."],
    settings: ["Settings", "Manage your portal preferences."]
};

const categories = [
    "Desktop Support",
    "Network Services",
    "Cloud Services",
    "Cybersecurity",
    "Mobile Device Management",
    "Data Backup & Recovery"
];

function saveData() {
    localStorage.setItem("it_tickets", JSON.stringify(tickets));
    localStorage.setItem("it_requests", JSON.stringify(requests));
    localStorage.setItem("it_assets", JSON.stringify(assets));
    localStorage.setItem("it_clients", JSON.stringify(clients));
    localStorage.setItem("it_articles", JSON.stringify(articles));
    localStorage.setItem("it_activities", JSON.stringify(activities));
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function createId(prefix) {
    return prefix + Date.now().toString().slice(-7);
}

function recordActivity(message) {
    activities.unshift({
        message,
        time: new Date().toLocaleString()
    });

    activities = activities.slice(0, 15);
    saveData();
    renderActivity();
}

function showToast(message) {
    $("toastMessage").textContent = message;
    $("toast").classList.add("show");

    setTimeout(() => {
        $("toast").classList.remove("show");
    }, 2500);
}

// =========================================
// NAVIGATION
// =========================================

function showPage(page) {
    if (!pageDetails[page]) return;

    currentPage = page;

    document.querySelectorAll(".page-section").forEach(section => {
        section.classList.remove("active");
    });

    $(page).classList.add("active");

    document.querySelectorAll(".nav-link[data-page]").forEach(link => {
        link.classList.toggle("active", link.dataset.page === page);
    });

    $("pageTitle").textContent = pageDetails[page][0];
    $("pageSubtitle").textContent = pageDetails[page][1];

    $("sidebar").classList.remove("open");

    if (page === "dashboard") updateDashboard();
    if (page === "tickets") renderTickets();
    if (page === "requests") renderRequests();
    if (page === "assets") renderAssets();
    if (page === "clients") renderClients();
    if (page === "reports") updateReports();

    window.scrollTo(0, 0);

    if (window.lucide) lucide.createIcons();
}

document.querySelectorAll(".nav-link[data-page]").forEach(link => {
    link.addEventListener("click", e => {
        e.preventDefault();
        showPage(link.dataset.page);
    });
});

$("menuToggle").addEventListener("click", () => {
    $("sidebar").classList.toggle("open");
});


// =========================================
// AUTHENTICATION DEMO
// =========================================

function updateAuthScreen() {
    $("authOverlay").style.display = currentUser ? "none" : "flex";

    if (currentUser) {
        $("profileName").textContent = currentUser.name;
        $("profileRole").textContent = currentUser.role;
        $("settingName").value = currentUser.name;
        $("settingEmail").value = currentUser.email;
        $("settingRole").value = currentUser.role;
    }
}

function switchAuthMode() {
    authMode = authMode === "login" ? "register" : "login";

    const registering = authMode === "register";

    $("authSubtitle").textContent = registering
        ? "Create your account"
        : "Sign in to your account";

    $("authSubmit").textContent = registering ? "Register" : "Login";

    $("authSwitchText").textContent = registering
        ? "Already have an account?"
        : "Don't have an account?";

    $("authSwitchBtn").textContent = registering ? "Login" : "Register";

    $("registerNameGroup").classList.toggle("hidden", !registering);
    $("registerRoleGroup").classList.toggle("hidden", !registering);

    $("authName").required = registering;
}

$("authSwitchBtn").addEventListener("click", switchAuthMode);

$("authForm").addEventListener("submit", e => {
    e.preventDefault();

    const email = $("authEmail").value.trim();
    const password = $("authPassword").value;

    if (authMode === "register") {
        const name = $("authName").value.trim();

        if (!name) {
            showToast("Please enter your name.");
            return;
        }

        const user = {
            name,
            email,
            password,
            role: $("authRole").value
        };

        let users = JSON.parse(localStorage.getItem("it_users")) || [];

        if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
            showToast("Account already exists. Please login.");
            return;
        }

        users.push(user);
        localStorage.setItem("it_users", JSON.stringify(users));

        currentUser = {
            name,
            email,
            role: user.role
        };

    } else {
        const users = JSON.parse(localStorage.getItem("it_users")) || [];

        const user = users.find(u =>
            u.email.toLowerCase() === email.toLowerCase() &&
            u.password === password
        );

        if (!user) {
            showToast("Invalid email or password.");
            return;
        }

        currentUser = {
            name: user.name,
            email: user.email,
            role: user.role
        };
    }

    localStorage.setItem("it_user", JSON.stringify(currentUser));

    $("authForm").reset();
    updateAuthScreen();
    showToast("Welcome to ITServicePro!");
    updateDashboard();
});

$("logoutBtn").addEventListener("click", e => {
    e.preventDefault();

    localStorage.removeItem("it_user");
    currentUser = null;

    $("authOverlay").style.display = "flex";
    $("authForm").reset();

    authMode = "login";

    if ($("authSubmit").textContent === "Register") {
        switchAuthMode();
    }

    showToast("Logged out successfully.");
});


// =========================================
// MODAL SYSTEM
// =========================================

function openModal(type, id = null, preset = {}) {
    modalType = type;
    editingId = id;

    const data = id ? getItem(type, id) : preset;

    const titles = {
        ticket: "Create Support Ticket",
        request: "Submit Service Request",
        asset: "Add IT Asset",
        client: "Add New Client",
        article: "Add Knowledge Article"
    };

    $("modalTitle").textContent =
        id ? "Edit " + type : titles[type];

    $("modalSubtitle").textContent =
        id ? "Update the details below." : "Enter the required information.";

    const fields = {
        ticket: [
            ["subject", "Ticket Subject", "text"],
            ["client", "Client Name", "text"],
            ["category", "Service Category", "select", categories],
            ["priority", "Priority", "select", ["Critical", "High", "Medium", "Low", "Informational"]],
            ["status", "Status", "select", ["Open", "In Progress", "On Hold", "Resolved", "Closed"]],
            ["assigned", "Assigned Technician", "text"],
            ["description", "Description", "textarea"]
        ],

        request: [
            ["service", "Service Type", "select", categories],
            ["requestedBy", "Requested By", "text"],
            ["description", "Description", "textarea"],
            ["status", "Status", "select", ["Pending", "Approved", "In Progress", "Completed", "Rejected"]]
        ],

        asset: [
            ["name", "Asset Name", "text"],
            ["category", "Category", "select", ["Laptop", "Desktop", "Monitor", "Printer", "Software", "Other"]],
            ["serial", "Serial Number", "text"],
            ["assignedTo", "Assigned To", "text"],
            ["status", "Status", "select", ["Available", "Assigned", "Maintenance"]]
        ],

        client: [
            ["name", "Client Name", "text"],
            ["company", "Company", "text"],
            ["email", "Email Address", "email"],
            ["phone", "Phone Number", "tel"],
            ["services", "Services", "text"]
        ],

        article: [
            ["title", "Article Title", "text"],
            ["category", "Category", "select", categories],
            ["content", "Article Content", "textarea"]
        ]
    };

    $("modalFields").innerHTML = fields[type].map(field => {
        const [name, label, inputType, options] = field;
        const value = escapeHTML(data?.[name] || "");

        let control = "";

        if (inputType === "select") {
            control = `
                <select name="${name}" required>
                    <option value="">Select ${label}</option>
                    ${options.map(option => `
                        <option value="${escapeHTML(option)}"
                        ${data?.[name] === option ? "selected" : ""}>
                            ${escapeHTML(option)}
                        </option>
                    `).join("")}
                </select>`;
        } else if (inputType === "textarea") {
            control = `<textarea name="${name}" required>${value}</textarea>`;
        } else {
            control = `<input type="${inputType}" name="${name}" value="${value}" required>`;
        }

        return `
            <div class="form-field ${inputType === "textarea" ? "full-width" : ""}">
                <label>${label}</label>
                ${control}
            </div>`;
    }).join("");

    $("modalOverlay").classList.add("show");

    if (window.lucide) lucide.createIcons();
}

function getItem(type, id) {
    const collections = {
        ticket: tickets,
        request: requests,
        asset: assets,
        client: clients,
        article: articles
    };

    return collections[type].find(item => item.id === id);
}

function closeModal() {
    $("modalOverlay").classList.remove("show");
    $("modalForm").reset();
    editingId = null;
}

$("closeModal").addEventListener("click", closeModal);
$("cancelModal").addEventListener("click", closeModal);


// =========================================
// SAVE / UPDATE RECORDS
// =========================================

$("modalForm").addEventListener("submit", e => {
    e.preventDefault();

    const formData = Object.fromEntries(new FormData(e.target).entries());

    const collections = {
        ticket: tickets,
        request: requests,
        asset: assets,
        client: clients,
        article: articles
    };

    const collection = collections[modalType];

    if (!collection) return;

    if (editingId) {
        const index = collection.findIndex(item => item.id === editingId);

        if (index !== -1) {
            collection[index] = {
                ...collection[index],
                ...formData
            };
        }

        showToast("Record updated successfully.");

    } else {
        const prefixes = {
            ticket: "TKT",
            request: "REQ",
            asset: "AST",
            client: "CLT",
            article: "ART"
        };

        const newItem = {
            id: createId(prefixes[modalType]),
            ...formData,
            date: new Date().toLocaleDateString()
        };

        collection.unshift(newItem);

        showToast("Record added successfully.");
    }

    const labels = {
        ticket: "Ticket",
        request: "Service request",
        asset: "Asset",
        client: "Client",
        article: "Article"
    };

    recordActivity(
        `${labels[modalType]} ${editingId ? "updated" : "created"} successfully.`
    );

    saveData();
    closeModal();

    renderAll();
});


// =========================================
// ADD BUTTONS
// =========================================

$("addTicketBtn").addEventListener("click", () => openModal("ticket"));
$("addRequestBtn").addEventListener("click", () => openModal("request"));
$("addAssetBtn").addEventListener("click", () => openModal("asset"));
$("addClientBtn").addEventListener("click", () => openModal("client"));
$("addArticleBtn").addEventListener("click", () => openModal("article"));

function openServiceRequest(service) {
    showPage("requests");
    openModal("request", null, {
        service,
        requestedBy: currentUser?.name || "",
        status: "Pending"
    });
}


// =========================================
// DELETE RECORDS
// =========================================

function deleteItem(type, id) {
    const collections = {
        ticket: tickets,
        request: requests,
        asset: assets,
        client: clients,
        article: articles
    };

    const collection = collections[type];

    if (!collection) return;

    if (!confirm("Are you sure you want to delete this record?")) return;

    const index = collection.findIndex(item => item.id === id);

    if (index !== -1) {
        collection.splice(index, 1);
    }

    saveData();
    recordActivity(`${type} deleted.`);
    renderAll();
    showToast("Record deleted.");
}


// =========================================
// TABLE RENDERING
// =========================================

function statusBadge(status) {
    const classes = {
        "Open": "status-open",
        "In Progress": "status-in-progress",
        "On Hold": "status-on-hold",
        "Resolved": "status-resolved",
        "Closed": "status-closed",
        "Pending": "status-open",
        "Approved": "status-resolved",
        "Completed": "status-resolved",
        "Rejected": "status-closed",
        "Available": "status-resolved",
        "Assigned": "status-open",
        "Maintenance": "status-in-progress"
    };

    return `<span class="badge ${classes[status] || "status-open"}">${escapeHTML(status)}</span>`;
}

function priorityBadge(priority) {
    const key = priority.toLowerCase().replace(/\s+/g, "-");

    return `<span class="badge priority-${key}">${escapeHTML(priority)}</span>`;
}

function actionButtons(type, id) {
    return `
        <div class="action-buttons">
            <button title="Edit" onclick="openModal('${type}','${id}')">
                <i data-lucide="pencil"></i>
            </button>
            <button title="Delete" onclick="deleteItem('${type}','${id}')">
                <i data-lucide="trash-2"></i>
            </button>
        </div>`;
}


// =========================================
// TICKETS
// =========================================

function renderTickets() {
    const search = $("ticketSearch").value.toLowerCase();
    const status = $("ticketStatusFilter").value;
    const priority = $("ticketPriorityFilter").value;

    const filtered = tickets.filter(ticket =>
        [ticket.id, ticket.subject, ticket.client, ticket.category]
            .some(value => String(value || "").toLowerCase().includes(search)) &&
        (!status || ticket.status === status) &&
        (!priority || ticket.priority === priority)
    );

    $("ticketsTable").innerHTML = filtered.length
        ? filtered.map(ticket => `
            <tr>
                <td><strong>${escapeHTML(ticket.id)}</strong></td>
                <td>${escapeHTML(ticket.subject)}</td>
                <td>${escapeHTML(ticket.client)}</td>
                <td>${escapeHTML(ticket.category)}</td>
                <td>${priorityBadge(ticket.priority)}</td>
                <td>${statusBadge(ticket.status)}</td>
                <td>${escapeHTML(ticket.assigned)}</td>
                <td>${actionButtons("ticket", ticket.id)}</td>
            </tr>
        `).join("")
        : `<tr><td colspan="8" class="empty-state">No tickets found.</td></tr>`;

    $("ticketNavCount").textContent =
        tickets.filter(t => !["Resolved", "Closed"].includes(t.status)).length;

    if (window.lucide) lucide.createIcons();
}

$("ticketSearch").addEventListener("input", renderTickets);
$("ticketStatusFilter").addEventListener("change", renderTickets);
$("ticketPriorityFilter").addEventListener("change", renderTickets);


// =========================================
// SERVICE REQUESTS
// =========================================

function renderRequests() {
    $("requestsTable").innerHTML = requests.length
        ? requests.map(request => `
            <tr>
                <td>${escapeHTML(request.id)}</td>
                <td>${escapeHTML(request.service)}</td>
                <td>${escapeHTML(request.requestedBy)}</td>
                <td>${escapeHTML(request.description)}</td>
                <td>${escapeHTML(request.date)}</td>
                <td>${statusBadge(request.status)}</td>
                <td>${actionButtons("request", request.id)}</td>
            </tr>
        `).join("")
        : `<tr><td colspan="7" class="empty-state">No service requests found.</td></tr>`;

    if (window.lucide) lucide.createIcons();
}


// =========================================
// ASSET MANAGEMENT
// =========================================

function renderAssets() {
    $("totalAssets").textContent = assets.length;

    $("availableAssets").textContent =
        assets.filter(a => a.status === "Available").length;

    $("assignedAssets").textContent =
        assets.filter(a => a.status === "Assigned").length;

    $("maintenanceAssets").textContent =
        assets.filter(a => a.status === "Maintenance").length;

    $("assetsTable").innerHTML = assets.length
        ? assets.map(asset => `
            <tr>
                <td>${escapeHTML(asset.id)}</td>
                <td>${escapeHTML(asset.name)}</td>
                <td>${escapeHTML(asset.category)}</td>
                <td>${escapeHTML(asset.serial)}</td>
                <td>${escapeHTML(asset.assignedTo)}</td>
                <td>${statusBadge(asset.status)}</td>
                <td>${actionButtons("asset", asset.id)}</td>
            </tr>
        `).join("")
        : `<tr><td colspan="7" class="empty-state">No assets available.</td></tr>`;

    if (window.lucide) lucide.createIcons();
}


// =========================================
// CLIENT MANAGEMENT
// =========================================

function renderClients() {
    $("clientsTable").innerHTML = clients.length
        ? clients.map(client => `
            <tr>
                <td>${escapeHTML(client.id)}</td>
                <td><strong>${escapeHTML(client.name)}</strong></td>
                <td>${escapeHTML(client.company)}</td>
                <td>${escapeHTML(client.email)}</td>
                <td>${escapeHTML(client.phone)}</td>
                <td>${escapeHTML(client.services)}</td>
                <td>${actionButtons("client", client.id)}</td>
            </tr>
        `).join("")
        : `<tr><td colspan="7" class="empty-state">No clients available.</td></tr>`;

    if (window.lucide) lucide.createIcons();
}


// =========================================
// KNOWLEDGE BASE
// =========================================

function renderArticles() {
    const search = $("articleSearch").value.toLowerCase();

    const customCards = articles.filter(article =>
        [article.title, article.category, article.content]
            .some(value => String(value || "").toLowerCase().includes(search))
    );

    const existingCards = $("knowledgeGrid").querySelectorAll(".knowledge-card");

    existingCards.forEach(card => {
        const text = card.textContent.toLowerCase();
        card.style.display = text.includes(search) ? "" : "none";
    });

    const oldCustom = $("knowledgeGrid").querySelectorAll(".custom-article");
    oldCustom.forEach(card => card.remove());

    customCards.forEach(article => {
        const card = document.createElement("article");
        card.className = "knowledge-card custom-article";

        card.innerHTML = `
            <div class="article-icon"><i data-lucide="book-open"></i></div>
            <span class="article-category">${escapeHTML(article.category)}</span>
            <h3>${escapeHTML(article.title)}</h3>
            <p>${escapeHTML(article.content)}</p>
            <button class="text-btn" onclick="showArticle('${escapeHTML(article.title).replace(/'/g, "&#39;")}','${escapeHTML(article.content).replace(/'/g, "&#39;")}')">Read Article →</button>
            ${actionButtons("article", article.id)}
        `;

        $("knowledgeGrid").appendChild(card);
    });

    if (window.lucide) lucide.createIcons();
}

$("articleSearch").addEventListener("input", renderArticles);

function showArticle(title, content) {
    $("articleTitle").textContent = title;
    $("articleContent").textContent = content;
    $("articleOverlay").classList.add("show");
}

function closeArticle() {
    $("articleOverlay").classList.remove("show");
}


// =========================================
// DASHBOARD
// =========================================

function updateDashboard() {
    const open = tickets.filter(t => t.status === "Open").length;
    const progress = tickets.filter(t => t.status === "In Progress").length;
    const resolved = tickets.filter(t => t.status === "Resolved").length;
    const closed = tickets.filter(t => t.status === "Closed").length;

    $("totalTickets").textContent = tickets.length;
    $("openTickets").textContent = open;
    $("resolvedTickets").textContent = resolved;
    $("totalClients").textContent = clients.length;

    $("overviewOpen").textContent = open;
    $("overviewProgress").textContent = progress;
    $("overviewResolved").textContent = resolved;
    $("overviewClosed").textContent = closed;

    const sla = tickets.length
        ? Math.round((resolved + closed) / tickets.length * 100)
        : 100;

    $("slaPercentage").textContent = sla + "%";
    $("slaProgress").style.width = sla + "%";

    $("recentTicketsTable").innerHTML = tickets.length
        ? tickets.slice(0, 5).map(ticket => `
            <tr>
                <td>${escapeHTML(ticket.id)}</td>
                <td>${escapeHTML(ticket.subject)}</td>
                <td>${priorityBadge(ticket.priority)}</td>
                <td>${statusBadge(ticket.status)}</td>
            </tr>
        `).join("")
        : `<tr><td colspan="4" class="empty-state">No tickets available.</td></tr>`;

    renderActivity();
    $("ticketNavCount").textContent = open + progress +
        tickets.filter(t => t.status === "On Hold").length;

    if (window.lucide) lucide.createIcons();
}


// =========================================
// RECENT ACTIVITY
// =========================================

function renderActivity() {
    $("recentActivity").innerHTML = activities.length
        ? activities.slice(0, 5).map(activity => `
            <div class="activity-item">
                <div class="activity-icon">
                    <i data-lucide="activity"></i>
                </div>
                <div>
                    <p>${escapeHTML(activity.message)}</p>
                    <small>${escapeHTML(activity.time)}</small>
                </div>
            </div>
        `).join("")
        : `<p class="empty-state">No recent activity.</p>`;

    if (window.lucide) lucide.createIcons();
}


// =========================================
// REPORTS & ANALYTICS
// =========================================

function updateReports() {
    const total = tickets.length;
    const resolved = tickets.filter(t =>
        ["Resolved", "Closed"].includes(t.status)
    ).length;

    const open = tickets.filter(t =>
        ["Open", "In Progress", "On Hold"].includes(t.status)
    ).length;

    const sla = total ? Math.round(resolved / total * 100) : 100;

    $("reportTotal").textContent = total;
    $("reportOpen").textContent = open;
    $("resolutionRate").textContent =
        (total ? Math.round(resolved / total * 100) : 0) + "%";
    $("reportSLA").textContent = sla + "%";

    const statuses = ["Open", "In Progress", "On Hold", "Resolved", "Closed"];

    $("statusChart").innerHTML = statuses.map(status => {
        const count = tickets.filter(t => t.status === status).length;
        const width = total ? count / total * 100 : 0;

        return `
            <div class="chart-row">
                <span>${status}</span>
                <div class="chart-track">
                    <div class="chart-bar" style="width:${width}%"></div>
                </div>
                <strong>${count}</strong>
            </div>
        `;
    }).join("");

    const priorities = ["Critical", "High", "Medium", "Low", "Informational"];

    $("priorityChart").innerHTML = priorities.map(priority => {
        const count = tickets.filter(t => t.priority === priority).length;
        const width = total ? count / total * 100 : 0;

        return `
            <div class="chart-row">
                <span>${priority}</span>
                <div class="chart-track">
                    <div class="chart-bar" style="width:${width}%"></div>
                </div>
                <strong>${count}</strong>
            </div>
        `;
    }).join("");
}


// =========================================
// GLOBAL SEARCH
// =========================================

$("globalSearch").addEventListener("input", e => {
    const query = e.target.value.trim().toLowerCase();

    if (!query) return;

    const matchingTicket = tickets.some(t =>
        [t.id, t.subject, t.client].some(value =>
            String(value || "").toLowerCase().includes(query)
        )
    );

    const matchingClient = clients.some(c =>
        [c.name, c.company, c.email].some(value =>
            String(value || "").toLowerCase().includes(query)
        )
    );

    if (matchingTicket) {
        showPage("tickets");
        $("ticketSearch").value = query;
        renderTickets();
    } else if (matchingClient) {
        showPage("clients");
    }
});


// =========================================
// DARK MODE
// =========================================

function toggleTheme() {
    document.body.classList.toggle("dark-mode");

    const dark = document.body.classList.contains("dark-mode");

    localStorage.setItem("it_dark_mode", dark ? "true" : "false");

    $("themeToggle").innerHTML = dark
        ? '<i data-lucide="sun"></i>'
        : '<i data-lucide="moon"></i>';

    if (window.lucide) lucide.createIcons();
}

$("themeToggle").addEventListener("click", toggleTheme);
$("settingsThemeToggle").addEventListener("click", toggleTheme);

if (localStorage.getItem("it_dark_mode") === "true") {
    document.body.classList.add("dark-mode");
}


// =========================================
// PROFILE SETTINGS
// =========================================

$("profileForm").addEventListener("submit", e => {
    e.preventDefault();

    if (!currentUser) return;

    currentUser.name = $("settingName").value.trim();
    currentUser.email = $("settingEmail").value.trim();
    currentUser.role = $("settingRole").value;

    localStorage.setItem("it_user", JSON.stringify(currentUser));

    const users = JSON.parse(localStorage.getItem("it_users")) || [];
    const index = users.findIndex(u => u.email === currentUser.email);

    if (index !== -1) {
        users[index].name = currentUser.name;
        users[index].role = currentUser.role;
        localStorage.setItem("it_users", JSON.stringify(users));
    }

    updateAuthScreen();
    showToast("Profile updated successfully.");
});


// =========================================
// EXPORT CSV
// =========================================

$("exportCSV").addEventListener("click", () => {
    if (!tickets.length) {
        showToast("No tickets available to export.");
        return;
    }

    const headers = [
        "Ticket ID", "Subject", "Client", "Category",
        "Priority", "Status", "Assigned To", "Date"
    ];

    const rows = tickets.map(t => [
        t.id, t.subject, t.client, t.category,
        t.priority, t.status, t.assigned, t.date
    ]);

    const csv = [headers, ...rows].map(row =>
        row.map(value =>
            `"${String(value ?? "").replace(/"/g, '""')}"`
        ).join(",")
    ).join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "ITServicePro-Ticket-Report.csv";
    link.click();

    URL.revokeObjectURL(url);

    showToast("CSV report downloaded.");
});


// =========================================
// PRINT REPORT
// =========================================

$("printReport").addEventListener("click", () => {
    showPage("reports");
    window.print();
});


// =========================================
// NOTIFICATIONS
// =========================================

$("notificationBtn").addEventListener("click", () => {
    const count = tickets.filter(t =>
        ["Open", "In Progress"].includes(t.status)
    ).length;

    showToast(count + " tickets need attention.");
});


// =========================================
// RENDER ALL MODULES
// =========================================

function renderAll() {
    renderTickets();
    renderRequests();
    renderAssets();
    renderClients();
    renderArticles();
    updateDashboard();
    updateReports();
}


// =========================================
// INITIALIZATION
// =========================================

function initializeApp() {
    updateAuthScreen();

    renderAll();

    if (window.lucide) {
        lucide.createIcons();
    }

    showPage("dashboard");
}

initializeApp();
