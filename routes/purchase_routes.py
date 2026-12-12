
from flask import Blueprint, request, jsonify
from models import db, Purchase, Product, Supplier, Stock
from datetime import date


purchase_bp = Blueprint(
    "purchases",
    __name__,
    url_prefix="/api/purchases"
)


# Get all purchases
@purchase_bp.route("/", methods=["GET"])
def get_purchases():

    purchases = Purchase.query.order_by(
        Purchase.id.desc()
    ).all()

    return jsonify([
        {
            "id": purchase.id,
            "invoice_number": purchase.invoice_number,
            "supplier_id": purchase.supplier_id,
            "supplier": purchase.supplier.name,
            "product_id": purchase.product_id,
            "product": purchase.product.name,
            "quantity": purchase.quantity,
            "unit_cost": float(purchase.unit_cost),
            "total_amount": float(purchase.total_amount),
            "purchase_date": purchase.purchase_date.isoformat(),
            "status": purchase.status,
            "notes": purchase.notes
        }
        for purchase in purchases
    ])


# Add a new purchase
@purchase_bp.route("/", methods=["POST"])
def add_purchase():

    data = request.get_json()

    if not isinstance(data, dict):
        return jsonify({"error": "Valid JSON data is required"}), 400

    required_fields = [
        "invoice_number",
        "supplier_id",
        "product_id",
        "quantity",
        "unit_cost",
        "purchase_date"
    ]

    for field in required_fields:
        if field not in data or data[field] is None or data[field] == "":
            return jsonify({"error": f"{field} is required"}), 400

    invoice_number = str(data["invoice_number"]).strip()

    if not invoice_number:
        return jsonify({"error": "Invoice number cannot be empty"}), 400

    if Purchase.query.filter_by(invoice_number=invoice_number).first():
        return jsonify({"error": "Invoice number already exists"}), 409

    try:
        supplier_id = int(data["supplier_id"])
        product_id = int(data["product_id"])
        quantity = int(data["quantity"])
        unit_cost = float(data["unit_cost"])
        purchase_date = date.fromisoformat(data["purchase_date"])

    except (ValueError, TypeError):
        return jsonify({"error": "Invalid purchase data"}), 400

    if quantity <= 0 or unit_cost < 0:
        return jsonify({"error": "Quantity must be positive and cost cannot be negative"}), 400

    supplier = db.session.get(Supplier, supplier_id)
    product = db.session.get(Product, product_id)

    if not supplier:
        return jsonify({"error": "Supplier not found"}), 404

    if not product:
        return jsonify({"error": "Product not found"}), 404

    total_amount = quantity * unit_cost
    previous_quantity = product.quantity
    new_quantity = previous_quantity + quantity

    purchase = Purchase(
        invoice_number=invoice_number,
        supplier_id=supplier_id,
        product_id=product_id,
        quantity=quantity,
        unit_cost=unit_cost,
        total_amount=total_amount,
        purchase_date=purchase_date,
        status="RECEIVED",
        notes=data.get("notes")
    )

    # Update product stock
    product.quantity = new_quantity

    # Record stock movement
    stock = Stock(
        product_id=product_id,
        movement_type="PURCHASE",
        quantity=quantity,
        previous_quantity=previous_quantity,
        new_quantity=new_quantity,
        reference=invoice_number,
        notes="Stock added through purchase"
    )

    db.session.add(purchase)
    db.session.add(stock)
    db.session.commit()

    return jsonify({
        "message": "Purchase created successfully",
        "id": purchase.id,
        "invoice_number": purchase.invoice_number,
        "total_amount": float(total_amount),
        "previous_quantity": previous_quantity,
        "new_quantity": new_quantity
    }), 201


# Get one purchase
@purchase_bp.route("/<int:purchase_id>", methods=["GET"])
def get_purchase(purchase_id):

    purchase = db.session.get(Purchase, purchase_id)

    if not purchase:
        return jsonify({"error": "Purchase not found"}), 404

    return jsonify({
        "id": purchase.id,
        "invoice_number": purchase.invoice_number,
        "supplier": purchase.supplier.name,
        "product": purchase.product.name,
        "quantity": purchase.quantity,
        "unit_cost": float(purchase.unit_cost),
        "total_amount": float(purchase.total_amount),
        "purchase_date": purchase.purchase_date.isoformat(),
        "status": purchase.status,
        "notes": purchase.notes
    })


# Delete a purchase
@purchase_bp.route("/<int:purchase_id>", methods=["DELETE"])
def delete_purchase(purchase_id):

    purchase = db.session.get(Purchase, purchase_id)

    if not purchase:
        return jsonify({"error": "Purchase not found"}), 404

    if purchase.status == "RECEIVED":
        product = db.session.get(Product, purchase.product_id)

        if product.quantity < purchase.quantity:
            return jsonify({
                "error": "Cannot delete purchase because some purchased stock has already been used"
            }), 409

        previous_quantity = product.quantity
        product.quantity -= purchase.quantity

        stock = Stock(
            product_id=product.id,
            movement_type="PURCHASE_RETURN",
            quantity=purchase.quantity,
            previous_quantity=previous_quantity,
            new_quantity=product.quantity,
            reference=purchase.invoice_number,
            notes="Purchase deleted and stock reversed"
        )

        db.session.add(stock)

    db.session.delete(purchase)
    db.session.commit()

    return jsonify({
        "message": "Purchase deleted successfully"
    })
