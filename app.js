const express = require('express');
const session = require('express-session');
const path = require('path');
const bcrypt = require('bcrypt');
const sql = require('mssql');
require('dotenv').config();

// Azure Blob Storage
const { BlobServiceClient } = require('@azure/storage-blob');
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'src/public')));

// Session
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

// Database config
const dbConfig = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    database: process.env.DB_NAME,
    options: { encrypt: true, trustServerCertificate: false }
};

async function getConnection() {
    try {
        return await sql.connect(dbConfig);
    } catch (err) {
        console.error('Database connection failed:', err);
        throw err;
    }
}

// ============= API ROUTES =============

// ===== UPLOAD RECEIPT =====
app.post('/api/upload-receipt', upload.single('receipt'), async (req, res) => {
    console.log('📥 Upload request received');
    console.log('📁 File:', req.file); // ✅ Shows file info

    if (!req.session.userId) {
        console.log('❌ Not logged in');
        return res.json({ success: false, message: 'Not logged in' });
    }
    
    try {
        const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
        const containerName = process.env.AZURE_STORAGE_CONTAINER_NAME;
        
        console.log('🔑 Connection string exists:', !!connectionString);
        console.log('📁 Container:', containerName);
        
        const accountNameMatch = connectionString.match(/AccountName=([^;]+)/);
        const accountName = accountNameMatch ? accountNameMatch[1] : null;
        console.log('🏷️ Account name:', accountName);
        
        if (!accountName) {
            throw new Error('Could not extract AccountName from connection string');
        }
        
        const blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
        const containerClient = blobServiceClient.getContainerClient(containerName);
        
        const blobName = `${Date.now()}-${req.file.originalname}`;
        console.log('📤 Uploading:', blobName);
        
        const blockBlobClient = containerClient.getBlockBlobClient(blobName);
        await blockBlobClient.upload(req.file.buffer, req.file.buffer.length);
        
        const imageUrl = `https://${accountName}.blob.core.windows.net/${containerName}/${blobName}`;
        
        console.log('✅ Receipt uploaded:', imageUrl);
        res.json({ success: true, imageUrl: imageUrl });
        
    } catch (err) {
        console.error('❌ ERROR:', err.message);
        console.error('📋 Full error:', err);
        res.json({ success: false, message: 'Upload failed: ' + err.message });
    }
});

// ===== REGISTER =====
app.post('/api/register', async (req, res) => {
    const { username, email, password, monthlyBudget } = req.body;
    
    try {
        const pool = await getConnection();
        const hashedPassword = await bcrypt.hash(password, 10);
        
        await pool.request()
            .input('username', username)
            .input('email', email)
            .input('password', hashedPassword)
            .input('budget', monthlyBudget || 0)
            .query(`INSERT INTO Users (Username, Email, PasswordHash, MonthlyBudget) 
                    VALUES (@username, @email, @password, @budget)`);
        
        res.json({ success: true });
    } catch (err) {
        res.json({ success: false, message: 'Username or email already exists' });
    }
});

// ===== LOGIN =====
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    
    try {
        const pool = await getConnection();
        const result = await pool.request()
            .input('username', username)
            .query('SELECT * FROM Users WHERE Username = @username');
        
        if (result.recordset.length === 0) {
            return res.json({ success: false, message: 'User not found' });
        }
        
        const user = result.recordset[0];
        const match = await bcrypt.compare(password, user.PasswordHash);
        
        if (match) {
            req.session.userId = user.UserID;
            req.session.username = user.Username;
            res.json({ success: true });
        } else {
            res.json({ success: false, message: 'Invalid password' });
        }
    } catch (err) {
        res.json({ success: false, message: 'Login failed' });
    }
});

// ===== DASHBOARD DATA =====
app.get('/api/dashboard', async (req, res) => {
    if (!req.session.userId) {
        return res.json({ success: false, message: 'Not logged in' });
    }
    
    const userId = req.session.userId;
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    
    try {
        const pool = await getConnection();
        
        const monthResult = await pool.request()
            .input('userId', userId)
            .input('month', currentMonth)
            .input('year', currentYear)
            .query(`SELECT COALESCE(SUM(Amount), 0) as Total 
                    FROM Expenses 
                    WHERE UserID = @userId 
                    AND MONTH(ExpenseDate) = @month 
                    AND YEAR(ExpenseDate) = @year`);
        
        const weekResult = await pool.request()
            .input('userId', userId)
            .query(`SELECT COALESCE(SUM(Amount), 0) as Total 
                    FROM Expenses 
                    WHERE UserID = @userId 
                    AND ExpenseDate >= DATEADD(day, -7, GETDATE())`);
        
        const dayResult = await pool.request()
            .input('userId', userId)
            .query(`SELECT COALESCE(SUM(Amount), 0) as Total 
                    FROM Expenses 
                    WHERE UserID = @userId 
                    AND ExpenseDate = CAST(GETDATE() AS DATE)`);
        
        const categoryResult = await pool.request()
            .input('userId', userId)
            .input('month', currentMonth)
            .input('year', currentYear)
            .query(`SELECT c.CategoryName, COALESCE(SUM(e.Amount), 0) as Total
                    FROM Categories c
                    LEFT JOIN Expenses e ON c.CategoryID = e.CategoryID 
                        AND e.UserID = @userId 
                        AND MONTH(e.ExpenseDate) = @month 
                        AND YEAR(e.ExpenseDate) = @year
                    GROUP BY c.CategoryName`);
        
        const userResult = await pool.request()
            .input('userId', userId)
            .query('SELECT MonthlyBudget FROM Users WHERE UserID = @userId');
        
        const monthlyBudget = userResult.recordset[0]?.MonthlyBudget || 0;
        const totalSpent = monthResult.recordset[0]?.Total || 0;
        const percentageUsed = monthlyBudget > 0 ? (totalSpent / monthlyBudget) * 100 : 0;
        
        let notification = null;
        if (monthlyBudget > 0 && percentageUsed >= 100) {
            notification = { type: 'danger', message: '⚠️ You have exceeded your monthly budget!' };
        } else if (monthlyBudget > 0 && percentageUsed >= 80) {
            notification = { type: 'warning', message: `⚠️ You have used ${percentageUsed.toFixed(1)}% of your budget!` };
        }
        
        res.json({
            success: true,
            username: req.session.username,
            monthlyBudget: monthlyBudget,
            totalSpent: totalSpent,
            weeklySpent: weekResult.recordset[0]?.Total || 0,
            dailySpent: dayResult.recordset[0]?.Total || 0,
            percentageUsed: percentageUsed,
            notification: notification,
            categories: categoryResult.recordset
        });
        
    } catch (err) {
        console.error(err);
        res.json({ success: false, message: 'Error loading dashboard' });
    }
});

// ===== ADD EXPENSE =====
app.post('/api/expenses', async (req, res) => {
    if (!req.session.userId) {
        return res.json({ success: false, message: 'Not logged in' });
    }
    
    const { amount, categoryId, expenseDate, note, receiptUrl } = req.body;
    
    try {
        const pool = await getConnection();
        await pool.request()
            .input('userId', req.session.userId)
            .input('amount', amount)
            .input('categoryId', categoryId)
            .input('expenseDate', expenseDate || new Date())
            .input('note', note || '')
            .input('receiptUrl', receiptUrl || null)
            .query(`INSERT INTO Expenses (UserID, Amount, CategoryID, ExpenseDate, Note, ReceiptUrl) 
                    VALUES (@userId, @amount, @categoryId, @expenseDate, @note, @receiptUrl)`);
        
        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.json({ success: false, message: 'Error adding expense' });
    }
});

// ===== GET EXPENSES =====
app.get('/api/expenses', async (req, res) => {
    if (!req.session.userId) {
        return res.json({ success: false, message: 'Not logged in' });
    }
    
    const { category, startDate, endDate, expenseId } = req.query;
    
    try {
        const pool = await getConnection();
        let query = `SELECT e.*, c.CategoryName, FORMAT(e.ExpenseDate, 'yyyy-MM-dd') as FormattedDate 
                     FROM Expenses e 
                     JOIN Categories c ON e.CategoryID = c.CategoryID 
                     WHERE e.UserID = @userId`;
        
        const request = pool.request();
        request.input('userId', req.session.userId);
        
        if (expenseId) {
            query += ' AND e.ExpenseID = @expenseId';
            request.input('expenseId', expenseId);
        } else {
            if (category && category !== 'all') {
                query += ' AND c.CategoryName = @category';
                request.input('category', category);
            }
            if (startDate) {
                query += ' AND e.ExpenseDate >= @startDate';
                request.input('startDate', startDate);
            }
            if (endDate) {
                query += ' AND e.ExpenseDate <= @endDate';
                request.input('endDate', endDate);
            }
        }
        
        query += ' ORDER BY e.ExpenseDate DESC';
        
        const result = await request.query(query);
        res.json({ success: true, expenses: result.recordset });
        
    } catch (err) {
        console.error(err);
        res.json({ success: false, message: 'Error loading expenses' });
    }
});

// ===== UPDATE EXPENSE (EDIT) =====
app.put('/api/expenses/:id', async (req, res) => {
    if (!req.session.userId) {
        return res.json({ success: false, message: 'Not logged in' });
    }

    const { amount, categoryId, expenseDate, note } = req.body;
    const expenseId = req.params.id;
    const userId = req.session.userId;

    if (!amount || amount <= 0) {
        return res.json({ success: false, message: 'Valid amount is required' });
    }

    try {
        const pool = await getConnection();
        const result = await pool.request()
            .input('expenseId', expenseId)
            .input('userId', userId)
            .input('amount', amount)
            .input('categoryId', categoryId)
            .input('expenseDate', expenseDate || new Date())
            .input('note', note || '')
            .query(`UPDATE Expenses 
                    SET Amount = @amount, 
                        CategoryID = @categoryId, 
                        ExpenseDate = @expenseDate, 
                        Note = @note
                    WHERE ExpenseID = @expenseId AND UserID = @userId`);
        
        if (result.rowsAffected[0] === 0) {
            return res.json({ success: false, message: 'Expense not found' });
        }
        
        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.json({ success: false, message: 'Error updating expense' });
    }
});

// ===== DELETE EXPENSE =====
app.delete('/api/expenses/:id', async (req, res) => {
    if (!req.session.userId) {
        return res.json({ success: false, message: 'Not logged in' });
    }
    
    try {
        const pool = await getConnection();
        await pool.request()
            .input('expenseId', req.params.id)
            .input('userId', req.session.userId)
            .query('DELETE FROM Expenses WHERE ExpenseID = @expenseId AND UserID = @userId');
        
        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.json({ success: false, message: 'Error deleting expense' });
    }
});

// ===== UPDATE BUDGET =====
app.post('/api/update-budget', async (req, res) => {
    if (!req.session.userId) {
        return res.json({ success: false, message: 'Not logged in' });
    }
    
    const { monthlyBudget } = req.body;
    
    try {
        const pool = await getConnection();
        await pool.request()
            .input('userId', req.session.userId)
            .input('budget', monthlyBudget)
            .query('UPDATE Users SET MonthlyBudget = @budget WHERE UserID = @userId');
        
        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.json({ success: false, message: 'Error updating budget' });
    }
});

// ===== LOGOUT =====
app.post('/api/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true });
});

// ===== CSV EXPORT =====
app.get('/api/export-csv', async (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({ success: false, message: 'Not logged in' });
    }
    
    try {
        const pool = await getConnection();
        const result = await pool.request()
            .input('userId', req.session.userId)
            .query(`SELECT FORMAT(e.ExpenseDate, 'yyyy-MM-dd') as Date, 
                           c.CategoryName as Category, 
                           e.Amount, 
                           e.Note 
                    FROM Expenses e 
                    JOIN Categories c ON e.CategoryID = c.CategoryID 
                    WHERE e.UserID = @userId 
                    ORDER BY e.ExpenseDate DESC`);
        
        let csv = 'Date,Category,Amount,Note\n';
        result.recordset.forEach(row => {
            csv += `${row.Date},${row.Category},${row.Amount.toFixed(2)},${row.Note || ''}\n`;
        });
        
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=expenses_${new Date().toISOString().split('T')[0]}.csv`);
        res.send(csv);
        
    } catch (err) {
        console.error(err);
        res.status(500).send('Error exporting data');
    }
});

// ===== SERVE HTML PAGES =====
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'src/public/login.html')));
app.get('/login', (req, res) => res.sendFile(path.join(__dirname, 'src/public/login.html')));
app.get('/register', (req, res) => res.sendFile(path.join(__dirname, 'src/public/register.html')));
app.get('/dashboard', (req, res) => res.sendFile(path.join(__dirname, 'src/public/dashboard.html')));
app.get('/add-expense', (req, res) => res.sendFile(path.join(__dirname, 'src/public/add-expense.html')));
app.get('/expenses', (req, res) => res.sendFile(path.join(__dirname, 'src/public/expenses.html')));

// ===== START SERVER =====
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`✅ Server running on http://localhost:${PORT}`);
    console.log(`📝 Register: http://localhost:${PORT}/register`);
    console.log(`🔐 Login: http://localhost:${PORT}/login`);
});