
from flask_sqlalchemy import SQLAlchemy

# Initialize database object
db = SQLAlchemy()

# Import all database models
from models.category_model import Category
from models.product_model import Product
from models.supplier_model import Supplier
from models.purchase_model import Purchase
from models.sales_model import Sale
from models.stock_model import Stock
from models.user_model import User
