
import csv
import json
import io
import urllib.request
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

PRODUCTS_FILE = BASE_DIR / "products.json"
CSV_FILE = BASE_DIR / "products.csv"
CACHE_FILE = BASE_DIR / "prices_cache.csv"
URL_FILE = BASE_DIR / "price_url.txt"


# =====================================
# Export current products to CSV
# =====================================

def export_csv():

    products = json.loads(
        PRODUCTS_FILE.read_text(encoding="utf-8")
    )

    if CSV_FILE.exists():
        print("products.csv already exists.")
        return

    with CSV_FILE.open(
        "w", encoding="utf-8-sig", newline=""
    ) as file:

        writer = csv.writer(file)

        writer.writerow([
            "id", "name", "brand", "model", "price"
        ])

        for p in products:

            writer.writerow([
                p["id"],
                p["name"],
                p["brand"],
                p["model"],
                p["price"]
            ])

    print("CSV created successfully:")
    print(CSV_FILE)


# =====================================
# Validate CSV prices
# =====================================

def parse_prices(content, products):

    reader = csv.DictReader(
        io.StringIO(content)
    )

    if not reader.fieldnames:
        raise ValueError("CSV is empty")

    if not {"id", "price"}.issubset(reader.fieldnames):
        raise ValueError("Missing id or price column")

    expected_ids = {
        int(p["id"]) for p in products
    }

    prices = {}
    seen_ids = set()

    for row_number, row in enumerate(reader, start=2):

        try:

            raw_id = (row.get("id") or "").strip()

            raw_price = (row.get("price") or "").strip()

            # Skip completely empty rows
            if not raw_id and not raw_price:
                continue

            product_id = int(raw_id)

            # Check product ID
            if product_id not in expected_ids:

                print(
                    f"Unknown ID: {product_id} "
                    f"at row {row_number}"
                )

                continue

            # Check duplicate IDs
            if product_id in seen_ids:

                print(
                    f"Duplicate ID: {product_id}"
                )

                continue

            seen_ids.add(product_id)

            # Skip empty prices
            if not raw_price:

                print(
                    f"Empty price: ID {product_id} "
                    f"at row {row_number}"
                )

                continue

            # Remove separators
            raw_price = raw_price.replace(",", "")
            raw_price = raw_price.replace("٬", "")
            raw_price = raw_price.replace(" ", "")

            price = int(raw_price)

            # Validate price
            if price <= 0:

                print(
                    f"Invalid price: ID {product_id}"
                )

                continue

            prices[product_id] = price

        except (ValueError, TypeError):

            print(
                f"Invalid data at row {row_number}: {row}"
            )

            continue

    print(
        f"Valid prices: {len(prices)} "
        f"of {len(expected_ids)} products"
    )

    if not prices:
        raise ValueError("No valid prices found")

    return prices


# =====================================
# Download online prices
# =====================================

def load_prices(products):

    prices = {}

    try:

        if not URL_FILE.exists():

            print("price_url.txt not found.")

            return products

        url = URL_FILE.read_text(
            encoding="utf-8"
        ).strip()

        if not url:

            print("Price URL is empty.")

            return products

        with urllib.request.urlopen(
            url, timeout=15
        ) as response:

            content = response.read().decode(
                "utf-8-sig"
            )

        prices = parse_prices(content, products)

        CACHE_FILE.write_text(
            content, encoding="utf-8"
        )

        print("Online prices loaded successfully.")

    except Exception as error:

        print("Online price error:", error)

        if CACHE_FILE.exists():

            try:

                content = CACHE_FILE.read_text(
                    encoding="utf-8-sig"
                )

                prices = parse_prices(
                    content, products
                )

                print("Using cached prices.")

            except Exception as cache_error:

                print("Cache error:", cache_error)

                prices = {}

    updated_count = 0

    # Apply valid prices only
    for product in products:

        product_id = int(product["id"])

        if product_id in prices:

            product["price"] = prices[product_id]

            updated_count += 1

    print(
        f"Prices updated: {updated_count} "
        f"of {len(products)}"
    )

    return products


# =====================================
# Run export manually
# =====================================

if __name__ == "__main__":

    export_csv()
