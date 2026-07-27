import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function TimerPage() {
  const navigate = useNavigate();
  const [isRunning, setIsRunning] = useState(false);
  const [startTime, setStartTime] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [tickets, setTickets] = useState([]);

  useEffect(() => {
    let interval;
    if (isRunning) {
      interval = setInterval(() => {
        setElapsed(Date.now() - startTime);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRunning, startTime]);

  const startTimer = () => {
    setStartTime(Date.now());
    setIsRunning(true);
    setElapsed(0);
  };

  const addTicket = (tableNumber) => {
    setTickets([...tickets, { 
      id: Date.now(), 
      table: tableNumber, 
      time: elapsed,
      timeFormatted: formatTime(elapsed),
      deliveredAt: new Date().toLocaleTimeString()
    }]);
  };

  const formatTime = (ms) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const totalDeliveries = tickets.length;
  const averageTime = tickets.length > 0 
    ? Math.round(tickets.reduce((sum, t) => sum + t.time, 0) / tickets.length / 1000) 
    : 0;

  return (
    <div className="container-fluid vh-100 bg-light">
      <nav className="navbar navbar-light bg-white shadow-sm px-4 py-3">
        <div className="container-fluid">
          <button onClick={() => navigate(-1)} className="btn btn-outline-secondary btn-sm">
            <i className="bi bi-arrow-left me-1"></i> Volver
          </button>
          <span className="navbar-brand fw-bold">Control de Entregas</span>
          <div></div>
        </div>
      </nav>

      <div className="container py-4">
        <div className="card">
          <div className="card-body text-center">
            <h1 className="display-1">{formatTime(elapsed)}</h1>
            <div className="mt-3">
              {!isRunning ? (
                <button className="btn btn-primary btn-lg" onClick={startTimer}>
                  <i className="bi bi-play-circle me-1"></i> Iniciar Cronómetro
                </button>
              ) : (
                <>
                  <span className="badge bg-success fs-5 me-3"><i className="bi bi-clock-history me-1"></i> En curso...</span>
                  <button className="btn btn-outline-secondary btn-sm" onClick={() => setIsRunning(false)}>
                    <i className="bi bi-stop-circle me-1"></i> Detener
                  </button>
                </>
              )}
            </div>
            {isRunning && (
              <div className="mt-3">
                <input className="form-control d-inline-block w-25" placeholder="N° Mesa" id="tableInput" />
                <button className="btn btn-success ms-2" onClick={() => {
                  const input = document.getElementById('tableInput');
                  const table = input.value;
                  if (table) {
                    addTicket(table);
                    input.value = '';
                    input.focus();
                  }
                }}>
                  <i className="bi bi-check-circle me-1"></i> Marcar Entregado
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="row mt-3">
          <div className="col-md-4">
            <div className="card">
              <div className="card-body text-center">
                <h5>Total Entregas</h5>
                <h2>{totalDeliveries}</h2>
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="card">
              <div className="card-body text-center">
                <h5>Promedio</h5>
                <h2>{averageTime} seg</h2>
              </div>
            </div>
          </div>
        </div>

        {tickets.length > 0 && (
          <div className="card mt-3">
            <div className="card-header">
              <h5>Historial de Entregas</h5>
            </div>
            <div className="card-body" style={{ maxHeight: '300px', overflowY: 'auto' }}>
              <table className="table table-sm">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Mesa</th>
                    <th>Tiempo</th>
                    <th>Hora</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((item, idx) => (
                    <tr key={item.id}>
                      <td>{idx + 1}</td>
                      <td><span className="badge bg-primary">Mesa {item.table}</span></td>
                      <td>{item.timeFormatted}</td>
                      <td>{item.deliveredAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}