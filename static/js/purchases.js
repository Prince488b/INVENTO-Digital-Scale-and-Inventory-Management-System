let purchaseList = [];

function formatCurrency(amount) {
    return "₹" + Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function formatDate(dateValue) {
    if (!dateValue) {
        return "-";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return dateValue;
    }

    return date.toLocaleDateString("en-IN");
}

function updatePurchaseSummary() {
    const totalPurchases = purchaseList.length;

    const totalValue = purchaseList.reduce(
        (sum, purchase) => sum + Number(purchase.total_amount || 0),
        0
    );

    const totalQuantity = purchaseList.reduce(
        (sum, purchase) => sum + Number(purchase.quantity || 0),
        0
    );

    document.getElementById("totalPurchases").textContent = totalPurchases;

    document.getElementById("totalPurchaseValue").textContent =
        formatCurrency(totalValue);

    document.getElementById("totalPurchaseQuantity").textContent =
        totalQuantity.toLocaleString("en-IN");
}

function displayPurchases(purchases) {
    const table = document.getElementById("purchasesTable");

    if (!purchases.length) {
        table.innerHTML = `
            <tr>
                <td colspan="9" class="text-center py-4 text-secondary">
                    No purchase records found.
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = purchases.map(purchase => `
        <tr>
            <td>${purchase.id}</td>
            <td><strong>${escapePurchaseText(purchase.invoice_number)}</strong></td>
            <td>${escapePurchaseText(purchase.supplier)}</td>
            <td>${escapePurchaseText(purchase.product)}</td>
            <td>${Number(purchase.quantity || 0)}</td>
            <td>${formatCurrency(purchase.unit_cost)}</td>
            <td><strong>${formatCurrency(purchase.total_amount)}</strong></td>
            <td>${formatDate(purchase.purchase_date)}</td>
            <td>
                <span class="purchase-status">
                    ${escapePurchaseText(purchase.status)}
                </span>
            </td>
        </tr>
    `).join("");
}

function escapePurchaseText(value) {
    const element = document.createElement("span");
    element.textContent = value ?? "-";
    return element.innerHTML;
}

function applyPurchaseSearch() {
    const searchValue = document
        .getElementById("purchaseSearch")
        .value
        .trim()
        .toLowerCase();

    const filteredPurchases = purchaseList.filter(purchase => {
        return [
            purchase.invoice_number,
            purchase.supplier,
            purchase.product,
            purchase.status
        ].some(value =>
            String(value || "").toLowerCase().includes(searchValue)
        );
    });

    displayPurchases(filteredPurchases);
}

async function loadPurchases() {
    const message = document.getElementById("purchaseMessage");

    try {
        const response = await fetch("/api/purchases/", {
            method: "GET",
            credentials: "same-origin"
        });

        if (!response.ok) {
            throw new Error("Unable to load purchase records.");
        }

        purchaseList = await response.json();

        updatePurchaseSummary();
        displayPurchases(purchaseList);

    } catch (error) {
        message.innerHTML = `
            <div class="alert alert-danger">
                ${escapePurchaseText(error.message)}
            </div>
        `;

        document.getElementById("purchasesTable").innerHTML = `
            <tr>
                <td colspan="9" class="text-center text-danger py-4">
                    Failed to load purchase records.
                </td>
            </tr>
        `;
    }
}

document
    .getElementById("purchaseSearch")
    .addEventListener("input", applyPurchaseSearch);

document.addEventListener("DOMContentLoaded", loadPurchases);
