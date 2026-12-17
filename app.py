"""Flask application for Mehr Smart Shopping Assistant."""
import json
from flask import Flask, jsonify, send_from_directory
from database import BASE_DIR, get_connection, initialize_database

app = Flask(__name__, static_folder=None)
initialize_database()


def format_product(row):
    product = dict(row)
    for field, fallback in (("pros", []), ("cons", []), ("specifications", {})):
        try:
            product[field] = json.loads(product.get(field) or json.dumps(fallback))
        except (TypeError, json.JSONDecodeError):
            product[field] = fallback
    product["isDemo"] = bool(product.get("isDemo", True))
    return product


@app.get("/")
def home():
    return send_from_directory(BASE_DIR, "index.html")


@app.get("/api/products")
def get_products():
    with get_connection() as connection:
        rows = connection.execute("SELECT * FROM products ORDER BY id").fetchall()
    return jsonify([format_product(row) for row in rows])


@app.get("/api/products/<int:product_id>")
def get_product(product_id):
    with get_connection() as connection:
        row = connection.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone()
    if row is None:
        return jsonify({"error": "محصول پیدا نشد."}), 404
    return jsonify(format_product(row))


@app.get("/<path:filename>")
def static_files(filename):
    # Only serve files inside the project directory (including style.css, script.js and images).
    return send_from_directory(BASE_DIR, filename)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
