import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

export default function MenuEditor() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  
  const [menu, setMenu] = useState({
    drinks: ['Agua', 'Jugo Natural', 'Gaseosa', 'Cerveza', 'Vino'],
    food: ['Entrada', 'Plato Principal', 'Postre']
  });

  const [newDrink, setNewDrink] = useState('');
  const [newFood, setNewFood] = useState('');

  // Cargar menú guardado al iniciar
  useEffect(() => {
    const saved = localStorage.getItem(`menu_${eventId}`);
    if (saved) {
      setMenu(JSON.parse(saved));
    }
  }, [eventId]);

  // Guardar menú automáticamente
  const saveMenu = () => {
    localStorage.setItem(`menu_${eventId}`, JSON.stringify(menu));
    alert('Menú guardado correctamente');
  };

  const addDrink = () => {
    if (newDrink) {
      const updated = { ...menu, drinks: [...menu.drinks, newDrink] };
      setMenu(updated);
      setNewDrink('');
      localStorage.setItem(`menu_${eventId}`, JSON.stringify(updated));
    }
  };

  const addFood = () => {
    if (newFood) {
      const updated = { ...menu, food: [...menu.food, newFood] };
      setMenu(updated);
      setNewFood('');
      localStorage.setItem(`menu_${eventId}`, JSON.stringify(updated));
    }
  };

  const removeDrink = (index) => {
    const updated = { ...menu, drinks: menu.drinks.filter((_, i) => i !== index) };
    setMenu(updated);
    localStorage.setItem(`menu_${eventId}`, JSON.stringify(updated));
  };

  const removeFood = (index) => {
    const updated = { ...menu, food: menu.food.filter((_, i) => i !== index) };
    setMenu(updated);
    localStorage.setItem(`menu_${eventId}`, JSON.stringify(updated));
  };

  return (
    <div className="container-fluid vh-100 bg-light">
      <nav className="navbar navbar-light bg-white shadow-sm px-4 py-3">
        <div className="container-fluid">
          <button onClick={() => navigate(-1)} className="btn btn-outline-secondary btn-sm">
            <i className="bi bi-arrow-left me-1"></i> Volver
          </button>
          <span className="navbar-brand fw-bold">Editar Menú - Evento {eventId}</span>
          <button className="btn btn-success btn-sm" onClick={saveMenu}>
            <i className="bi bi-save me-1"></i> Guardar
          </button>
        </div>
      </nav>

      <div className="container py-4">
        <div className="row">
          <div className="col-md-6">
            <div className="card">
              <div className="card-header">
                <h5><i className="bi bi-cup-straw me-1"></i> Bebidas</h5>
              </div>
              <div className="card-body">
                <ul className="list-group mb-2">
                  {menu.drinks.map((item, idx) => (
                    <li key={idx} className="list-group-item d-flex justify-content-between align-items-center">
                      {item}
                      <button className="btn btn-outline-danger btn-sm" onClick={() => removeDrink(idx)}>
                        <i className="bi bi-x-circle"></i>
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="input-group">
                  <input className="form-control" placeholder="Nueva bebida" value={newDrink} onChange={(e) => setNewDrink(e.target.value)} />
                  <button className="btn btn-primary" onClick={addDrink}>
                    <i className="bi bi-plus-circle me-1"></i> Agregar
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="col-md-6">
            <div className="card">
              <div className="card-header">
                <h5><i className="bi bi-egg-fried me-1"></i> Comidas</h5>
              </div>
              <div className="card-body">
                <ul className="list-group mb-2">
                  {menu.food.map((item, idx) => (
                    <li key={idx} className="list-group-item d-flex justify-content-between align-items-center">
                      {item}
                      <button className="btn btn-outline-danger btn-sm" onClick={() => removeFood(idx)}>
                        <i className="bi bi-x-circle"></i>
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="input-group">
                  <input className="form-control" placeholder="Nueva comida" value={newFood} onChange={(e) => setNewFood(e.target.value)} />
                  <button className="btn btn-primary" onClick={addFood}>
                    <i className="bi bi-plus-circle me-1"></i> Agregar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}