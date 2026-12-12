
from models import db


class Sale(db.Model):

    __tablename__ = "sales"

    id = db.Column(
        db.Integer,
        primary_key=True
    )

    invoice_number = db.Column(
        db.String(100),
        unique=True,
        nullable=False
    )

    product_id = db.Column(
        db.Integer,
        db.ForeignKey("products.id"),
        nullable=False
    )

    customer_name = db.Column(
        db.String(150),
        nullable=True
    )

    customer_phone = db.Column(
        db.String(20),
        nullable=True
    )

    quantity = db.Column(
        db.Integer,
        nullable=False
    )

    unit_price = db.Column(
        db.Numeric(10, 2),
        nullable=False
    )

    total_amount = db.Column(
        db.Numeric(12, 2),
        nullable=False
    )

    sale_date = db.Column(
        db.Date,
        nullable=False
    )

    payment_method = db.Column(
        db.String(50),
        nullable=True
    )

    status = db.Column(
        db.String(30),
        nullable=False,
        default="COMPLETED"
    )

    created_at = db.Column(
        db.DateTime,
        server_default=db.func.current_timestamp()
    )

    product = db.relationship("Product")

    def __repr__(self):
        return f"<Sale {self.invoice_number}>"
