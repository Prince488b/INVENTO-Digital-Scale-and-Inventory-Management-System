document.addEventListener("DOMContentLoaded", function () {

    const inventoryTable = document.getElementById("inventoryTable");
    const movementTable = document.getElementById("movementTable");
    const stockMessage = document.getElementById("stockMessage");

    let allProducts = [];
    let allMovements = [];

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, function (character) {
            return {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            }[character];
        });
    }

    function formatNumber(value) {
        return Number(value || 0).toLocaleString("en-IN");
    }

    function formatCurrency(value) {
        return "₹" + Number(value || 0).toLocaleString("en-IN", {
            maximumFractionDigits: 2
        });
    }

    function formatDate(value) {
        if (!value) return "—";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return "—";

        return date.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function showMessage(message, isError = true) {
        stockMessage.textContent = message;
        stockMessage.style.color = isError ? "#d14e4e" : "#168454";
    }

    async function loadUser() {
        try {
            const response = await fetch("/api/auth/me", {
                credentials: "same-origin"
            });

            if (!response.ok) return;

            const data = await response.json();

            if (data.user) {
                document.getElementById("userName").textContent =
                    data.user.name || "Admin";

                document.getElementById("userRole").textContent =
                    data.user.role || "Administrator";
            }
        } catch (error) {
            console.error("Unable to load user:", error);
        }
    }

    async function loadSummary() {
        const response = await fetch("/api/stock/summary");

        if (!response.ok) {
            throw new Error("Could not load stock summary.");
        }

        const data = await response.json();

        document.getElementById("stockTotalProducts").textContent =
            formatNumber(data.total_products);

        document.getElementById("stockTotalUnits").textContent =
            formatNumber(data.total_units);

        document.getElementById("stockValue").textContent =
            formatCurrency(data.stock_value);

        document.getElementById("stockLowCount").textContent =
            formatNumber(data.low_stock);

        document.getElementById("stockOutCount").textContent =
            formatNumber(data.out_of_stock);
    }

    async function loadProducts() {
        const response = await fetch("/api/products/");

        if (!response.ok) {
            throw new Error("Could not load products.");
        }

        allProducts = await response.json();
        renderProducts();
    }

    function renderProducts() {
        const search = document.getElementById("inventorySearch")
            .value.trim().toLowerCase();

        const filtered = allProducts.filter(product => {
            return [
                product.name,
                product.sku,
                product.category
            ].some(value => String(value || "").toLowerCase().includes(search));
        });

        if (!filtered.length) {
            inventoryTable.innerHTML =
                '<tr><td colspan="6" class="stock-empty">No products found.</td></tr>';
        } else {
            inventoryTable.innerHTML = filtered.map(product => {
                let status = "Available";
                let statusClass = "available";

                if (Number(product.quantity) === 0) {
                    status = "Out of Stock";
                    statusClass = "out";
                } else if (Number(product.quantity) <= Number(product.reorder_level)) {
                    status = "Low Stock";
                    statusClass = "low";
                }

                return `
                    <tr>
                        <td><strong>${escapeHTML(product.name)}</strong></td>
                        <td>${escapeHTML(product.sku)}</td>
                        <td>${escapeHTML(product.category)}</td>
                        <td>${formatNumber(product.quantity)}</td>
                        <td>${formatNumber(product.reorder_level)}</td>
                        <td><span class="stock-status ${statusClass}">${status}</span></td>
                    </tr>
                `;
            }).join("");
        }

        document.getElementById("inventoryCount").textContent =
            `Showing ${filtered.length} of ${allProducts.length} products`;
    }

    async function loadMovements() {
        const response = await fetch("/api/stock/movements");

        if (!response.ok) {
            throw new Error("Could not load stock movements.");
        }

        allMovements = await response.json();
        renderMovements();
    }

    function renderMovements() {
        const type = document.getElementById("movementType").value;
        const search = document.getElementById("movementSearch")
            .value.trim().toLowerCase();

        const filtered = allMovements.filter(movement => {
            const matchesType = !type || movement.movement_type === type;

            const matchesSearch = [
                movement.product,
                movement.reference,
                movement.notes
            ].some(value => String(value || "").toLowerCase().includes(search));

            return matchesType && matchesSearch;
        });

        if (!filtered.length) {
            movementTable.innerHTML =
                '<tr><td colspan="7" class="stock-empty">No stock movements found.</td></tr>';
        } else {
            movementTable.innerHTML = filtered.map(movement => {
                const movementType = String(movement.movement_type || "").toUpperCase();
                const typeClass = movementType === "PURCHASE" ? "purchase" : "sale";

                return `
                    <tr>
                        <td><strong>${escapeHTML(movement.product)}</strong></td>
                        <td>
                            <span class="movement-type ${typeClass}">
                                ${escapeHTML(movementType)}
                            </span>
                        </td>
                        <td>${formatNumber(movement.quantity)}</td>
                        <td>${formatNumber(movement.previous_quantity)}</td>
                        <td>${formatNumber(movement.new_quantity)}</td>
                        <td>${escapeHTML(movement.reference || "—")}</td>
                        <td>${escapeHTML(formatDate(movement.created_at))}</td>
                    </tr>
                `;
            }).join("");
        }

        document.getElementById("movementCount").textContent =
            `Showing ${filtered.length} of ${allMovements.length} movements`;
    }

    async function refreshStock() {
        const button = document.getElementById("refreshStockButton");
        button.disabled = true;
        button.innerHTML = '<i class="bi bi-arrow-repeat"></i> Loading...';

        try {
            await Promise.all([
                loadSummary(),
                loadProducts(),
                loadMovements()
            ]);

            showMessage("Stock information updated successfully.", false);
        } catch (error) {
            console.error("Stock loading error:", error);
            showMessage(error.message);
        } finally {
            button.disabled = false;
            button.innerHTML = '<i class="bi bi-arrow-clockwise"></i> Refresh';
        }
    }

    document.getElementById("inventorySearch")
        .addEventListener("input", renderProducts);

    document.getElementById("movementSearch")
        .addEventListener("input", renderMovements);

    document.getElementById("movementType")
        .addEventListener("change", renderMovements);

    document.getElementById("refreshStockButton")
        .addEventListener("click", refreshStock);

    document.getElementById("logoutButton")
        .addEventListener("click", async function () {
            try {
                const response = await fetch("/api/auth/logout", {
                    method: "POST",
                    credentials: "same-origin"
                });

                if (response.ok) {
                    window.location.href = "/";
                } else {
                    alert("Logout failed. Please try again.");
                }
            } catch (error) {
                console.error("Logout error:", error);
                alert("Unable to log out. Please try again.");
            }
        });

    const dateElement = document.getElementById("currentDate");

    if (dateElement) {
        dateElement.textContent = new Date().toLocaleDateString("en-IN", {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }

    loadUser();
    refreshStock();
});
