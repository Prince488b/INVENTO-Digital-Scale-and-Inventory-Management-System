document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("supplierForm");
    const supplierId = form.dataset.supplierId;
    const isEdit = Boolean(supplierId);

    const messageBox = document.getElementById("formMessage");
    const saveButton = document.getElementById("saveButton");

    function showMessage(message, type = "danger") {
        messageBox.replaceChildren();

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

    async function loadSupplier() {
        const response = await fetch(`/api/suppliers/${supplierId}`, {
            credentials: "same-origin"
        });

        if (response.status === 401) {
            window.location.href = "/";
            return;
        }

        const supplier = await readResponse(response);

        document.getElementById("name").value = supplier.name || "";
        document.getElementById("contact_person").value =
            supplier.contact_person || "";
        document.getElementById("email").value = supplier.email || "";
        document.getElementById("phone").value = supplier.phone || "";
        document.getElementById("address").value = supplier.address || "";
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();

        const supplierData = {
            name: document.getElementById("name").value.trim(),
            contact_person: document.getElementById("contact_person").value.trim(),
            email: document.getElementById("email").value.trim(),
            phone: document.getElementById("phone").value.trim(),
            address: document.getElementById("address").value.trim()
        };

        if (!supplierData.name || !supplierData.phone) {
            showMessage("Supplier name and phone number are required.");
            return;
        }

        saveButton.disabled = true;
        saveButton.textContent = isEdit ? "Updating..." : "Saving...";

        try {
            const response = await fetch(
                isEdit
                    ? `/api/suppliers/${supplierId}`
                    : "/api/suppliers/",
                {
                    method: isEdit ? "PUT" : "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    credentials: "same-origin",
                    body: JSON.stringify(supplierData)
                }
            );

            await readResponse(response);

            showMessage(
                isEdit
                    ? "Supplier updated successfully!"
                    : "Supplier added successfully!",
                "success"
            );

            setTimeout(() => {
                window.location.href = "/suppliers";
            }, 900);

        } catch (error) {
            showMessage(error.message);
        } finally {
            saveButton.disabled = false;
            saveButton.textContent = isEdit ? "Update Supplier" : "Save Supplier";
        }
    });

    document.getElementById("pageTitle").textContent =
        isEdit ? "Edit Supplier" : "Add New Supplier";

    saveButton.innerHTML = isEdit
        ? '<i class="bi bi-check-lg"></i> Update Supplier'
        : '<i class="bi bi-check-lg"></i> Save Supplier';

    if (isEdit) {
        loadSupplier().catch(error => showMessage(error.message));
    }
});
