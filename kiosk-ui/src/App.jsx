/**
 * App.jsx — Router root
 * ทำหน้าที่แค่ routing เท่านั้น ไม่มี logic หรือ UI อื่นๆ
 */
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import VendingMachinePage from './pages/VendingMachinePage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<VendingMachinePage />} />
        {/* เพิ่ม route อื่นๆ ตรงนี้ในอนาคต */}
        {/* <Route path="/admin" element={<AdminPage />} /> */}
      </Routes>
    </BrowserRouter>
  );
}