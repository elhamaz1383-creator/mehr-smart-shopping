"use strict";

/* =========================================
   1. دریافت عناصر صفحه
========================================= */

const $ = id => document.getElementById(id);

const productList = $("productList");
const searchInput = $("searchInput");

const advisorModal = $("advisorModal");
const advisorForm = $("advisorForm");
const budgetInput = $("budget");
const budgetWords = $("budgetWords");
const categorySearchSettings = $("categorySearchSettings");

const comparisonSection = $("comparisonSection");
const comparisonList = $("comparisonList");

const budgetSection = $("budgetSection");
const cartList = $("cartList");
const cartEmpty = $("cartEmpty");
const cartCount = $("cartCount");

const budgetWarning = $("budgetWarning");
const budgetWarningText = $("budgetWarningText");
const showAlternativesButton = $("showAlternatives");
const cancelBudgetButton = $("cancelBudgetIncrease");

const alternativesSection = $("alternativesSection");
const alternativesList = $("alternativesList");

const extraSuggestionsSection = $("extraSuggestionsSection");
const extraSuggestionsList = $("extraSuggestionsList");

const initialBudgetElement = $("initialBudget");
const totalCostElement = $("totalCost");
const remainingBudgetElement = $("remainingBudget");
const budgetPercentageElement = $("budgetPercentage");
const budgetProgressBar = $("budgetProgressBar");
const budgetMessage = $("budgetMessage");

const finalTotal = $("finalTotal");
const finalRemaining = $("finalRemaining");

const detailsModal = $("detailsModal");
const detailsBody = $("detailsBody");

const categoryIcons = {
    "یخچال": "🧊",
    "لباسشویی": "🫧",
    "اجاق گاز": "🍳",
    "جاروبرقی": "🧹",
    "ظرفشویی": "🍽️",
    "مایکروویو": "🍲"
};

/* =========================================
   2. متغیرهای اصلی برنامه
========================================= */

let products = [];
let selectedCategories = [];
let categorySettings = {};
let cart = [];
let initialBudget = 0;

let currentSearchQuery = "";
let pendingOverBudgetProduct = null;

/* =========================================
   3. توابع عمومی
========================================= */

function normalizeText(value) {
    return String(value ?? "")
        .trim()
        .replace(/\s+/g, " ")
        .replace(/ي/g, "ی")
        .replace(/ك/g, "ک")
        .toLocaleLowerCase("fa-IR");
}

function toEnglishDigits(value) {
    return String(value)
        .replace(/[۰-۹]/g, digit => "۰۱۲۳۴۵۶۷۸۹".indexOf(digit))
        .replace(/[٠-٩]/g, digit => "٠١٢٣٤٥٦٧٨٩".indexOf(digit));
}

function parseMoney(value) {
    const cleaned = toEnglishDigits(value)
        .replace(/[,\s٬]/g, "")
        .replace(/[^\d]/g, "");

    return Number(cleaned) || 0;
}

/* نمایش عدد با جداکننده سه‌رقمی فارسی */
function formatInputMoney(value) {
    const amount = parseMoney(value);

    if (!amount) {
        return "";
    }

    return amount.toLocaleString("fa-IR");
}

function formatPrice(value) {
    return Number(value || 0).toLocaleString("fa-IR") + " تومان";
}

function findProduct(productId) {
    return products.find(product => product.id === Number(productId));
}

function calculateTotal() {
    return cart.reduce((total, product) => total + product.price, 0);
}

function getRemainingBudget() {
    return initialBudget - calculateTotal();
}

function getProductIcon(product) {
    return categoryIcons[product.category] || "🏠";
}

/* =========================================
   4. تبدیل عدد به حروف فارسی
========================================= */

function numberToPersianWords(number) {
    if (!Number.isFinite(number) || number <= 0) {
        return "";
    }

    const ones = [
        "", "یک", "دو", "سه", "چهار",
        "پنج", "شش", "هفت", "هشت", "نه"
    ];

    const teens = [
        "ده", "یازده", "دوازده", "سیزده", "چهارده",
        "پانزده", "شانزده", "هفده", "هجده", "نوزده"
    ];

    const tens = [
        "", "", "بیست", "سی", "چهل",
        "پنجاه", "شصت", "هفتاد", "هشتاد", "نود"
    ];

    const hundreds = [
        "", "صد", "دویست", "سیصد", "چهارصد",
        "پانصد", "ششصد", "هفتصد", "هشتصد", "نهصد"
    ];

    function under1000(value) {
        const parts = [];

        const hundred = Math.floor(value / 100);
        const remainder = value % 100;

        if (hundred) {
            parts.push(hundreds[hundred]);
        }

        if (remainder >= 10 && remainder < 20) {
            parts.push(teens[remainder - 10]);
        } else {
            const ten = Math.floor(remainder / 10);
            const one = remainder % 10;

            if (ten) parts.push(tens[ten]);
            if (one) parts.push(ones[one]);
        }

        return parts.join(" و ");
    }

    const units = ["", "هزار", "میلیون", "میلیارد", "تریلیون"];
    const parts = [];

    let unitIndex = 0;
    let remaining = Math.floor(number);

    while (remaining > 0 && unitIndex < units.length) {
        const group = remaining % 1000;

        if (group > 0) {
            const groupText = under1000(group);

            parts.unshift(
                groupText + (units[unitIndex] ? " " + units[unitIndex] : "")
            );
        }

        remaining = Math.floor(remaining / 1000);
        unitIndex++;
    }

    return parts.join(" و ") + " تومان";
}


/* =========================================
   5. دریافت اطلاعات محصولات از دیتابیس
========================================= */

async function loadProducts() {
    try {
        const response = await fetch("/api/products");

        if (!response.ok) {
            throw new Error(`خطا در دریافت محصولات: HTTP ${response.status}`);
        }

        const data = await response.json();

        if (!Array.isArray(data) || data.length === 0) {
            throw new Error("اطلاعات محصولات معتبر نیست.");
        }

        products = data;

        displayProducts(products);
        restoreStateAfterLoad();

    } catch (error) {
        console.error("خطا در دریافت محصولات از دیتابیس:", error);

        if (el.productList) {
            el.productList.innerHTML = `
                <p class="loading-message">
                    دریافت محصولات از دیتابیس انجام نشد.
                    سرور مِهر را بررسی کن.
                </p>
            `;
        }
    }
}

/* =========================================
   6. ساخت تصویر محصول
========================================= */

function createProductVisual(product) {
    const fallback = document.createElement("div");

    fallback.className = "product-icon";
    fallback.textContent = getProductIcon(product);

    if (!product.image) {
        return fallback;
    }

    const image = document.createElement("img");

    image.className = "product-image";
    image.src = product.image;
    image.alt = product.name;
    image.loading = "lazy";

    image.onerror = function () {
        image.replaceWith(fallback);
    };

    return image;
}

/* =========================================
   7. نمایش کاتالوگ محصولات
========================================= */

function displayProducts(items) {
    productList.replaceChildren();

    if (items.length === 0) {
        const message = document.createElement("p");
        message.className = "loading-message";
        message.textContent = "محصولی با این مشخصات پیدا نشد.";

        productList.appendChild(message);
        return;
    }

    items.forEach(product => {
        const card = document.createElement("article");
        card.className = "product-card";

        const category = document.createElement("span");
        category.className = "category";
        category.textContent = product.category;

        const title = document.createElement("h3");
        title.textContent = product.name;

        const brand = document.createElement("p");
        brand.textContent = "برند: " + product.brand;

        const model = document.createElement("p");
        model.textContent = "مدل: " + product.model;

        const price = document.createElement("strong");
        price.className = "product-price";
        price.textContent = formatPrice(product.price);

        const button = document.createElement("button");
        button.type = "button";
        button.className = "details-button";
        button.textContent = "مشاهده جزئیات";

        button.addEventListener("click", function () {
            showProductDetails(product);
        });

        card.append(
            createProductVisual(product),
            category,
            title,
            brand,
            model,
            price,
            button
        );

        productList.appendChild(card);
    });
}

/* =========================================
   8. جست‌وجوی عمومی کاتالوگ
========================================= */

searchInput.addEventListener("input", function () {
    currentSearchQuery = normalizeText(searchInput.value);

    const filtered = products.filter(product => {
        return (
            normalizeText(product.name).includes(currentSearchQuery) ||
            normalizeText(product.brand).includes(currentSearchQuery) ||
            normalizeText(product.model).includes(currentSearchQuery) ||
            normalizeText(product.category).includes(currentSearchQuery)
        );
    });

    displayProducts(filtered);
});

/* =========================================
   9. باز و بسته کردن پنجره مشاوره
========================================= */

function showAdvisor() {
    advisorModal.hidden = false;
    document.body.style.overflow = "hidden";
    renderCategorySettings();
}

function hideAdvisor() {
    advisorModal.hidden = true;
    document.body.style.overflow = "";
}

$("openAdvisor").addEventListener("click", showAdvisor);
$("startAdvisor").addEventListener("click", showAdvisor);
$("closeAdvisor").addEventListener("click", hideAdvisor);

advisorModal.addEventListener("click", function (event) {
    if (event.target === advisorModal) {
        hideAdvisor();
    }
});

document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
        if (!advisorModal.hidden) hideAdvisor();
        if (!detailsModal.hidden) hideDetails();
    }
});

/* =========================================
   10. به‌روزرسانی مبلغ و حروف بودجه
========================================= */

budgetInput.addEventListener("input", function () {
    const amount = parseMoney(budgetInput.value);

    budgetWords.textContent = amount
        ? numberToPersianWords(amount)
        : "";
});

/* =========================================
   11. تشخیص دسته‌های انتخاب‌شده
========================================= */

function getCheckedCategories() {
    return Array.from(
        advisorForm.querySelectorAll('input[name="products"]:checked')
    ).map(input => input.value);
}

advisorForm.querySelectorAll('input[name="products"]').forEach(input => {
    input.addEventListener("change", renderCategorySettings);
});

/* =========================================
   12. ساخت تنظیمات مستقل برای هر دسته
========================================= */

function renderCategorySettings() {
    const categories = getCheckedCategories();

    categorySearchSettings.replaceChildren();

    if (categories.length === 0) {
        const message = document.createElement("p");
        message.className = "settings-placeholder";
        message.textContent = "ابتدا حداقل یک دسته کالا انتخاب کن.";

        categorySearchSettings.appendChild(message);
        return;
    }

    categories.forEach(category => {
        if (!categorySettings[category]) {
            categorySettings[category] = {
                method: "price",
                brand: "",
                minPrice: "",
                maxPrice: "",
                priority: "value"
            };
        }

        const setting = categorySettings[category];

        const card = document.createElement("div");
        card.className = "category-setting-card";

        const title = document.createElement("div");
        title.className = "category-setting-title";
        title.textContent = getProductIcon({ category }) + " " + category;

        const methodOptions = document.createElement("div");
        methodOptions.className = "method-options";

        methodOptions.innerHTML = `
            <label class="method-option">
                <input
                    type="radio"
                    name="method-${safeName(category)}"
                    value="brand"
                    ${setting.method === "brand" ? "checked" : ""}
                >
                <span>🏷 جست‌وجو بر اساس برند</span>
            </label>

            <label class="method-option">
                <input
                    type="radio"
                    name="method-${safeName(category)}"
                    value="price"
                    ${setting.method === "price" ? "checked" : ""}
                >
                <span>💰 جست‌وجو بر اساس قیمت</span>
            </label>
        `;

        const fields = document.createElement("div");
        fields.className = "setting-fields";

        if (setting.method === "brand") {
            const brands = getBrandsForCategory(category);

            fields.innerHTML = `
                <div class="setting-field setting-field-full">
                    <label for="brand-${safeName(category)}">
                        برند موردنظر
                    </label>

                    <select
                        class="form-select"
                        id="brand-${safeName(category)}"
                        data-setting-category="${category}"
                        data-setting-field="brand"
                    >
                        <option value="">انتخاب برند</option>

                        ${brands.map(brand => `
                            <option
                                value="${escapeHTML(brand)}"
                                ${setting.brand === brand ? "selected" : ""}
                            >
                                ${escapeHTML(brand)}
                            </option>
                        `).join("")}
                    </select>
                </div>
            `;
        } else {
            fields.innerHTML = `
                <div class="setting-field">
                    <label for="min-${safeName(category)}">
                        حداقل قیمت (تومان)
                    </label>

                    <input
                        class="price-input"
                        type="text"
                        inputmode="numeric"
                        autocomplete="off"
                        id="min-${safeName(category)}"
                        placeholder="مثلاً ۲۰٬۰۰۰٬۰۰۰"
                        value="${setting.minPrice ? formatInputMoney(setting.minPrice) : ""}"
                        data-setting-category="${category}"
                        data-setting-field="minPrice"
                    >

                    <small
                        class="price-words"
                        id="min-words-${safeName(category)}"
                        aria-live="polite"
                    >${setting.minPrice ? numberToPersianWords(Number(setting.minPrice)) : ""}</small>
                </div>

                <div class="setting-field">
                    <label for="max-${safeName(category)}">
                        حداکثر قیمت (تومان)
                    </label>

                    <input
                        class="price-input"
                        type="text"
                        inputmode="numeric"
                        autocomplete="off"
                        id="max-${safeName(category)}"
                        placeholder="مثلاً ۵۰٬۰۰۰٬۰۰۰"
                        value="${setting.maxPrice ? formatInputMoney(setting.maxPrice) : ""}"
                        data-setting-category="${category}"
                        data-setting-field="maxPrice"
                    >

                    <small
                        class="price-words"
                        id="max-words-${safeName(category)}"
                        aria-live="polite"
                    >${setting.maxPrice ? numberToPersianWords(Number(setting.maxPrice)) : ""}</small>
                </div>

                <div class="setting-field setting-field-full">
                    <label>مهم‌ترین اولویت در انتخاب</label>

                    <div class="priority-options">
                        <label class="priority-option">
                            <input
                                type="radio"
                                name="priority-${safeName(category)}"
                                value="quality"
                                ${setting.priority === "quality" ? "checked" : ""}
                            >
                            <span>⭐ کیفیت و دوام</span>
                        </label>

                        <label class="priority-option">
                            <input
                                type="radio"
                                name="priority-${safeName(category)}"
                                value="energy"
                                ${setting.priority === "energy" ? "checked" : ""}
                            >
                            <span>⚡ بهره‌وری انرژی</span>
                        </label>

                        <label class="priority-option">
                            <input
                                type="radio"
                                name="priority-${safeName(category)}"
                                value="value"
                                ${setting.priority === "value" ? "checked" : ""}
                            >
                            <span>💰 ارزش خرید</span>
                        </label>
                    </div>
                </div>
            `;
        }

        card.append(title, methodOptions, fields);
        categorySearchSettings.appendChild(card);
    });

    categorySearchSettings
        .querySelectorAll(".method-option input")
        .forEach(input => {
            input.addEventListener("change", function () {
                const category = getCategoryFromName(input.name);

                if (!category) return;

                categorySettings[category].method = input.value;
                renderCategorySettings();
            });
        });

    categorySearchSettings
        .querySelectorAll("[data-setting-field]")
        .forEach(input => {
            input.addEventListener("input", updateSettingFromInput);
            input.addEventListener("change", updateSettingFromInput);

            input.addEventListener("blur", function () {
                const field = input.dataset.settingField;

                if (field !== "minPrice" && field !== "maxPrice") {
                    return;
                }

                const amount = parseMoney(input.value);

                input.value = amount
                    ? formatInputMoney(amount)
                    : "";
            });
        });

    categorySearchSettings
        .querySelectorAll(".priority-option input")
        .forEach(input => {
            input.addEventListener("change", function () {
                const category = getCategoryFromName(input.name);

                if (category) {
                    categorySettings[category].priority = input.value;
                }
            });
        });
}

function safeName(value) {
    return Array.from(String(value))
        .map(char => char.codePointAt(0).toString(16))
        .join("-");
}

function getCategoryFromName(name) {
    const prefix = name.startsWith("method-")
        ? "method-"
        : "priority-";

    const encoded = name.slice(prefix.length);

    return Object.keys(categorySettings).find(
        category => safeName(category) === encoded
    );
}

/* ذخیره قیمت به شکل عدد خام و به‌روزرسانی مبلغ حروفی */
function updateSettingFromInput(event) {
    const category = event.target.dataset.settingCategory;
    const field = event.target.dataset.settingField;

    if (!category || !field || !categorySettings[category]) {
        return;
    }

    if (field === "minPrice" || field === "maxPrice") {
        const amount = parseMoney(event.target.value);

        categorySettings[category][field] =
            amount > 0 ? String(amount) : "";

        const wordId = field === "minPrice"
            ? `min-words-${safeName(category)}`
            : `max-words-${safeName(category)}`;

        const wordElement = $(wordId);

        if (wordElement) {
            wordElement.textContent = amount
                ? numberToPersianWords(amount)
                : "";
        }
    } else {
        categorySettings[category][field] = event.target.value;
    }
}

function getBrandsForCategory(category) {
    return [...new Set(
        products
            .filter(product => product.category === category)
            .map(product => product.brand)
    )].sort((a, b) => a.localeCompare(b, "fa"));
}

/* =========================================
   13. جلوگیری از تزریق متن در HTML
========================================= */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

/* =========================================
   14. محاسبه امتیاز بر اساس اولویت
========================================= */

function getWeightedScore(product, priority) {
    const quality = Number(product.qualityScore || 0);
    const energy = Number(product.energyEfficiencyScore || 0);
    const value = Number(product.valueScore || 0);

    const weights = {
        quality: {
            quality: 0.60,
            energy: 0.20,
            value: 0.20
        },
        energy: {
            quality: 0.20,
            energy: 0.60,
            value: 0.20
        },
        value: {
            quality: 0.20,
            energy: 0.20,
            value: 0.60
        }
    };

    const selectedWeights = weights[priority] || weights.value;

    return (
        quality * selectedWeights.quality +
        energy * selectedWeights.energy +
        value * selectedWeights.value
    );
}

/* =========================================
   15. فیلتر و رتبه‌بندی محصولات هر دسته
========================================= */

function getProductsForCategory(category) {
    const setting = categorySettings[category] || {
        method: "price",
        priority: "value"
    };

    let result = products.filter(
        product => product.category === category
    );

    if (setting.method === "brand") {
        if (setting.brand) {
            result = result.filter(
                product => product.brand === setting.brand
            );
        }

        return result.sort((a, b) => a.price - b.price);
    }

    const minPrice = setting.minPrice === ""
        ? 0
        : Number(setting.minPrice);

    const maxPrice = setting.maxPrice === ""
        ? Infinity
        : Number(setting.maxPrice);

    result = result.filter(product =>
        product.price >= minPrice &&
        product.price <= maxPrice
    );

    result.sort((a, b) =>
        getWeightedScore(b, setting.priority) -
        getWeightedScore(a, setting.priority)
    );

    return result;
}

/* =========================================
   16. شروع برنامه خرید
========================================= */

advisorForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const enteredBudget = parseMoney(budgetInput.value);

    if (!enteredBudget || enteredBudget <= 0) {
        alert("لطفاً بودجه معتبر و بزرگ‌تر از صفر وارد کن.");
        return;
    }

    const categories = getCheckedCategories();

    if (categories.length === 0) {
        alert("لطفاً حداقل یک دسته‌بندی انتخاب کن.");
        return;
    }

    for (const category of categories) {
        const setting = categorySettings[category];

        if (!setting) {
            alert("تنظیمات دسته " + category + " کامل نیست.");
            return;
        }

        if (setting.method === "brand" && !setting.brand) {
            alert("لطفاً برند موردنظر برای " + category + " را انتخاب کن.");
            return;
        }

        if (setting.method === "price") {
            const min = setting.minPrice === ""
                ? 0
                : Number(setting.minPrice);

            const max = setting.maxPrice === ""
                ? Infinity
                : Number(setting.maxPrice);

            if (min < 0 || max < 0 || min > max) {
                alert("محدوده قیمت " + category + " معتبر نیست.");
                return;
            }
        }

        const matchingProducts = getProductsForCategory(category);

        if (matchingProducts.length === 0) {
            alert(
                "برای " + category +
                " با تنظیمات انتخاب‌شده محصولی پیدا نشد. " +
                "محدوده قیمت یا برند را تغییر بده."
            );
            return;
        }
    }

    initialBudget = enteredBudget;
    selectedCategories = categories;

    cart = [];
    pendingOverBudgetProduct = null;

    budgetWarning.hidden = true;
    alternativesSection.hidden = true;
    extraSuggestionsSection.hidden = true;

    renderComparisons();
    updateBudgetDashboard();

    comparisonSection.hidden = false;
    budgetSection.hidden = false;

    hideAdvisor();

    comparisonSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
});

/* =========================================
   17. ساخت کارت مقایسه محصولات
========================================= */

function renderComparisons() {
    comparisonList.replaceChildren();

    selectedCategories.forEach(category => {
        const categoryProducts = getProductsForCategory(category);

        const group = document.createElement("div");
        group.className = "comparison-group";

        const heading = document.createElement("h3");
        heading.textContent =
            getProductIcon({ category }) + " مقایسه " + category;

        const methodInfo = document.createElement("p");
        methodInfo.className = "field-hint";

        const setting = categorySettings[category];

        methodInfo.textContent = setting.method === "brand"
            ? "روش جست‌وجو: برند " + setting.brand
            : "روش جست‌وجو: محدوده قیمت و اولویت " +
                getPriorityTitle(setting.priority);

        const grid = document.createElement("div");
        grid.className = "comparison-grid";

        categoryProducts.forEach((product, index) => {
            grid.appendChild(
                createComparisonCard(product, index, setting)
            );
        });

        group.append(heading, methodInfo, grid);
        comparisonList.appendChild(group);
    });

    updateSelectedCardStyles();
}

function getPriorityTitle(priority) {
    const titles = {
        quality: "کیفیت و دوام",
        energy: "بهره‌وری انرژی",
        value: "ارزش خرید"
    };

    return titles[priority] || "ارزش خرید";
}

function createComparisonCard(product, index, setting) {
    const card = document.createElement("article");

    card.className = "comparison-card";
    card.dataset.productId = product.id;

    const badge = document.createElement("span");
    badge.className = "price-badge balanced";

    if (setting.method === "price") {
        badge.textContent = index === 0
            ? "بالاترین امتیاز در اولویت تو"
            : "رتبه " + (index + 1);
    } else {
        badge.textContent = "برند انتخابی تو";
    }

    const title = document.createElement("h3");
    title.textContent = product.name;

    const brand = document.createElement("p");
    brand.textContent =
        "برند: " + product.brand + " | مدل: " + product.model;

    const description = document.createElement("p");
    description.className = "comparison-description";
    description.textContent = product.description;

    const price = document.createElement("div");
    price.className = "comparison-price";
    price.textContent = formatPrice(product.price);

    const scores = document.createElement("div");
    scores.className = "product-scores";

    scores.innerHTML = `
        <p>کیفیت و دوام: <strong>${product.qualityScore}/۱۰</strong></p>
        <p>بهره‌وری انرژی: <strong>${product.energyEfficiencyScore}/۱۰</strong></p>
        <p>ارزش خرید: <strong>${product.valueScore}/۱۰</strong></p>
    `;

    const points = document.createElement("ul");
    points.className = "product-points";

    (product.pros || []).forEach(item => {
        const li = document.createElement("li");
        li.className = "pros";
        li.textContent = item;
        points.appendChild(li);
    });

    (product.cons || []).forEach(item => {
        const li = document.createElement("li");
        li.className = "cons";
        li.textContent = item;
        points.appendChild(li);
    });

    const detailsButton = document.createElement("button");
    detailsButton.type = "button";
    detailsButton.className = "details-button";
    detailsButton.textContent = "مشاهده جزئیات بیشتر";

    detailsButton.addEventListener("click", () => {
        showProductDetails(product);
    });

    const selectButton = document.createElement("button");
    selectButton.type = "button";
    selectButton.className = "select-product-button";
    selectButton.textContent = "انتخاب این مدل";

    selectButton.addEventListener("click", () => {
        selectProduct(product);
    });

    card.append(
        createProductVisual(product),
        badge,
        title,
        brand,
        description,
        price,
        scores,
        points,
        detailsButton,
        selectButton
    );

    return card;
}

/* =========================================
   18. انتخاب محصول و کنترل بودجه
========================================= */

function selectProduct(product) {
    const otherProductsCost = cart
        .filter(item => item.category !== product.category)
        .reduce((total, item) => total + item.price, 0);

    const newTotal = otherProductsCost + product.price;

    if (newTotal > initialBudget) {
        pendingOverBudgetProduct = product;

        const requiredDifference = newTotal - initialBudget;

        budgetWarningText.textContent =
            "با انتخاب " + product.name +
            " مجموع هزینه سبد به " + formatPrice(newTotal) +
            " می‌رسد و " + formatPrice(requiredDifference) +
            " بیشتر از بودجه فعلی خواهد بود. " +
            "می‌توانی گزینه‌های ارزان‌تر را بررسی کنی.";

        budgetWarning.hidden = false;
        alternativesSection.hidden = true;

        budgetWarning.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

        return;
    }

    addProductToCart(product);

    budgetWarning.hidden = true;
    alternativesSection.hidden = true;
    pendingOverBudgetProduct = null;
}

/* =========================================
   19. پیشنهاد گزینه‌های ارزان‌تر
========================================= */

showAlternativesButton.addEventListener("click", renderAlternatives);

cancelBudgetButton.addEventListener("click", function () {
    pendingOverBudgetProduct = null;
    budgetWarning.hidden = true;
});

function renderAlternatives() {
    if (!pendingOverBudgetProduct) {
        return;
    }

    const target = pendingOverBudgetProduct;

    const otherProductsCost = cart
        .filter(item => item.category !== target.category)
        .reduce((total, item) => total + item.price, 0);

    const affordableLimit = initialBudget - otherProductsCost;

    const alternatives = products
        .filter(product =>
            product.category === target.category &&
            product.id !== target.id &&
            product.price <= affordableLimit
        )
        .sort((a, b) => b.price - a.price);

    alternativesList.replaceChildren();

    if (alternatives.length === 0) {
        const message = document.createElement("p");
        message.className = "loading-message";
        message.textContent =
            "با بودجه فعلی، گزینه ارزان‌تری برای این دسته پیدا نشد. " +
            "می‌توانی یکی از محصولات سبد را تغییر دهی.";

        alternativesList.appendChild(message);
    } else {
        alternatives.forEach(product => {
            const card = document.createElement("article");
            card.className = "alternative-card";

            const title = document.createElement("h4");
            title.textContent = product.name + " - " + product.model;

            const brand = document.createElement("p");
            brand.textContent = "برند: " + product.brand;

            const price = document.createElement("strong");
            price.textContent = formatPrice(product.price);

            const button = document.createElement("button");
            button.type = "button";
            button.textContent = "جایگزینی با این مدل";

            button.addEventListener("click", function () {
                addProductToCart(product);
                pendingOverBudgetProduct = null;
                budgetWarning.hidden = true;
                alternativesSection.hidden = true;
            });

            card.append(title, brand, price, button);
            alternativesList.appendChild(card);
        });
    }

    alternativesSection.hidden = false;

    alternativesSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

/* =========================================
   20. افزودن یا جایگزینی محصول در سبد
========================================= */

function addProductToCart(product) {
    cart = cart.filter(
        item => item.category !== product.category
    );

    cart.push(product);

    updateBudgetDashboard();
    updateSelectedCardStyles();
}

/* =========================================
   21. حذف محصول از سبد
========================================= */

function removeProduct(productId) {
    cart = cart.filter(
        item => item.id !== Number(productId)
    );

    updateBudgetDashboard();
    updateSelectedCardStyles();
}

/* =========================================
   22. نمایش محصولات داخل سبد
========================================= */

function renderCart() {
    cartList.replaceChildren();

    cartEmpty.hidden = cart.length > 0;

    cartCount.textContent =
        cart.length.toLocaleString("fa-IR") + " محصول";

    cart.forEach(product => {
        const item = document.createElement("div");
        item.className = "cart-item";

        const info = document.createElement("div");
        info.className = "cart-item-info";

        const title = document.createElement("strong");
        title.textContent = product.name;

        const details = document.createElement("span");
        details.textContent =
            product.category + " | " +
            product.brand + " | " +
            product.model;

        info.append(title, details);

        const price = document.createElement("strong");
        price.className = "cart-item-price";
        price.textContent = formatPrice(product.price);

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "remove-cart-button";
        removeButton.textContent = "حذف از سبد";

        removeButton.addEventListener("click", function () {
            removeProduct(product.id);
        });

        item.append(info, price, removeButton);
        cartList.appendChild(item);
    });
}

/* =========================================
   23. به‌روزرسانی ظاهر کارت‌های انتخاب‌شده
========================================= */

function updateSelectedCardStyles() {
    document.querySelectorAll(".comparison-card").forEach(card => {
        const productId = Number(card.dataset.productId);

        const selected = cart.some(
            product => product.id === productId
        );

        card.classList.toggle("selected", selected);

        const oldLabel = card.querySelector(".selected-label");

        if (oldLabel) {
            oldLabel.remove();
        }

        const button = card.querySelector(".select-product-button");

        if (button) {
            button.textContent = selected
                ? "این مدل در سبد انتخاب شده"
                : "انتخاب این مدل";
        }

        if (selected) {
            const label = document.createElement("span");
            label.className = "selected-label";
            label.textContent = "✓ انتخاب‌شده";

            card.insertBefore(label, card.firstChild);
        }
    });
}

/* =========================================
   24. به‌روزرسانی داشبورد بودجه
========================================= */

function updateBudgetDashboard() {
    const total = calculateTotal();
    const remaining = initialBudget - total;

    initialBudgetElement.textContent = formatPrice(initialBudget);
    totalCostElement.textContent = formatPrice(total);
    remainingBudgetElement.textContent = formatPrice(remaining);

    finalTotal.textContent = formatPrice(total);
    finalRemaining.textContent =
        "بودجه باقی‌مانده: " + formatPrice(remaining);

    const percentage = initialBudget > 0
        ? Math.min((total / initialBudget) * 100, 100)
        : 0;

    budgetPercentageElement.textContent =
        Math.round(percentage).toLocaleString("fa-IR") + "٪";

    budgetProgressBar.style.width = percentage + "%";

    if (total === 0) {
        budgetMessage.textContent =
            "هنوز محصولی به سبد خرید اضافه نشده است.";
    } else if (remaining > 0) {
        budgetMessage.textContent =
            "عالی است! هنوز " + formatPrice(remaining) +
            " از بودجه‌ات باقی مانده است.";
    } else if (remaining === 0) {
        budgetMessage.textContent =
            "بودجه‌ات دقیقاً به اندازه هزینه محصولات انتخاب‌شده است.";
    } else {
        budgetMessage.textContent =
            "هزینه سبد از بودجه اولیه بیشتر شده است.";
    }

    renderCart();
    renderExtraSuggestions();
}

/* =========================================
   25. پیشنهاد دسته‌های تکمیلی
========================================= */

function renderExtraSuggestions() {
    extraSuggestionsList.replaceChildren();

    const remaining = getRemainingBudget();

    const unselectedCategories = Object.keys(categoryIcons).filter(
        category =>
            !selectedCategories.includes(category) &&
            !cart.some(product => product.category === category)
    );

    if (remaining <= 0 || unselectedCategories.length === 0) {
        extraSuggestionsSection.hidden = true;
        return;
    }

    let hasSuggestion = false;

    unselectedCategories.forEach(category => {
        const options = products
            .filter(product =>
                product.category === category &&
                product.price <= remaining
            )
            .sort((a, b) => a.price - b.price);

        if (options.length === 0) return;

        hasSuggestion = true;

        const product = options[0];

        const card = document.createElement("article");
        card.className = "extra-suggestion-card";

        const title = document.createElement("h4");
        title.textContent =
            getProductIcon({ category }) + " " + category;

        const description = document.createElement("p");
        description.textContent =
            "یک گزینه اقتصادی برای تکمیل خریدت: " +
            product.brand + "، " + product.model;

        const price = document.createElement("p");
        price.textContent = formatPrice(product.price);

        const button = document.createElement("button");
        button.type = "button";
        button.textContent = "افزودن به برنامه خرید";

        button.addEventListener("click", function () {
            selectedCategories.push(category);

            categorySettings[category] = {
                method: "price",
                brand: "",
                minPrice: "",
                maxPrice: "",
                priority: "value"
            };

            renderComparisons();
            comparisonSection.hidden = false;

            comparisonSection.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        });

        card.append(title, description, price, button);
        extraSuggestionsList.appendChild(card);
    });

    extraSuggestionsSection.hidden = !hasSuggestion;
}

/* =========================================
   26. نمایش جزئیات محصول
========================================= */

function showProductDetails(product) {
    detailsBody.replaceChildren();

    const image = createProductVisual(product);

    const title = document.createElement("h2");
    title.textContent = product.name;

    const brand = document.createElement("p");
    brand.textContent =
        "برند: " + product.brand + " | مدل: " + product.model;

    const category = document.createElement("p");
    category.textContent = "دسته: " + product.category;

    const price = document.createElement("h3");
    price.className = "detail-price";
    price.textContent = formatPrice(product.price);

    const description = document.createElement("p");
    description.textContent = product.description;

    const scores = document.createElement("p");
    scores.textContent =
        "کیفیت و دوام: " + product.qualityScore + "/۱۰" +
        " | بهره‌وری انرژی: " + product.energyEfficiencyScore + "/۱۰" +
        " | ارزش خرید: " + product.valueScore + "/۱۰";

    const prosTitle = document.createElement("h3");
    prosTitle.textContent = "مزایا";

    const pros = document.createElement("ul");

    (product.pros || []).forEach(text => {
        const li = document.createElement("li");
        li.textContent = text;
        pros.appendChild(li);
    });

    const consTitle = document.createElement("h3");
    consTitle.textContent = "معایب";

    const cons = document.createElement("ul");

    (product.cons || []).forEach(text => {
        const li = document.createElement("li");
        li.textContent = text;
        cons.appendChild(li);
    });

    detailsBody.append(
        image,
        title,
        brand,
        category,
        price,
        description,
        scores,
        prosTitle,
        pros,
        consTitle,
        cons
    );

    detailsModal.hidden = false;
    document.body.style.overflow = "hidden";
}

function hideDetails() {
    detailsModal.hidden = true;

    if (advisorModal.hidden) {
        document.body.style.overflow = "";
    }
}

$("closeDetails").addEventListener("click", hideDetails);

detailsModal.addEventListener("click", function (event) {
    if (event.target === detailsModal) {
        hideDetails();
    }
});

/* =========================================
   27. اجرای اولیه برنامه
========================================= */

loadProducts();