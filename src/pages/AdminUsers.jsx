import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRole } from '../context/RoleContext';

export default function AdminUsers() {
  const navigate = useNavigate();
  const { role } = useRole();
  const [users, setUsers] = useState([]);
  const [newUser, setNewUser] = useState({ email: '', password: '123456', role: 'garzon' });
  const [message, setMessage] = useState('');

  // Cargar usuarios guardados
  useEffect(() => {
    const saved = localStorage.getItem('appUsers');
    if (saved) {
      setUsers(JSON.parse(saved));
    } else {
      // Usuarios por defecto
      const defaultUsers = [
        { id: 1, email: 'admin@evento.com', password: '123456', role: 'admin' },
        { id: 2, email: 'maitre@evento.com', password: '123456', role: 'maitre' },
        { id: 3, email: 'garzon@evento.com', password: '123456', role: 'garzon' },
        { id: 4, email: 'barra@evento.com', password: '123456', role: 'barra' }
      ];
      setUsers(defaultUsers);
      localStorage.setItem('appUsers', JSON.stringify(defaultUsers));
    }
  }, []);

  // Guardar usuarios cuando cambien
  useEffect(() => {
    if (users.length > 0) {
      localStorage.setItem('appUsers', JSON.stringify(users));
    }
  }, [users]);

  const addUser = () => {
    if (!newUser.email) {
      setMessage('El email es obligatorio');
      return;
    }
    if (users.find(u => u.email === newUser.email)) {
      setMessage('El email ya existe');
      return;
    }
    const user = {
      id: Date.now(),
      email: newUser.email,
      password: newUser.password || '123456',
      role: newUser.role
    };
    setUsers([...users, user]);
    setNewUser({ email: '', password: '123456', role: 'garzon' });
    setMessage('Usuario creado correctamente');
    setTimeout(() => setMessage(''), 3000);
  };

  const deleteUser = (id) => {
    if (window.confirm('¿Eliminar este usuario?')) {
      setUsers(users.filter(u => u.id !== id));
      setMessage('Usuario eliminado');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const getRoleLabel = (role) => {
    const labels = {
      admin: 'Admin',
      maitre: 'Maitre',
      garzon: 'Garzón',
      barra: 'Barra'
    };
    return labels[role] || role;
  };

  // Solo admin puede ver esta página
  if (role !== 'admin') {
    return (
      <div className="container-fluid vh-100 bg-light d-flex align-items-center justify-content-center">
        <div className="card p-5 text-center">
          <h3><i className="bi bi-shield-lock me-2"></i> Acceso Denegado</h3>
          <p className="text-muted">Solo el administrador puede gestionar usuarios.</p>
          <button className="btn btn-primary" onClick={() => navigate(-1)}>Volver</button>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid vh-100 bg-light">
      <nav className="navbar navbar-light bg-white shadow-sm px-4 py-3">
        <div className="container-fluid">
          <button onClick={() => navigate('/dashboard')} className="btn btn-outline-secondary btn-sm">
            <i className="bi bi-arrow-left me-1"></i> Volver
          </button>
          <span className="navbar-brand fw-bold">
            <i className="bi bi-people me-2"></i> Gestion de Usuarios
          </span>
          <div></div>
        </div>
      </nav>

      <div className="container py-4">
        {message && (
          <div className={`alert ${message.includes('ya existe') || message.includes('obligatorio') ? 'alert-warning' : 'alert-success'} alert-dismissible`}>
            <i className={`bi ${message.includes('ya existe') || message.includes('obligatorio') ? 'bi-exclamation-triangle' : 'bi-check-circle'} me-2`}></i>
            {message}
            <button type="button" className="btn-close" onClick={() => setMessage('')}></button>
          </div>
        )}

        <div className="card mb-4">
          <div className="card-header">
            <h5 className="mb-0"><i className="bi bi-person-plus me-2"></i> Crear Nuevo Usuario</h5>
          </div>
          <div className="card-body">
            <div className="row g-2">
              <div className="col-md-5">
                <input
                  className="form-control"
                  placeholder="Email"
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                />
              </div>
              <div className="col-md-3">
                <input
                  className="form-control"
                  placeholder="Contraseña (opcional)"
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value || '123456' })}
                />
              </div>
              <div className="col-md-3">
                <select
                  className="form-select"
                  value={newUser.role}
                  onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                >
                  <option value="admin">Admin</option>
                  <option value="maitre">Maitre</option>
                  <option value="garzon">Garzón</option>
                  <option value="barra">Barra</option>
                </select>
              </div>
              <div className="col-md-1">
                <button className="btn btn-primary w-100" onClick={addUser}>
                  <i className="bi bi-plus-circle"></i>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h5 className="mb-0"><i className="bi bi-people me-2"></i> Usuarios Registrados</h5>
          </div>
          <div className="card-body">
            <div className="table-responsive">
              <table className="table table-hover">
                <thead>
                  <tr>
                    <th>Email</th>
                    <th>Rol</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(user => (
                    <tr key={user.id}>
                      <td>{user.email}</td>
                      <td><span className="badge bg-secondary">{getRoleLabel(user.role)}</span></td>
                      <td>
                        <button
                          className="btn btn-outline-danger btn-sm"
                          onClick={() => deleteUser(user.id)}
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr>
                      <td colSpan="3" className="text-center text-muted">No hay usuarios registrados</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="mt-3 text-muted small">
          <i className="bi bi-info-circle me-1"></i>
          Los usuarios pueden iniciar sesion con su email y contraseña.
          Por defecto la contraseña es: <strong>123456</strong>
        </div>
      </div>
    </div>
  );
}