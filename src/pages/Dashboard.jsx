// src/pages/Dashboard.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useRole } from '../context/RoleContext';

export default function Dashboard() {
  const navigate = useNavigate();
  const { darkMode, toggleDarkMode } = useTheme();
  const { role } = useRole();

  const [events] = useState([
    { id: '1', name: 'Boda Pérez', date: '15/07/2026', location: 'Salón Principal', tables: 12 },
    { id: '2', name: 'Stand-up Comedy', date: '15/07/2026', location: 'Auditorio', tables: 8 },
    { id: '3', name: 'Fiesta Empresarial', date: '20/07/2026', location: 'Terraza', tables: 15 },
  ]);

  const handleLogout = () => {
    localStorage.removeItem('userRole');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('redirectEvent');
    navigate('/login');
  };

  return (
    <div className={`container-fluid vh-100 ${darkMode ? 'dark-mode' : 'bg-light'}`}>
      {/* Navbar */}
      <nav className="navbar navbar-light bg-white shadow-sm px-4 py-3">
        <div className="container-fluid">
          <span className="navbar-brand fw-bold">EventApp</span>
          <div>
            <span className="badge bg-secondary me-2">
              <i className="bi bi-person-circle me-1"></i> {role}
            </span>
            
            {role === 'admin' && (
              <button className="btn btn-outline-primary btn-sm me-2" onClick={() => navigate('/admin/users')}>
                <i className="bi bi-people me-1"></i> Usuarios
              </button>
            )}
            
            <button className="btn btn-outline-secondary btn-sm me-2" onClick={toggleDarkMode}>
              {darkMode ? (
                <><i className="bi bi-sun me-1"></i> Modo Claro</>
              ) : (
                <><i className="bi bi-moon me-1"></i> Modo Oscuro</>
              )}
            </button>
            
            <button onClick={handleLogout} className="btn btn-outline-danger btn-sm">
              <i className="bi bi-box-arrow-right me-1"></i> Cerrar Sesión
            </button>
          </div>
        </div>
      </nav>

      {/* Contenido */}
      <div className="container py-4">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h2>Mis Eventos</h2>
            <p className="text-muted">Selecciona un evento para gestionarlo</p>
          </div>
          <button className="btn btn-primary">
            <i className="bi bi-plus-circle me-1"></i> Nuevo Evento
          </button>
        </div>

        <div className="row">
          {events.map((event) => (
            <div key={event.id} className="col-md-4 mb-3">
              <div className="card h-100 shadow-sm" onClick={() => navigate(`/event/${event.id}`)} style={{ cursor: 'pointer' }}>
                <div className="card-body">
                  <h5 className="card-title">{event.name}</h5>
                  <p className="card-text text-muted small">
                    <i className="bi bi-calendar-event me-1"></i> {event.date}
                  </p>
                  <p className="card-text text-muted small">
                    <i className="bi bi-geo-alt me-1"></i> {event.location}
                  </p>
                  <span className="badge bg-primary">Activo</span>
                  <span className="badge bg-secondary ms-1">{event.tables} mesas</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}