document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("productForm");
    if (!form) return;

    const productId = form.dataset.productId;
    const isEdit = Boolean(productId);
    const imageInput = document.getElementById("image");
    const imagePreview = document.getElementById("imagePreview");
    const messageBox = document.getElementById("formMessage");
    const saveButton = document.getElementById("saveButton");

    let currentImagePath = null;

    function showMessage(message, type = "danger") {
        messageBox.innerHTML = "";
        const alert = document.createElement("div");
        alert.className = `alert alert-${type}`;
        alert.textContent = message;
        messageBox.appendChild(alert);
    }

    async function readResponse(response) {
        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.error || "Something went wrong.");
        }
        return result;
    }

    async function loadCategories(selectedId = "") {
        const response = await fetch("/api/categories/", {
            credentials: "same-origin"
        });
        const categories = await readResponse(response);
        const select = document.getElementById("category_id");

        select.innerHTML = '<option value="">Select a category</option>';

        categories.forEach(category => {
            const option = document.createElement("option");
            option.value = category.id;
            option.textContent = category.name;
            select.appendChild(option);
        });

        if (selectedId) select.value = selectedId;
    }

    async function loadProduct() {
        const response = await fetch(`/api/products/${productId}`, {
            credentials: "same-origin"
        });
        const product = await readResponse(response);

        document.getElementById("name").value = product.name;
        document.getElementById("sku").value = product.sku;
        document.getElementById("description").value = product.description || "";
        document.getElementById("purchase_price").value = product.purchase_price;
        document.getElementById("selling_price").value = product.selling_price;
        document.getElementById("quantity").value = product.quantity;
        document.getElementById("reorder_level").value = product.reorder_level;

        currentImagePath = product.image_path;
        if (currentImagePath) {
            imagePreview.src = `/static/${currentImagePath.replace(/^\/?static\//, "")}`;
        }

        await loadCategories(product.category_id);
    }

    imageInput.addEventListener("change", () => {
        const file = imageInput.files[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            showMessage("Image must be smaller than 5 MB.");
            imageInput.value = "";
            return;
        }

        const allowed = ["image/jpeg", "image/png", "image/webp"];
        if (!allowed.includes(file.type)) {
            showMessage("Please choose a JPG, PNG or WebP image.");
            imageInput.value = "";
            return;
        }

        imagePreview.src = URL.createObjectURL(file);
    });

    async function uploadImage() {
        const file = imageInput.files[0];
        if (!file) return currentImagePath;

        const data = new FormData();
        data.append("image", file);

        const response = await fetch("/api/products/upload-image", {
            method: "POST",
            body: data,
            credentials: "same-origin"
        });

        const result = await readResponse(response);
        return result.image_path;
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();
        saveButton.disabled = true;
        saveButton.textContent = isEdit ? "Updating..." : "Saving...";

        try {
            const imagePath = await uploadImage();

            const productData = {
                name: document.getElementById("name").value.trim(),
                sku: document.getElementById("sku").value.trim(),
                description: document.getElementById("description").value.trim(),
                category_id: Number(document.getElementById("category_id").value),
                purchase_price: Number(document.getElementById("purchase_price").value),
                selling_price: Number(document.getElementById("selling_price").value),
                quantity: Number(document.getElementById("quantity").value),
                reorder_level: Number(document.getElementById("reorder_level").value || 5),
                image_path: imagePath
            };

            const response = await fetch(
                isEdit ? `/api/products/${productId}` : "/api/products/",
                {
                    method: isEdit ? "PUT" : "POST",
                    headers: { "Content-Type": "application/json" },
                    credentials: "same-origin",
                    body: JSON.stringify(productData)
                }
            );

            await readResponse(response);
            showMessage(
                isEdit ? "Product updated successfully!" : "Product added successfully!",
                "success"
            );

            setTimeout(() => {
                window.location.href = "/products";
            }, 900);

        } catch (error) {
            showMessage(error.message);
        } finally {
            saveButton.disabled = false;
            saveButton.textContent = isEdit ? "Update Product" : "Save Product";
        }
    });

    (async () => {
        try {
            if (isEdit) {
                await loadProduct();
            } else {
                await loadCategories();
            }
        } catch (error) {
            showMessage(error.message);
        }
    })();
});
