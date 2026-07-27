import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import EventMap from './pages/EventMap';
import InventoryPage from './pages/InventoryPage';
import TimerPage from './pages/TimerPage';
import MenuPage from './pages/MenuPage';
import MenuEditor from './pages/MenuEditor';
import ReportPage from './pages/ReportPage';
import AdminUsers from './pages/AdminUsers';
import InvitePage from './pages/InvitePage';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/event/:eventId" element={<EventMap />} />
        <Route path="/event/:eventId/inventory" element={<InventoryPage />} />
        <Route path="/event/:eventId/timer" element={<TimerPage />} />
        <Route path="/menu/:eventId/:tableNumber" element={<MenuPage />} />
        <Route path="/event/:eventId/menu-editor" element={<MenuEditor />} />
        <Route path="/event/:eventId/report" element={<ReportPage />} />
        <Route path="/admin/users" element={<AdminUsers />} />
        <Route path="/invite/:eventId" element={<InvitePage />} />
        <Route path="/" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}

export default App;