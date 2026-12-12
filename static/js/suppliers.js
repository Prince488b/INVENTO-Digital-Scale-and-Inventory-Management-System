document.addEventListener("DOMContentLoaded", () => {
    const suppliersTable = document.getElementById("suppliersTable");
    const supplierSearch = document.getElementById("supplierSearch");
    const totalSuppliers = document.getElementById("totalSuppliers");
    const messageBox = document.getElementById("supplierMessage");

    let suppliers = [];

    function showMessage(message, type = "danger") {
        messageBox.replaceChildren();

        const alert = document.createElement("div");
        alert.className = `alert alert-${type}`;
        alert.textContent = message;

        messageBox.appendChild(alert);
    }

    function clearMessage() {
        messageBox.replaceChildren();
    }

    async function readResponse(response) {
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Something went wrong.");
        }

        return result;
    }

    function createCell(value, className = "") {
        const cell = document.createElement("td");
        cell.textContent = value || "—";

        if (className) {
            cell.className = className;
        }

        return cell;
    }

    function displaySuppliers(list) {
        suppliersTable.replaceChildren();

        if (list.length === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 7;
            cell.className = "text-center text-muted py-4";
            cell.textContent = "No suppliers found.";

            row.appendChild(cell);
            suppliersTable.appendChild(row);
            return;
        }

        list.forEach(supplier => {
            const row = document.createElement("tr");

            row.appendChild(createCell(supplier.id));
            row.appendChild(createCell(supplier.name, "supplier-name"));
            row.appendChild(createCell(supplier.contact_person));
            row.appendChild(createCell(supplier.email));
            row.appendChild(createCell(supplier.phone));
            row.appendChild(createCell(supplier.address));

            const actionCell = document.createElement("td");
            const actions = document.createElement("div");
            actions.className = "supplier-actions";

            const editLink = document.createElement("a");
            editLink.href = `/suppliers/edit/${supplier.id}`;
            editLink.className = "btn btn-sm btn-outline-primary";
            editLink.title = "Edit supplier";
            editLink.innerHTML = '<i class="bi bi-pencil"></i>';

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "btn btn-sm btn-outline-danger";
            deleteButton.title = "Delete supplier";
            deleteButton.innerHTML = '<i class="bi bi-trash"></i>';

            deleteButton.addEventListener("click", () => {
                deleteSupplier(supplier.id, supplier.name);
            });

            actions.append(editLink, deleteButton);
            actionCell.appendChild(actions);
            row.appendChild(actionCell);

            suppliersTable.appendChild(row);
        });
    }

    function applySearch() {
        const searchValue = supplierSearch.value.trim().toLowerCase();

        const filteredSuppliers = suppliers.filter(supplier => {
            return [
                supplier.name,
                supplier.contact_person,
                supplier.email,
                supplier.phone,
                supplier.address
            ].some(value =>
                String(value || "").toLowerCase().includes(searchValue)
            );
        });

        displaySuppliers(filteredSuppliers);
    }

    async function loadSuppliers() {
        try {
            clearMessage();

            const response = await fetch("/api/suppliers/", {
                credentials: "same-origin"
            });

            if (response.status === 401) {
                window.location.href = "/";
                return;
            }

            suppliers = await readResponse(response);

            totalSuppliers.textContent = suppliers.length;
            applySearch();

        } catch (error) {
            showMessage(error.message);

            suppliersTable.replaceChildren();

            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 7;
            cell.className = "text-center text-danger py-4";
            cell.textContent = "Unable to load suppliers.";

            row.appendChild(cell);
            suppliersTable.appendChild(row);
        }
    }

    async function deleteSupplier(supplierId, supplierName) {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${supplierName}"?`
        );

        if (!confirmed) return;

        try {
            const response = await fetch(`/api/suppliers/${supplierId}`, {
                method: "DELETE",
                credentials: "same-origin"
            });

            await readResponse(response);

            showMessage("Supplier deleted successfully.", "success");
            await loadSuppliers();

        } catch (error) {
            showMessage(error.message);
        }
    }

    supplierSearch.addEventListener("input", applySearch);

    document.getElementById("logoutButton").addEventListener("click", async () => {
        try {
            const response = await fetch("/api/auth/logout", {
                method: "POST",
                credentials: "same-origin"
            });

            if (response.ok) {
                window.location.href = "/";
            } else {
                alert("Unable to log out. Please try again.");
            }
        } catch (error) {
            alert("Unable to log out. Please try again.");
        }
    });

    fetch("/api/auth/me", {
        credentials: "same-origin"
    })
        .then(response => response.ok ? response.json() : null)
        .then(data => {
            if (data && data.user) {
                document.getElementById("userName").textContent = data.user.name;
                document.getElementById("userRole").textContent = data.user.role;
            }
        })
        .catch(() => {});

    loadSuppliers();
});
