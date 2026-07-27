import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Inventory from '../components/Inventory';

export default function InventoryPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();

  return (
    <div className="container-fluid vh-100 bg-light">
      <nav className="navbar navbar-light bg-white shadow-sm px-4 py-3">
        <div className="container-fluid">
          <button onClick={() => navigate(-1)} className="btn btn-outline-secondary btn-sm">
            <i className="bi bi-arrow-left me-1"></i> Volver
          </button>
          <span className="navbar-brand fw-bold">Inventario de Barra</span>
          <div></div>
        </div>
      </nav>
      <div className="container py-4">
        <Inventory eventId={eventId} />
      </div>
    </div>
  );
}