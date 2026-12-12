document.addEventListener("DOMContentLoaded", () => {

    const productsTable = document.getElementById("productsTable");
    const productSearch = document.getElementById("productSearch");
    const categoryFilter = document.getElementById("categoryFilter");
    const stockFilter = document.getElementById("stockFilter");
    const productMessage = document.getElementById("productMessage");
    const totalProductCount = document.getElementById("totalProductCount");
    const lowStockCount = document.getElementById("lowStockCount");
    const totalProductUnits = document.getElementById("totalProductUnits");

    let products = [];

    const imageStyles = document.createElement("style");
    imageStyles.id = "product-image-styles";
    imageStyles.textContent = `
        .product-image-cell {
            width: 90px;
            text-align: center;
        }
        .product-thumbnail {
            width: 62px;
            height: 52px;
            object-fit: contain;
            border-radius: 9px;
            background: #f1f5f9;
            padding: 3px;
        }
    `;
    document.head.appendChild(imageStyles);


    // Format prices in Indian Rupees
    function formatPrice(price) {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR"
        }).format(price);
    }

    // Display messages
    function showMessage(message, type = "danger") {
        productMessage.innerHTML = "";

        const alert = document.createElement("div");
        alert.className = `alert alert-${type}`;
        alert.textContent = message;

        productMessage.appendChild(alert);
    }

    // Load products from Flask API
    async function loadProducts() {

        try {
            const response = await fetch("/api/products/", {
                credentials: "same-origin"
            });

            if (!response.ok) {
                throw new Error("Unable to load products");
            }

            products = await response.json();

            updateProductSummary();
            populateCategoryFilter();
            applyProductFilters();

        } catch (error) {
            productsTable.innerHTML = `
                <tr>
                    <td colspan="10" class="text-center text-danger">
                        Failed to load products. Please try again.
                    </td>
                </tr>
            `;

            showMessage(error.message);
        }
    }

    // Update product summary cards
    function updateProductSummary() {
        totalProductCount.textContent = products.length;

        lowStockCount.textContent = products.filter(
            product => Number(product.quantity) <= Number(product.reorder_level)
        ).length;

        totalProductUnits.textContent = products.reduce(
            (total, product) => total + Number(product.quantity || 0),
            0
        ).toLocaleString("en-IN");
    }

    // Populate category filter from available products
    function populateCategoryFilter() {
        const selectedCategory = categoryFilter.value;

        categoryFilter.replaceChildren(
            new Option("All Categories", "")
        );

        const categoryNames = [...new Set(
            products.map(product => product.category).filter(Boolean)
        )].sort((a, b) => a.localeCompare(b));

        categoryNames.forEach(category => {
            categoryFilter.add(
                new Option(category, category)
            );
        });

        if (categoryNames.includes(selectedCategory)) {
            categoryFilter.value = selectedCategory;
        }
    }

    // Apply search, category and stock filters together
    function applyProductFilters() {
        const searchValue = productSearch.value.toLowerCase().trim();
        const selectedCategory = categoryFilter.value;
        const selectedStock = stockFilter.value;

        const filteredProducts = products.filter(product => {
            const name = String(product.name || "").toLowerCase();
            const sku = String(product.sku || "").toLowerCase();

            const matchesSearch =
                name.includes(searchValue) ||
                sku.includes(searchValue);

            const matchesCategory =
                !selectedCategory ||
                product.category === selectedCategory;

            const isLowStock =
                Number(product.quantity) <= Number(product.reorder_level);

            const matchesStock =
                !selectedStock ||
                (selectedStock === "low" && isLowStock) ||
                (selectedStock === "in" && !isLowStock);

            return matchesSearch && matchesCategory && matchesStock;
        });

        displayProducts(filteredProducts);
    }

    // Display products in the table
    function displayProducts(productList) {

        productsTable.innerHTML = "";

        if (productList.length === 0) {
            productsTable.innerHTML = `
                <tr>
                    <td colspan="10" class="text-center py-4">
                        No products found.
                    </td>
                </tr>
            `;
            return;
        }

        productList.forEach(product => {

            const row = document.createElement("tr");

            const status = product.quantity <= product.reorder_level
                ? '<span class="badge bg-danger">Low Stock</span>'
                : '<span class="badge bg-success">In Stock</span>';

            row.innerHTML = `
                <td>${product.id}</td>
                <td>${escapeHTML(product.name)}</td>
                <td class="product-image-cell">
                    <img
                        src="${product.image_path ? '/static/' + product.image_path.replace(/^\/?static\//, '') : '/static/images/products/product-placeholder.svg'}"
                        alt="${escapeHTML(product.name)}"
                        class="product-thumbnail"
                        loading="lazy"
                        onerror="this.onerror=null; this.src='/static/images/products/product-placeholder.svg';">
                </td>
                <td>${escapeHTML(product.sku)}</td>
                <td>${escapeHTML(product.category)}</td>
                <td>${formatPrice(product.purchase_price)}</td>
                <td>${formatPrice(product.selling_price)}</td>
                <td>${product.quantity}</td>
                <td>${status}</td>
                <td>
                    <a href="/products/edit/${product.id}"
                       class="btn btn-sm btn-warning">
                       Edit
                    </a>

                    <button class="btn btn-sm btn-danger delete-product"
                            data-id="${product.id}">
                        Delete
                    </button>
                </td>
            `;

            productsTable.appendChild(row);
        });
    }

    // Safely display text received from the database
    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    // Search and filter products
    productSearch.addEventListener("input", applyProductFilters);
    categoryFilter.addEventListener("change", applyProductFilters);
    stockFilter.addEventListener("change", applyProductFilters);

    // Delete product
    productsTable.addEventListener("click", async event => {

        const button = event.target.closest(".delete-product");

        if (!button) return;

        const productId = button.dataset.id;

        const confirmed = confirm(
            "Are you sure you want to delete this product?"
        );

        if (!confirmed) return;

        try {
            const response = await fetch(`/api/products/${productId}`, {
                method: "DELETE",
                credentials: "same-origin"
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Unable to delete product");
            }

            showMessage(result.message, "success");

            await loadProducts();

        } catch (error) {
            showMessage(error.message);
        }
    });

    // Initial loading
    loadProducts();

});
