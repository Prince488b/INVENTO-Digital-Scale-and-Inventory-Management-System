
from flask import Blueprint, jsonify
from flask_login import login_required

from models import db, Product, Category, Supplier, Purchase, Sale


dashboard_bp = Blueprint(
    "dashboard",
    __name__,
    url_prefix="/api/dashboard"
)


# Dashboard summary
@dashboard_bp.route("/", methods=["GET"])
@login_required
def get_dashboard():

    # Count records
    total_products = Product.query.count()
    total_categories = Category.query.count()
    total_suppliers = Supplier.query.count()
    total_sales = Sale.query.count()
    total_purchases = Purchase.query.count()

    # Calculate total revenue
    total_revenue = db.session.query(
        db.func.coalesce(
            db.func.sum(Sale.total_amount), 0
        )
    ).scalar()

    # Calculate total purchase amount
    total_purchase_amount = db.session.query(
        db.func.coalesce(
            db.func.sum(Purchase.total_amount), 0
        )
    ).scalar()

    # Find low-stock products
    low_stock = Product.query.filter(
        Product.quantity <= Product.reorder_level
    ).all()

    # Get recent sales
    recent_sales = Sale.query.order_by(
        Sale.id.desc()
    ).limit(5).all()

    # Get all sales for the dashboard chart
    sales_chart = Sale.query.order_by(
        Sale.sale_date.asc(), Sale.id.asc()
    ).all()

    # Get recent purchases
    recent_purchases = Purchase.query.order_by(
        Purchase.id.desc()
    ).limit(5).all()

    return jsonify({

        "summary": {
            "total_products": total_products,
            "total_categories": total_categories,
            "total_suppliers": total_suppliers,
            "total_sales": total_sales,
            "total_purchases": total_purchases,
            "total_revenue": float(total_revenue),
            "total_purchase_amount": float(total_purchase_amount),
            "low_stock_count": len(low_stock)
        },

        "low_stock_products": [
            {
                "id": product.id,
                "name": product.name,
                "sku": product.sku,
                "quantity": product.quantity,
                "reorder_level": product.reorder_level
            }
            for product in low_stock
        ],

        "recent_sales": [
            {
                "id": sale.id,
                "invoice_number": sale.invoice_number,
                "product": sale.product.name,
                "quantity": sale.quantity,
                "total_amount": float(sale.total_amount),
                "sale_date": sale.sale_date.isoformat()
            }
            for sale in recent_sales
        ],

        "sales_chart": [
            {
                "id": sale.id,
                "invoice_number": sale.invoice_number,
                "total_amount": float(sale.total_amount),
                "sale_date": sale.sale_date.isoformat()
            }
            for sale in sales_chart
        ],

        "recent_purchases": [
            {
                "id": purchase.id,
                "invoice_number": purchase.invoice_number,
                "product": purchase.product.name,
                "supplier": purchase.supplier.name,
                "quantity": purchase.quantity,
                "total_amount": float(purchase.total_amount),
                "purchase_date": purchase.purchase_date.isoformat()
            }
            for purchase in recent_purchases
        ]

    }), 200
