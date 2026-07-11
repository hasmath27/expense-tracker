---

```markdown
# 💰 Expense Tracker

A cloud-based expense tracking application to manage daily spending, set budgets, and track expenses.

---

## ✨ Features

- 🔐 User Registration & Login
- 💰 Add / Edit / Delete Expenses
- 📊 Dashboard with Spending Charts
- 📈 Budget Progress Bar
- ⚡ Budget Notifications (80% warning, 100% exceeded)
- 📸 Receipt Image Upload
- 📥 Export Expenses as CSV
- 🔒 Secure Password Hashing (bcrypt)

---

## 🛠️ Technologies Used

| Layer | Technology |
|-------|------------|
| Frontend | HTML, CSS, JavaScript, Bootstrap, Chart.js |
| Backend | Node.js, Express.js |
| Database | Azure SQL Database |
| Storage | Azure Blob Storage |
| Deployment | Azure App Service |

---

## 📁 Project Structure

```
expense-tracker/
├── src/
│   └── public/
│       ├── login.html
│       ├── register.html
│       ├── dashboard.html
│       ├── add-expense.html
│       └── expenses.html
├── app.js
├── package.json
├── .env
└── README.md
```

---

## 🚀 Installation

### 1. Clone Repository
```bash
git clone https://github.com/your-username/expense-tracker.git
cd expense-tracker
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Create `.env` File
```env
PORT=3000
SESSION_SECRET=your_secret_key

DB_SERVER=your-server.database.windows.net
DB_NAME=ExpenseTrackerDB
DB_USER=your-username
DB_PASSWORD=your-password

AZURE_STORAGE_CONNECTION_STRING=your-connection-string
AZURE_STORAGE_CONTAINER_NAME=receipt
```

### 4. Run Application
```bash
npm run dev
```

Open: `http://localhost:3000`

---

## ☁️ Azure Deployment

```bash
# Create App Service Plan
az appservice plan create --name ExpenseTrackerPlan --resource-group ExpenseTrackerRG --sku FREE --is-linux --location "southeastasia"

# Create Web App
az webapp create --name expense-final-app --resource-group ExpenseTrackerRG --plan ExpenseTrackerPlan --runtime "NODE|22-lts"

# Deploy
zip -r deploy.zip . -x "node_modules/*"
az webapp deploy --name expense-final-app --resource-group ExpenseTrackerRG --src-path deploy.zip --type zip

# Restart
az webapp restart --name expense-final-app --resource-group ExpenseTrackerRG
```

---

## 📸 Screenshots

### Register Page
<img width="975" height="485" alt="image" src="https://github.com/user-attachments/assets/b6ac77ee-e238-4304-b8e8-9b74ba73b37c" />

### Login Page
<img width="975" height="486" alt="image" src="https://github.com/user-attachments/assets/faba05ab-e626-450f-83e2-18347366c0a8" />

### Dashboard
<img width="975" height="483" alt="image" src="https://github.com/user-attachments/assets/492e0ee2-431d-4f18-85e3-5d5ea081d93a" />

### Add Expense
<img width="975" height="488" alt="image" src="https://github.com/user-attachments/assets/0323b2e7-edf1-49e5-a7b9-2c54fa0e3643" />

### Expenses List
<img width="975" height="485" alt="image" src="https://github.com/user-attachments/assets/4bf5d756-0ee5-49e6-b085-d61a6df97c78" />

---
