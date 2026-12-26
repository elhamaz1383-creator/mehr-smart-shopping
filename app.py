"""Flask application for Mehr Smart Shopping Assistant."""

import json

from pathlib import Path
from flask import Flask, jsonify, send_from_directory, abort

from database import BASE_DIR, get_connection, initialize_database


# ==========================================
# Flask Application Configuration
# ==========================================

app = Flask(__name__, static_folder=None)

initialize_database()


# ==========================================
# Allowed Public Files
# ==========================================

PUBLIC_FILES = {
    "style.css",
    "theme.css",
    "script.js"
}

ALLOWED_IMAGE_EXTENSIONS = {
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
    ".gif",
    ".ico",
    ".svg"
}


# ==========================================
# Format Product Data
# ==========================================

def format_product(row):

    product = dict(row)

    for field, fallback in (
        ("pros", []),
        ("cons", []),
        ("specifications", {})
    ):

        try:

            product[field] = json.loads(
                product.get(field) or json.dumps(fallback)
            )

        except (TypeError, json.JSONDecodeError):

            product[field] = fallback

    product["isDemo"] = bool(
        product.get("isDemo", True)
    )

    return product


# ==========================================
# Home Page
# ==========================================

@app.get("/")
def home():

    return send_from_directory(
        BASE_DIR,
        "index.html"
    )


# ==========================================
# Get All Products
# ==========================================

@app.get("/api/products")
def get_products():

    with get_connection() as connection:

        rows = connection.execute(
            "SELECT * FROM products ORDER BY id"
        ).fetchall()

    return jsonify([
        format_product(row)
        for row in rows
    ])


# ==========================================
# Get Product by ID
# ==========================================

@app.get("/api/products/<int:product_id>")
def get_product(product_id):

    with get_connection() as connection:

        row = connection.execute(
            "SELECT * FROM products WHERE id = ?",
            (product_id,)
        ).fetchone()

    if row is None:

        return jsonify({
            "error": "محصول پیدا نشد."
        }), 404

    return jsonify(format_product(row))


# ==========================================
# Serve Public CSS and JavaScript Files
# ==========================================

@app.get("/<filename>")
def public_files(filename):

    if filename not in PUBLIC_FILES:

        abort(404)

    return send_from_directory(
        BASE_DIR,
        filename
    )


# ==========================================
# Serve Product Images
# ==========================================
@app.get("/images/<path:filename>")
def product_images(filename):

    extension = Path(filename).suffix.lower()

    if extension not in ALLOWED_IMAGE_EXTENSIONS:
        abort(404)

    return send_from_directory(
        BASE_DIR / "images",
        filename
    )


@app.get("/images_preview/<path:filename>")
def preview_images(filename):

    extension = Path(filename).suffix.lower()

    if extension not in ALLOWED_IMAGE_EXTENSIONS:
        abort(404)

    return send_from_directory(
        BASE_DIR / "images_preview",
        filename
    )
# ==========================================
# Local Development
# ==========================================

if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False
    )