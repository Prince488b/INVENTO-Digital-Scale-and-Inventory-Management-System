
from flask import Blueprint, request, jsonify
from models import db, Supplier, Purchase


supplier_bp = Blueprint(
    "suppliers",
    __name__,
    url_prefix="/api/suppliers"
)


# Get all suppliers
@supplier_bp.route("/", methods=["GET"])
def get_suppliers():

    suppliers = Supplier.query.order_by(
        Supplier.id.desc()
    ).all()

    return jsonify([
        {
            "id": supplier.id,
            "name": supplier.name,
            "contact_person": supplier.contact_person,
            "email": supplier.email,
            "phone": supplier.phone,
            "address": supplier.address
        }
        for supplier in suppliers
    ])


# Add a new supplier
@supplier_bp.route("/", methods=["POST"])
def add_supplier():

    data = request.get_json()

    if not isinstance(data, dict):
        return jsonify({"error": "Valid JSON data is required"}), 400

    name = str(data.get("name") or "").strip()
    phone = str(data.get("phone") or "").strip()

    if not name:
        return jsonify({"error": "Supplier name is required"}), 400

    if not phone:
        return jsonify({"error": "Supplier phone is required"}), 400

    email = data.get("email")

    if email:
        email = str(email).strip()

        existing = Supplier.query.filter_by(email=email).first()

        if existing:
            return jsonify({"error": "Supplier email already exists"}), 409

    supplier = Supplier(
        name=name,
        contact_person=data.get("contact_person"),
        email=email,
        phone=phone,
        address=data.get("address")
    )

    db.session.add(supplier)
    db.session.commit()

    return jsonify({
        "message": "Supplier created successfully",
        "id": supplier.id,
        "name": supplier.name
    }), 201


# Get one supplier
@supplier_bp.route("/<int:supplier_id>", methods=["GET"])
def get_supplier(supplier_id):

    supplier = db.session.get(Supplier, supplier_id)

    if not supplier:
        return jsonify({"error": "Supplier not found"}), 404

    return jsonify({
        "id": supplier.id,
        "name": supplier.name,
        "contact_person": supplier.contact_person,
        "email": supplier.email,
        "phone": supplier.phone,
        "address": supplier.address
    })


# Update a supplier
@supplier_bp.route("/<int:supplier_id>", methods=["PUT"])
def update_supplier(supplier_id):

    supplier = db.session.get(Supplier, supplier_id)

    if not supplier:
        return jsonify({"error": "Supplier not found"}), 404

    data = request.get_json()

    if not isinstance(data, dict):
        return jsonify({"error": "Valid JSON data is required"}), 400

    if "name" in data:
        name = str(data["name"] or "").strip()

        if not name:
            return jsonify({"error": "Supplier name cannot be empty"}), 400

        supplier.name = name

    if "phone" in data:
        phone = str(data["phone"] or "").strip()

        if not phone:
            return jsonify({"error": "Supplier phone cannot be empty"}), 400

        supplier.phone = phone

    if "email" in data:
        email = data["email"]

        if email:
            email = str(email).strip()

            existing = Supplier.query.filter(
                Supplier.email == email,
                Supplier.id != supplier_id
            ).first()

            if existing:
                return jsonify({"error": "Supplier email already exists"}), 409

        supplier.email = email or None

    if "contact_person" in data:
        supplier.contact_person = data["contact_person"]

    if "address" in data:
        supplier.address = data["address"]

    db.session.commit()

    return jsonify({
        "message": "Supplier updated successfully"
    })


# Delete a supplier
@supplier_bp.route("/<int:supplier_id>", methods=["DELETE"])
def delete_supplier(supplier_id):

    supplier = db.session.get(Supplier, supplier_id)

    if not supplier:
        return jsonify({"error": "Supplier not found"}), 404

    # Prevent deletion if purchase records exist
    existing_purchase = Purchase.query.filter_by(
        supplier_id=supplier_id
    ).first()

    if existing_purchase:
        return jsonify({
            "error": "Cannot delete supplier because purchase records exist"
        }), 409

    db.session.delete(supplier)
    db.session.commit()

    return jsonify({
        "message": "Supplier deleted successfully"
    })
