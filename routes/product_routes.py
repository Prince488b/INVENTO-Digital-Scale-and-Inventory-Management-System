
import os
import uuid
from flask import Blueprint, request, jsonify, current_app
from werkzeug.utils import secure_filename
from models import db, Product, Category


product_bp = Blueprint(
    "products",
    __name__,
    url_prefix="/api/products"
)


# Get all products
@product_bp.route("/", methods=["GET"])
def get_products():

    products = Product.query.order_by(Product.id.desc()).all()

    return jsonify([
        {
            "id": product.id,
            "name": product.name,
            "sku": product.sku,
            "description": product.description,
            "category_id": product.category_id,
            "category": product.category.name,
            "purchase_price": float(product.purchase_price),
            "selling_price": float(product.selling_price),
            "quantity": product.quantity,
            "reorder_level": product.reorder_level,
            "image_path": product.image_path
        }
        for product in products
    ])


# Add a new product
@product_bp.route("/", methods=["POST"])
def add_product():

    data = request.get_json()

    if not isinstance(data, dict):
        return jsonify({"error": "Valid JSON data is required"}), 400

    required_fields = [
        "name",
        "sku",
        "category_id",
        "purchase_price",
        "selling_price",
        "quantity"
    ]

    for field in required_fields:
        if field not in data or data[field] is None or data[field] == "":
            return jsonify({"error": f"{field} is required"}), 400

    try:
        category_id = int(data["category_id"])
        purchase_price = float(data["purchase_price"])
        selling_price = float(data["selling_price"])
        quantity = int(data["quantity"])
        reorder_level = int(data.get("reorder_level", 5))

    except (ValueError, TypeError):
        return jsonify({"error": "Invalid numeric value"}), 400

    if category_id <= 0 or quantity < 0 or reorder_level < 0:
        return jsonify({"error": "Invalid category or quantity"}), 400

    if purchase_price < 0 or selling_price < 0:
        return jsonify({"error": "Prices cannot be negative"}), 400

    category = db.session.get(Category, category_id)

    if not category:
        return jsonify({"error": "Category not found"}), 404

    name = str(data["name"]).strip()
    sku = str(data["sku"]).strip()

    if not name or not sku:
        return jsonify({"error": "Product name and SKU cannot be empty"}), 400

    existing = Product.query.filter_by(sku=sku).first()

    if existing:
        return jsonify({"error": "Product SKU already exists"}), 409

    product = Product(
        name=name,
        sku=sku,
        description=data.get("description"),
        image_path=data.get("image_path"),
        category_id=category_id,
        purchase_price=purchase_price,
        selling_price=selling_price,
        quantity=quantity,
        reorder_level=reorder_level
    )

    db.session.add(product)
    db.session.commit()

    return jsonify({
        "message": "Product created successfully",
        "id": product.id,
        "name": product.name,
        "sku": product.sku
    }), 201


# Get one product
@product_bp.route("/<int:product_id>", methods=["GET"])
def get_product(product_id):

    product = db.session.get(Product, product_id)

    if not product:
        return jsonify({"error": "Product not found"}), 404

    return jsonify({
        "id": product.id,
        "name": product.name,
        "sku": product.sku,
        "description": product.description,
        "category_id": product.category_id,
        "category": product.category.name,
        "purchase_price": float(product.purchase_price),
        "selling_price": float(product.selling_price),
        "quantity": product.quantity,
        "reorder_level": product.reorder_level,
            "image_path": product.image_path
    })


# Update a product
@product_bp.route("/<int:product_id>", methods=["PUT"])
def update_product(product_id):

    product = db.session.get(Product, product_id)

    if not product:
        return jsonify({"error": "Product not found"}), 404

    data = request.get_json()

    if not isinstance(data, dict):
        return jsonify({"error": "Valid JSON data is required"}), 400

    if "name" in data:
        name = str(data["name"]).strip()

        if not name:
            return jsonify({"error": "Product name cannot be empty"}), 400

        product.name = name

    if "sku" in data:
        sku = str(data["sku"]).strip()

        if not sku:
            return jsonify({"error": "SKU cannot be empty"}), 400

        existing = Product.query.filter(
            Product.sku == sku,
            Product.id != product_id
        ).first()

        if existing:
            return jsonify({"error": "Product SKU already exists"}), 409

        product.sku = sku

    if "description" in data:
        product.description = data["description"]

    if "image_path" in data:
        product.image_path = data["image_path"]

    if "category_id" in data:
        try:
            category_id = int(data["category_id"])
        except (ValueError, TypeError):
            return jsonify({"error": "Invalid category ID"}), 400

        if not db.session.get(Category, category_id):
            return jsonify({"error": "Category not found"}), 404

        product.category_id = category_id

    try:
        for field in ["purchase_price", "selling_price"]:
            if field in data:
                value = float(data[field])

                if value < 0:
                    return jsonify({"error": "Prices cannot be negative"}), 400

                setattr(product, field, value)

        for field in ["quantity", "reorder_level"]:
            if field in data:
                value = int(data[field])

                if value < 0:
                    return jsonify({"error": f"{field} cannot be negative"}), 400

                setattr(product, field, value)

    except (ValueError, TypeError):
        return jsonify({"error": "Invalid numeric value"}), 400

    db.session.commit()

    return jsonify({"message": "Product updated successfully"})


# Delete a product
@product_bp.route("/<int:product_id>", methods=["DELETE"])
def delete_product(product_id):

    product = db.session.get(Product, product_id)

    if not product:
        return jsonify({"error": "Product not found"}), 404

    if product.purchases if hasattr(product, "purchases") else False:
        return jsonify({
            "error": "Cannot delete product with purchase records"
        }), 409

    if product.sales if hasattr(product, "sales") else False:
        return jsonify({
            "error": "Cannot delete product with sales records"
        }), 409

    if product:
        db.session.delete(product)
        db.session.commit()

    return jsonify({"message": "Product deleted successfully"})


# Upload a product image
@product_bp.route("/upload-image", methods=["POST"])
def upload_product_image():

    if "image" not in request.files:
        return jsonify({"error": "Please select an image"}), 400

    image = request.files["image"]

    if not image.filename:
        return jsonify({"error": "No image selected"}), 400

    extension = image.filename.rsplit(".", 1)[-1].lower()

    allowed_extensions = {"jpg", "jpeg", "png", "webp"}

    if extension not in allowed_extensions:
        return jsonify({
            "error": "Only JPG, JPEG, PNG and WebP images are allowed"
        }), 400

    image_data = image.read()

    if len(image_data) > 5 * 1024 * 1024:
        return jsonify({"error": "Image must be smaller than 5 MB"}), 400

    valid_image = (
        (
            extension in {"jpg", "jpeg"}
            and image_data.startswith(bytes.fromhex("FFD8FF"))
        )
        or (
            extension == "png"
            and image_data.startswith(bytes.fromhex("89504E470D0A1A0A"))
        )
        or (
            extension == "webp"
            and image_data.startswith(b"RIFF")
            and image_data[8:12] == b"WEBP"
        )
    )

    if not valid_image:
        return jsonify({"error": "Invalid image file"}), 400

    upload_folder = os.path.join(
        current_app.static_folder,
        "images",
        "products"
    )

    os.makedirs(upload_folder, exist_ok=True)

    filename = f"{uuid.uuid4().hex}.{extension}"
    image_path = os.path.join(upload_folder, filename)

    with open(image_path, "wb") as uploaded_file:
        uploaded_file.write(image_data)

    return jsonify({
        "message": "Image uploaded successfully",
        "image_path": f"images/products/{filename}"
    }), 201
