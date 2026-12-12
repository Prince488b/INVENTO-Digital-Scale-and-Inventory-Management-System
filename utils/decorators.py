
from functools import wraps

from flask import jsonify
from flask_login import login_required, current_user


def admin_required(func):

    @wraps(func)
    @login_required
    def wrapper(*args, **kwargs):

        if current_user.role != "ADMIN":
            return jsonify({
                "error": "Access denied. ADMIN permission required."
            }), 403

        return func(*args, **kwargs)

    return wrapper
