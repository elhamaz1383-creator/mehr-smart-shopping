
from flask import Flask, jsonify, send_from_directory, abort
from database import get_connection, initialize_database
from contextlib import closing
import json
from pathlib import Path

BASE_DIR = Path(__file__).parent

app = Flask(__name__, static_folder=None)

initialize_database()


def format_product(row):
    product = dict(row)
    product["pros"] = json.loads(product["pros"] or "[]")
    product["cons"] = json.loads(product["cons"] or "[]")
    product["isDemo"] = bool(product["isDemo"])
    return product


@app.route("/")
def home():
    return send_from_directory(BASE_DIR, "index.html")


@app.route("/api/products")
def get_products():
    with closing(get_connection()) as connection:
        rows = connection.execute(
            "SELECT * FROM products ORDER BY id"
        ).fetchall()

    return jsonify([format_product(row) for row in rows])


@app.route("/api/products/<int:product_id>")
def get_product(product_id):
    with closing(get_connection()) as connection:
        row = connection.execute(
            "SELECT * FROM products WHERE id = ?",
            (product_id,)
        ).fetchone()

    if row is None:
        return jsonify({"error": "Product not found"}), 404

    return jsonify(format_product(row))


@app.route("/<path:filename>")
def serve_files(filename):
    if filename in ("style.css", "script.js") or filename.startswith("images/"):
        return send_from_directory(BASE_DIR, filename)

    abort(404)


if __name__ == "__main__":
    app.run(debug=True)
