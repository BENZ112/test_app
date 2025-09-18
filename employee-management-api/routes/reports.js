const express = require('express');
const router = express.Router();
const sql = require('mssql');

// GET /api/reports/summary - รายงานสรุปตามแผนก
router.get('/summary', async (req, res) => {
    try {
        console.log('📊 Generating summary report...');
        const pool = await global.poolPromise;
        const result = await pool.request()
            .query('SELECT * FROM vw_EmployeeSummaryByDepartment ORDER BY DepartmentName');
        
        const summaryData = result.recordset.map(item => ({
            departmentName: item.DepartmentName,
            totalEmployees: item.TotalEmployees || 0,
            averageSalary: item.AverageSalary ? Math.round(item.AverageSalary * 100) / 100 : 0,
            minSalary: item.MinSalary || 0,
            maxSalary: item.MaxSalary || 0
        }));

        console.log(`✅ Generated summary for ${summaryData.length} departments`);
        res.json({
            success: true,
            data: summaryData,
            count: summaryData.length,
            message: 'สร้างรายงานสรุปสำเร็จ',
            generatedAt: new Date().toISOString()
        });
    } catch (err) {
        console.error('❌ Error generating summary report:', err);
        res.status(500).json({
            success: false,
            message: 'เกิดข้อผิดพลาดในการสร้างรายงาน',
            error: err.message
        });
    }
});

// GET /api/reports/salary-range - รายงานช่วงเงินเดือน
router.get('/salary-range', async (req, res) => {
    try {
        console.log('💰 Generating salary range report...');
        const pool = await global.poolPromise;
        const result = await pool.request()
            .query(`
                SELECT 
                    CASE 
                        WHEN Salary IS NULL THEN 'ไม่ระบุ'
                        WHEN Salary < 20000 THEN 'ต่ำกว่า 20,000'
                        WHEN Salary < 30000 THEN '20,000 - 29,999'
                        WHEN Salary < 40000 THEN '30,000 - 39,999'
                        WHEN Salary < 50000 THEN '40,000 - 49,999'
                        ELSE '50,000 ขึ้นไป'
                    END as SalaryRange,
                    COUNT(*) as EmployeeCount
                FROM Employees 
                WHERE IsActive = 1
                GROUP BY 
                    CASE 
                        WHEN Salary IS NULL THEN 'ไม่ระบุ'
                        WHEN Salary < 20000 THEN 'ต่ำกว่า 20,000'
                        WHEN Salary < 30000 THEN '20,000 - 29,999'
                        WHEN Salary < 40000 THEN '30,000 - 39,999'
                        WHEN Salary < 50000 THEN '40,000 - 49,999'
                        ELSE '50,000 ขึ้นไป'
                    END
                ORDER BY MIN(Salary)
            `);

        const salaryRanges = result.recordset.map(item => ({
            range: item.SalaryRange,
            count: item.EmployeeCount
        }));

        console.log(`✅ Generated salary range report with ${salaryRanges.length} ranges`);
        res.json({
            success: true,
            data: salaryRanges,
            count: salaryRanges.length,
            message: 'สร้างรายงานช่วงเงินเดือนสำเร็จ',
            generatedAt: new Date().toISOString()
        });
    } catch (err) {
        console.error('❌ Error generating salary range report:', err);
        res.status(500).json({
            success: false,
            message: 'เกิดข้อผิดพลาดในการสร้างรายงานช่วงเงินเดือน',
            error: err.message
        });
    }
});

// GET /api/reports/monthly-hires - รายงานการจ้างงานรายเดือน
router.get('/monthly-hires', async (req, res) => {
    try {
        const year = req.query.year || new Date().getFullYear();
        
        console.log(`📅 Generating monthly hires report for year: ${year}`);
        const pool = await global.poolPromise;
        const result = await pool.request()
            .input('Year', sql.Int, year)
            .query(`
                SELECT 
                    MONTH(StartDate) as Month,
                    DATENAME(MONTH, StartDate) as MonthName,
                    COUNT(*) as HireCount
                FROM Employees 
                WHERE YEAR(StartDate) = @Year AND IsActive = 1
                GROUP BY MONTH(StartDate), DATENAME(MONTH, StartDate)
                ORDER BY MONTH(StartDate)
            `);

        const monthlyHires = result.recordset.map(item => ({
            month: item.Month,
            monthName: item.MonthName,
            hireCount: item.HireCount
        }));

        console.log(`✅ Generated monthly hires report for ${year}`);
        res.json({
            success: true,
            data: monthlyHires,
            count: monthlyHires.length,
            year: parseInt(year),
            message: `สร้างรายงานการจ้างงานรายเดือนสำหรับปี ${year} สำเร็จ`,
            generatedAt: new Date().toISOString()
        });
    } catch (err) {
        console.error('❌ Error generating monthly hires report:', err);
        res.status(500).json({
            success: false,
            message: 'เกิดข้อผิดพลาดในการสร้างรายงานการจ้างงานรายเดือน',
            error: err.message
        });
    }
});

module.exports = router;