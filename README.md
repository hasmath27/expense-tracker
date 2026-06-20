# 💰 Cloud-Based Daily Expense Tracker

A full-featured cloud-based expense tracking application that helps individuals manage their daily spending, set monthly budgets, and receive automatic notifications when approaching budget limits. Built with Node.js, Express, and deployed on Microsoft Azure.

![Status](https://img.shields.io/badge/Status-Active-green)
![Azure](https://img.shields.io/badge/Azure-Deployed-blue)
![Node.js](https://img.shields.io/badge/Node.js-20.x-green)
![License](https://img.shields.io/badge/License-MIT-yellow)

---

## 🌐 Live Demo

🔗 **Live Application:** https://expense-final-app.azurewebsites.net

---

## 📌 Project Overview

Managing daily expenses is a common challenge for students, employees, and individuals. This application provides a cloud-based solution to:

- Record daily expenses with categories and dates  
- Set monthly budget limits  
- Receive budget alerts (80% warning & 100% exceeded)  
- View spending analytics with charts  
- Upload receipt images for records  

### 🎯 Target Users
- 🎓 Students – Track food, transport, study materials  
- 💼 Employees – Manage personal/work expenses  
- ✍️ Freelancers – Track project costs  
- 👨‍👩‍👧‍👦 General Users – Build better money habits  

---

## ✨ Features

### 🔐 Authentication
- User registration & login  
- Secure password hashing (bcrypt)  
- Session-based authentication  

### 💰 Expense Management
- Add / edit / delete expenses  
- Filter by category & date  
- Auto-calculated totals  

### 📊 Analytics Dashboard
- Monthly budget tracking  
- Category-wise charts (Chart.js)  
- Daily / weekly summaries  
- Budget progress bar  

### 📸 Receipt Upload
- Upload expense receipts  
- Preview before saving  
- Stored in Azure Blob Storage  

### 📥 Export
- Export all expenses as CSV  

---

## 🛠️ Technologies Used

| Layer | Technology |
|------|------------|
| Frontend | HTML, CSS, JavaScript, Bootstrap, Chart.js |
| Backend | Node.js, Express.js |
| Database | Azure SQL Database |
| Storage | Azure Blob Storage |
| Authentication | bcrypt, Express Session |
| Deployment | Azure App Service |
| Version Control | Git & GitHub |

---

## ☁️ Azure Services

| Service | Purpose |
|--------|--------|
| Azure App Service | Host web application |
| Azure SQL Database | Store user & expense data |
| Azure Blob Storage | Store receipts |

---

## 🏗️ System Architecture

```

User Browser
|
v
Azure App Service (Node.js + Express)
|
+-----------------------+
|                       |
v                       v
Azure SQL Database    Azure Blob Storage

````

---

## 🗄️ Database Schema

### Users Table
```sql
CREATE TABLE Users (
    UserID INT IDENTITY(1,1) PRIMARY KEY,
    Username NVARCHAR(50) UNIQUE NOT NULL,
    Email NVARCHAR(100) UNIQUE NOT NULL,
    PasswordHash NVARCHAR(255) NOT NULL,
    MonthlyBudget DECIMAL(10,2) DEFAULT 0,
    CreatedAt DATETIME DEFAULT GETDATE()
);
````

### Expenses Table

```sql
CREATE TABLE Expenses (
    ExpenseID INT IDENTITY(1,1) PRIMARY KEY,
    UserID INT FOREIGN KEY REFERENCES Users(UserID),
    Amount DECIMAL(10,2) NOT NULL,
    CategoryID INT FOREIGN KEY REFERENCES Categories(CategoryID),
    ExpenseDate DATE NOT NULL,
    Note NVARCHAR(255),
    ReceiptUrl NVARCHAR(500),
    CreatedAt DATETIME DEFAULT GETDATE()
);
```

### Categories Table

```sql
CREATE TABLE Categories (
    CategoryID INT IDENTITY(1,1) PRIMARY KEY,
    CategoryName NVARCHAR(50) NOT NULL
);
```

### BudgetNotifications Table

```sql
CREATE TABLE BudgetNotifications (
    NotificationID INT IDENTITY(1,1) PRIMARY KEY,
    UserID INT FOREIGN KEY REFERENCES Users(UserID),
    Month INT NOT NULL,
    Year INT NOT NULL,
    TotalSpent DECIMAL(10,2) NOT NULL,
    BudgetLimit DECIMAL(10,2) NOT NULL,
    PercentageUsed DECIMAL(5,2),
    IsNotified BIT DEFAULT 0,
    NotificationSentDate DATETIME
);
```

---

## 🚀 Installation & Setup

### Prerequisites

* Node.js (v18+)
* npm (v9+)
* Azure Account
* Git

### 1️⃣ Clone Repository

```bash
git clone https://github.com/your-username/expense-tracker.git
cd expense-tracker
```

### 2️⃣ Install Dependencies

```bash
npm install
```

### 3️⃣ Create `.env` File

```env
PORT=3000
SESSION_SECRET=expense_tracker_secret

DB_SERVER=your-server.database.windows.net
DB_NAME=ExpenseTrackerDB
DB_USER=your-username
DB_PASSWORD=your-password

AZURE_STORAGE_CONNECTION_STRING=your-connection-string
AZURE_STORAGE_CONTAINER_NAME=receipt
```

### 4️⃣ Run Locally

```bash
npm run dev
```

Open:

```
http://localhost:3000
```

---

## ☁️ Azure Deployment

### Create App Service

```bash
az appservice plan create \
--name ExpenseTrackerPlan \
--resource-group ExpenseTrackerRG \
--sku FREE \
--is-linux \
--location "southeastasia"
```

### Create Web App

```bash
az webapp create \
--name expense-final-app \
--resource-group ExpenseTrackerRG \
--plan ExpenseTrackerPlan \
--runtime "NODE|22-lts"
```

### Deploy Code

```bash
zip -r deploy.zip . -x "node_modules/*"

az webapp deploy \
--name expense-final-app \
--resource-group ExpenseTrackerRG \
--src-path deploy.zip \
--type zip
```

### Set Environment Variables

```bash
az webapp config appsettings set \
--name expense-final-app \
--resource-group ExpenseTrackerRG \
--settings \
DB_SERVER="your-server" \
DB_NAME="ExpenseTrackerDB" \
DB_USER="your-user" \
DB_PASSWORD="your-password" \
SESSION_SECRET="production_secret" \
AZURE_STORAGE_CONNECTION_STRING="your-connection-string" \
AZURE_STORAGE_CONTAINER_NAME="receipt"
```

### Restart App

```bash
az webapp restart \
--name expense-final-app \
--resource-group ExpenseTrackerRG
```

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

## 🤝 Contributing

* Fork repository
* Create feature branch
* Commit changes
* Push branch
* Open Pull Request

---

## 📄 License

MIT License

---

## 🙏 Acknowledgments

* Microsoft Azure
* Bootstrap
* Chart.js

---

## 📞 Contact

**Name:** MNFH. Nifa
**Reg No:** SEU/IS/20/ICT/073
**Course:** Cloud Application Development
**GitHub:** [https://github.com/your-username](https://github.com/your-username)

---

## 🔗 Links

* Live App: [https://expense-final-app.azurewebsites.net](https://expense-final-app.azurewebsites.net)
* GitHub Repository
* Azure Portal

---

⭐ Made with ❤️ for Cloud Application Development

```

---

If you want next level improvement, I can also:
- 🚀 Add **GitHub profile banner**
- 🎨 Make it **super professional (like top GitHub repos)**
- 📄 Convert this into a **PDF report for submission**
- 📊 Or make a **PowerPoint presentation**

Just tell me 👍
```
