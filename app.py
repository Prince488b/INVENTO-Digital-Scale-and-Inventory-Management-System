
from flask import (
    Flask,
    jsonify,
    render_template,
    redirect,
    request,
    url_for
)

from flask_login import LoginManager, login_required, current_user

from config import Config
from models import db, User


# Initialize Flask-Login
login_manager = LoginManager()


# Load user from database using session ID
@login_manager.user_loader
def load_user(user_id):

    try:
        return db.session.get(User, int(user_id))

    except (ValueError, TypeError):
        return None


# Handle unauthorized requests
@login_manager.unauthorized_handler
def unauthorized():

    # API requests receive JSON
    if request.path.startswith("/api/"):
        return jsonify({
            "error": "Authentication required. Please log in."
        }), 401

    # Browser requests go to login page
    return redirect(url_for("home"))


def create_app():

    app = Flask(__name__)

    # Load configuration
    app.config.from_object(Config)

    # Initialize database
    db.init_app(app)

    # Initialize login manager
    login_manager.init_app(app)

    # Import database models
    from models import (
        Category,
        Product,
        Supplier,
        Purchase,
        Sale,
        Stock
    )

    # Create database tables
    with app.app_context():
        db.create_all()

    # Register Category routes
    from routes.category_routes import category_bp
    app.register_blueprint(category_bp)

    # Register Product routes
    from routes.product_routes import product_bp
    app.register_blueprint(product_bp)

    # Register Supplier routes
    from routes.supplier_routes import supplier_bp
    app.register_blueprint(supplier_bp)

    # Register Purchase routes
    from routes.purchase_routes import purchase_bp
    app.register_blueprint(purchase_bp)

    # Register Sales routes
    from routes.sales_routes import sales_bp
    app.register_blueprint(sales_bp)

    # Register Stock Management API
    from routes.stock_routes import stock_bp
    app.register_blueprint(stock_bp)

    # Register Dashboard API
    from routes.dashboard_routes import dashboard_bp
    app.register_blueprint(dashboard_bp)

    # Register Reports routes
    from routes.report_routes import report_bp
    app.register_blueprint(report_bp)

    # Register User routes
    from routes.user_routes import user_bp
    app.register_blueprint(user_bp)

    # Register Authentication routes
    from routes.auth_routes import auth_bp
    app.register_blueprint(auth_bp)

    # Login page
    @app.route("/")
    def home():

        return render_template("login.html")

    # Dashboard webpage
    @app.route("/dashboard")
    @login_required
    def dashboard_page():

        return render_template("dashboard.html")

    # Category Management webpage
    @app.route("/categories")
    @login_required
    def categories_page():
        return render_template("categories/list.html")

    # Product Management webpages
    @app.route("/products")
    @login_required
    def products_page():
        return render_template("products/list.html")

    @app.route("/products/add")
    @login_required
    def add_product_page():
        return render_template("products/add.html")

    @app.route("/products/edit/<int:product_id>")
    @login_required
    def edit_product_page(product_id):
        return render_template(
            "products/edit.html",
            product_id=product_id
        )

    # Supplier Management webpages
    @app.route("/suppliers")
    @login_required
    def suppliers_page():
        return render_template("suppliers/list.html")

    @app.route("/suppliers/add")
    @login_required
    def add_supplier_page():
        return render_template("suppliers/form.html")

    @app.route("/suppliers/edit/<int:supplier_id>")
    @login_required
    def edit_supplier_page(supplier_id):
        return render_template(
            "suppliers/form.html",
            supplier_id=supplier_id
        )

    # Purchase Management webpages
    @app.route("/purchases")
    @login_required
    def purchases_page():
        return render_template("purchases/list.html")

    @app.route("/purchases/add")
    @login_required
    def add_purchase_page():
        return render_template("purchases/form.html")

    # Sales Management webpages
    @app.route("/sales")
    @login_required
    def sales_page():
        return render_template("sales/list.html")

    @app.route("/sales/add")
    @login_required
    def add_sale_page():
        return render_template("sales/add.html")

    # Reports Management webpage
    @app.route("/reports")
    @login_required
    def reports_page():
        return render_template("reports/index.html")

    # User Management webpage (ADMIN only)
    @app.route("/users")
    @login_required
    def users_page():

        if current_user.role != "ADMIN":
            return redirect(url_for("dashboard_page"))

        return render_template("users/list.html")

    # Stock Management webpage
    @app.route("/stock")
    @login_required
    def stock_page():
        return render_template("stock.html")

    # Health check
    @app.route("/api/health")
    def health():

        return jsonify({
            "application": "Inventory Management System",
            "status": "Running"
        }), 200

    # 404 error page
    @app.errorhandler(404)
    def page_not_found(error):

        return render_template("errors/404.html"), 404

    # 500 error page
    @app.errorhandler(500)
    def internal_error(error):

        db.session.rollback()

        return render_template("errors/500.html"), 500

    return app


if __name__ == "__main__":

    app = create_app()

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
