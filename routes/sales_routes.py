
from flask import Blueprint, request, jsonify
from models import db, Sale, Product, Stock
from datetime import date


# Create Sales Blueprint
sales_bp = Blueprint(
    "sales",
    __name__,
    url_prefix="/api/sales"
)


# Get all sales
@sales_bp.route("/", methods=["GET"])
def get_sales():

    sales = Sale.query.order_by(Sale.id.desc()).all()

    return jsonify([
        {
            "id": sale.id,
            "invoice_number": sale.invoice_number,
            "product_id": sale.product_id,
            "product": sale.product.name,
            "customer_name": sale.customer_name,
            "customer_phone": sale.customer_phone,
            "quantity": sale.quantity,
            "unit_price": float(sale.unit_price),
            "total_amount": float(sale.total_amount),
            "sale_date": sale.sale_date.isoformat(),
            "payment_method": sale.payment_method,
            "status": sale.status
        }
        for sale in sales
    ])


# Create a new sale
@sales_bp.route("/", methods=["POST"])
def add_sale():

    data = request.get_json()

    if not isinstance(data, dict):
        return jsonify({"error": "Valid JSON data is required"}), 400

    required_fields = [
        "invoice_number",
        "product_id",
        "quantity",
        "unit_price",
        "sale_date"
    ]

    for field in required_fields:
        if field not in data or data[field] is None or data[field] == "":
            return jsonify({"error": f"{field} is required"}), 400

    invoice_number = str(data["invoice_number"]).strip()

    if not invoice_number:
        return jsonify({"error": "Invoice number cannot be empty"}), 400

    if Sale.query.filter_by(invoice_number=invoice_number).first():
        return jsonify({"error": "Invoice number already exists"}), 409

    try:
        product_id = int(data["product_id"])
        quantity = int(data["quantity"])
        unit_price = float(data["unit_price"])
        sale_date = date.fromisoformat(data["sale_date"])

    except (ValueError, TypeError):
        return jsonify({"error": "Invalid sale data"}), 400

    if quantity <= 0 or unit_price < 0:
        return jsonify({
            "error": "Quantity must be positive and price cannot be negative"
        }), 400

    product = db.session.get(Product, product_id)

    if not product:
        return jsonify({"error": "Product not found"}), 404

    if product.quantity < quantity:
        return jsonify({
            "error": "Insufficient stock",
            "available_stock": product.quantity
        }), 409

    total_amount = quantity * unit_price

    previous_quantity = product.quantity
    new_quantity = previous_quantity - quantity

    sale = Sale(
        invoice_number=invoice_number,
        product_id=product_id,
        customer_name=data.get("customer_name"),
        customer_phone=data.get("customer_phone"),
        quantity=quantity,
        unit_price=unit_price,
        total_amount=total_amount,
        sale_date=sale_date,
        payment_method=data.get("payment_method"),
        status="COMPLETED"
    )

    # Reduce product stock
    product.quantity = new_quantity

    # Record stock movement
    stock = Stock(
        product_id=product_id,
        movement_type="SALE",
        quantity=quantity,
        previous_quantity=previous_quantity,
        new_quantity=new_quantity,
        reference=invoice_number,
        notes="Stock reduced through sale"
    )

    db.session.add(sale)
    db.session.add(stock)
    db.session.commit()

    return jsonify({
        "message": "Sale created successfully",
        "id": sale.id,
        "invoice_number": sale.invoice_number,
        "total_amount": float(total_amount),
        "previous_quantity": previous_quantity,
        "new_quantity": new_quantity
    }), 201


# Get one sale
@sales_bp.route("/<int:sale_id>", methods=["GET"])
def get_sale(sale_id):

    sale = db.session.get(Sale, sale_id)

    if not sale:
        return jsonify({"error": "Sale not found"}), 404

    return jsonify({
        "id": sale.id,
        "invoice_number": sale.invoice_number,
        "product": sale.product.name,
        "customer_name": sale.customer_name,
        "customer_phone": sale.customer_phone,
        "quantity": sale.quantity,
        "unit_price": float(sale.unit_price),
        "total_amount": float(sale.total_amount),
        "sale_date": sale.sale_date.isoformat(),
        "payment_method": sale.payment_method,
        "status": sale.status
    })


# Delete a sale and restore stock
@sales_bp.route("/<int:sale_id>", methods=["DELETE"])
def delete_sale(sale_id):

    sale = db.session.get(Sale, sale_id)

    if not sale:
        return jsonify({"error": "Sale not found"}), 404

    product = db.session.get(Product, sale.product_id)

    if not product:
        return jsonify({"error": "Associated product not found"}), 404

    previous_quantity = product.quantity
    new_quantity = previous_quantity + sale.quantity

    product.quantity = new_quantity

    stock = Stock(
        product_id=product.id,
        movement_type="SALE_RETURN",
        quantity=sale.quantity,
        previous_quantity=previous_quantity,
        new_quantity=new_quantity,
        reference=sale.invoice_number,
        notes="Stock restored after sale deletion"
    )

    db.session.add(stock)
    db.session.delete(sale)
    db.session.commit()

    return jsonify({
        "message": "Sale deleted successfully",
        "new_quantity": new_quantity
    })
