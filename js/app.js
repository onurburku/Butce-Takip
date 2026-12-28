// Global Değişkenler
// Kayıtlı işlemler localStorage'dan okunur, kayıt yoksa boş dizi kullanılır
let transactions = JSON.parse(localStorage.getItem("transactions")) || [];
const categories = {
    expense: ["Market", "Fatura", "Kira", "Ulaşım", "Yemek", "Eğlence", "Diğer"],
    income: ["Maaş", "Burs", "Ek Gelir", "Diğer"]
};
const today = new Date().toLocaleDateString("sv-SE"); // Yıl-Ay-Gün (Örn: 2026-12-23)

// DOM Elementleri
const descInput = document.querySelector("#descInput");
const amountInput = document.querySelector("#amountInput");
const categoryInput = document.querySelector("#categoryInput");
const dateInput = document.querySelector("#dateInput");
const addBtn = document.querySelector("#addBtn");
const filterInput = document.querySelector("#filterInput");
const clearBtn = document.querySelector("#clearBtn");
const themeBtn = document.querySelector("#themeBtn");
const emptyBox = document.querySelector("#emptyBox");
const transactionList = document.querySelector("#transactionList");
const balanceDisplay = document.querySelector("#balanceDisplay");
const monthDisplay = document.querySelector("#monthDisplay");
const totalIncomeDisplay = document.querySelector("#totalIncomeDisplay");
const totalExpenseDisplay = document.querySelector("#totalExpenseDisplay");
const warningBox = document.querySelector("#warningBox");
const typeInputs = document.querySelectorAll("input[name='type']");

// Seçili türü döndüren fonksiyon ("income" veya "expense")
const getType = () => document.querySelector("input[name='type']:checked").value;

// Seçili türe göre kategori listesini dolduran fonksiyon
const fillCategories = () => {
    categoryInput.innerHTML = categories[getType()]
        .map((name) => `<option>${name}</option>`)
        .join("");
}

// İşlem Ekleme Fonksiyonu
const addTransaction = () => {
    const desc = descInput.value.trim();
    const amount = Number(amountInput.value); //Gelen string'i sayıya çeviriyoruz
    const date = dateInput.value;
    if (!desc || !amount || amount <= 0 || !date) {
        alert("Lütfen açıklama, geçerli bir tutar ve tarih giriniz!");
        return;
    }

    transactions.push({ type: getType(), desc, amount, category: categoryInput.value, date });

    descInput.value = "";
    amountInput.value = "";

    saveData();
    updateScreen();
}

// İşlem Silme Fonksiyonu
const deleteTransaction = (item) => {
    transactions.splice(transactions.indexOf(item), 1);
    saveData();
    updateScreen();
}

// Tüm İşlemleri Silme Fonksiyonu
const clearAll = () => {
    if (!transactions.length || !confirm("Tüm işlemler silinsin mi?")) return;
    transactions = [];
    saveData();
    updateScreen();
}

// Verileri localStorage'a Kaydetme Fonksiyonu
const saveData = () => {
    localStorage.setItem("transactions", JSON.stringify(transactions));
}

// Sayıyı para biçiminde yazan fonksiyon (Örn: ₺5.000,00)
const formatMoney = (value) => value.toLocaleString("tr-TR", { style: "currency", currency: "TRY" });

// Arayüzü Güncelleme Fonksiyonu
const updateScreen = () => {
    let balance = 0; //Tüm zamanların bakiyesi
    let monthIncome = 0; //Bu ayın geliri
    let monthExpense = 0; //Bu ayın gideri

    transactions.forEach((item) => {
        const isIncome = item.type === "income";
        balance += isIncome ? item.amount : -item.amount;

        // Eski kayıtlarda tarih olmayabilir, onlar bu aya sayılır
        if ((item.date || today).slice(0, 7) === today.slice(0, 7)) {
            if (isIncome) {
                monthIncome += item.amount;
            } else {
                monthExpense += item.amount;
            }
        }
    });

    // Küsürat hatasını önlemek için 2 basamağa yuvarlıyoruz
    balance = Math.round(balance * 100) / 100;

    balanceDisplay.textContent = formatMoney(balance);
    totalIncomeDisplay.textContent = formatMoney(monthIncome);
    totalExpenseDisplay.textContent = formatMoney(monthExpense);

    listTransactions();
    checkBalance(balance);
}

// İşlemleri Listeleme Fonksiyonu (filtreye göre, yeniden eskiye)
const listTransactions = () => {
    const filtered = transactions
        .filter((item) => filterInput.value === "all" || item.type === filterInput.value)
        .sort((a, b) => (b.date || today).localeCompare(a.date || today));

    transactionList.innerHTML = "";
    emptyBox.classList.toggle("d-none", filtered.length > 0);

    filtered.forEach((item) => {
        const isIncome = item.type === "income";
        const date = new Date(item.date || today).toLocaleDateString("tr-TR");
        const row = document.createElement("li");
        row.className = "transaction";
        row.innerHTML = `
            <div class="transaction-info">
                <strong></strong>
                <div class="muted small">${item.category || "Diğer"} · ${date}</div>
            </div>
            <span class="${isIncome ? "income" : "expense"}">${isIncome ? "+" : "-"}${formatMoney(item.amount)}</span>
            <button class="btn-delete" title="Sil">✖</button>
        `;
        // Kullanıcının yazdığı metin HTML olarak çalışmasın diye textContent kullanıyoruz
        row.querySelector("strong").textContent = item.desc;
        row.querySelector(".btn-delete").addEventListener("click", () => deleteTransaction(item));
        transactionList.appendChild(row);
    });
}

// Bakiye Kontrol Fonksiyonu
const checkBalance = (balance) => {
    if (!transactions.length) {
        warningBox.classList.add("d-none");
        return;
    }

    const messages = {
        danger: {
            cls: "alert-danger",
            text: `⚠ Giderlerin gelirini ${formatMoney(Math.abs(balance))} aştı!`
        },
        success: {
            cls: "alert-success",
            text: `✔ Bütçen artıda, ${formatMoney(balance)} paran kaldı.`
        },
        warning: {
            cls: "alert-warning",
            text: `📊 Gelir ve giderin eşit, bakiyen sıfır.`
        }
    }

    const { cls, text } = balance < 0
        ? messages.danger
        : balance > 0
            ? messages.success
            : messages.warning;

    warningBox.classList.remove("d-none", "alert-warning", "alert-danger", "alert-success");
    warningBox.classList.add(cls);
    warningBox.textContent = text;
}

// Tema Değiştirme Fonksiyonu
const setTheme = (theme) => {
    document.documentElement.setAttribute("data-bs-theme", theme);
    localStorage.setItem("theme", theme);
}

const toggleTheme = () => {
    const isDark = document.documentElement.getAttribute("data-bs-theme") === "dark";
    setTheme(isDark ? "light" : "dark");
}

// Event Listener'lar
addBtn.addEventListener("click", addTransaction);
clearBtn.addEventListener("click", clearAll);
themeBtn.addEventListener("click", toggleTheme);
filterInput.addEventListener("change", listTransactions);
typeInputs.forEach((input) => input.addEventListener("change", fillCategories));

// Sayfa ilk açıldığında çalışanlar
dateInput.value = today;
monthDisplay.textContent = new Date().toLocaleDateString("tr-TR", { month: "long", year: "numeric" });
setTheme(localStorage.getItem("theme") || "light");
fillCategories();
updateScreen();
