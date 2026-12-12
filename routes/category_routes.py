
from flask import Blueprint, request, jsonify
from models import db, Category

category_bp = Blueprint(
    "categories",
    __name__,
    url_prefix="/api/categories"
)


# Get all categories
@category_bp.route("/", methods=["GET"])
def get_categories():

    categories = Category.query.order_by(Category.id.desc()).all()

    return jsonify([
        {
            "id": category.id,
            "name": category.name,
            "description": category.description
        }
        for category in categories
    ])


# Add a new category
@category_bp.route("/", methods=["POST"])
def add_category():

    data = request.get_json()

    if not data or not data.get("name"):
        return jsonify({"error": "Category name is required"}), 400

    name = data["name"].strip()

    if not name:
        return jsonify({"error": "Category name cannot be empty"}), 400

    existing = Category.query.filter_by(name=name).first()

    if existing:
        return jsonify({"error": "Category already exists"}), 409

    category = Category(
        name=name,
        description=data.get("description")
    )

    db.session.add(category)
    db.session.commit()

    return jsonify({
        "message": "Category created successfully",
        "id": category.id,
        "name": category.name
    }), 201


# Update a category
@category_bp.route("/<int:category_id>", methods=["PUT"])
def update_category(category_id):

    category = db.session.get(Category, category_id)

    if not category:
        return jsonify({"error": "Category not found"}), 404

    data = request.get_json()

    if not data:
        return jsonify({"error": "Request data is required"}), 400

    if "name" in data:

        name = data["name"].strip()

        if not name:
            return jsonify({"error": "Category name cannot be empty"}), 400

        existing = Category.query.filter(
            Category.name == name,
            Category.id != category_id
        ).first()

        if existing:
            return jsonify({"error": "Category already exists"}), 409

        category.name = name

    if "description" in data:
        category.description = data["description"]

    db.session.commit()

    return jsonify({"message": "Category updated successfully"})


# Delete a category
@category_bp.route("/<int:category_id>", methods=["DELETE"])
def delete_category(category_id):

    category = db.session.get(Category, category_id)

    if not category:
        return jsonify({"error": "Category not found"}), 404

    if category.products:
        return jsonify({
            "error": "Cannot delete category because products are assigned to it"
        }), 409

    db.session.delete(category)
    db.session.commit()

    return jsonify({"message": "Category deleted successfully"})
