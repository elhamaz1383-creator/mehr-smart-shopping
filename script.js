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
let isEditingAdvisor = false;
const STATE_KEY = "mehr-shopping-state-v2";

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
   آیکون‌های بامزه‌ی دسته‌ها (SVG)
========================================= */

function cuteFace(x, y) {
    return `<circle cx="${x - 5}" cy="${y}" r="2.2" fill="#0d2c4a"/><circle cx="${x + 5}" cy="${y}" r="2.2" fill="#0d2c4a"/>` +
        `<path d="M${x - 3.5} ${y + 4.5} q3.5 3.6 7 0" fill="none" stroke="#0d2c4a" stroke-width="1.8" stroke-linecap="round"/>` +
        `<circle cx="${x - 9}" cy="${y + 4}" r="2.4" fill="#ff9fa8" opacity=".75"/><circle cx="${x + 9}" cy="${y + 4}" r="2.4" fill="#ff9fa8" opacity=".75"/>`;
}

const CUTE_ICONS = {
    "یخچال": `<rect x="15" y="5" width="34" height="54" rx="9" fill="#d9f0f5" stroke="#14406a" stroke-width="3"/>
        <path d="M15 23h34" stroke="#14406a" stroke-width="3"/><rect x="41" y="11" width="3.5" height="7" rx="1.7" fill="#1b7f8e"/>
        <rect x="41" y="29" width="3.5" height="10" rx="1.7" fill="#1b7f8e"/>${cuteFace(30, 38)}
        <path d="M22 59v3M42 59v3" stroke="#14406a" stroke-width="3" stroke-linecap="round"/>`,
    "لباسشویی": `<rect x="10" y="6" width="44" height="52" rx="9" fill="#e6ecfb" stroke="#14406a" stroke-width="3"/>
        <path d="M10 20h44" stroke="#14406a" stroke-width="3"/><circle cx="19" cy="13" r="2.4" fill="#e3bd6a"/><circle cx="27" cy="13" r="2.4" fill="#1b7f8e"/>
        <circle cx="32" cy="39" r="15" fill="#bfe5f1" stroke="#14406a" stroke-width="3"/>${cuteFace(32, 36)}
        <circle cx="45" cy="30" r="2" fill="#fff" opacity=".9"/><circle cx="21" cy="47" r="1.6" fill="#fff" opacity=".9"/>`,
    "اجاق گاز": `<rect x="7" y="22" width="50" height="35" rx="8" fill="#fbe9c6" stroke="#14406a" stroke-width="3"/>
        <ellipse cx="19" cy="15" rx="8" ry="3.5" fill="#5a6b78"/><ellipse cx="45" cy="15" rx="8" ry="3.5" fill="#5a6b78"/>
        <path d="M19 12c-2-3 2-4 0-7M45 12c-2-3 2-4 0-7" fill="none" stroke="#e8924a" stroke-width="2" stroke-linecap="round"/>
        <circle cx="16" cy="28" r="2.2" fill="#14406a"/><circle cx="26" cy="28" r="2.2" fill="#14406a"/><circle cx="38" cy="28" r="2.2" fill="#14406a"/><circle cx="48" cy="28" r="2.2" fill="#14406a"/>
        <rect x="13" y="34" width="38" height="18" rx="5" fill="#fff8e8" stroke="#14406a" stroke-width="2.5"/>${cuteFace(32, 42)}`,
    "جاروبرقی": `<ellipse cx="27" cy="44" rx="19" ry="14" fill="#ffd9a8" stroke="#14406a" stroke-width="3"/>
        <circle cx="16" cy="56" r="5" fill="#5a6b78" stroke="#14406a" stroke-width="2"/><circle cx="40" cy="56" r="5" fill="#5a6b78" stroke="#14406a" stroke-width="2"/>
        <path d="M38 36c8-4 12-10 10-20 0-6 4-9 9-8" fill="none" stroke="#14406a" stroke-width="4" stroke-linecap="round"/>
        <rect x="52" y="4" width="9" height="7" rx="2" fill="#1b7f8e" stroke="#14406a" stroke-width="2"/>${cuteFace(26, 42)}`,
    "ظرفشویی": `<rect x="9" y="6" width="46" height="52" rx="9" fill="#dff3ea" stroke="#14406a" stroke-width="3"/>
        <path d="M9 19h46" stroke="#14406a" stroke-width="3"/><circle cx="18" cy="12.5" r="2.3" fill="#1b7f8e"/><circle cx="26" cy="12.5" r="2.3" fill="#e3bd6a"/><circle cx="34" cy="12.5" r="2.3" fill="#1b7f8e"/>
        <rect x="15" y="25" width="34" height="27" rx="6" fill="#fff" stroke="#14406a" stroke-width="2.5"/>${cuteFace(32, 37)}
        <circle cx="46" cy="29" r="2" fill="#9fd6e6"/><circle cx="19" cy="48" r="1.8" fill="#9fd6e6"/>`,
    "مایکروویو": `<rect x="5" y="15" width="54" height="35" rx="8" fill="#fde3c8" stroke="#14406a" stroke-width="3"/>
        <rect x="11" y="21" width="30" height="23" rx="5" fill="#cfeaf5" stroke="#14406a" stroke-width="2.5"/>${cuteFace(26, 31)}
        <circle cx="50" cy="26" r="3" fill="#14406a"/><circle cx="50" cy="35" r="3" fill="#e3bd6a"/><rect x="47" y="41" width="6" height="3" rx="1.5" fill="#1b7f8e"/>
        <path d="M12 50v4M52 50v4" stroke="#14406a" stroke-width="3" stroke-linecap="round"/>`
};

function cuteIcon(category) {
    const body = CUTE_ICONS[category] ||
        `<rect x="10" y="22" width="44" height="34" rx="6" fill="#f6edda" stroke="#14406a" stroke-width="3"/><path d="M6 26L32 6l26 20" fill="none" stroke="#14406a" stroke-width="3" stroke-linejoin="round"/>${cuteFace(32, 40)}`;
    return `<svg class="cute-svg" viewBox="0 0 64 64" role="img" aria-label="${escapeHTML(category || "محصول")}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}

/* پیام کوتاه تأیید (toast) */
function showToast(message) {
    let host = document.getElementById("toastHost");
    if (!host) {
        host = document.createElement("div");
        host.id = "toastHost";
        host.setAttribute("role", "status");
        host.setAttribute("aria-live", "polite");
        document.body.appendChild(host);
    }
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    host.appendChild(toast);
    setTimeout(() => toast.remove(), 2600);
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
        const stickyDetails = document.querySelector(".sticky-budget-details");
        if (stickyDetails && window.matchMedia("(min-width: 761px)").matches) stickyDetails.open = true;

        displayProducts(products);
        updateSearchSummary(products.length);
        buildCategoryNavigation();
        restoreStateAfterLoad();
        moveSceneToResponsiveLocation();

    } catch (error) {
        console.error("خطا در دریافت محصولات از دیتابیس:", error);

        if (productList) {
            productList.innerHTML = `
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
    const wrapper = document.createElement("div");
    wrapper.className = "image-wrap";
    const fallback = document.createElement("div");
    fallback.className = "product-icon";
    fallback.innerHTML = cuteIcon(product.category);
    if (!product.image) { wrapper.appendChild(fallback); return wrapper; }
    const image = document.createElement("img");
    image.className = "product-image";
    image.src = product.image;
    image.alt = product.name;
    image.loading = "lazy";
    image.onerror = function () { image.replaceWith(fallback); };
    wrapper.appendChild(image);
    return wrapper;
}

/* =========================================
   7. نمایش کاتالوگ محصولات
========================================= */

function displayProducts(items) {
    productList.replaceChildren();
    if (!items.length) {
        const message = document.createElement("p");
        message.className = "loading-message";
        message.textContent = "محصولی با این مشخصات پیدا نشد.";
        productList.appendChild(message);
        return;
    }

    const categories = [...new Set(products.map(product => product.category))];
    const grouped = new Map();
    items.forEach(product => {
        if (!grouped.has(product.category)) grouped.set(product.category, []);
        grouped.get(product.category).push(product);
    });

    categories.forEach(category => {
        const categoryItems = grouped.get(category);
        if (!categoryItems || !categoryItems.length) return;
        const section = document.createElement("section");
        section.className = "catalog-category";
        section.id = "catalog-" + safeName(category);
        const heading = document.createElement("div");
        heading.className = "catalog-category-heading";
        const title = document.createElement("h3");
        title.innerHTML = `<span class="category-emoji-3d" aria-hidden="true">${cuteIcon(category)}</span><span>${escapeHTML(category)}</span>`;
        const count = document.createElement("span");
        count.textContent = categoryItems.length.toLocaleString("fa-IR") + " محصول";
        heading.append(title, count);
        const grid = document.createElement("div");
        grid.className = "product-grid";
        categoryItems.forEach(product => {
            const card = document.createElement("article");
            card.className = "product-card";
            const title = document.createElement("h3"); title.textContent = product.name;
            const brand = document.createElement("p"); brand.textContent = "برند: " + product.brand;
            const model = document.createElement("p"); model.textContent = "مدل: " + product.model;
            const price = document.createElement("strong"); price.className = "product-price"; price.textContent = formatPrice(product.price);
            const button = document.createElement("button"); button.type = "button"; button.className = "details-button"; button.textContent = "مشاهده جزئیات بیشتر";
            button.addEventListener("click", () => showProductDetails(product));
            card.append(createProductVisual(product), title, brand, model, price, button);
            grid.appendChild(card);
        });
        section.append(heading, grid);
        productList.appendChild(section);
    });
}

function buildCategoryNavigation() {
    const categories = [...new Set(products.map(product => product.category))];
    const dropdown = $("productsDropdown");
    const quickLinks = $("categoryQuickLinks");
    dropdown.replaceChildren(); quickLinks.replaceChildren();
    categories.forEach(category => {
        const target = "#catalog-" + safeName(category);
        const link = document.createElement("a");
        link.href = target;
        link.innerHTML = `<span class="category-emoji-3d" aria-hidden="true">${cuteIcon(category)}</span><span>${escapeHTML(category)}</span>`;
        link.addEventListener("click", () => { dropdown.hidden = true; $("productsNavToggle").setAttribute("aria-expanded", "false"); });
        dropdown.appendChild(link);
        const chip = document.createElement("a");
        chip.href = target;
        chip.innerHTML = `<span class="category-emoji-3d" aria-hidden="true">${cuteIcon(category)}</span><span>${escapeHTML(category)}</span>`;
        quickLinks.appendChild(chip);
    });
}

$("productsNavToggle").addEventListener("click", () => {
    const dropdown = $("productsDropdown"); dropdown.hidden = !dropdown.hidden;
    $("productsNavToggle").setAttribute("aria-expanded", String(!dropdown.hidden));
});
document.addEventListener("click", event => {
    if (!event.target.closest(".products-nav-item")) { $("productsDropdown").hidden = true; $("productsNavToggle").setAttribute("aria-expanded", "false"); }
});

/* =========================================
   8. جست‌وجوی عمومی کاتالوگ
========================================= */

function updateSearchSummary(visibleCount) {
    const count = $("searchResultsCount");
    const clear = $("clearSearch");
    if (count) {
        count.textContent = `${Number(visibleCount).toLocaleString("fa-IR")} محصول`;
    }
    if (clear) clear.hidden = !searchInput.value.trim();
}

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
    updateSearchSummary(filtered.length);
});

$("clearSearch").addEventListener("click", () => {
    searchInput.value = "";
    currentSearchQuery = "";
    displayProducts(products);
    updateSearchSummary(products.length);
    searchInput.focus();
});

/* =========================================
   9. باز و بسته کردن پنجره مشاوره
========================================= */

function showAdvisor() {
    if (initialBudget > 0) isEditingAdvisor = true;
    advisorModal.hidden = false;
    document.body.classList.add("modal-open");
    document.body.style.overflow = "hidden";
    if (initialBudget > 0 && !budgetInput.value) budgetInput.value = formatInputMoney(initialBudget);
    renderCategorySettings();
    const savedCategories = selectedCategories.length ? selectedCategories : [];
    advisorForm.querySelectorAll('input[name="products"]').forEach(input => { input.checked = savedCategories.includes(input.value); });
    renderCategorySettings();
    if (savedCategories.length) {
        advisorForm.querySelectorAll("[data-setting-field]").forEach(input => {
            const setting = categorySettings[input.dataset.settingCategory];
            if (setting) input.value = setting[input.dataset.settingField] || "";
        });
    }
}

function hideAdvisor() {
    advisorModal.hidden = true;
    if (detailsModal.hidden) {
        document.body.classList.remove("modal-open");
        document.body.style.overflow = "";
    }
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
                priorities: ["value"]
            };
        }

        const setting = categorySettings[category];

        const card = document.createElement("div");
        card.className = "category-setting-card";

        const title = document.createElement("div");
        title.className = "category-setting-title";
        title.innerHTML = `<span class="category-emoji-3d" aria-hidden="true">${cuteIcon(category)}</span> ${escapeHTML(category)}`;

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
                        <label class="priority-option"><input type="checkbox" name="priority-${safeName(category)}" value="quality" ${(setting.priorities || ["value"]).includes("quality") ? "checked" : ""}><span>⭐ کیفیت و دوام</span></label>
                        <label class="priority-option"><input type="checkbox" name="priority-${safeName(category)}" value="energy" ${(setting.priorities || ["value"]).includes("energy") ? "checked" : ""}><span>⚡ بهره‌وری انرژی</span></label>
                        <label class="priority-option"><input type="checkbox" name="priority-${safeName(category)}" value="value" ${(setting.priorities || ["value"]).includes("value") ? "checked" : ""}><span>💰 ارزش خرید</span></label>
                    </div>
                    <small class="priority-weight-hint" data-priority-hint="${safeName(category)}"></small>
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
                if (!category) return;
                const checked = Array.from(categorySearchSettings.querySelectorAll(`input[name="${input.name}"]:checked`)).map(item => item.value);
                categorySettings[category].priorities = checked.length ? checked : [input.value];
                if (!checked.length) input.checked = true;
                updatePriorityWeightsHint(category);
            });
        });
    categorySearchSettings.querySelectorAll(".priority-option input").forEach(input => {
        const category = getCategoryFromName(input.name);
        if (category) updatePriorityWeightsHint(category);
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


function getEnergyClass(product) {
    return String(product?.energyClass || "ثبت نشده").trim();
}
function starMarkup(score) {
    const count = Math.max(0, Math.min(5, Math.round(Number(score || 0) / 2)));
    return `<span class="star-rating" aria-label="${count} از ۵">${"★".repeat(count)}<span class="empty-stars">${"☆".repeat(5-count)}</span></span>`;
}

/* =========================================
   14. محاسبه امتیاز بر اساس اولویت
========================================= */

function getPriorityWeights(priorities = []) {
    const selected = new Set(priorities);
    const count = selected.size;
    if (count === 0) return { quality: 0.20, energy: 0.20, value: 0.60 };
    if (count === 3) return { quality: 1/3, energy: 1/3, value: 1/3 };
    const weights = { quality: 0.20, energy: 0.20, value: 0.20 };
    selected.forEach(key => weights[key] = count === 1 ? 0.60 : 0.40);
    return weights;
}

function updatePriorityWeightsHint(category) {
    const setting = categorySettings[category] || {};
    const weights = getPriorityWeights(setting.priorities || ["value"]);
    const hint = categorySearchSettings.querySelector(`[data-priority-hint="${safeName(category)}"]`);
    if (hint) hint.textContent = `وزن کیفیت ${Math.round(weights.quality*100)}٪، انرژی ${Math.round(weights.energy*100)}٪، ارزش خرید ${Math.round(weights.value*100)}٪`;
}

function getWeightedScore(product, priorities) {
    const weights = getPriorityWeights(Array.isArray(priorities) ? priorities : [priorities || "value"]);
    return Number(product.qualityScore || 0) * weights.quality +
        Number(product.energyEfficiencyScore || 0) * weights.energy +
        Number(product.valueScore || 0) * weights.value;
}

/* =========================================
   15. فیلتر و رتبه‌بندی محصولات هر دسته
========================================= */

function getProductsForCategory(category) {
    const setting = categorySettings[category] || {
        method: "price",
        priorities: ["value"]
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
        getWeightedScore(b, setting.priorities || ["value"]) -
        getWeightedScore(a, setting.priorities || ["value"])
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

    if (!isEditingAdvisor) cart = [];
    isEditingAdvisor = false;
    pendingOverBudgetProduct = null;

    budgetWarning.hidden = true;
    alternativesSection.hidden = true;
    extraSuggestionsSection.hidden = true;

    renderComparisons();
    updateBudgetDashboard();

    comparisonSection.hidden = false;
    budgetSection.hidden = false;

    if (calculateTotal() > initialBudget) {
        pendingOverBudgetProduct = null;
        budgetWarningText.textContent = `بودجه جدید (${formatPrice(initialBudget)}) از مجموع انتخاب‌های فعلی (${formatPrice(calculateTotal())}) کمتر است. هیچ محصولی از سبد حذف نشده؛ می‌توانی بودجه را افزایش بدهی یا بعداً انتخاب‌ها را تغییر بدهی.`;
        budgetWarning.hidden = false;
        $("budgetIncreaseEditor").hidden = true;
    } else {
        budgetWarning.hidden = true;
    }

    hideAdvisor();
    saveState();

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
        heading.innerHTML = `<span class="category-emoji-3d" aria-hidden="true">${cuteIcon(category)}</span><span>مقایسه ${escapeHTML(category)}</span>`;

        const methodInfo = document.createElement("p");
        methodInfo.className = "field-hint";

        const setting = categorySettings[category];

        methodInfo.textContent = setting.method === "brand"
            ? "روش جست‌وجو: برند " + setting.brand
            : "روش جست‌وجو: محدوده قیمت و اولویت " +
                getPriorityTitle(setting.priorities || ["value"]);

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
    const titles = { quality: "کیفیت و دوام", energy: "بهره‌وری انرژی", value: "ارزش خرید" };
    const list = Array.isArray(priority) ? priority : [priority || "value"];
    return list.map(key => titles[key]).filter(Boolean).join("، ") || "ارزش خرید";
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
        <p>کیفیت: ${starMarkup(product.qualityScore)} <small>${product.qualityScore}/۱۰</small></p>
        <p>مصرف انرژی: <strong class="energy-class">${escapeHTML(getEnergyClass(product))}</strong></p>
        <p>ارزش خرید: ${starMarkup(product.valueScore)} <small>${product.valueScore}/۱۰</small></p>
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
        $("budgetIncreaseEditor").hidden = true;
        alternativesSection.hidden = true;

        budgetWarning.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

        return;
    }

    addProductToCart(product);

    budgetWarning.hidden = true;
    $("budgetIncreaseEditor").hidden = true;
    alternativesSection.hidden = true;
    pendingOverBudgetProduct = null;
}

/* =========================================
   19. پیشنهاد گزینه‌های ارزان‌تر
========================================= */

showAlternativesButton.addEventListener("click", renderAlternatives);
$("increaseBudget").addEventListener("click", function () {
    const editor = $("budgetIncreaseEditor");
    const input = $("budgetIncreaseInput");
    const minimum = pendingOverBudgetProduct
        ? cart.filter(item => item.category !== pendingOverBudgetProduct.category)
            .reduce((sum, item) => sum + item.price, 0) + pendingOverBudgetProduct.price
        : calculateTotal();
    const suggested = Math.max(minimum, initialBudget + 1000000);
    input.value = formatInputMoney(suggested);
    $("budgetIncreaseHint").textContent = `حداقل بودجه لازم: ${formatPrice(minimum)}؛ پس از ثبت، انتخاب‌های فعلی حفظ می‌شوند.`;
    editor.hidden = false;
    input.focus();
    input.select();
});

$("applyBudgetIncrease").addEventListener("click", function () {
    const amount = parseMoney($("budgetIncreaseInput").value);
    const minimum = pendingOverBudgetProduct
        ? cart.filter(item => item.category !== pendingOverBudgetProduct.category)
            .reduce((sum, item) => sum + item.price, 0) + pendingOverBudgetProduct.price
        : calculateTotal();

    if (!amount || amount < minimum) {
        $("budgetIncreaseHint").textContent = `مبلغ واردشده کافی نیست. حداقل مبلغ لازم ${formatPrice(minimum)} است.`;
        $("budgetIncreaseInput").focus();
        return;
    }

    initialBudget = amount;
    if (pendingOverBudgetProduct) addProductToCart(pendingOverBudgetProduct);
    pendingOverBudgetProduct = null;
    $("budgetIncreaseEditor").hidden = true;
    budgetWarning.hidden = true;
    alternativesSection.hidden = true;
    updateBudgetDashboard();
    saveState();
});

$("budgetIncreaseInput").addEventListener("input", event => {
    event.target.value = formatInputMoney(parseMoney(event.target.value));
});

cancelBudgetButton.addEventListener("click", function () {
    pendingOverBudgetProduct = null;
    budgetWarning.hidden = true;
    $("budgetIncreaseEditor").hidden = true;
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
    if (purchaseCompleted || sceneIsAnimating) resetPurchaseScene();
    cart = cart.filter(
        item => item.category !== product.category
    );

    cart.push(product);
    showToast("«" + product.brand + " " + product.model + "» به سبد اضافه شد");

    updateBudgetDashboard();
    updateSelectedCardStyles();
    saveState();
}

/* =========================================
   21. حذف محصول از سبد
========================================= */

function removeProduct(productId) {
    if (purchaseCompleted || sceneIsAnimating) resetPurchaseScene();
    cart = cart.filter(
        item => item.id !== Number(productId)
    );

    updateBudgetDashboard();
    updateSelectedCardStyles();
    saveState();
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

function renderStickyBudgetPanel(total, remaining, percentage) {
    const setText = (id, value) => { const node = $(id); if (node) node.textContent = value; };
    setText("stickyInitialBudget", formatPrice(initialBudget));
    setText("stickyTotalCost", formatPrice(total));
    setText("stickyRemainingBudget", formatPrice(remaining));
    setText("stickyBudgetPercent", Math.round(percentage).toLocaleString("fa-IR") + "٪ مصرف بودجه");
    const bar = $("stickyBudgetProgress");
    if (bar) bar.style.width = percentage + "%";
    const list = $("stickyCartItems");
    if (list) {
        list.replaceChildren();
        if (!cart.length) { const empty=document.createElement("small"); empty.textContent="هنوز محصولی انتخاب نشده است."; list.appendChild(empty); }
        cart.forEach(product => {
            const row=document.createElement("div"); row.className="sticky-cart-row";
            const label=document.createElement("span"); label.textContent=product.category+" · "+product.brand+" "+product.model;
            const remove=document.createElement("button"); remove.type="button"; remove.textContent="×"; remove.title="حذف از سبد";
            remove.addEventListener("click",()=>removeProduct(product.id));
            row.append(label,remove); list.appendChild(row);
        });
    }
}

function updateBudgetDashboard() {
    const total = calculateTotal();
    const remaining = initialBudget - total;

    initialBudgetElement.textContent = formatPrice(initialBudget);
    totalCostElement.textContent = formatPrice(total);
    remainingBudgetElement.textContent = formatPrice(remaining);

    finalTotal.textContent = formatPrice(total);
    finalRemaining.textContent =
        "بودجه باقی‌مانده: " + formatPrice(remaining);
    const finalCount = $("finalCount");
    if (finalCount) finalCount.textContent = `${cart.length.toLocaleString("fa-IR")} محصول انتخاب شده است.`;

    const percentage = initialBudget > 0
        ? Math.min((total / initialBudget) * 100, 100)
        : 0;

    budgetPercentageElement.textContent =
        Math.round(percentage).toLocaleString("fa-IR") + "٪";

    budgetProgressBar.style.width = percentage + "%";
    renderStickyBudgetPanel(total, remaining, percentage);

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
    renderPurchaseScene();
    const mobileDock = $("mobileBudgetDock");
    if (mobileDock) mobileDock.hidden = !(initialBudget > 0);
    const setMobile = (id, value) => { const node = $(id); if (node) node.textContent = value; };
    setMobile("mobileRemainingBudget", formatPrice(remaining));
    setMobile("mobileInitialBudget", formatPrice(initialBudget));
    setMobile("mobileTotalCost", formatPrice(total));
    const mobileBar = $("mobileBudgetProgress"); if (mobileBar) mobileBar.style.width = percentage + "%";
    renderMobileCart();
    saveState();
}

function renderMobileCart() {
    const list = $("mobileCartItems"); if (!list) return;
    list.replaceChildren();
    if (!cart.length) { const empty = document.createElement("small"); empty.textContent = "هنوز محصولی انتخاب نشده است."; list.appendChild(empty); return; }
    cart.forEach(product => {
        const row = document.createElement("div"); row.className = "sticky-cart-row";
        const label = document.createElement("span"); label.textContent = product.category + " · " + product.brand + " " + product.model;
        const remove = document.createElement("button"); remove.type = "button"; remove.textContent = "×"; remove.addEventListener("click", () => removeProduct(product.id));
        row.append(label, remove); list.appendChild(row);
    });
}

/* =========================================
   25. پیشنهاد دسته‌های تکمیلی
========================================= */

function renderExtraSuggestions() {
    extraSuggestionsList.replaceChildren();
    const remaining = getRemainingBudget();
    const unselectedCategories = Object.keys(categoryIcons).filter(category =>
        !selectedCategories.includes(category) && !cart.some(product => product.category === category)
    );
    if (unselectedCategories.length === 0) { extraSuggestionsSection.hidden = true; return; }

    unselectedCategories.forEach(category => {
        const options = products.filter(product => product.category === category).sort((a,b) => a.price - b.price);
        if (!options.length) return;
        const affordable = options.filter(product => product.price <= remaining);
        const chosen = affordable.length ? affordable[0] : options[0];
        const card = document.createElement("article"); card.className = "extra-suggestion-card";
        const title = document.createElement("h4"); title.innerHTML = `<span class="category-emoji-3d" aria-hidden="true">${cuteIcon(category)}</span> ${escapeHTML(category)}`;
        const status = document.createElement("span"); status.className = affordable.length ? "budget-fit-badge" : "budget-over-badge";
        status.textContent = affordable.length ? "دارای گزینه متناسب با بودجه" : "گزینه‌های این دسته بالاتر از بودجه باقی‌مانده‌اند";
        const description = document.createElement("p");
        description.textContent = affordable.length
            ? `یک گزینه در محدوده بودجه: ${chosen.brand}، ${chosen.model}`
            : `ارزان‌ترین گزینه این دسته: ${chosen.brand}، ${chosen.model}`;
        const price = document.createElement("strong"); price.textContent = formatPrice(chosen.price);
        const difference = document.createElement("small");
        difference.textContent = chosen.price <= remaining
            ? `پس از خرید، ${formatPrice(remaining - chosen.price)} باقی می‌ماند.`
            : `برای انتخاب این گزینه ${formatPrice(chosen.price - remaining)} افزایش بودجه لازم است.`;
        const button = document.createElement("button"); button.type = "button"; button.textContent = "مشاهده محصولات این دسته";
        button.addEventListener("click", () => {
            if (!selectedCategories.includes(category)) selectedCategories.push(category);
            if (!categorySettings[category]) categorySettings[category] = {method:"price",brand:"",minPrice:"",maxPrice:"",priorities:["value"]};
            renderComparisons(); comparisonSection.hidden = false; saveState();
            comparisonSection.scrollIntoView({behavior:"smooth",block:"start"});
        });
        card.append(title,status,description,price,difference,button); extraSuggestionsList.appendChild(card);
    });
    extraSuggestionsSection.hidden = extraSuggestionsList.children.length === 0;
}

/* =========================================
   26. نمایش جزئیات محصول
========================================= */

function showProductDetails(product) {
    detailsBody.replaceChildren();
    const panel = document.createElement("div"); panel.className = "detail-layout";
    const visual = document.createElement("div"); visual.className = "detail-visual"; visual.appendChild(createProductVisual(product));
    const info = document.createElement("div"); info.className = "detail-info";
    const title = document.createElement("h2"); title.textContent = product.name;
    const brand = document.createElement("p"); brand.className = "detail-brand"; brand.textContent = `برند: ${product.brand} | مدل: ${product.model}`;
    const category = document.createElement("p"); category.className = "detail-category"; category.textContent = `دسته‌بندی: ${product.category}`;
    const price = document.createElement("h3"); price.className = "detail-price"; price.textContent = formatPrice(product.price);
    const evaluations = document.createElement("div"); evaluations.className = "detail-evaluations";
    evaluations.innerHTML = `<div><span>کیفیت</span>${starMarkup(product.qualityScore)} <small>${product.qualityScore}/۱۰</small></div><div><span>مصرف انرژی</span><strong class="energy-class">${escapeHTML(getEnergyClass(product))}</strong></div><div><span>ارزش خرید</span>${starMarkup(product.valueScore)} <small>${product.valueScore}/۱۰</small></div>`;
    const description = document.createElement("p"); description.className = "detail-description"; description.textContent = product.description || "";
    const specsTitle = document.createElement("h3"); specsTitle.textContent = "مشخصات فنی";
    const specs = document.createElement("div"); specs.className = "detail-specs";
    Object.entries(product.specifications || {}).forEach(([key,value]) => { const row=document.createElement("div"); row.innerHTML=`<span>${escapeHTML(key)}</span><strong>${escapeHTML(value)}</strong>`; specs.appendChild(row); });
    const points = document.createElement("div"); points.className = "detail-points";
    const prosBox=document.createElement("section"); prosBox.className="detail-pros"; prosBox.innerHTML="<h3>مزایا</h3>";
    const pros=document.createElement("ul"); (product.pros||[]).forEach(t=>{const li=document.createElement("li");li.textContent=t;pros.appendChild(li)}); prosBox.appendChild(pros);
    const consBox=document.createElement("section"); consBox.className="detail-cons"; consBox.innerHTML="<h3>معایب</h3>";
    const cons=document.createElement("ul"); (product.cons||[]).forEach(t=>{const li=document.createElement("li");li.textContent=t;cons.appendChild(li)}); consBox.appendChild(cons);
    points.append(prosBox,consBox);
    info.append(title,brand,category,price,evaluations,description,specsTitle,specs);
    visual.appendChild(points);
    panel.append(visual,info); detailsBody.appendChild(panel);
    if(product.isDemo){const note=document.createElement("p");note.className="demo-product-note";note.textContent=product.dataNotice||"اطلاعات این محصول نمونه آزمایشی است.";detailsBody.appendChild(note)}
    detailsModal.hidden=false;
    document.body.classList.add("modal-open");
    document.body.style.overflow="hidden";
}

function hideDetails() {
    detailsModal.hidden = true;

    if (advisorModal.hidden) {
        document.body.classList.remove("modal-open");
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
   ذخیره وضعیت، ویرایش مشاوره و شروع دوباره
========================================= */
function saveState() {
    if (!products.length) return;
    const state = { initialBudget, selectedCategories, categorySettings, cartIds: cart.map(item => item.id), advisorBudget: budgetInput.value };
    try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch (error) { console.warn("ذخیره وضعیت ممکن نشد", error); }
}

function restoreStateAfterLoad() {
    try {
        const raw = localStorage.getItem(STATE_KEY); if (!raw) return;
        const state = JSON.parse(raw);
        initialBudget = Number(state.initialBudget) || 0;
        selectedCategories = Array.isArray(state.selectedCategories) ? state.selectedCategories : [];
        categorySettings = state.categorySettings && typeof state.categorySettings === "object" ? state.categorySettings : {};
        cart = (state.cartIds || []).map(id => findProduct(id)).filter(Boolean);
        if (state.advisorBudget) budgetInput.value = state.advisorBudget;
        if (initialBudget > 0) { comparisonSection.hidden = false; budgetSection.hidden = false; renderComparisons(); updateBudgetDashboard(); }
    } catch (error) { console.warn("بازیابی وضعیت قبلی انجام نشد", error); }
}

$("editAdvisor").addEventListener("click", () => { isEditingAdvisor = true; showAdvisor(); });
$("mobileEditAdvisor").addEventListener("click", () => { isEditingAdvisor = true; showAdvisor(); });
$("resetPlan").addEventListener("click", () => {
    if (!confirm("با شروع دوباره، بودجه، انتخاب‌ها و اطلاعات مشاوره فعلی پاک می‌شوند. ادامه می‌دهی؟")) return;
    initialBudget = 0; selectedCategories = []; categorySettings = {}; cart = []; pendingOverBudgetProduct = null; isEditingAdvisor = false;
    advisorForm.reset();
    budgetInput.value = "";
    budgetWords.textContent = "";
    comparisonSection.hidden = true;
    budgetSection.hidden = true;
    budgetWarning.hidden = true;
    $("budgetIncreaseEditor").hidden = true;
    alternativesSection.hidden = true;
    extraSuggestionsSection.hidden = true;
    searchInput.value = "";
    currentSearchQuery = "";
    displayProducts(products);
    updateSearchSummary(products.length);
    resetPurchaseScene();
    try { localStorage.removeItem(STATE_KEY); } catch (_) {}
    $("mobileBudgetDock").hidden = true;
    const mobileDetails = $("mobileBudgetDetails");
    if (mobileDetails) mobileDetails.open = false;
    window.scrollTo({top:0, behavior:"smooth"});
});

/* =========================================
   27. اجرای اولیه برنامه
========================================= */

document.querySelectorAll("[data-cute]").forEach(node => { node.innerHTML = cuteIcon(node.dataset.cute); });

loadProducts();

/* =========================================
   28. خانه‌ی مهر (جایگزین کیف پول و فرش)
========================================= */
let purchaseAnimationTimer = null;
let purchaseCompleted = false;
let sceneIsAnimating = false;

function renderPurchaseScene() {
    const rooms = $("homeRooms");
    if (!rooms) return;

    const total = calculateTotal();
    const remaining = initialBudget - total;
    const panel = $("rugScenePanel");

    if (panel) panel.classList.toggle("is-over-budget", remaining < 0);

    const filledCount = selectedCategories.filter(category => cart.some(item => item.category === category)).length;
    const progress = $("homeProgress");
    if (progress) {
        progress.textContent = selectedCategories.length
            ? `${filledCount.toLocaleString("fa-IR")} از ${selectedCategories.length.toLocaleString("fa-IR")} بخش خانه کامل شد`
            : "";
    }

    const tip = $("homeTip");
    if (tip) {
        if (!cart.length) {
            tip.textContent = "اولین محصول را انتخاب کن تا خانه‌ات شکل بگیرد.";
        } else if (remaining < 0) {
            tip.textContent = `${formatPrice(-remaining)} از بودجه بیشتر شده است؛ یکی از مدل‌ها را ارزان‌تر انتخاب کن.`;
        } else {
            const top = cart.reduce((a, b) => (b.price > a.price ? b : a));
            const percent = initialBudget > 0 ? Math.round((top.price / initialBudget) * 100) : 0;
            tip.textContent = `بیشترین سهم بودجه برای ${top.category} است (${percent.toLocaleString("fa-IR")}٪ از کل بودجه).`;
        }
    }

    if (!sceneIsAnimating && !purchaseCompleted) {
        const confirmButton = $("confirmPurchase");
        const blocked = cart.length === 0 || remaining < 0;

        if (confirmButton) {
            confirmButton.disabled = blocked;
            confirmButton.textContent = cart.length === 0
                ? "ابتدا محصولی انتخاب کن"
                : remaining < 0
                    ? "ابتدا بودجه را اصلاح کن"
                    : `تأیید نهایی خرید · ${cart.length.toLocaleString("fa-IR")} محصول`;
        }

        const success = $("sceneSuccess");
        if (success) success.hidden = true;
    }

    rooms.replaceChildren();

    selectedCategories.forEach(category => {
        const item = cart.find(product => product.category === category);
        const share = item && total > 0 ? Math.round((item.price / total) * 100) : 0;

        const slot = document.createElement("div");
        slot.className = "home-slot" + (item ? " is-filled" : "");
        slot.innerHTML = `
            <span class="home-slot-icon">${cuteIcon(category)}</span>
            <strong>${escapeHTML(category)}</strong>
            <small>${item ? escapeHTML(item.brand) + " | " + formatPrice(item.price) : "هنوز انتخاب نشده"}</small>
            <span class="home-slot-bar" title="سهم از هزینه سبد"><i style="width:${share}%"></i></span>`;

        rooms.appendChild(slot);
    });
}

function createConfetti() {
    const host = $("homeConfetti");
    if (!host) return;

    host.replaceChildren();
    const colors = ["#e3bd6a", "#1b7f8e", "#0d2c4a", "#ff9fa8", "#9fd6e6"];

    for (let i = 0; i < 36; i += 1) {
        const piece = document.createElement("span");
        piece.style.setProperty("--x", `${Math.random() * 100}%`);
        piece.style.setProperty("--delay", `${Math.random() * 0.8}s`);
        piece.style.setProperty("--drift", `${(Math.random() - 0.5) * 60}px`);
        piece.style.background = colors[i % colors.length];
        host.appendChild(piece);
    }
}

function startPurchaseCelebration() {
    if (!cart.length || sceneIsAnimating || purchaseCompleted) return;

    sceneIsAnimating = true;

    const panel = $("rugScenePanel");
    const confirmButton = $("confirmPurchase");

    if (panel) panel.classList.add("is-celebrating");
    if (confirmButton) {
        confirmButton.disabled = true;
        confirmButton.textContent = "در حال ثبت خرید...";
    }

    createConfetti();

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    purchaseAnimationTimer = window.setTimeout(finishPurchaseAnimation, reducedMotion ? 300 : 2800);
}

function finishPurchaseAnimation() {
    if (purchaseAnimationTimer) clearTimeout(purchaseAnimationTimer);
    purchaseAnimationTimer = null;
    sceneIsAnimating = false;
    purchaseCompleted = true;

    const panel = $("rugScenePanel");
    if (panel) {
        panel.classList.remove("is-celebrating");
        panel.classList.add("is-complete");
    }

    const confirmButton = $("confirmPurchase");
    if (confirmButton) {
        confirmButton.disabled = true;
        confirmButton.textContent = "خرید تأیید شد ✓";
    }

    const success = $("sceneSuccess");
    if (success) {
        success.textContent = "خریدت مبارک! خانه‌ات با انتخاب‌های مِهر آماده‌تر شد.";
        success.hidden = false;
    }
}

function resetPurchaseScene() {
    if (purchaseAnimationTimer) clearTimeout(purchaseAnimationTimer);
    purchaseAnimationTimer = null;
    sceneIsAnimating = false;
    purchaseCompleted = false;

    const panel = $("rugScenePanel");
    if (panel) panel.classList.remove("is-celebrating", "is-complete");

    renderPurchaseScene();
}

function moveSceneToResponsiveLocation() {
    const panel = $("rugScenePanel");
    const mobileMount = $("mobileSceneMount");
    const desktopAside = $("stickyBudgetPanel");

    if (!panel || !mobileMount || !desktopAside) return;

    if (window.matchMedia("(max-width: 760px)").matches) {
        if (panel.parentElement !== mobileMount) mobileMount.appendChild(panel);
    } else if (panel.parentElement !== desktopAside) {
        desktopAside.appendChild(panel);
    }
}

/*$("confirmPurchase").addEventListener("click", startPurchaseCelebration);
window.addEventListener("resize", moveSceneToResponsiveLocation, { passive: true });*/
const confirmPurchaseButton = $("confirmPurchase");
const skipCelebrationButton = $("skipCelebration");

if (confirmPurchaseButton) {
    confirmPurchaseButton.addEventListener(
        "click",
        startPurchaseCelebration
    );
}

if (skipCelebrationButton) {
    skipCelebrationButton.addEventListener("click", () => {
        finishPurchaseAnimation(true);
    });
}
