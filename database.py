
import sqlite3
import json
from pathlib import Path
from contextlib import closing

BASE_DIR = Path(__file__).parent
DB_PATH = BASE_DIR / "mehr.db"
JSON_PATH = BASE_DIR / "products.json"

COLUMNS = {
    "id", "name", "brand", "model", "category", "price",
    "image", "description", "pros", "cons",
    "qualityScore", "energyEfficiencyScore", "valueScore", "isDemo"
}


def get_connection():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():
    with closing(get_connection()) as connection:

        existing = connection.execute(
            "PRAGMA table_info(products)"
        ).fetchall()

        existing_columns = {row["name"] for row in existing}

        # Replace the old test table if its structure is incomplete
        if existing and not COLUMNS.issubset(existing_columns):
            connection.execute("DROP TABLE products")

        connection.execute("""
            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY,
                name TEXT NOT NULL,
                brand TEXT,
                model TEXT,
                category TEXT NOT NULL,
                price INTEGER NOT NULL,
                image TEXT,
                description TEXT,
                pros TEXT,
                cons TEXT,
                qualityScore REAL,
                energyEfficiencyScore REAL,
                valueScore REAL,
                isDemo INTEGER
            )
        """)

        count = connection.execute(
            "SELECT COUNT(*) FROM products"
        ).fetchone()[0]

        # Import the JSON catalog only when the database is empty
        if count == 0:
            with open(JSON_PATH, "r", encoding="utf-8") as file:
                products = json.load(file)

            for product in products:
                connection.execute("""
                    INSERT INTO products (
                        id, name, brand, model, category, price,
                        image, description, pros, cons,
                        qualityScore, energyEfficiencyScore,
                        valueScore, isDemo
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    product["id"],
                    product["name"],
                    product["brand"],
                    product["model"],
                    product["category"],
                    product["price"],
                    product["image"],
                    product["description"],
                    json.dumps(product["pros"], ensure_ascii=False),
                    json.dumps(product["cons"], ensure_ascii=False),
                    product["qualityScore"],
                    product["energyEfficiencyScore"],
                    product["valueScore"],
                    int(product["isDemo"])
                ))

        connection.commit()

        print("Mehr database initialized successfully.")
        print("Products in database:", connection.execute(
            "SELECT COUNT(*) FROM products"
        ).fetchone()[0])


if __name__ == "__main__":
    initialize_database()
