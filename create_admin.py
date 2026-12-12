
from getpass import getpass

from app import create_app
from models import db, User


def create_admin():

    app = create_app()

    with app.app_context():

        # Check whether an ADMIN already exists
        existing_admin = User.query.filter_by(
            role="ADMIN"
        ).first()

        if existing_admin:
            print("An ADMIN account already exists.")
            return

        # Get administrator details
        name = input("Enter admin name: ").strip()
        email = input("Enter admin email: ").strip().lower()

        password = getpass("Enter admin password: ")
        confirm_password = getpass("Confirm admin password: ")

        # Validate input
        if not name or not email:
            print("Error: Name and email are required.")
            return

        if len(password) < 8:
            print("Error: Password must contain at least 8 characters.")
            return

        if password != confirm_password:
            print("Error: Passwords do not match.")
            return

        if User.query.filter_by(email=email).first():
            print("Error: This email is already registered.")
            return

        # Create ADMIN account
        admin = User(
            name=name,
            email=email,
            role="ADMIN",
            is_active=True
        )

        admin.set_password(password)

        try:
            db.session.add(admin)
            db.session.commit()

            print("\nADMIN account created successfully!")
            print("Name:", admin.name)
            print("Email:", admin.email)
            print("Role:", admin.role)

        except Exception as error:
            db.session.rollback()
            print("Error creating ADMIN account:", error)


if __name__ == "__main__":
    create_admin()
