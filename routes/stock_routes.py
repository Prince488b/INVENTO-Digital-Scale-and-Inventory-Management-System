from flask import Blueprint, jsonify, request
from sqlalchemy import func
from models import db, Product, Stock

stock_bp = Blueprint(
    "stock",
    __name__,
    url_prefix="/api/stock"
)


@stock_bp.route("/summary", methods=["GET"])
def stock_summary():
    products = Product.query.all()

    total_products = len(products)
    total_units = sum(product.quantity for product in products)
    low_stock = sum(
        1 for product in products
        if 0 < product.quantity <= product.reorder_level
    )
    out_of_stock = sum(
        1 for product in products
        if product.quantity == 0
    )
    stock_value = sum(
        float(product.purchase_price or 0) * product.quantity
        for product in products
    )

    return jsonify({
        "total_products": total_products,
        "total_units": total_units,
        "stock_value": round(stock_value, 2),
        "low_stock": low_stock,
        "out_of_stock": out_of_stock
    })


@stock_bp.route("/movements", methods=["GET"])
def stock_movements():
    movement_type = request.args.get("type", "").strip().upper()
    search = request.args.get("search", "").strip()

    query = Stock.query.join(Product)

    if movement_type in {"PURCHASE", "SALE"}:
        query = query.filter(
            Stock.movement_type == movement_type
        )

    if search:
        query = query.filter(
            db.or_(
                Product.name.ilike(f"%{search}%"),
                Stock.reference.ilike(f"%{search}%")
            )
        )

    movements = query.order_by(
        Stock.created_at.desc(),
        Stock.id.desc()
    ).limit(200).all()

    return jsonify([
        {
            "id": movement.id,
            "product_id": movement.product_id,
            "product": movement.product.name,
            "movement_type": movement.movement_type,
            "quantity": movement.quantity,
            "previous_quantity": movement.previous_quantity,
            "new_quantity": movement.new_quantity,
            "reference": movement.reference,
            "notes": movement.notes,
            "created_at": (
                movement.created_at.isoformat()
                if movement.created_at else None
            )
        }
        for movement in movements
    ])
