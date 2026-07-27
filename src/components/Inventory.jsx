import React, { useState, useEffect } from 'react';

export default function Inventory({ eventId }) {
  const [items, setItems] = useState([]);
  const [name, setName] = useState('');
  const [initial, setInitial] = useState('');

  // Clave única para cada evento
  const storageKey = `inventory_${eventId}`;

  // Cargar inventario guardado para este evento
  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      setItems(JSON.parse(saved));
    }
  }, [storageKey]);

  // Guardar inventario automáticamente
  const saveItems = (newItems) => {
    setItems(newItems);
    localStorage.setItem(storageKey, JSON.stringify(newItems));
  };

  const addItem = () => {
    if (!name || !initial) return;
    const newItems = [...items, { id: Date.now(), name, initial: parseInt(initial), final: 0 }];
    saveItems(newItems);
    setName('');
    setInitial('');
  };

  const updateFinal = (id, final) => {
    const newItems = items.map(item => 
      item.id === id ? { ...item, final: parseInt(final) || 0 } : item
    );
    saveItems(newItems);
  };

  const removeItem = (id) => {
    const newItems = items.filter(item => item.id !== id);
    saveItems(newItems);
  };

  return (
    <div className="card">
      <div className="card-header d-flex justify-content-between align-items-center">
        <h5 className="mb-0">Inventario de Barra</h5>
        <span className="badge bg-secondary">{items.length} items</span>
      </div>
      <div className="card-body">
        {/* Formulario para agregar */}
        <div className="row g-2 mb-4">
          <div className="col-md-5">
            <input 
              className="form-control" 
              placeholder="Nombre del licor" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
            />
          </div>
          <div className="col-md-3">
            <input 
              className="form-control" 
              placeholder="Cantidad inicial" 
              type="number" 
              value={initial} 
              onChange={(e) => setInitial(e.target.value)} 
            />
          </div>
          <div className="col-md-3">
            <button className="btn btn-primary w-100" onClick={addItem}>
              Agregar
            </button>
          </div>
        </div>

        {/* Tabla de inventario */}
        <div className="table-responsive">
          <table className="table table-hover">
            <thead>
              <tr>
                <th>Licor</th>
                <th className="text-center">Inicial</th>
                <th className="text-center">Final</th>
                <th className="text-center">Consumido</th>
                <th className="text-center" style={{ width: '60px' }}></th>
              </tr>
            </thead>
            <tbody>
              {items.map(item => (
                <tr key={item.id}>
                  <td><strong>{item.name}</strong></td>
                  <td className="text-center">{item.initial}</td>
                  <td className="text-center">
                    <input 
                      className="form-control form-control-sm text-center" 
                      type="number" 
                      value={item.final || ''} 
                      onChange={(e) => updateFinal(item.id, e.target.value)} 
                      style={{ maxWidth: '80px', margin: '0 auto' }}
                      placeholder="0"
                    />
                  </td>
                  <td className="text-center">
                    <span className="badge bg-primary">
                      {item.initial - (item.final || 0)}
                    </span>
                  </td>
                  <td className="text-center">
                    <button 
                      className="btn btn-outline-danger btn-sm" 
                      onClick={() => removeItem(item.id)}
                      title="Eliminar"
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan="5" className="text-center text-muted py-4">
                    No hay licores cargados. Agrega uno arriba.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Resumen rápido */}
        {items.length > 0 && (
          <div className="row mt-3 pt-2 border-top">
            <div className="col-md-4">
              <small className="text-muted">Total items: <strong>{items.length}</strong></small>
            </div>
            <div className="col-md-4">
              <small className="text-muted">Total inicial: <strong>{items.reduce((s, i) => s + i.initial, 0)}</strong></small>
            </div>
            <div className="col-md-4">
              <small className="text-muted">Total consumido: <strong>{items.reduce((s, i) => s + (i.initial - i.final), 0)}</strong></small>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}