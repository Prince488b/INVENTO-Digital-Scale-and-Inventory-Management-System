document.addEventListener("DOMContentLoaded", () => {
    const table = document.getElementById("categoriesTable");
    const categoryCount = document.getElementById("categoryCount");
    const search = document.getElementById("categorySearch");
    const message = document.getElementById("categoryMessage");
    const form = document.getElementById("categoryForm");
    const modalElement = document.getElementById("categoryModal");
    const modal = new bootstrap.Modal(modalElement);

    const nameInput = document.getElementById("categoryName");
    const descriptionInput = document.getElementById("categoryDescription");
    const idInput = document.getElementById("categoryId");
    const title = document.getElementById("categoryModalTitle");
    const saveButton = document.getElementById("saveCategoryButton");

    let categories = [];

    const categoryImages = {
        "electronics": "/static/images/categories/electronics.jpg",
        "computer accessories": "/static/images/categories/computer-accessories.jpg",
        "mobile accessories": "/static/images/categories/mobile-accessories.jpg",
        "furniture": "/static/images/categories/furniture.jpg",
        "stationery": "/static/images/categories/stationery.jpg",
        "clothing": "/static/images/categories/clothing.jpg",
        "home appliances": "/static/images/categories/home-appliances.jpg",
        "networking": "/static/images/categories/networking.jpg",
        "storage devices": "/static/images/categories/storage-devices.jpg",
        "office equipment": "/static/images/categories/office-equipment.jpg"
    };


    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    function showMessage(text, type = "danger") {
        message.replaceChildren();

        const alert = document.createElement("div");
        alert.className = `alert alert-${type}`;
        alert.textContent = text;
        message.appendChild(alert);
    }

    async function loadCategories() {
        table.innerHTML = `
            <tr><td colspan="5" class="text-center">Loading categories...</td></tr>
        `;

        try {
            const response = await fetch("/api/categories/", {
                credentials: "same-origin"
            });

            if (!response.ok) throw new Error("Unable to load categories.");

            categories = await response.json();
            displayCategories(categories);
        } catch (error) {
            table.innerHTML = `
                <tr><td colspan="5" class="text-center text-danger">
                    Failed to load categories.
                </td></tr>
            `;
            showMessage(error.message);
        }
    }

    function displayCategories(items) {
        table.replaceChildren();
        categoryCount.textContent = categories.length;

        if (items.length === 0) {
            table.innerHTML = `
                <tr><td colspan="5" class="text-center py-4">
                    No categories found.
                </td></tr>
            `;
            return;
        }

        items.forEach(category => {
            const row = document.createElement("tr");

            row.innerHTML = `
                <td>${category.id}</td>
                <td>
                    <img
                        src="${categoryImages[String(category.name).toLowerCase()] || '/static/images/categories/office-equipment.jpg'}"
                        alt="${escapeHTML(category.name)}"
                        loading="lazy"
                        style="width:64px;height:48px;object-fit:cover;border-radius:8px;"
                    >
                </td>
                <td>${escapeHTML(category.name)}</td>
                <td>${escapeHTML(category.description || "—")}</td>
                <td>
                    <button class="btn btn-sm btn-warning edit-category"
                            data-id="${category.id}">
                        <i class="bi bi-pencil"></i> Edit
                    </button>
                    <button class="btn btn-sm btn-danger delete-category"
                            data-id="${category.id}">
                        <i class="bi bi-trash"></i> Delete
                    </button>
                </td>
            `;

            table.appendChild(row);
        });
    }

    function openAddModal() {
        form.reset();
        idInput.value = "";
        title.textContent = "Add Category";
        saveButton.textContent = "Save Category";
        modal.show();
    }

    document.getElementById("addCategoryButton")
        .addEventListener("click", openAddModal);

    table.addEventListener("click", event => {
        const editButton = event.target.closest(".edit-category");
        const deleteButton = event.target.closest(".delete-category");

        if (editButton) {
            const category = categories.find(
                item => item.id === Number(editButton.dataset.id)
            );

            if (!category) return;

            idInput.value = category.id;
            nameInput.value = category.name;
            descriptionInput.value = category.description || "";
            title.textContent = "Edit Category";
            saveButton.textContent = "Update Category";
            modal.show();
        }

        if (deleteButton) {
            deleteCategory(deleteButton.dataset.id);
        }
    });

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const categoryId = idInput.value;
        const payload = {
            name: nameInput.value.trim(),
            description: descriptionInput.value.trim()
        };

        if (!payload.name) {
            showMessage("Category name is required.");
            return;
        }

        saveButton.disabled = true;

        try {
            const response = await fetch(
                categoryId
                    ? `/api/categories/${categoryId}`
                    : "/api/categories/",
                {
                    method: categoryId ? "PUT" : "POST",
                    credentials: "same-origin",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Unable to save category.");
            }

            modal.hide();
            showMessage(result.message || "Category saved successfully.", "success");
            await loadCategories();
        } catch (error) {
            showMessage(error.message);
        } finally {
            saveButton.disabled = false;
        }
    });

    async function deleteCategory(categoryId) {
        const confirmed = confirm(
            "Are you sure you want to delete this category?"
        );

        if (!confirmed) return;

        try {
            const response = await fetch(`/api/categories/${categoryId}`, {
                method: "DELETE",
                credentials: "same-origin"
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Unable to delete category.");
            }

            showMessage(result.message, "success");
            await loadCategories();
        } catch (error) {
            showMessage(error.message);
        }
    }

    search.addEventListener("input", () => {
        const value = search.value.toLowerCase().trim();

        const filtered = categories.filter(category =>
            String(category.name || "").toLowerCase().includes(value) ||
            String(category.description || "").toLowerCase().includes(value)
        );

        displayCategories(filtered);
    });

    loadCategories();
});
