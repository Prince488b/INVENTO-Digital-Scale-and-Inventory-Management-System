
document.addEventListener("DOMContentLoaded", function () {
    const refreshButton = document.getElementById("refreshButton");
    const logoutButton = document.getElementById("logoutButton");

    let salesChart = null;
    let inventoryChart = null;

    // Load the logged-in user's information
    async function loadUser() {
        try {
            const response = await fetch("/api/auth/me", {
                credentials: "same-origin"
            });

            if (response.status === 401) {
                window.location.href = "/";
                return;
            }

            if (!response.ok) {
                throw new Error("Could not load user information.");
            }

            const data = await response.json();

            document.getElementById("userName").textContent = data.user.name;
            document.getElementById("userRole").textContent = data.user.role;

        } catch (error) {
            console.error("User loading error:", error);
        }
    }

    // Load dashboard information from the backend
    async function loadDashboard() {
        const message = document.getElementById("dashboardMessage");

        try {
            if (message) {
                message.textContent = "";
                message.className = "";
            }

            const response = await fetch("/api/dashboard/", {
                credentials: "same-origin"
            });

            if (response.status === 401) {
                window.location.href = "/";
                return;
            }

            if (!response.ok) {
                throw new Error("Unable to load dashboard data.");
            }

            const data = await response.json();

            updateSummary(data.summary);
            updateSalesTable(data.recent_sales);
            updateLowStockTable(data.low_stock_products);
            updateCharts(data);

        } catch (error) {
            console.error("Dashboard error:", error);

            if (message) {
                message.textContent = error.message;
                message.className = "alert alert-danger";
            }
        }
    }

    // Update dashboard summary cards
    function updateSummary(summary) {
        document.getElementById("totalProducts").textContent =
            summary.total_products;

        document.getElementById("totalSales").textContent =
            summary.total_sales;

        document.getElementById("totalSuppliers").textContent =
            summary.total_suppliers;

        document.getElementById("totalRevenue").textContent =
            formatCurrency(summary.total_revenue);

        document.getElementById("totalCategories").textContent =
            summary.total_categories;

        document.getElementById("totalPurchases").textContent =
            summary.total_purchases;

        document.getElementById("totalPurchaseAmount").textContent =
            formatCurrency(summary.total_purchase_amount);

        document.getElementById("lowStockCount").textContent =
            summary.low_stock_count;
    }

    // Format numbers as Indian Rupees
    function formatCurrency(amount) {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        }).format(amount);
    }

    // Display recent sales
    function updateSalesTable(sales) {
        const table = document.getElementById("recentSalesTable");
        table.replaceChildren();

        if (!sales || sales.length === 0) {
            addEmptyRow(table, 5, "No sales recorded yet.");
            return;
        }

        sales.forEach(function (sale) {
            const row = document.createElement("tr");

            const values = [
                sale.invoice_number,
                sale.product,
                sale.quantity,
                formatCurrency(sale.total_amount),
                new Date(sale.sale_date).toLocaleDateString("en-IN")
            ];

            values.forEach(function (value) {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            table.appendChild(row);
        });
    }

    // Display products that need restocking
    function updateLowStockTable(products) {
        const table = document.getElementById("lowStockTable");
        table.replaceChildren();

        if (!products || products.length === 0) {
            addEmptyRow(table, 4, "No low-stock products.");
            return;
        }

        products.forEach(function (product) {
            const row = document.createElement("tr");

            const values = [
                product.name,
                product.sku,
                product.quantity,
                product.reorder_level
            ];

            values.forEach(function (value) {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            table.appendChild(row);
        });
    }

    // Show a message when a table has no records
    function addEmptyRow(table, columnCount, message) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = columnCount;
        cell.textContent = message;
        cell.className = "text-center text-muted";

        row.appendChild(cell);
        table.appendChild(row);
    }

    // Create or refresh dashboard charts
    function updateCharts(data) {
        if (typeof Chart === "undefined") {
            console.error("Chart.js is not loaded.");
            return;
        }

        const salesCanvas = document.getElementById("salesChart");
        const inventoryCanvas = document.getElementById("inventoryChart");

        if (salesChart) {
            salesChart.destroy();
        }

        if (inventoryChart) {
            inventoryChart.destroy();
        }

        const sales = data.sales_chart || [];

        salesChart = new Chart(salesCanvas, {
            type: "bar",
            data: {
                labels: sales.map(sale => sale.invoice_number),
                datasets: [{
                    label: "Sales Amount (₹)",
                    data: sales.map(sale => sale.total_amount),
                    backgroundColor: "#2878d0",
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        });

        const totalProducts = data.summary.total_products;
        const lowStock = data.summary.low_stock_count;
        const healthyStock = Math.max(totalProducts - lowStock, 0);

        inventoryChart = new Chart(inventoryCanvas, {
            type: "doughnut",
            data: {
                labels: ["Healthy Stock Products", "Low Stock Products"],
                datasets: [{
                    data: [healthyStock, lowStock],
                    backgroundColor: ["#20b486", "#f0a43c"],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }


    // =========================================
    const dateElement = document.getElementById("currentDate");

    // 2026 TRANSACTION CALENDAR
    // =========================================

    const calendarOverlay = document.getElementById("calendarOverlay");
    const calendarDays = document.getElementById("calendarDays");
    const calendarMonth = document.getElementById("calendarMonth");
    const calendarClose = document.getElementById("calendarClose");
    const previousMonth = document.getElementById("previousMonth");
    const nextMonth = document.getElementById("nextMonth");

    let calendarYear = 2026;
    let calendarMonthIndex = new Date().getFullYear() === 2026
        ? new Date().getMonth() : 0;
    let selectedCalendarDate = null;
    let monthSales = [];
    let monthPurchases = [];

    const calendarCurrency = amount => new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(amount || 0));

    function calendarDateKey(year, month, day) {
        return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }

    async function loadCalendarMonth() {
        const start = calendarDateKey(calendarYear, calendarMonthIndex, 1);
        const lastDay = new Date(calendarYear, calendarMonthIndex + 1, 0).getDate();
        const end = calendarDateKey(calendarYear, calendarMonthIndex, lastDay);

        calendarDays.innerHTML = '<p>Loading calendar data...</p>';

        try {
            const params = `start_date=${start}&end_date=${end}`;

            const [salesResponse, purchasesResponse] = await Promise.all([
                fetch(`/api/reports/sales?${params}`, { credentials: "same-origin" }),
                fetch(`/api/reports/purchases?${params}`, { credentials: "same-origin" })
            ]);

            if (!salesResponse.ok || !purchasesResponse.ok) {
                throw new Error("Unable to load calendar transactions.");
            }

            const salesData = await salesResponse.json();
            const purchasesData = await purchasesResponse.json();

            monthSales = salesData.sales || [];
            monthPurchases = purchasesData.purchases || [];

            renderCalendar();
        } catch (error) {
            console.error("Calendar loading error:", error);
            calendarDays.textContent = "Unable to load calendar data. Please try again.";
        }
    }

    function renderCalendar() {
        const monthName = new Date(calendarYear, calendarMonthIndex, 1)
            .toLocaleDateString("en-IN", { month: "long", year: "numeric" });

        calendarMonth.textContent = monthName;
        calendarDays.replaceChildren();

        const firstWeekday = new Date(calendarYear, calendarMonthIndex, 1).getDay();
        const daysInMonth = new Date(calendarYear, calendarMonthIndex + 1, 0).getDate();

        for (let i = 0; i < firstWeekday; i++) {
            const empty = document.createElement("div");
            empty.className = "calendar-empty";
            calendarDays.appendChild(empty);
        }

        const today = new Date();
        const todayKey = calendarDateKey(today.getFullYear(), today.getMonth(), today.getDate());

        for (let day = 1; day <= daysInMonth; day++) {
            const key = calendarDateKey(calendarYear, calendarMonthIndex, day);
            const hasSales = monthSales.some(item => item.sale_date === key);
            const hasPurchases = monthPurchases.some(item => item.purchase_date === key);

            const button = document.createElement("button");
            button.type = "button";
            button.className = "calendar-day";
            button.textContent = day;
            button.setAttribute("aria-label", `${key}${hasSales ? ", sales" : ""}${hasPurchases ? ", purchases" : ""}`);

            if (key === todayKey) button.classList.add("today");
            if (key === selectedCalendarDate) button.classList.add("selected");

            if (hasSales || hasPurchases) {
                const markers = document.createElement("span");
                markers.className = "day-markers";

                if (hasSales) {
                    const dot = document.createElement("i");
                    dot.className = "sales-dot";
                    markers.appendChild(dot);
                }

                if (hasPurchases) {
                    const dot = document.createElement("i");
                    dot.className = "purchases-dot";
                    markers.appendChild(dot);
                }

                button.appendChild(markers);
            }

            button.addEventListener("click", () => {
                selectedCalendarDate = key;
                renderCalendar();
                showCalendarDay(key);
            });

            calendarDays.appendChild(button);
        }

        previousMonth.disabled = calendarMonthIndex === 0;
        nextMonth.disabled = calendarMonthIndex === 11;
        previousMonth.style.opacity = previousMonth.disabled ? "0.35" : "1";
        nextMonth.style.opacity = nextMonth.disabled ? "0.35" : "1";
    }

    function addCalendarRecord(container, title, details, type) {
        const card = document.createElement("div");
        card.className = `calendar-record ${type}`;

        const heading = document.createElement("h5");
        heading.textContent = title;
        card.appendChild(heading);

        details.forEach(detail => {
            const paragraph = document.createElement("p");
            paragraph.textContent = detail;
            card.appendChild(paragraph);
        });

        container.appendChild(card);
    }

    function showCalendarDay(key) {
        const title = document.getElementById("selectedDateTitle");
        const salesTotal = document.getElementById("daySalesTotal");
        const purchaseTotal = document.getElementById("dayPurchaseTotal");
        const details = document.getElementById("calendarTransactionDetails");

        const sales = monthSales.filter(item => item.sale_date === key);
        const purchases = monthPurchases.filter(item => item.purchase_date === key);

        const displayDate = new Date(`${key}T00:00:00`).toLocaleDateString("en-IN", {
            weekday: "long", day: "numeric", month: "long", year: "numeric"
        });

        title.textContent = displayDate;
        salesTotal.textContent = calendarCurrency(
            sales.reduce((sum, item) => sum + Number(item.total_amount || 0), 0)
        );
        purchaseTotal.textContent = calendarCurrency(
            purchases.reduce((sum, item) => sum + Number(item.total_amount || 0), 0)
        );

        details.replaceChildren();

        if (!sales.length && !purchases.length) {
            const empty = document.createElement("p");
            empty.textContent = "No sales or purchases recorded for this date.";
            details.appendChild(empty);
            return;
        }

        sales.forEach(item => {
            addCalendarRecord(
                details,
                `Sale · ${item.invoice_number}`,
                [
                    `Product: ${item.product}`,
                    `Quantity: ${item.quantity}`,
                    `Amount: ${calendarCurrency(item.total_amount)}`
                ],
                "sales-record"
            );
        });

        purchases.forEach(item => {
            addCalendarRecord(
                details,
                `Purchase · ${item.invoice_number}`,
                [
                    `Product: ${item.product}`,
                    `Supplier: ${item.supplier}`,
                    `Quantity: ${item.quantity}`,
                    `Amount: ${calendarCurrency(item.total_amount)}`
                ],
                "purchase-record"
            );
        });
    }

    function openCalendar() {
        calendarOverlay.classList.add("open");
        calendarOverlay.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
        selectedCalendarDate = null;

        document.getElementById("selectedDateTitle").textContent = "Select a date";
        document.getElementById("daySalesTotal").textContent = calendarCurrency(0);
        document.getElementById("dayPurchaseTotal").textContent = calendarCurrency(0);
        document.getElementById("calendarTransactionDetails").textContent =
            "Select a date to view transactions.";

        loadCalendarMonth();
    }

    function closeCalendar() {
        calendarOverlay.classList.remove("open");
        calendarOverlay.setAttribute("aria-hidden", "true");
        document.body.style.overflow = "";
    }

    if (dateElement) {
        dateElement.addEventListener("click", openCalendar);
        dateElement.setAttribute("aria-haspopup", "dialog");
    }

    calendarClose.addEventListener("click", closeCalendar);

    calendarOverlay.addEventListener("click", event => {
        if (event.target === calendarOverlay) closeCalendar();
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && calendarOverlay.classList.contains("open")) {
            closeCalendar();
        }
    });

    previousMonth.addEventListener("click", () => {
        if (calendarMonthIndex > 0) {
            calendarMonthIndex--;
            selectedCalendarDate = null;
            loadCalendarMonth();
            document.getElementById("selectedDateTitle").textContent = "Select a date";
            document.getElementById("calendarTransactionDetails").textContent =
                "Select a date to view transactions.";
        }
    });

    nextMonth.addEventListener("click", () => {
        if (calendarMonthIndex < 11) {
            calendarMonthIndex++;
            selectedCalendarDate = null;
            loadCalendarMonth();
            document.getElementById("selectedDateTitle").textContent = "Select a date";
            document.getElementById("calendarTransactionDetails").textContent =
                "Select a date to view transactions.";
        }
    });


    // Show the current date

    if (dateElement) {
        dateElement.textContent = new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }

    // Refresh dashboard data
    if (refreshButton) {
        refreshButton.addEventListener("click", loadDashboard);
    }

    // Log out the current user
    if (logoutButton) {
        logoutButton.addEventListener("click", async function () {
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
                alert("Unable to connect to the server.");
            }
        });
    }

    // Load everything when the page opens
    loadUser();
    loadDashboard();
});
