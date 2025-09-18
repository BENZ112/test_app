// backend/server.js (ESM แบบเต็ม)
import dotenv from 'dotenv';
dotenv.config({ path: 'c:\\my-app\\.env' });

import express from 'express';
import sql from 'mssql';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Database configuration
const dbConfig = {
    user: process.env.DB_USER || 'benz',
    password: process.env.DB_PASSWORD || '123456',
    server: process.env.DB_SERVER || 'DESKTOP-4V67M9J\SQLEXPRESS',
    database: process.env.DB_NAME || 'EmployeeManagement',
    options: {
        encrypt: true, // Use this if you're on Windows Azure
        trustServerCertificate: true // Use this for local development
    },
    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
    }
};

// Connect to database
let pool;

async function initializeDatabase() {
    try {
        pool = await sql.connect(dbConfig);
        console.log('Connected to SQL Server database');
    } catch (err) {
        console.error('Database connection failed:', err);
        process.exit(1);
    }
}

// Routes

// GET /api/employees - Get all employees or search
app.get('/api/employees', async (req, res) => {
    try {
        const { search } = req.query;
        let result;

        if (search && search.trim() !== '') {
            const request = pool.request();
            request.input('SearchTerm', sql.NVarChar, search);
            result = await request.execute('sp_SearchEmployees');
        } else {
            result = await pool.request().execute('sp_GetAllEmployees');
        }

        res.json({
            success: true,
            data: result.recordset
        });
    } catch (err) {
        console.error('Error fetching employees:', err);
        res.status(500).json({
            success: false,
            message: 'เกิดข้อผิดพลาดในการดึงข้อมูลพนักงาน',
            error: err.message
        });
    }
});

// GET /api/employees/:id - Get employee by ID
app.get('/api/employees/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const request = pool.request();
        request.input('Id', sql.Int, id);
        
        const result = await request.execute('sp_GetEmployeeById');
        
        if (result.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'ไม่พบข้อมูลพนักงาน'
            });
        }

        res.json({
            success: true,
            data: result.recordset[0]
        });
    } catch (err) {
        console.error('Error fetching employee:', err);
        res.status(500).json({
            success: false,
            message: 'เกิดข้อผิดพลาดในการดึงข้อมูลพนักงาน',
            error: err.message
        });
    }
});

// POST /api/employees - Create new employee
app.post('/api/employees', async (req, res) => {
    try {
        const { FirstName, LastName,Email,  Phone, Department ,  Position, Salary,  StartDate} = req.body;
        
        // Validation
        if (!FirstName || !LastName || !Email) {
            return res.status(400).json({
                success: false,
                message: 'กรุณากรอกข้อมูลที่จำเป็น (ชื่อ, นามสกุล, อีเมล)'
            });
        }

        const request = pool.request();
        request.input('FirstName', sql.NVarChar, FirstName);
        request.input('LastName', sql.NVarChar, LastName);
        request.input('Email', sql.NVarChar, Email);
        request.input('Phone', sql.NVarChar, Phone || null);
        request.input('Department', sql.NVarChar, Department || null);
        request.input('Position', sql.NVarChar, Position || null);
        request.input('Salary', sql.Decimal, Salary || null);
        request.input('StartDate', sql.Date, StartDate || null);

        const result = await request.execute('sp_CreateEmployee');
        const newId = result.recordset[0].Id;

        res.status(201).json({
            success: true,
            message: 'เพิ่มข้อมูลพนักงานสำเร็จ',
            data: { id: newId }
        });
    } catch (err) {
        console.error('Error creating employee:', err);
        
        // Handle duplicate email error
        if (err.number === 2627) {
            return res.status(400).json({
                success: false,
                message: 'อีเมลนี้มีอยู่ในระบบแล้ว'
            });
        }

        res.status(500).json({
            success: false,
            message: 'เกิดข้อผิดพลาดในการเพิ่มข้อมูลพนักงาน',
            error: err.message
        });
    }
});

// PUT /api/employees/:id - Update employee
app.put('/api/employees/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { FirstName, LastName, Email, Phone, Department, Position, Salary, StartDate } = req.body;
        
        // Validation
        if (!FirstName || !LastName || !Email) {
            return res.status(400).json({
                success: false,
                message: 'กรุณากรอกข้อมูลที่จำเป็น (ชื่อ, นามสกุล, อีเมล)'
            });
        }

        const request = pool.request();
        request.input('Id', sql.Int, id);
        request.input('FirstName', sql.NVarChar, FirstName);
        request.input('LastName', sql.NVarChar, LastName);
        request.input('Email', sql.NVarChar, Email);
        request.input('Phone', sql.NVarChar, Phone || null);
        request.input('Department', sql.NVarChar, Department  || null);
        request.input('Position', sql.NVarChar, Position || null);
        request.input('Salary', sql.Decimal, Salary || null);
        request.input('StartDate', sql.Date,  StartDate || null);

        const result = await request.execute('sp_UpdateEmployee');
        
        if (result.recordset[0].RowsAffected === 0) {
            return res.status(404).json({
                success: false,
                message: 'ไม่พบข้อมูลพนักงานที่ต้องการแก้ไข'
            });
        }

        res.json({
            success: true,
            message: 'แก้ไขข้อมูลพนักงานสำเร็จ'
        });
    } catch (err) {
        console.error('Error updating employee:', err);
        
        // Handle duplicate email error
        if (err.number === 2627) {
            return res.status(400).json({
                success: false,
                message: 'อีเมลนี้มีอยู่ในระบบแล้ว'
            });
        }

        res.status(500).json({
            success: false,
            message: 'เกิดข้อผิดพลาดในการแก้ไขข้อมูลพนักงาน',
            error: err.message
        });
    }
});

// DELETE /api/employees/:id - Delete employee
app.delete('/api/employees/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const request = pool.request();
        request.input('Id', sql.Int, id);

        const result = await request.execute('sp_DeleteEmployee');
        
        if (result.recordset[0].RowsAffected === 0) {
            return res.status(404).json({
                success: false,
                message: 'ไม่พบข้อมูลพนักงานที่ต้องการลบ'
            });
        }

        res.json({
            success: true,
            message: 'ลบข้อมูลพนักงานสำเร็จ'
        });
    } catch (err) {
        console.error('Error deleting employee:', err);
        res.status(500).json({
            success: false,
            message: 'เกิดข้อผิดพลาดในการลบข้อมูลพนักงาน',
            error: err.message
        });
    }
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'Server is running' });
});

// Start server
async function startServer() {
    await initializeDatabase();
    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
}

startServer().catch(err => {
    console.error('Failed to start server:', err);
});

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('Shutting down gracefully...');
    if (pool) {
        await pool.close();
    }
    process.exit(0);
});

export default app;