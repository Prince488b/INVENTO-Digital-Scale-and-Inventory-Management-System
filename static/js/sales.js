document.addEventListener("DOMContentLoaded", () => {

    const salesTable = document.getElementById("salesTable");
    const salesSearch = document.getElementById("salesSearch");
    const salesMessage = document.getElementById("salesMessage");

    let sales = [];

    function formatCurrency(value) {
        return "₹" + Number(value || 0).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function showMessage(message, type = "danger") {
        salesMessage.replaceChildren();

        const alert = document.createElement("div");
        alert.className = `alert alert-${type}`;
        alert.textContent = message;

        salesMessage.appendChild(alert);
    }

    function updateSummary() {
        const revenue = sales.reduce(
            (total, sale) => total + Number(sale.total_amount || 0), 0
        );

        const units = sales.reduce(
            (total, sale) => total + Number(sale.quantity || 0), 0
        );

        document.getElementById("totalSalesCount").textContent = sales.length;
        document.getElementById("totalSalesRevenue").textContent =
            formatCurrency(revenue);
        document.getElementById("totalUnitsSold").textContent =
            units.toLocaleString("en-IN");
    }

    function renderSales(records) {
        salesTable.replaceChildren();

        if (records.length === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 10;
            cell.className = "text-center py-4 text-secondary";
            cell.textContent = "No sales records found.";

            row.appendChild(cell);
            salesTable.appendChild(row);
            return;
        }

        records.forEach(sale => {
            const row = document.createElement("tr");

            const values = [
                sale.id,
                sale.invoice_number,
                sale.customer_name || "Walk-in Customer",
                sale.product,
                sale.quantity,
                formatCurrency(sale.unit_price),
                formatCurrency(sale.total_amount),
                sale.sale_date,
                sale.payment_method || "Not specified"
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            const statusCell = document.createElement("td");
            const status = document.createElement("span");

            status.className = "sales-status";
            status.textContent = sale.status;

            statusCell.appendChild(status);
            row.appendChild(statusCell);

            salesTable.appendChild(row);
        });
    }

    function filterSales() {
        const search = salesSearch.value.trim().toLowerCase();

        const filtered = sales.filter(sale =>
            String(sale.invoice_number).toLowerCase().includes(search) ||
            String(sale.product).toLowerCase().includes(search) ||
            String(sale.customer_name || "").toLowerCase().includes(search)
        );

        renderSales(filtered);
    }

    async function loadSales() {
        try {
            const response = await fetch("/api/sales/", {
                credentials: "same-origin"
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Unable to load sales.");
            }

            sales = result;

            updateSummary();
            renderSales(sales);

        } catch (error) {
            showMessage(error.message);

            salesTable.innerHTML = `
                <tr>
                    <td colspan="10" class="text-center py-4">
                        Unable to load sales records.
                    </td>
                </tr>
            `;
        }
    }

    salesSearch.addEventListener("input", filterSales);

    loadSales();
});
