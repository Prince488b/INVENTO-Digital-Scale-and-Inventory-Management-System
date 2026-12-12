
from flask import Blueprint, request, jsonify
from sqlalchemy import func
from datetime import date

from models import db, Sale, Purchase, Product


report_bp = Blueprint(
    "reports",
    __name__,
    url_prefix="/api/reports"
)


# Sales Report
@report_bp.route("/sales", methods=["GET"])
def sales_report():

    start_date = request.args.get("start_date")
    end_date = request.args.get("end_date")

    query = Sale.query

    try:
        if start_date:
            start_date = date.fromisoformat(start_date)
            query = query.filter(Sale.sale_date >= start_date)

        if end_date:
            end_date = date.fromisoformat(end_date)
            query = query.filter(Sale.sale_date <= end_date)

    except ValueError:
        return jsonify({
            "error": "Invalid date format. Use YYYY-MM-DD"
        }), 400

    sales = query.order_by(Sale.sale_date.desc()).all()

    return jsonify({
        "report": "Sales Report",
        "total_sales": len(sales),
        "total_quantity_sold": sum(s.quantity for s in sales),
        "total_revenue": round(
            sum(float(s.total_amount) for s in sales), 2
        ),
        "sales": [
            {
                "id": s.id,
                "invoice_number": s.invoice_number,
                "product": s.product.name,
                "quantity": s.quantity,
                "unit_price": float(s.unit_price),
                "total_amount": float(s.total_amount),
                "sale_date": s.sale_date.isoformat()
            }
            for s in sales
        ]
    })


# Purchase Report
@report_bp.route("/purchases", methods=["GET"])
def purchase_report():

    start_date = request.args.get("start_date")
    end_date = request.args.get("end_date")

    query = Purchase.query

    try:
        if start_date:
            start_date = date.fromisoformat(start_date)
            query = query.filter(Purchase.purchase_date >= start_date)

        if end_date:
            end_date = date.fromisoformat(end_date)
            query = query.filter(Purchase.purchase_date <= end_date)

    except ValueError:
        return jsonify({
            "error": "Invalid date format. Use YYYY-MM-DD"
        }), 400

    purchases = query.order_by(
        Purchase.purchase_date.desc()
    ).all()

    return jsonify({
        "report": "Purchase Report",
        "total_purchases": len(purchases),
        "total_quantity_purchased": sum(
            p.quantity for p in purchases
        ),
        "total_purchase_amount": round(
            sum(float(p.total_amount) for p in purchases), 2
        ),
        "purchases": [
            {
                "id": p.id,
                "invoice_number": p.invoice_number,
                "product": p.product.name,
                "supplier": p.supplier.name,
                "quantity": p.quantity,
                "unit_cost": float(p.unit_cost),
                "total_amount": float(p.total_amount),
                "purchase_date": p.purchase_date.isoformat()
            }
            for p in purchases
        ]
    })


# Inventory Report
@report_bp.route("/inventory", methods=["GET"])
def inventory_report():

    products = Product.query.order_by(Product.name.asc()).all()

    return jsonify({
        "report": "Inventory Report",
        "total_products": len(products),
        "total_stock_quantity": sum(
            p.quantity for p in products
        ),
        "total_purchase_value": round(
            sum(float(p.purchase_price) * p.quantity for p in products), 2
        ),
        "total_selling_value": round(
            sum(float(p.selling_price) * p.quantity for p in products), 2
        ),
        "products": [
            {
                "id": p.id,
                "name": p.name,
                "sku": p.sku,
                "category": p.category.name,
                "quantity": p.quantity,
                "purchase_price": float(p.purchase_price),
                "selling_price": float(p.selling_price),
                "stock_value": round(
                    float(p.purchase_price) * p.quantity, 2
                ),
                "reorder_level": p.reorder_level,
                "low_stock": p.quantity <= p.reorder_level
            }
            for p in products
        ]
    })


# Estimated Profit Report
@report_bp.route("/profit", methods=["GET"])
def profit_report():

    sales = Sale.query.join(
        Product, Sale.product_id == Product.id
    ).order_by(
        Sale.sale_date.desc(), Sale.id.desc()
    ).all()

    profit_rows = []
    total_revenue = 0.0
    total_cost = 0.0

    for sale in sales:
        revenue = float(sale.total_amount or 0)
        unit_cost = float(sale.product.purchase_price or 0)

        estimated_cost = unit_cost * sale.quantity
        estimated_profit = revenue - estimated_cost

        total_revenue += revenue
        total_cost += estimated_cost

        profit_rows.append({
            "invoice_number": sale.invoice_number,
            "product": sale.product.name,
            "quantity": sale.quantity,
            "total_amount": round(revenue, 2),
            "estimated_cost": round(estimated_cost, 2),
            "estimated_profit": round(estimated_profit, 2),
            "sale_date": sale.sale_date.isoformat()
        })

    return jsonify({
        "report": "Estimated Profit Report",
        "total_sales": len(profit_rows),
        "total_revenue": round(total_revenue, 2),
        "estimated_cost": round(total_cost, 2),
        "estimated_profit": round(total_revenue - total_cost, 2),
        "sales": profit_rows,
        "note": "Estimate uses each product's current purchase price."
    })
