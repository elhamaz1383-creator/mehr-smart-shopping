
"""SQLite data layer for Mehr Smart Shopping Assistant."""

import json
import sqlite3

from contextlib import contextmanager
from pathlib import Path

from price_feed import load_prices


# ==========================================
# Project Paths
# ==========================================

BASE_DIR = Path(__file__).resolve().parent

DB_PATH = BASE_DIR / "mehr.db"

JSON_PATH = BASE_DIR / "products.json"


# ==========================================
# Database Schema
# ==========================================

COLUMNS = {
    "id": "INTEGER PRIMARY KEY",
    "name": "TEXT NOT NULL",
    "brand": "TEXT NOT NULL",
    "model": "TEXT NOT NULL",
    "category": "TEXT NOT NULL",
    "price": "INTEGER NOT NULL DEFAULT 0",
    "image": "TEXT",
    "description": "TEXT",
    "pros": "TEXT NOT NULL DEFAULT '[]'",
    "cons": "TEXT NOT NULL DEFAULT '[]'",
    "qualityScore": "REAL NOT NULL DEFAULT 0",
    "energyEfficiencyScore": "REAL NOT NULL DEFAULT 0",
    "valueScore": "REAL NOT NULL DEFAULT 0",
    "energyClass": "TEXT",
    "qualityStars": "INTEGER",
    "valueStars": "INTEGER",
    "specifications": "TEXT NOT NULL DEFAULT '{}'",
    "isDemo": "INTEGER NOT NULL DEFAULT 1",
    "dataNotice": "TEXT"
}


# ==========================================
# Database Connection
# ==========================================

@contextmanager
def get_connection():

    connection = sqlite3.connect(DB_PATH)

    connection.row_factory = sqlite3.Row

    connection.execute("PRAGMA foreign_keys = ON")

    try:

        yield connection

        connection.commit()

    except Exception:

        connection.rollback()

        raise

    finally:

        connection.close()


# ==========================================
# Create and Update Database Schema
# ==========================================

def _ensure_schema(connection):

    definitions = ", ".join(
        f'"{name}" {definition}'
        for name, definition in COLUMNS.items()
    )

    connection.execute(
        f"CREATE TABLE IF NOT EXISTS products ({definitions})"
    )

    existing = {
        row["name"]
        for row in connection.execute(
            "PRAGMA table_info(products)"
        )
    }

    for name, definition in COLUMNS.items():

        if name not in existing:

            safe_definition = (
                definition
                .replace("PRIMARY KEY", "")
                .replace("NOT NULL", "")
            )

            connection.execute(
                f'ALTER TABLE products ADD COLUMN '
                f'"{name}" {safe_definition}'
            )


# ==========================================
# Serialize Product Data
# ==========================================

def _serialize_product(product):

    return {

        "id": int(product["id"]),

        "name": str(product.get("name", "")),

        "brand": str(product.get("brand", "")),

        "model": str(product.get("model", "")),

        "category": str(product.get("category", "")),

        "price": int(product.get("price", 0)),

        "image": product.get("image", ""),

        "description": product.get("description", ""),

        "pros": json.dumps(
            product.get("pros", []),
            ensure_ascii=False
        ),

        "cons": json.dumps(
            product.get("cons", []),
            ensure_ascii=False
        ),

        "qualityScore": float(
            product.get("qualityScore", 0)
        ),

        "energyEfficiencyScore": float(
            product.get("energyEfficiencyScore", 0)
        ),

        "valueScore": float(
            product.get("valueScore", 0)
        ),

        "energyClass": product.get("energyClass", ""),

        "qualityStars": int(
            product.get(
                "qualityStars",
                round(
                    float(product.get("qualityScore", 0)) / 2
                )
            )
        ),

        "valueStars": int(
            product.get(
                "valueStars",
                round(
                    float(product.get("valueScore", 0)) / 2
                )
            )
        ),

        "specifications": json.dumps(
            product.get("specifications", {}),
            ensure_ascii=False
        ),

        "isDemo": 1 if product.get("isDemo", True) else 0,

        "dataNotice": product.get("dataNotice", "")
    }


# ==========================================
# Initialize Database
# ==========================================

def initialize_database():

    # Check local products file

    if not JSON_PATH.exists():

        raise FileNotFoundError(
            f"فایل محصولات پیدا نشد: {JSON_PATH}"
        )

    # Read original product information

    products = json.loads(
        JSON_PATH.read_text(encoding="utf-8")
    )

    # Validate product structure

    if not isinstance(products, list):

        raise ValueError(
            "ساختار products.json باید یک آرایه باشد."
        )

    # ======================================
    # NEW: Load Online Prices
    # ======================================

    products = load_prices(products)

    # ======================================
    # Synchronize Products With SQLite
    # ======================================

    with get_connection() as connection:

        _ensure_schema(connection)

        names = list(COLUMNS.keys())

        placeholders = ", ".join(
            "?" for _ in names
        )

        updates = ", ".join(
            f'"{name}"=excluded."{name}"'
            for name in names
            if name != "id"
        )

        sql = f"""
            INSERT INTO products
            (
                {", ".join(f'"{name}"' for name in names)}
            )
            VALUES ({placeholders})

            ON CONFLICT(id)
            DO UPDATE SET {updates}
        """

        for product in products:

            row = _serialize_product(product)

            connection.execute(
                sql,
                [row[name] for name in names]
            )

        connection.commit()

    print(
        f"Mehr database ready: "
        f"{len(products)} products synchronized."
    )
