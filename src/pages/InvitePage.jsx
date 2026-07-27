import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useRole } from '../context/RoleContext';

export default function InvitePage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { setRole } = useRole();
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    // Verificar si el usuario ya está logueado
    const email = localStorage.getItem('userEmail');
    const role = localStorage.getItem('userRole');
    
    if (email && role) {
      // Usuario ya logueado - redirigir al evento
      setMessage(`Bienvenido ${email}. Redirigiendo al evento #${eventId}...`);
      setLoading(false);
      setTimeout(() => {
        navigate(`/event/${eventId}`);
      }, 1500);
    } else {
      // Usuario no logueado - guardar evento destino y redirigir a login
      localStorage.setItem('redirectEvent', eventId);
      setMessage('Debes iniciar sesión para acceder al evento.');
      setLoading(false);
      setTimeout(() => {
        navigate('/login');
      }, 1500);
    }
  }, [eventId, navigate, setRole]);

  return (
    <div className="container-fluid vh-100 bg-light d-flex align-items-center justify-content-center">
      <div className="card p-5 text-center" style={{ maxWidth: '500px' }}>
        <div className="mb-4">
          <i className="bi bi-envelope-paper" style={{ fontSize: '48px', color: '#1e3a5f' }}></i>
        </div>
        <h3>Invitacion a Evento</h3>
        <p className="text-muted mt-2">{message}</p>
        {loading && (
          <div className="spinner-border text-primary mt-3" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
        )}
        {!loading && message.includes('Debes iniciar sesión') && (
          <button className="btn btn-primary mt-3" onClick={() => navigate('/login')}>
            <i className="bi bi-box-arrow-in-right me-1"></i> Iniciar Sesión
          </button>
        )}
      </div>
    </div>
  );
}