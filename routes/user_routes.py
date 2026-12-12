
from flask import Blueprint, request, jsonify
from flask_login import current_user

from models import db, User
from utils.decorators import admin_required


user_bp = Blueprint(
    "users",
    __name__,
    url_prefix="/api/users"
)


# Convert user object into safe JSON
def user_to_dict(user):

    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "is_active": user.is_active,
        "created_at": (
            user.created_at.isoformat()
            if user.created_at else None
        )
    }


# GET all users
@user_bp.route("/", methods=["GET"])
@admin_required
def get_users():

    users = User.query.order_by(User.id.desc()).all()

    return jsonify({
        "total_users": len(users),
        "users": [user_to_dict(user) for user in users]
    }), 200


# ADD a new user
@user_bp.route("/", methods=["POST"])
@admin_required
def create_user():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "A valid JSON object is required"}), 400

    name = data.get("name")
    email = data.get("email")
    password = data.get("password")
    role = data.get("role", "STAFF")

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
    role = str(role).strip().upper()

    if not name or not email:
        return jsonify({"error": "Name and email cannot be empty"}), 400

    if len(password) < 8:
        return jsonify({
            "error": "Password must contain at least 8 characters"
        }), 400

    if role not in ["ADMIN", "STAFF"]:
        return jsonify({
            "error": "Role must be ADMIN or STAFF"
        }), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"error": "Email already exists"}), 409

    user = User(
        name=name,
        email=email,
        role=role,
        is_active=True
    )

    user.set_password(password)

    try:
        db.session.add(user)
        db.session.commit()

        return jsonify({
            "message": "User created successfully",
            "user": user_to_dict(user)
        }), 201

    except Exception:
        db.session.rollback()
        return jsonify({"error": "Could not create user"}), 500


# GET one user
@user_bp.route("/<int:user_id>", methods=["GET"])
@admin_required
def get_user(user_id):

    user = db.session.get(User, user_id)

    if not user:
        return jsonify({"error": "User not found"}), 404

    return jsonify(user_to_dict(user)), 200


# UPDATE user details
@user_bp.route("/<int:user_id>", methods=["PUT"])
@admin_required
def update_user(user_id):

    user = db.session.get(User, user_id)

    if not user:
        return jsonify({"error": "User not found"}), 404

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "A valid JSON object is required"}), 400

    # Prevent ADMIN from demoting their own account
    if user.id == current_user.id and "role" in data:
        new_role = str(data["role"]).strip().upper()

        if new_role != "ADMIN":
            return jsonify({
                "error": "You cannot change your own ADMIN role"
            }), 403

    if "name" in data:

        if not isinstance(data["name"], str):
            return jsonify({"error": "Invalid name"}), 400

        name = data["name"].strip()

        if not name:
            return jsonify({"error": "Name cannot be empty"}), 400

        user.name = name

    if "email" in data:

        if not isinstance(data["email"], str):
            return jsonify({"error": "Invalid email"}), 400

        email = data["email"].strip().lower()

        if not email:
            return jsonify({"error": "Email cannot be empty"}), 400

        existing_user = User.query.filter(
            User.email == email,
            User.id != user.id
        ).first()

        if existing_user:
            return jsonify({"error": "Email already exists"}), 409

        user.email = email

    if "role" in data:

        role = str(data["role"]).strip().upper()

        if role not in ["ADMIN", "STAFF"]:
            return jsonify({
                "error": "Role must be ADMIN or STAFF"
            }), 400

        user.role = role

    if "password" in data:

        password = data["password"]

        if not isinstance(password, str) or len(password) < 8:
            return jsonify({
                "error": "Password must contain at least 8 characters"
            }), 400

        user.set_password(password)

    try:
        db.session.commit()

        return jsonify({
            "message": "User updated successfully",
            "user": user_to_dict(user)
        }), 200

    except Exception:
        db.session.rollback()
        return jsonify({"error": "Could not update user"}), 500


# ACTIVATE or DEACTIVATE user
@user_bp.route("/<int:user_id>/status", methods=["PATCH"])
@admin_required
def update_user_status(user_id):

    user = db.session.get(User, user_id)

    if not user:
        return jsonify({"error": "User not found"}), 404

    data = request.get_json(silent=True)

    if not isinstance(data, dict) or not isinstance(
        data.get("is_active"), bool
    ):
        return jsonify({
            "error": "Provide is_active as true or false"
        }), 400

    # Prevent ADMIN from deactivating their own account
    if user.id == current_user.id and not data["is_active"]:
        return jsonify({
            "error": "You cannot deactivate your own account"
        }), 403

    user.is_active = data["is_active"]

    try:
        db.session.commit()

        return jsonify({
            "message": "User status updated successfully",
            "user": user_to_dict(user)
        }), 200

    except Exception:
        db.session.rollback()
        return jsonify({"error": "Could not update user status"}), 500


# DELETE user
@user_bp.route("/<int:user_id>", methods=["DELETE"])
@admin_required
def delete_user(user_id):

    user = db.session.get(User, user_id)

    if not user:
        return jsonify({"error": "User not found"}), 404

    # Prevent ADMIN from deleting their own account
    if user.id == current_user.id:
        return jsonify({
            "error": "You cannot delete your own ADMIN account"
        }), 403

    try:
        db.session.delete(user)
        db.session.commit()

        return jsonify({
            "message": "User deleted successfully"
        }), 200

    except Exception:
        db.session.rollback()
        return jsonify({
            "error": "Could not delete user"
        }), 500
