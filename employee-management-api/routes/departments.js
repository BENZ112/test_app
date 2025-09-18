const express = require('express');
const router = express.Router();
const sql = require('mssql');

// GET /api/departments - ดึงข้อมูลแผนกทั้งหมด
router.get('/', async (req, res) => {
    try {
        console.log('🏢 Fetching all departments...');
        const pool = await global.poolPromise;
        const result = await pool.request()
            .execute('sp_GetAllDepartments');
        
        const departments = result.recordset.map(dept => ({
            id: dept.DepartmentID,
            name: dept.DepartmentName,
            description: dept.Description
        }));

        console.log(`✅ Retrieved ${departments.length} departments`);
        res.json({
            success: true,
            data: departments,
            count: departments.length,
            message: `พบข้อมูลแผนก ${departments.length} แผนก`
        });
    } catch (err) {
        console.error('❌ Error fetching departments:', err);
        res.status(500).json({
            success: false,
            message: 'เกิดข้อผิดพลาดในการดึงข้อมูลแผนก',
            error: err.message
        });
    }
});

// GET /api/departments/:id/employees - ดึงข้อมูลพนักงานในแผนก
router.get('/:id/employees', async (req, res) => {
    try {
        const departmentId = parseInt(req.params.id);
        if (isNaN(departmentId)) {
            return res.status(400).json({
                success: false,
                message: 'รหัสแผนกต้องเป็นตัวเลข'
            });
        }

        console.log(`👥 Fetching employees in department ID: ${departmentId}`);
        const pool = await global.poolPromise;
        const result = await pool.request()
            .input('DepartmentID', sql.Int, departmentId)
            .query(`
                SELECT 
                    e.EmployeeID, e.FirstName, e.LastName, e.Email, e.Phone,
                    d.DepartmentName AS department, e.Position, e.Salary, e.StartDate
                FROM Employees e
                INNER JOIN Departments d ON e.DepartmentID = d.DepartmentID
                WHERE e.DepartmentID = @DepartmentID AND e.IsActive = 1
                ORDER BY e.FirstName, e.LastName
            `);

        const employees = result.recordset.map(emp => ({
            id: emp.EmployeeID,
            firstName: emp.FirstName,
            lastName: emp.LastName,
            email: emp.Email,
            phone: emp.Phone,
            department: emp.department,
            position: emp.Position,
            salary: emp.Salary,
            startDate: emp.StartDate ? emp.StartDate.toISOString().split('T')[0] : null
        }));

        console.log(`✅ Found ${employees.length} employees in department`);
        res.json({
            success: true,
            data: employees,
            count: employees.length,
            message: `พบพนักงาน ${employees.length} คนในแผนกนี้`
        });
    } catch (err) {
        console.error('❌ Error fetching department employees:', err);
        res.status(500).json({
            success: false,
            message: 'เกิดข้อผิดพลาดในการดึงข้อมูลพนักงานในแผนก',
            error: err.message
        });
    }
});

module.exports = router;
