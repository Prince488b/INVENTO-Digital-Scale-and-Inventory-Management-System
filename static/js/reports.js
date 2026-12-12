document.addEventListener("DOMContentLoaded", () => {

    const messageBox = document.getElementById("reportMessage");
    const tableHead = document.getElementById("reportTableHead");
    const tableBody = document.getElementById("reportTableBody");
    const tableTitle = document.getElementById("reportTableTitle");
    const reportNote = document.getElementById("reportNote");

    const startDate = document.getElementById("startDate");
    const endDate = document.getElementById("endDate");

    let currentReport = "sales";
    let currentRows = [];
    let currentColumns = [];

    const reportData = {};

    function currency(value) {
        return "₹" + Number(value || 0).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function number(value) {
        return Number(value || 0).toLocaleString("en-IN");
    }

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

    async function fetchReport(endpoint, useDates = false) {
        let url = endpoint;

        if (useDates) {
            const params = new URLSearchParams();

            if (startDate.value) {
                params.set("start_date", startDate.value);
            }

            if (endDate.value) {
                params.set("end_date", endDate.value);
            }

            if (params.toString()) {
                url += "?" + params.toString();
            }
        }

        const response = await fetch(url, {
            credentials: "same-origin"
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Unable to load report.");
        }

        return result;
    }

    function updateSummary(sales, purchases, inventory, profit) {
        document.getElementById("totalSales").textContent =
            number(sales.total_sales);

        document.getElementById("totalRevenue").textContent =
            currency(sales.total_revenue);

        document.getElementById("totalPurchases").textContent =
            number(purchases.total_purchases);

        document.getElementById("purchaseAmount").textContent =
            currency(purchases.total_purchase_amount);

        document.getElementById("totalProducts").textContent =
            number(inventory.total_products);

        document.getElementById("totalStock").textContent =
            number(inventory.total_stock_quantity);

        document.getElementById("estimatedProfit").textContent =
            currency(profit.estimated_profit);

        document.getElementById("inventoryValue").textContent =
            currency(inventory.total_purchase_value);
    }

    const columns = {
        sales: [
            ["invoice_number", "Invoice"],
            ["product", "Product"],
            ["quantity", "Quantity"],
            ["unit_price", "Unit Price"],
            ["total_amount", "Total Amount"],
            ["sale_date", "Sale Date"]
        ],

        purchases: [
            ["invoice_number", "Invoice"],
            ["product", "Product"],
            ["supplier", "Supplier"],
            ["quantity", "Quantity"],
            ["unit_cost", "Unit Cost"],
            ["total_amount", "Total Amount"],
            ["purchase_date", "Purchase Date"]
        ],

        inventory: [
            ["name", "Product"],
            ["sku", "SKU"],
            ["category", "Category"],
            ["quantity", "Stock"],
            ["purchase_price", "Purchase Price"],
            ["selling_price", "Selling Price"],
            ["stock_value", "Stock Value"],
            ["reorder_level", "Reorder Level"],
            ["low_stock", "Stock Status"]
        ],

        profit: [
            ["invoice_number", "Invoice"],
            ["product", "Product"],
            ["quantity", "Quantity"],
            ["total_amount", "Revenue"],
            ["estimated_cost", "Estimated Cost"],
            ["estimated_profit", "Estimated Profit"],
            ["sale_date", "Sale Date"]
        ]
    };

    function displayValue(key, value) {
        if (key === "total_amount" ||
            key === "unit_price" ||
            key === "unit_cost" ||
            key === "purchase_price" ||
            key === "selling_price" ||
            key === "stock_value" ||
            key === "total_revenue" ||
            key === "estimated_cost" ||
            key === "estimated_profit") {
            return currency(value);
        }

        if (key === "low_stock") {
            return value ? "Low Stock" : "Available";
        }

        return value ?? "-";
    }

    function renderTable(reportType, rows) {
        currentColumns = columns[reportType];
        currentRows = rows;

        tableHead.replaceChildren();
        tableBody.replaceChildren();

        const headerRow = document.createElement("tr");

        currentColumns.forEach(([key, label]) => {
            const th = document.createElement("th");
            th.textContent = label;
            headerRow.appendChild(th);
        });

        tableHead.appendChild(headerRow);

        if (!rows.length) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = currentColumns.length;
            cell.className = "text-center text-secondary py-4";
            cell.textContent = "No records found.";

            row.appendChild(cell);
            tableBody.appendChild(row);
            return;
        }

        rows.forEach(record => {
            const row = document.createElement("tr");

            currentColumns.forEach(([key]) => {
                const cell = document.createElement("td");
                cell.textContent = displayValue(key, record[key]);
                row.appendChild(cell);
            });

            tableBody.appendChild(row);
        });
    }

    function renderProfit(profit) {
        const rows = profit.sales || [];

        renderTable("profit", rows);

        reportNote.textContent =
            `Showing ${number(rows.length)} sales. ` +
            `Total estimated profit: ${currency(profit.estimated_profit)}. ` +
            "Calculation uses each product's current purchase price.";
    }

    async function loadAllReports() {
        clearMessage();
        tableBody.innerHTML = `
            <tr>
                <td colspan="9" class="text-center py-4">
                    Loading reports...
                </td>
            </tr>
        `;

        if (startDate.value && endDate.value &&
            startDate.value > endDate.value) {
            showMessage("Start date cannot be later than end date.");
            tableBody.replaceChildren();
            return;
        }

        try {
            const [sales, purchases, inventory, profit] =
                await Promise.all([
                    fetchReport("/api/reports/sales", true),
                    fetchReport("/api/reports/purchases", true),
                    fetchReport("/api/reports/inventory"),
                    fetchReport("/api/reports/profit")
                ]);

            reportData.sales = sales;
            reportData.purchases = purchases;
            reportData.inventory = inventory;
            reportData.profit = profit;

            updateSummary(sales, purchases, inventory, profit);
            showCurrentReport();

        } catch (error) {
            showMessage(error.message);
            tableBody.replaceChildren();

            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 9;
            cell.className = "text-center text-danger py-4";
            cell.textContent = "Unable to load reports.";

            row.appendChild(cell);
            tableBody.appendChild(row);
        }
    }

    function showCurrentReport() {
        const data = reportData[currentReport];

        if (!data) {
            return;
        }

        const titles = {
            sales: "Sales Report",
            purchases: "Purchase Report",
            inventory: "Inventory Report",
            profit: "Estimated Profit Report"
        };

        tableTitle.textContent = titles[currentReport];
        reportNote.textContent = "";

        if (currentReport === "sales") {
            renderTable("sales", data.sales);
            reportNote.textContent =
                `Total quantity sold: ${number(data.total_quantity_sold)} units`;
        }

        if (currentReport === "purchases") {
            renderTable("purchases", data.purchases);
            reportNote.textContent =
                `Total quantity purchased: ${number(data.total_quantity_purchased)} units`;
        }

        if (currentReport === "inventory") {
            renderTable("inventory", data.products);
            reportNote.textContent =
                `Total selling value: ${currency(data.total_selling_value)}`;
        }

        if (currentReport === "profit") {
            renderProfit(data);
        }

        document.querySelectorAll(".report-tab").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.report === currentReport
            );
        });
    }

    document.querySelectorAll(".report-tab").forEach(button => {
        button.addEventListener("click", () => {
            currentReport = button.dataset.report;
            showCurrentReport();
        });
    });

    document.getElementById("applyFilter").addEventListener(
        "click", loadAllReports
    );

    document.getElementById("refreshReports").addEventListener(
        "click", loadAllReports
    );

    document.getElementById("clearFilter").addEventListener("click", () => {
        startDate.value = "";
        endDate.value = "";
        loadAllReports();
    });

    document.getElementById("downloadReport").addEventListener("click", () => {
        if (!currentColumns.length || !currentRows.length) {
            showMessage("There are no records to download.", "warning");
            return;
        }

        const csvCell = value => {
            let text = String(value ?? "");

            if (/^[=+\-@\t\r]/.test(text)) {
                text = "'" + text;
            }

            return '"' + text.replace(/"/g, '""') + '"';
        };

        const lines = [
            currentColumns.map(([, label]) => csvCell(label)).join(","),
            ...currentRows.map(row =>
                currentColumns.map(([key]) =>
                    csvCell(displayValue(key, row[key]))
                ).join(",")
            )
        ];

        const blob = new Blob(
            ["\uFEFF" + lines.join("\r\n")],
            { type: "text/csv;charset=utf-8;" }
        );

        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);

        link.href = url;
        link.download = `${currentReport}-report.csv`;
        link.click();

        URL.revokeObjectURL(url);
    });

    loadAllReports();
});
