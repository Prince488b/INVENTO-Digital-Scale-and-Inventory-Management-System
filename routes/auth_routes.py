
from flask import Blueprint, request, jsonify
from flask_login import (
    login_user,
    logout_user,
    login_required,
    current_user
)

from models import db, User


auth_bp = Blueprint(
    "auth",
    __name__,
    url_prefix="/api/auth"
)


# Register a new STAFF user
@auth_bp.route("/register", methods=["POST"])
def register():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Valid JSON is required"}), 400

    name = data.get("name")
    email = data.get("email")
    password = data.get("password")

    if not name or not email or not password:
        return jsonify({
            "error": "Name, email and password are required"
        }), 400

    if not isinstance(name, str) or not isinstance(email, str):
        return jsonify({"error": "Invalid name or email"}), 400

    if not isinstance(password, str):
        return jsonify({"error": "Invalid password"}), 400

    name = name.strip()
    email = email.strip().lower()

    if not name or not email:
        return jsonify({
            "error": "Name and email cannot be empty"
        }), 400

    if len(password) < 8:
        return jsonify({
            "error": "Password must contain at least 8 characters"
        }), 400

    if User.query.filter_by(email=email).first():
        return jsonify({
            "error": "Email already registered"
        }), 409

    # Public registration can only create STAFF accounts
    user = User(
        name=name,
        email=email,
        role="STAFF",
        is_active=True
    )

    user.set_password(password)

    try:
        db.session.add(user)
        db.session.commit()

        return jsonify({
            "message": "Registration successful",
            "user": {
                "id": user.id,
                "name": user.name,
                "email": user.email,
                "role": user.role
            }
        }), 201

    except Exception:
        db.session.rollback()

        return jsonify({
            "error": "Registration failed"
        }), 500


# User login
@auth_bp.route("/login", methods=["POST"])
def login():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Valid JSON is required"}), 400

    email = data.get("email")
    password = data.get("password")

    if not email or not password:
        return jsonify({
            "error": "Email and password are required"
        }), 400

    if not isinstance(email, str) or not isinstance(password, str):
        return jsonify({"error": "Invalid credentials"}), 400

    email = email.strip().lower()

    user = User.query.filter_by(email=email).first()

    if not user or not user.check_password(password):
        return jsonify({
            "error": "Incorrect email or password"
        }), 401

    if not user.is_active:
        return jsonify({
            "error": "Your account is inactive"
        }), 403

    login_user(user)

    return jsonify({
        "message": "Login successful",
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role
        }
    }), 200


# User logout
@auth_bp.route("/logout", methods=["POST"])
@login_required
def logout():

    logout_user()

    return jsonify({
        "message": "Logout successful"
    }), 200


# Get currently logged-in user
@auth_bp.route("/me", methods=["GET"])
@login_required
def get_current_user():

    return jsonify({
        "id": current_user.id,
        "name": current_user.name,
        "email": current_user.email,
        "role": current_user.role,
        "is_active": current_user.is_active
    }), 200
