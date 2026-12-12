document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("purchaseForm");
    const messageBox = document.getElementById("purchaseFormMessage");
    const supplierSelect = document.getElementById("supplierId");
    const productSelect = document.getElementById("productId");
    const quantityInput = document.getElementById("quantity");
    const unitCostInput = document.getElementById("unitCost");
    const totalAmount = document.getElementById("totalAmount");
    const saveButton = document.getElementById("savePurchaseButton");

    let products = [];

    document.getElementById("purchaseDate").value =
        new Date().toLocaleDateString("en-CA");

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

    async function loadSuppliers() {
        const response = await fetch("/api/suppliers/", {
            credentials: "same-origin"
        });

        const suppliers = await readResponse(response);

        supplierSelect.replaceChildren();

        const defaultOption = document.createElement("option");
        defaultOption.value = "";
        defaultOption.textContent = "Choose a supplier";
        supplierSelect.appendChild(defaultOption);

        suppliers.forEach(supplier => {
            const option = document.createElement("option");
            option.value = supplier.id;
            option.textContent = supplier.name;
            supplierSelect.appendChild(option);
        });

        if (suppliers.length === 0) {
            supplierSelect.options[0].textContent = "No suppliers available";
        }
    }

    async function loadProducts() {
        const response = await fetch("/api/products/", {
            credentials: "same-origin"
        });

        products = await readResponse(response);

        productSelect.replaceChildren();

        const defaultOption = document.createElement("option");
        defaultOption.value = "";
        defaultOption.textContent = "Choose a product";
        productSelect.appendChild(defaultOption);

        products.forEach(product => {
            const option = document.createElement("option");
            option.value = product.id;
            option.textContent = `${product.name} (${product.sku})`;
            productSelect.appendChild(option);
        });

        if (products.length === 0) {
            productSelect.options[0].textContent = "No products available";
        }
    }

    function updateTotal() {
        const quantity = Number(quantityInput.value) || 0;
        const unitCost = Number(unitCostInput.value) || 0;

        const total = quantity * unitCost;

        totalAmount.textContent = "₹" + total.toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    productSelect.addEventListener("change", () => {
        const selectedProduct = products.find(
            product => product.id === Number(productSelect.value)
        );

        if (selectedProduct) {
            unitCostInput.value = selectedProduct.purchase_price;
        } else {
            unitCostInput.value = "";
        }

        updateTotal();
    });

    quantityInput.addEventListener("input", updateTotal);
    unitCostInput.addEventListener("input", updateTotal);

    form.addEventListener("submit", async event => {
        event.preventDefault();
        clearMessage();

        const quantity = Number(quantityInput.value);
        const unitCost = Number(unitCostInput.value);

        if (!Number.isInteger(quantity) || quantity <= 0) {
            showMessage("Quantity must be a positive whole number.");
            return;
        }

        if (!Number.isFinite(unitCost) || unitCost < 0) {
            showMessage("Unit cost must be zero or greater.");
            return;
        }

        const purchaseData = {
            invoice_number: document.getElementById("invoiceNumber").value.trim(),
            supplier_id: Number(supplierSelect.value),
            product_id: Number(productSelect.value),
            quantity: quantity,
            unit_cost: unitCost,
            purchase_date: document.getElementById("purchaseDate").value,
            notes: document.getElementById("notes").value.trim()
        };

        if (
            !purchaseData.invoice_number ||
            !purchaseData.supplier_id ||
            !purchaseData.product_id ||
            !purchaseData.purchase_date
        ) {
            showMessage("Please complete all required fields.");
            return;
        }

        saveButton.disabled = true;
        saveButton.textContent = "Saving Purchase...";

        try {
            const response = await fetch("/api/purchases/", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "same-origin",
                body: JSON.stringify(purchaseData)
            });

            const result = await readResponse(response);

            showMessage(
                `Purchase saved successfully! Invoice: ${result.invoice_number}. New stock: ${result.new_quantity}.`,
                "success"
            );

            form.reset();
            document.getElementById("purchaseDate").value =
                new Date().toLocaleDateString("en-CA");

            totalAmount.textContent = "₹0.00";

            setTimeout(() => {
                window.location.href = "/purchases";
            }, 1500);

        } catch (error) {
            showMessage(error.message);
        } finally {
            saveButton.disabled = false;
            saveButton.innerHTML =
                '<i class="bi bi-check-circle me-1"></i> Save Purchase';
        }
    });

    Promise.all([loadSuppliers(), loadProducts()])
        .catch(error => {
            showMessage("Unable to load suppliers or products: " + error.message);
        });

});
