document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("saleForm");
    const messageBox = document.getElementById("saleFormMessage");
    const productSelect = document.getElementById("productId");
    const quantityInput = document.getElementById("quantity");
    const unitPriceInput = document.getElementById("unitPrice");
    const availableStock = document.getElementById("availableStock");
    const totalAmount = document.getElementById("totalAmount");
    const saveButton = document.getElementById("saveSaleButton");

    let products = [];
    let selectedProduct = null;

    // Set today's date using the local date.
    const today = new Date();
    const localDate = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");

    document.getElementById("saleDate").value = localDate;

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
            let message = result.error || "Something went wrong.";

            if (result.available_stock !== undefined) {
                message += ` Available stock: ${result.available_stock}.`;
            }

            throw new Error(message);
        }

        return result;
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
            option.textContent =
                `${product.name} (${product.sku}) — Stock: ${product.quantity}`;
            productSelect.appendChild(option);
        });

        if (products.length === 0) {
            defaultOption.textContent = "No products available";
        }
    }

    function updateTotal() {
        const quantity = Number(quantityInput.value) || 0;
        const unitPrice = Number(unitPriceInput.value) || 0;
        const total = quantity * unitPrice;

        totalAmount.textContent = "₹" + total.toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function updateStockInformation() {
        if (!selectedProduct) {
            availableStock.textContent =
                "Select a product to view available stock.";
            return;
        }

        availableStock.textContent =
            `Available stock: ${selectedProduct.quantity} units`;

        if (selectedProduct.quantity <= 0) {
            availableStock.textContent = "This product is out of stock.";
        }
    }

    productSelect.addEventListener("change", () => {
        selectedProduct = products.find(
            product => product.id === Number(productSelect.value)
        ) || null;

        quantityInput.value = "";
        unitPriceInput.value = selectedProduct
            ? selectedProduct.selling_price
            : "";

        quantityInput.max = selectedProduct
            ? selectedProduct.quantity
            : "";

        updateStockInformation();
        updateTotal();
        clearMessage();
    });

    quantityInput.addEventListener("input", updateTotal);
    unitPriceInput.addEventListener("input", updateTotal);

    form.addEventListener("submit", async event => {
        event.preventDefault();
        clearMessage();

        const quantity = Number(quantityInput.value);
        const unitPrice = Number(unitPriceInput.value);

        if (!selectedProduct) {
            showMessage("Please select a product.");
            return;
        }

        if (!Number.isInteger(quantity) || quantity <= 0) {
            showMessage("Quantity must be a positive whole number.");
            return;
        }

        if (quantity > selectedProduct.quantity) {
            showMessage(
                `Insufficient stock. Only ${selectedProduct.quantity} units are available.`
            );
            return;
        }

        if (!Number.isFinite(unitPrice) || unitPrice < 0) {
            showMessage("Selling price must be zero or greater.");
            return;
        }

        const saleData = {
            invoice_number: document.getElementById("invoiceNumber").value.trim(),
            product_id: selectedProduct.id,
            quantity: quantity,
            unit_price: unitPrice,
            sale_date: document.getElementById("saleDate").value,
            customer_name: document.getElementById("customerName").value.trim(),
            customer_phone: document.getElementById("customerPhone").value.trim(),
            payment_method: document.getElementById("paymentMethod").value
        };

        if (!saleData.invoice_number || !saleData.sale_date) {
            showMessage("Please complete all required fields.");
            return;
        }

        saveButton.disabled = true;
        saveButton.textContent = "Saving Sale...";

        try {
            const response = await fetch("/api/sales/", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "same-origin",
                body: JSON.stringify(saleData)
            });

            const result = await readResponse(response);

            showMessage(
                `Sale saved successfully! Invoice: ${result.invoice_number}. Remaining stock: ${result.new_quantity} units.`,
                "success"
            );

            form.reset();
            selectedProduct = null;
            productSelect.value = "";
            quantityInput.removeAttribute("max");
            availableStock.textContent =
                "Select a product to view available stock.";
            totalAmount.textContent = "₹0.00";
            document.getElementById("saleDate").value = localDate;

            setTimeout(() => {
                window.location.href = "/sales";
            }, 1500);

        } catch (error) {
            showMessage(error.message);
        } finally {
            saveButton.disabled = false;
            saveButton.innerHTML =
                '<i class="bi bi-check-circle me-1"></i> Save Sale';
        }
    });

    loadProducts().catch(error => {
        showMessage("Unable to load products: " + error.message);
    });

});
