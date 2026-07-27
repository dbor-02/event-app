import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';

export default function MenuPage() {
  const { eventId, tableNumber } = useParams();
  const [menu, setMenu] = useState({ drinks: [], food: [] });

  useEffect(() => {
    const saved = localStorage.getItem(`menu_${eventId}`);
    if (saved) {
      setMenu(JSON.parse(saved));
    } else {
      setMenu({
        drinks: ['Agua', 'Jugo Natural', 'Gaseosa', 'Cerveza', 'Vino'],
        food: ['Entrada', 'Plato Principal', 'Postre']
      });
    }
  }, [eventId]);

  return (
    <div className="container py-4">
      <div className="card">
        <div className="card-header">
          <h4>Menú - Mesa {tableNumber}</h4>
        </div>
        <div className="card-body">
          <h5>Bebidas</h5>
          <ul className="list-group mb-3">
            {menu.drinks.map((item, idx) => (
              <li key={idx} className="list-group-item">{item}</li>
            ))}
          </ul>
          
          <h5>Comidas</h5>
          <ul className="list-group">
            {menu.food.map((item, idx) => (
              <li key={idx} className="list-group-item">{item}</li>
            ))}
          </ul>
          
          <p className="text-muted mt-3 small">Evento: {eventId}</p>
        </div>
      </div>
    </div>
  );
}