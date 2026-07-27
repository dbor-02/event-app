import React, { useState, useEffect } from 'react';

export default function Timer({ tableId, tableNumber }) {
  const [isRunning, setIsRunning] = useState(false);
  const [startTime, setStartTime] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [isDelivered, setIsDelivered] = useState(false);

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
    setIsDelivered(false);
    setElapsed(0);
  };

  const markDelivered = () => {
    setIsRunning(false);
    setIsDelivered(true);
  };

  const formatTime = (ms) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="border rounded p-2 mt-2">
      <div className="d-flex align-items-center gap-2">
        <span className="fw-bold">Mesa {tableNumber}:</span>
        <span className="badge bg-secondary" style={{ fontSize: '16px', minWidth: '60px' }}>
          {formatTime(elapsed)}
        </span>
        {!isRunning && !isDelivered && (
          <button className="btn btn-primary btn-sm" onClick={startTimer}>Iniciar</button>
        )}
        {isRunning && (
          <>
            <span className="badge bg-warning">En camino</span>
            <button className="btn btn-success btn-sm" onClick={markDelivered}>Entregado</button>
          </>
        )}
        {isDelivered && (
          <span className="badge bg-success">Entregado en {formatTime(elapsed)}</span>
        )}
      </div>
    </div>
  );
}