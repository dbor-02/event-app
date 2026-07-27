// src/pages/Login.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  
  const { darkMode, toggleDarkMode } = useTheme();

  const handleLogin = async (e) => {
    e.preventDefault();
    
    // Obtener usuarios guardados
    const usersData = localStorage.getItem('appUsers');
    if (!usersData) {
      setError('No hay usuarios registrados. Contacta al administrador.');
      return;
    }
    
    const users = JSON.parse(usersData);
    const user = users.find(u => u.email === email && u.password === password);
    
    if (user) {
      localStorage.setItem('userRole', user.role);
      localStorage.setItem('userEmail', user.email);
      
      // Verificar si hay un evento pendiente por redirigir
      const redirectEvent = localStorage.getItem('redirectEvent');
      if (redirectEvent) {
        localStorage.removeItem('redirectEvent');
        navigate(`/event/${redirectEvent}`);
      } else {
        navigate('/dashboard');
      }
    } else {
      setError('Usuario o contraseña incorrectos');
    }
  };

  return (
    <div className={`container-fluid vh-100 d-flex align-items-center justify-content-center ${darkMode ? 'dark-mode' : 'bg-light'}`}>
      <div className="card shadow p-4" style={{ maxWidth: '400px', width: '100%' }}>
        <div className="d-flex justify-content-end mb-2">
          <button className="btn btn-outline-secondary btn-sm" onClick={toggleDarkMode}>
            {darkMode ? 'Modo Claro' : 'Modo Oscuro'}
          </button>
        </div>

        <div className="text-center mb-4">
          <h1 className="h3 mb-2">EventApp</h1>
          <p className="text-muted small">Gestion de eventos inteligente</p>
        </div>

        <form onSubmit={handleLogin}>
          <div className="mb-3">
            <label className="form-label small fw-bold">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="form-control"
              placeholder="admin@evento.com"
              required
            />
          </div>

          <div className="mb-3">
            <label className="form-label small fw-bold">Contraseña</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="form-control"
              placeholder="Ingrese su contraseña"
              required
            />
          </div>

          {error && (
            <div className="alert alert-danger py-2 small">
              {error}
            </div>
          )}

          <button type="submit" className="btn btn-primary w-100">
            Iniciar Sesion
          </button>
        </form>

        <div className="text-center mt-3">
          <small className="text-muted">
            Demo: admin@evento.com / 123456
          </small>
        </div>
      </div>
    </div>
  );
}