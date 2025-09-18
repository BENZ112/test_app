const express = require('express');
const router = express.Router();
const sql = require('mssql');
const Joi = require('joi');

// Validation schemas
const employeeSchema = Joi.object({
    firstName: Joi.string().min(1).max(50).required().messages({
        'string.empty': 'กรุณากรอกชื่อ',
        'string.max': 'ชื่อต้องไม่เกิน 50 ตัวอักษร',
        'any.required': 'กรุณากรอกชื่อ'
    }),
    lastName: Joi.string().min(1).max(50).required().messages({
        'string.empty': 'กรุณากรอกนามสกุล',
        'string.max': 'นามสกุลต้องไม่เกิน 50 ตัวอักษร',
        'any.required': 'กรุณากรอกนามสกุล'
    }),
    email: Joi.string().email().max(100).required().messages({
        'string.email': 'รูปแบบอีเมลไม่ถูกต้อง',
        'string.max': 'อีเมลต้องไม่เกิน 100 ตัวอักษร',
        'any.required': 'กรุณากรอกอีเมล'
    }),
    phone: Joi.string().max(20).allow('', null).messages({
        'string.max': 'เบอร์โทรต้องไม่เกิน 20 ตัวอักษร'
    }),
    department: Joi.string().max(100).allow('', null).messages({
        'string.max': 'ชื่อแผนกต้องไม่เกิน 100 ตัวอักษร'
    }),
    position: Joi.string().max(100).allow('', null).messages({
        'string.max': 'ตำแหน่งต้องไม่เกิน 100 ตัวอักษร'
    }),
    salary: Joi.number().min(0).allow(null).messages({
        'number.min': 'เงินเดือนต้องไม่น้อยกว่า 0'
    }),
    startDate: Joi.date().iso().allow('', null).messages({
        'date.format': 'รูปแบบวันที่ไม่ถูกต้อง'
    })
});

const searchSchema = Joi.object({
    term: Joi.string().min(1).max(100).required().messages({
        'string.empty': 'กรุณาระบุคำค้นหา',
        'string.max': 'คำค้นหาต้องไม่เกิน 100 ตัวอักษร'
    })
});

// GET /api/employees - ดึงข้อมูลพนักงานทั้งหมด
router.get('/', async (req, res) => {
    try {
        console.log('📋 Fetching all employees...');
        const pool = await global.poolPromise;
        const result = await pool.request()
            .execute('sp_GetAllEmployees');
        
        const employees = result.recordset.map(emp => ({
            id: emp.EmployeeID,
            firstName: emp.FirstName,
            lastName: emp.LastName,
            email: emp.Email,
            phone: emp.Phone,
            department: emp.DepartmentName,
            position: emp.Position,
            salary: emp.Salary,
            startDate: emp.StartDate ? emp.StartDate.toISOString().split('T')[0] : null,
            isActive: emp.IsActive,
            createdDate: emp.CreatedDate,
            updatedDate: emp.UpdatedDate
        }));

        console.log(`✅ Retrieved ${employees.length} employees`);
        res.json({
            success: true,
            data: employees,
            count: employees.length,
            message: `พบข้อมูลพนักงาน ${employees.length} คน`
        });
    } catch (err) {
        console.error('❌ Error fetching employees:', err);
        res.status(500).json({
            success: false,
            message: 'เกิดข้อผิดพลาดในการดึงข้อมูลพนักงาน',
            error: err.message
        });
    }
});

// GET /api/employees/search - ค้นหาพนักงาน
router.get('/search', async (req, res) => {
    try {
        const { error, value } = searchSchema.validate(req.query);
        if (error) {
            return res.status(400).json({
                success: false,
                message: error.details[0].message
            });
        }

        const { term } = value;
        console.log(`🔍 Searching employees with term: "${term}"`);
        
        const pool = await global.poolPromise;
        const result = await pool.request()
            .input('SearchTerm', sql.NVarChar(100), term)
            .execute('sp_SearchEmployees');
        
        const employees = result.recordset.map(emp => ({
            id: emp.EmployeeID,
            firstName: emp.FirstName,
            lastName: emp.LastName,
            email: emp.Email,
            phone: emp.Phone,
            department: emp.DepartmentName,
            position: emp.Position,
            salary: emp.Salary,
            startDate: emp.StartDate ? emp.StartDate.toISOString().split('T')[0] : null,
            isActive: emp.IsActive
        }));

        console.log(`✅ Search found ${employees.length} employees`);
        res.json({
            success: true,
            data: employees,
            count: employees.length,
            searchTerm: term,
            message: `พบข้อมูลพนักงาน ${employees.length} คน จากการค้นหา "${term}"`
        });
    } catch (err) {
        console.error('❌ Error searching employees:', err);
        res.status(500).json({
            success: false,
            message: 'เกิดข้อผิดพลาดในการค้นหาพนักงาน',
            error: err.message
        });
    }
});

// GET /api/employees/:id - ดึงข้อมูลพนักงานตาม ID
router.get('/:id', async (req, res) => {
    try {
        const employeeId = parseInt(req.params.id);
        
        if (isNaN(employeeId)) {
            return res.status(400).json({
                success: false,
                message: 'รหัสพนักงานต้องเป็นตัวเลข'
            });
        }

        console.log(`👤 Fetching employee ID: ${employeeId}`);
        
        const pool = await global.poolPromise;
        const result = await pool.request()
            .input('EmployeeID', sql.Int, employeeId)
            .query(`
                SELECT 
                    e.EmployeeID, e.FirstName, e.LastName, e.Email, e.Phone,
                    d.DepartmentName, e.Position, e.Salary, e.StartDate, 
                    e.IsActive, e.CreatedDate, e.UpdatedDate
                FROM Employees e
                LEFT JOIN Departments d ON e.DepartmentID = d.DepartmentID
                WHERE e.EmployeeID = @EmployeeID AND e.IsActive = 1
            `);

        if (result.recordset.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'ไม่พบข้อมูลพนักงาน'
            });
        }

        const emp = result.recordset[0];
        const employee = {
            id: emp.EmployeeID,
            firstName: emp.FirstName,
            lastName: emp.LastName,
            email: emp.Email,
            phone: emp.Phone,
            department: emp.DepartmentName,
            position: emp.Position,
            salary: emp.Salary,
            startDate: emp.StartDate ? emp.StartDate.toISOString().split('T')[0] : null,
            isActive: emp.IsActive,
            createdDate: emp.CreatedDate,
            updatedDate: emp.UpdatedDate
        };

        console.log(`✅ Retrieved employee: ${employee.firstName} ${employee.lastName}`);
        res.json({
            success: true,
            data: employee,
            message: 'ดึงข้อมูลพนักงานสำเร็จ'
        });
    } catch (err) {
        console.error('❌ Error fetching employee:', err);
        res.status(500).json({
            success: false,
            message: 'เกิดข้อผิดพลาดในการดึงข้อมูลพนักงาน',
            error: err.message
        });
    }
});

// POST /api/employees - เพิ่มพนักงานใหม่
router.post('/', async (req, res) => {
    try {
        const { error, value } = employeeSchema.validate(req.body);
        if (error) {
            return res.status(400).json({
                success: false,
                message: 'ข้อมูลไม่ถูกต้อง',
                errors: error.details.map(detail => detail.message)
            });
        }

        console.log('➕ Creating new employee:', value.firstName, value.lastName);
        
        const pool = await global.poolPromise;
        const result = await pool.request()
            .input('FirstName', sql.NVarChar(50), value.firstName)
            .input('LastName', sql.NVarChar(50), value.lastName)
            .input('Email', sql.NVarChar(100), value.email)
            .input('Phone', sql.NVarChar(20), value.phone || null)
            .input('DepartmentName', sql.NVarChar(100), value.department || null)
            .input('Position', sql.NVarChar(100), value.position || null)
            .input('Salary', sql.Decimal(10, 2), value.salary || null)
            .input('StartDate', sql.Date, value.startDate || null)
            .execute('sp_CreateEmployee');

        const newEmployeeId = result.recordset[0].NewEmployeeID;

        console.log(`✅ Created employee with ID: ${newEmployeeId}`);
        res.status(201).json({
            success: true,
            message: 'เพิ่มข้อมูลพนักงานสำเร็จ',
            data: { 
                employeeId: newEmployeeId,
                firstName: value.firstName,
                lastName: value.lastName,
                email: value.email
            }
        });
    } catch (err) {
        console.error('❌ Error creating employee:', err);
        
        if (err.number === 2627) { // Unique constraint violation
            return res.status(409).json({
                success: false,
                message: 'อีเมลนี้มีในระบบแล้ว กรุณาใช้อีเมลอื่น'
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'เกิดข้อผิดพลาดในการเพิ่มข้อมูลพนักงาน',
            error: err.message
        });
    }
});

// PUT /api/employees/:id - อัพเดทข้อมูลพนักงาน
router.put('/:id', async (req, res) => {
    try {
        const employeeId = parseInt(req.params.id);
        
        if (isNaN(employeeId)) {
            return res.status(400).json({
                success: false,
                message: 'รหัสพนักงานต้องเป็นตัวเลข'
            });
        }

        const { error, value } = employeeSchema.validate(req.body);
        if (error) {
            return res.status(400).json({
                success: false,
                message: 'ข้อมูลไม่ถูกต้อง',
                errors: error.details.map(detail => detail.message)
            });
        }

        console.log(`✏️ Updating employee ID: ${employeeId}`);
        
        const pool = await global.poolPromise;
        const result = await pool.request()
            .input('EmployeeID', sql.Int, employeeId)
            .input('FirstName', sql.NVarChar(50), value.firstName)
            .input('LastName', sql.NVarChar(50), value.lastName)
            .input('Email', sql.NVarChar(100), value.email)
            .input('Phone', sql.NVarChar(20), value.phone || null)
            .input('DepartmentName', sql.NVarChar(100), value.department || null)
            .input('Position', sql.NVarChar(100), value.position || null)
            .input('Salary', sql.Decimal(10, 2), value.salary || null)
            .input('StartDate', sql.Date, value.startDate || null)
            .execute('sp_UpdateEmployee');

        const rowsAffected = result.recordset[0].RowsAffected;

        if (rowsAffected === 0) {
            return res.status(404).json({
                success: false,
                message: 'ไม่พบข้อมูลพนักงานที่ต้องการแก้ไข'
            });
        }

        console.log(`✅ Updated employee ID: ${employeeId}`);
        res.json({
            success: true,
            message: 'อัพเดทข้อมูลพนักงานสำเร็จ',
            data: {
                employeeId: employeeId,
                firstName: value.firstName,
                lastName: value.lastName,
                email: value.email
            }
        });
    } catch (err) {
        console.error('❌ Error updating employee:', err);
        
        if (err.number === 2627) { // Unique constraint violation
            return res.status(409).json({
                success: false,
                message: 'อีเมลนี้มีในระบบแล้ว กรุณาใช้อีเมลอื่น'
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'เกิดข้อผิดพลาดในการอัพเดทข้อมูลพนักงาน',
            error: err.message
        });
    }
});

// DELETE /api/employees/:id - ลบพนักงาน (Soft Delete)
router.delete('/:id', async (req, res) => {
    try {
        const employeeId = parseInt(req.params.id);
        
        if (isNaN(employeeId)) {
            return res.status(400).json({
                success: false,
                message: 'รหัสพนักงานต้องเป็นตัวเลข'
            });
        }

        console.log(`🗑️ Deleting employee ID: ${employeeId}`);
        
        const pool = await global.poolPromise;
        const result = await pool.request()
            .input('EmployeeID', sql.Int, employeeId)
            .execute('sp_DeleteEmployee');

        const rowsAffected = result.recordset[0].RowsAffected;

        if (rowsAffected === 0) {
            return res.status(404).json({
                success: false,
                message: 'ไม่พบข้อมูลพนักงานที่ต้องการลบ'
            });
        }

        console.log(`✅ Deleted employee ID: ${employeeId}`);
        res.json({
            success: true,
            message: 'ลบข้อมูลพนักงานสำเร็จ',
            data: { employeeId: employeeId }
        });
    } catch (err) {
        console.error('❌ Error deleting employee:', err);
        res.status(500).json({
            success: false,
            message: 'เกิดข้อผิดพลาดในการลบข้อมูลพนักงาน',
            error: err.message
        });
    }
});

module.exports = router;