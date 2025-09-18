import sql from 'mssql';

const dbConfig = {
  user: 'benz',         // user ของ SQL Server
  password: '123456', // password ของ SQL Server
  server: 'localhost',          // 👈 เปลี่ยนจาก DESKTOP-… เป็น localhost
  database: 'EmployeeManagement',
  options: {
    encrypt: false,                  // ปิดถ้าใช้ local
    trustServerCertificate: true,    // ปิด warning SSL
    instanceName: 'DESKTOP-4V67M9J\SQLEXPRESS'       // 👈 ใส่ชื่อ instance ที่นี่
  }
};

export async function getConnection() {
  try {
    const pool = await sql.connect(dbConfig);
    console.log('Connected to SQL Server');
    return pool;
  } catch (err) {
    console.error('Database connection failed:', err);
    throw err;
  }
}
