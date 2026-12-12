document.addEventListener("DOMContentLoaded", () => {
    const tableBody = document.getElementById("usersTableBody");
    const userModal = new bootstrap.Modal(document.getElementById("userModal"));
    const userForm = document.getElementById("userForm");

    let users = [];
    let currentUserId = null;

    const elements = {
        search: document.getElementById("userSearch"),
        role: document.getElementById("roleFilter"),
        status: document.getElementById("statusFilter"),
        message: document.getElementById("usersMessage"),
        saveButton: document.getElementById("saveUserButton")
    };

    async function apiRequest(url, options = {}) {
        const response = await fetch(url, {
            credentials: "same-origin",
            ...options,
            headers: {
                "Content-Type": "application/json",
                ...(options.headers || {})
            }
        });

        if (response.status === 401) {
            window.location.href = "/";
            throw new Error("Your session has expired. Please log in again.");
        }

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.error || data.message || "Request failed.");
        }

        return data;
    }

    function showMessage(message, type = "success") {
        elements.message.textContent = message;
        elements.message.className = `alert alert-${type}`;
        elements.message.style.display = "block";

        window.setTimeout(() => {
            elements.message.style.display = "none";
        }, 5000);
    }

    async function loadCurrentUser() {
        try {
            const data = await apiRequest("/api/auth/me");
            document.getElementById("userName").textContent = data.name || "User";
            document.getElementById("userRole").textContent = data.role || "";
            currentUserId = Number(data.id);
        } catch (error) {
            console.error("Unable to load current user:", error);
        }
    }

    function updateSummary() {
        document.getElementById("totalUsers").textContent = users.length;
        document.getElementById("totalAdmins").textContent =
            users.filter(user => user.role === "ADMIN").length;
        document.getElementById("totalStaff").textContent =
            users.filter(user => user.role === "STAFF").length;
        document.getElementById("totalInactive").textContent =
            users.filter(user => !user.is_active).length;
    }

    function createCell(value) {
        const cell = document.createElement("td");
        cell.textContent = value ?? "—";
        return cell;
    }

    function renderUsers() {
        const search = elements.search.value.trim().toLowerCase();
        const role = elements.role.value;
        const status = elements.status.value;

        const filteredUsers = users.filter(user => {
            const matchesSearch =
                (user.name || "").toLowerCase().includes(search) ||
                (user.email || "").toLowerCase().includes(search);

            const matchesRole = !role || user.role === role;
            const matchesStatus = !status ||
                (status === "active" && user.is_active) ||
                (status === "inactive" && !user.is_active);

            return matchesSearch && matchesRole && matchesStatus;
        });

        tableBody.replaceChildren();

        if (filteredUsers.length === 0) {
            const row = document.createElement("tr");
            const cell = createCell("No users found.");
            cell.colSpan = 7;
            cell.className = "text-center py-4 text-muted";
            row.appendChild(cell);
            tableBody.appendChild(row);
        }

        filteredUsers.forEach(user => {
            const row = document.createElement("tr");

            row.appendChild(createCell(user.id));

            const nameCell = document.createElement("td");
            const avatar = document.createElement("span");
            avatar.className = "user-avatar";
            avatar.textContent = (user.name || "U").charAt(0).toUpperCase();

            const name = document.createElement("span");
            name.textContent = user.name || "Unnamed";

            nameCell.append(avatar, name);
            row.appendChild(nameCell);

            row.appendChild(createCell(user.email));
            row.appendChild(createCell(user.role));

            const statusCell = document.createElement("td");
            const statusBadge = document.createElement("span");
            statusBadge.className = user.is_active
                ? "badge text-bg-success"
                : "badge text-bg-secondary";
            statusBadge.textContent = user.is_active ? "Active" : "Inactive";
            statusCell.appendChild(statusBadge);
            row.appendChild(statusCell);

            const created = user.created_at
                ? new Date(user.created_at).toLocaleDateString()
                : "—";
            row.appendChild(createCell(created));

            const actionsCell = document.createElement("td");
            const actions = document.createElement("div");
            actions.className = "user-actions";

            const editButton = document.createElement("button");
            editButton.className = "btn btn-sm btn-outline-primary";
            editButton.innerHTML = '<i class="bi bi-pencil"></i>';
            editButton.title = "Edit user";
            editButton.addEventListener("click", () => openEditModal(user));
            actions.appendChild(editButton);

            if (Number(user.id) !== currentUserId) {
                const statusButton = document.createElement("button");
                statusButton.className = "btn btn-sm btn-outline-warning";
                statusButton.innerHTML = user.is_active
                    ? '<i class="bi bi-person-slash"></i>'
                    : '<i class="bi bi-person-check"></i>';
                statusButton.title = user.is_active ? "Deactivate user" : "Activate user";
                statusButton.addEventListener("click", () => toggleStatus(user));
                actions.appendChild(statusButton);

                const deleteButton = document.createElement("button");
                deleteButton.className = "btn btn-sm btn-outline-danger";
                deleteButton.innerHTML = '<i class="bi bi-trash"></i>';
                deleteButton.title = "Delete user";
                deleteButton.addEventListener("click", () => deleteUser(user));
                actions.appendChild(deleteButton);
            }

            actionsCell.appendChild(actions);
            row.appendChild(actionsCell);
            tableBody.appendChild(row);
        });

        document.getElementById("usersCount").textContent =
            `Showing ${filteredUsers.length} of ${users.length} users`;
    }

    async function loadUsers() {
        tableBody.innerHTML =
            '<tr><td colspan="7" class="text-center py-4">Loading users...</td></tr>';

        try {
            const data = await apiRequest("/api/users/");
            users = Array.isArray(data.users) ? data.users : [];
            updateSummary();
            renderUsers();
        } catch (error) {
            tableBody.replaceChildren();
            const row = document.createElement("tr");
            const cell = createCell(error.message);
            cell.colSpan = 7;
            cell.className = "text-center text-danger py-4";
            row.appendChild(cell);
            tableBody.appendChild(row);
            showMessage(error.message, "danger");
        }
    }

    function openAddModal() {
        userForm.reset();
        document.getElementById("userId").value = "";
        document.getElementById("userModalTitle").textContent = "Add User";
        document.getElementById("passwordInput").required = true;
        document.getElementById("passwordHelp").textContent =
            "Password is required. Minimum 8 characters.";
        userModal.show();
    }

    function openEditModal(user) {
        userForm.reset();
        document.getElementById("userId").value = user.id;
        document.getElementById("nameInput").value = user.name || "";
        document.getElementById("emailInput").value = user.email || "";
        document.getElementById("roleInput").value = user.role || "STAFF";
        document.getElementById("passwordInput").value = "";
        document.getElementById("passwordInput").required = false;
        document.getElementById("passwordHelp").textContent =
            "Leave blank to keep the current password.";
        document.getElementById("userModalTitle").textContent = "Edit User";
        userModal.show();
    }

    userForm.addEventListener("submit", async event => {
        event.preventDefault();

        const id = document.getElementById("userId").value;
        const password = document.getElementById("passwordInput").value;

        const payload = {
            name: document.getElementById("nameInput").value.trim(),
            email: document.getElementById("emailInput").value.trim(),
            role: document.getElementById("roleInput").value
        };

        if (password) {
            payload.password = password;
        }

        if (!id && password.length < 8) {
            showMessage("Password must contain at least 8 characters.", "danger");
            return;
        }

        if (password && password.length < 8) {
            showMessage("Password must contain at least 8 characters.", "danger");
            return;
        }

        elements.saveButton.disabled = true;
        elements.saveButton.textContent = "Saving...";

        try {
            if (id) {
                await apiRequest(`/api/users/${id}`, {
                    method: "PUT",
                    body: JSON.stringify(payload)
                });
                showMessage("User updated successfully.");
            } else {
                await apiRequest("/api/users/", {
                    method: "POST",
                    body: JSON.stringify(payload)
                });
                showMessage("User created successfully.");
            }

            userModal.hide();
            await loadUsers();
        } catch (error) {
            showMessage(error.message, "danger");
        } finally {
            elements.saveButton.disabled = false;
            elements.saveButton.textContent = "Save User";
        }
    });

    async function toggleStatus(user) {
        const action = user.is_active ? "deactivate" : "activate";

        if (!window.confirm(`Are you sure you want to ${action} ${user.name}?`)) {
            return;
        }

        try {
            await apiRequest(`/api/users/${user.id}/status`, {
                method: "PATCH",
                body: JSON.stringify({ is_active: !user.is_active })
            });
            showMessage(`User ${action}d successfully.`);
            await loadUsers();
        } catch (error) {
            showMessage(error.message, "danger");
        }
    }

    async function deleteUser(user) {
        if (!window.confirm(
            `Delete user "${user.name}"? This action cannot be undone.`
        )) {
            return;
        }

        try {
            await apiRequest(`/api/users/${user.id}`, {
                method: "DELETE"
            });
            showMessage("User deleted successfully.");
            await loadUsers();
        } catch (error) {
            showMessage(error.message, "danger");
        }
    }

    document.getElementById("addUserButton").addEventListener("click", openAddModal);
    document.getElementById("refreshUsers").addEventListener("click", loadUsers);

    elements.search.addEventListener("input", renderUsers);
    elements.role.addEventListener("change", renderUsers);
    elements.status.addEventListener("change", renderUsers);

    document.getElementById("logoutButton").addEventListener("click", async () => {
        try {
            await fetch("/api/auth/logout", {
                method: "POST",
                credentials: "same-origin"
            });
        } finally {
            window.location.href = "/";
        }
    });

    loadCurrentUser();
    loadUsers();
});
