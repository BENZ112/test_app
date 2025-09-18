'use client'
import React, { useState, useEffect } from "react";

interface Employee {
  Id: number;
  FirstName: string;
  LastName: string;
  Email: string;
  Phone?: string;
  Department?: string;
  Position?: string;
  Salary?: number | null;
  StartDate?: string;
}

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

const EmployeeManagement: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [formData, setFormData] = useState<Omit<Employee, "Id">>({
    FirstName: "",
    LastName: "",
    Email: "",
    Phone: "",
    Department: "",
    Position: "",
    Salary: null,
    StartDate: "",
  });

  // API Functions
  const fetchEmployees = async (search = "") => {
    setLoading(true);
    setError("");
    try {
      const url = search 
        ? `${API_BASE_URL}/employees?search=${encodeURIComponent(search)}`
        : `${API_BASE_URL}/employees`;
      
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.success) {
        setEmployees(data.data);
      } else {
        setError(data.message || "เกิดข้อผิดพลาดในการดึงข้อมูล");
      }
    } catch (err) {
      setError("ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้");
      console.error("Fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  const createEmployee = async (employeeData: Omit<Employee, "Id">) => {
    try {
      const response = await fetch(`${API_BASE_URL}/employees`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(employeeData),
      });
      
      const data = await response.json();
      return data;
    } catch (err) {
      console.error("Create error:", err);
      return { success: false, message: "ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้" };
    }
  };

  const updateEmployee = async (id: number, employeeData: Omit<Employee, "Id">) => {
    try {
      const response = await fetch(`${API_BASE_URL}/employees/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(employeeData),
      });
      
      const data = await response.json();
      return data;
    } catch (err) {
      console.error("Update error:", err);
      return { success: false, message: "ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้" };
    }
  };

  const deleteEmployeeAPI = async (id: number) => {
    try {
      const response = await fetch(`${API_BASE_URL}/employees/${id}`, {
        method: 'DELETE',
      });
      
      const data = await response.json();
      return data;
    } catch (err) {
      console.error("Delete error:", err);
      return { success: false, message: "ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้" };
    }
  };

  // Load employees on component mount
  useEffect(() => {
    fetchEmployees();
  }, []);

  // Search employees when search term changes
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchEmployees(searchTerm);
    }, 500); // Debounce search

    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  // Clear messages after 5 seconds
  useEffect(() => {
    if (error || successMessage) {
      const timer = setTimeout(() => {
        setError("");
        setSuccessMessage("");
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [error, successMessage]);

  // Format number
  const formatNumber = (num: number) => num.toLocaleString("th-TH");

  // Format date
  const formatDate = (dateString: string) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return date.toLocaleDateString("th-TH", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Handle form submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccessMessage("");

    try {
      const result = editingId 
        ? await updateEmployee(editingId, formData)
        : await createEmployee(formData);

      if (result.success) {
        setSuccessMessage(result.message);
        resetForm();
        await fetchEmployees(searchTerm);
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError("เกิดข้อผิดพลาดที่ไม่คาดคิด");
    } finally {
      setLoading(false);
    }
  };

  // Handle form change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "Salary" ? (value ? parseFloat(value) : null) : value,
    }));
  };

  // Edit employee
  const editEmployee = (employee: Employee) => {
    setFormData({
      FirstName: employee.FirstName,
      LastName: employee.LastName,
      Email: employee.Email,
      Phone: employee.Phone || "",
      Department: employee.Department || "",
      Position: employee.Position || "",
      Salary: employee.Salary,
      StartDate: employee.StartDate || "",
    });
    setEditingId(employee.Id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Delete employee
  const deleteEmployee = async (id: number) => {
    if (window.confirm("คุณแน่ใจหรือไม่ที่จะลบพนักงานคนนี้?")) {
      setLoading(true);
      const result = await deleteEmployeeAPI(id);
      
      if (result.success) {
        setSuccessMessage(result.message);
        await fetchEmployees(searchTerm);
      } else {
        setError(result.message);
      }
      setLoading(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      FirstName: "",
      LastName: "",
      Email: "",
      Phone: "",
      Department: "",
      Position: "",
      Salary: null,
      StartDate: "",
    });
    setEditingId(null);
  };

  const inputStyle = {
    width: '100%',
    padding: '12px',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    fontSize: '16px',
    boxSizing: 'border-box' as const,
    outline: 'none',
    transition: 'border-color 0.2s'
  };

  const buttonStyle = {
    padding: '10px 16px',
    border: 'none',
    borderRadius: '6px',
    fontSize: '14px',
    cursor: 'pointer',
    margin: '0 4px',
    transition: 'background-color 0.2s',
    disabled: loading
  };

  const primaryButtonStyle = {
    ...buttonStyle,
    backgroundColor: loading ? '#9ca3af' : '#3b82f6',
    color: 'white'
  };

  const editButtonStyle = {
    ...buttonStyle,
    backgroundColor: '#f59e0b',
    color: 'white'
  };

  const deleteButtonStyle = {
    ...buttonStyle,
    backgroundColor: '#ef4444',
    color: 'white'
  };

  const cancelButtonStyle = {
    ...buttonStyle,
    backgroundColor: '#6b7280',
    color: 'white'
  };

  return (
    <div style={{
      fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif',
      backgroundColor: '#f9fafb',
      minHeight: '100vh',
      padding: '20px',
      color: '#000'
    }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        
        {/* Header */}
        <div style={{
          textAlign: 'center',
          marginBottom: '30px',
          padding: '30px',
          backgroundColor: 'white',
          borderRadius: '10px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: '#000'
        }}>
          <h1 style={{ fontSize: '2.5rem', margin: '0 0 10px 0' }}>
            🏢 ระบบจัดการข้อมูลพนักงาน
          </h1>
          <p style={{ fontSize: '1.1rem', margin: '0' }}>
            เพิ่ม แก้ไข ลบ และค้นหาข้อมูลพนักงาน 
          </p>
        </div>

        {/* Messages */}
        {error && (
          <div style={{
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#dc2626',
            padding: '12px',
            borderRadius: '8px',
            marginBottom: '20px',
            textAlign: 'center'
          }}>
            ❌ {error}
          </div>
        )}

        {successMessage && (
          <div style={{
            backgroundColor: '#f0fdf4',
            border: '1px solid #bbf7d0',
            color: '#16a34a',
            padding: '12px',
            borderRadius: '8px',
            marginBottom: '20px',
            textAlign: 'center'
          }}>
            ✅ {successMessage}
          </div>
        )}

        {/* Form Section */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '10px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
          padding: '30px',
          marginBottom: '30px'
        }}>
          <h2 style={{
            fontSize: '1.5rem',
            marginBottom: '20px',
            color: '#374151',
            borderBottom: '2px solid #e5e7eb',
            paddingBottom: '10px'
          }}>
            {editingId ? "✏️ แก้ไขข้อมูลพนักงาน" : "📝 เพิ่มข้อมูลพนักงานใหม่"}
          </h2>
          
          <form onSubmit={handleSubmit}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '20px',
              marginBottom: '30px'
            }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                  ชื่อ *
                </label>
                <input
                  type="text"
                  name="FirstName"
                  value={formData.FirstName}
                  onChange={handleChange}
                  required
                  disabled={loading}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                  นามสกุล *
                </label>
                <input
                  type="text"
                  name="LastName"
                  value={formData.LastName}
                  onChange={handleChange}
                  required
                  disabled={loading}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                  อีเมล *
                </label>
                <input
                  type="email"
                  name="Email"
                  value={formData.Email}
                  onChange={handleChange}
                  required
                  disabled={loading}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                  เบอร์โทรศัพท์
                </label>
                <input
                  type="tel"
                  name="Phone"
                  value={formData.Phone}
                  onChange={handleChange}
                  disabled={loading}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                  แผนก
                </label>
                <select
                  name="Department"
                  value={formData.Department}
                  onChange={handleChange}
                  disabled={loading}
                  style={{...inputStyle, backgroundColor: 'white'}}
                >
                  <option value="">เลือกแผนก</option>
                  <option value="IT">IT</option>
                  <option value="HR">HR</option>
                  <option value="การเงิน">การเงิน</option>
                  <option value="การตลาด">การตลาด</option>
                  <option value="ผลิต">ผลิต</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                  ตำแหน่ง
                </label>
                <input
                  type="text"
                  name="Position"
                  value={formData.Position}
                  onChange={handleChange}
                  disabled={loading}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                  เงินเดือน
                </label>
                <input
                  type="number"
                  name="Salary"
                  value={formData.Salary ?? ""}
                  onChange={handleChange}
                  min="0"
                  step="1000"
                  disabled={loading}
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                  วันที่เริ่มงาน
                </label>
                <input
                  type="date"
                  name="StartDate"
                  value={formData.StartDate}
                  onChange={handleChange}
                  disabled={loading}
                  style={inputStyle}
                />
              </div>
            </div>

            <div style={{ textAlign: 'center' }}>
              <button 
                type="submit"
                disabled={loading}
                style={primaryButtonStyle}
              >
                {loading ? "⏳ กำลังดำเนินการ..." : editingId ? "💾 บันทึกการแก้ไข" : "✅ เพิ่มข้อมูล"}
              </button>
              
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  disabled={loading}
                  style={cancelButtonStyle}
                >
                  ❌ ยกเลิก
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Search Section */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '10px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
          padding: '20px',
          marginBottom: '30px',
          display: 'flex',
          gap: '15px',
          alignItems: 'center'
        }}>
          <input
            type="text"
            placeholder="🔍 ค้นหาพนักงาน (ชื่อ, นามสกุล, แผนก, ตำแหน่ง...)"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            disabled={loading}
            style={{
              ...inputStyle,
              flex: '1'
            }}
          />
          <button 
            onClick={() => setSearchTerm("")}
            disabled={loading}
            style={cancelButtonStyle}
          >
            เคลียร์
          </button>
        </div>

        {/* Data Table */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '10px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
          padding: '30px'
        }}>
          <h2 style={{
            fontSize: '1.5rem',
            marginBottom: '20px',
            color: '#374151',
            borderBottom: '2px solid #e5e7eb',
            paddingBottom: '10px'
          }}>
            📊 รายชื่อพนักงานทั้งหมด ({employees.length} คน)
            {loading && <span style={{ color: '#6b7280', fontSize: '1rem' }}> - กำลังโหลด...</span>}
          </h2>
          
          <div style={{ overflowX: 'auto' }}>
            <table style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '14px'
            }}>
              <thead>
                <tr style={{ backgroundColor: '#f9fafb' }}>
                  <th style={{
                    padding: '12px 8px',
                    textAlign: 'left',
                    borderBottom: '2px solid #e5e7eb',
                    fontWeight: 'bold'
                  }}>รหัส</th>
                  <th style={{
                    padding: '12px 8px',
                    textAlign: 'left',
                    borderBottom: '2px solid #e5e7eb',
                    fontWeight: 'bold'
                  }}>ชื่อ-นามสกุล</th>
                  <th style={{
                    padding: '12px 8px',
                    textAlign: 'left',
                    borderBottom: '2px solid #e5e7eb',
                    fontWeight: 'bold'
                  }}>อีเมล</th>
                  <th style={{
                    padding: '12px 8px',
                    textAlign: 'left',
                    borderBottom: '2px solid #e5e7eb',
                    fontWeight: 'bold'
                  }}>เบอร์โทร</th>
                  <th style={{
                    padding: '12px 8px',
                    textAlign: 'left',
                    borderBottom: '2px solid #e5e7eb',
                    fontWeight: 'bold'
                  }}>แผนก</th>
                  <th style={{
                    padding: '12px 8px',
                    textAlign: 'left',
                    borderBottom: '2px solid #e5e7eb',
                    fontWeight: 'bold'
                  }}>ตำแหน่ง</th>
                  <th style={{
                    padding: '12px 8px',
                    textAlign: 'left',
                    borderBottom: '2px solid #e5e7eb',
                    fontWeight: 'bold'
                  }}>เงินเดือน</th>
                  <th style={{
                    padding: '12px 8px',
                    textAlign: 'left',
                    borderBottom: '2px solid #e5e7eb',
                    fontWeight: 'bold'
                  }}>วันที่เริ่มงาน</th>
                  <th style={{
                    padding: '12px 8px',
                    textAlign: 'center',
                    borderBottom: '2px solid #e5e7eb',
                    fontWeight: 'bold'
                  }}>จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {employees.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{
                      padding: '40px',
                      textAlign: 'center',
                      color: '#6b7280',
                      fontSize: '18px'
                    }}>
                      {loading ? "⏳ กำลังโหลดข้อมูล..." : "ไม่มีข้อมูลพนักงาน"}
                    </td>
                  </tr>
                ) : (
                  employees.map((emp, index) => (
                    <tr key={emp.Id} style={{
                      backgroundColor: index % 2 === 0 ? 'white' : '#f9fafb'
                    }}>
                      <td style={{ padding: '12px 8px', borderBottom: '1px solid #e5e7eb' }}>
                        #{emp.Id.toString().padStart(3, "0")}
                      </td>
                      <td style={{ padding: '12px 8px', borderBottom: '1px solid #e5e7eb', fontWeight: 'bold' }}>
                        {emp.FirstName} {emp.LastName}
                      </td>
                      <td style={{ padding: '12px 8px', borderBottom: '1px solid #e5e7eb', color: '#3b82f6' }}>
                        {emp.Email}
                      </td>
                      <td style={{ padding: '12px 8px', borderBottom: '1px solid #e5e7eb' }}>
                        {emp.Phone || "-"}
                      </td>
                      <td style={{ padding: '12px 8px', borderBottom: '1px solid #e5e7eb' }}>
                        {emp.Department || "-"}
                      </td>
                      <td style={{ padding: '12px 8px', borderBottom: '1px solid #e5e7eb' }}>
                        {emp.Position || "-"}
                      </td>
                      <td style={{ padding: '12px 8px', borderBottom: '1px solid #e5e7eb', fontWeight: 'bold', color: '#059669' }}>
                        {emp.Salary ? `${formatNumber(emp.Salary)} ฿` : "-"}
                      </td>
                      <td style={{ padding: '12px 8px', borderBottom: '1px solid #e5e7eb' }}>
                        {formatDate(emp.StartDate || "")}
                      </td>
                      <td style={{ padding: '12px 8px', borderBottom: '1px solid #e5e7eb', textAlign: 'center' }}>
                        <button
                          onClick={() => editEmployee(emp)}
                          disabled={loading}
                          style={editButtonStyle}
                        >
                          ✏️ แก้ไข
                        </button>
                        <button
                          onClick={() => deleteEmployee(emp.Id)}
                          disabled={loading}
                          style={deleteButtonStyle}
                        >
                          🗑️ ลบ
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployeeManagement;