import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DocumentUpload from '../components/DocumentUpload';
import QRCode from '../components/QRCode';
import { useTheme } from '../context/ThemeContext';
import { useRole } from '../context/RoleContext';

const MAP_WIDTH = 1450;
const MAP_HEIGHT = 820;

function getRoomObjectStyle(obj) {
  const common = {
    position: 'absolute',
    left: obj.x,
    top: obj.y,
    width: obj.width,
    height: obj.height,
    transform:
      obj.rotation === -90
        ? 'translate(-50%, -50%) rotate(-90deg)'
        : 'translate(-50%, -50%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    borderRadius: '8px',
    fontWeight: 600,
    fontSize: obj.subtype === 'dance-floor' ? '18px' : '13px',
    padding: '8px',
    color: '#fff',
    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
    overflow: 'hidden',
    zIndex: 1,
    whiteSpace: 'pre-wrap',
  };

  const palette = {
    'dance-floor': {
      background: '#8b8b8b',
      color: '#f8f9fa',
      border: '4px solid #d9d9d9',
    },
    bar: {
      background: '#b79ae6',
      color: '#ffffff',
    },
    bathroom: {
      background: '#2788a3',
      color: '#ffffff',
    },
    kitchen: {
      background: '#2788a3',
      color: '#ffffff',
    },
    entrance: {
      background: '#8ad24b',
      color: '#ffffff',
    },
    deco: {
      background: '#ef7d7d',
      color: '#ffffff',
    },
    'photo-booth': {
      background: '#b59ae0',
      color: '#1f1f1f',
    },
    coffee: {
      background: '#e77676',
      color: '#ffffff',
    },
    dj: {
      background: '#4d4d4d',
      color: '#ffffff',
    },
    label: {
      background: obj.fillColor || '#5e87a1',
      color: '#ffffff',
    },
  };

  return {
    ...common,
    ...(palette[obj.subtype] || palette.label),
    ...(obj.fillColor && obj.subtype === 'label'
      ? { background: obj.fillColor }
      : {}),
  };
}

export default function EventMap() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { darkMode } = useTheme();
  const { role, hasPermission } = useRole();

  const [selectedTable, setSelectedTable] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [tables, setTables] = useState([]);
  const [roomObjects, setRoomObjects] = useState([]);
  const [garzones, setGarzones] = useState([]);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [canvasSize, setCanvasSize] = useState({ width: MAP_WIDTH, height: MAP_HEIGHT });

  useEffect(() => {
    const updateScale = () => {
      const container = document.querySelector('.map-container');
      if (!container) return;
      const available = container.clientWidth - 16;
      const scale = Math.min(1, available / MAP_WIDTH);
      document.documentElement.style.setProperty('--map-scale', scale);
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  useEffect(() => {
    const savedTables = localStorage.getItem(`tables_${eventId}`);
    const savedRoomObjects = localStorage.getItem(`roomObjects_${eventId}`);
    const savedCanvasSize = localStorage.getItem(`canvasSize_${eventId}`);

    if (savedTables) {
      setTables(JSON.parse(savedTables).sort((a, b) => a.number - b.number));
    } else {
      setTables([]);
    }

    if (savedRoomObjects) {
      setRoomObjects(JSON.parse(savedRoomObjects));
    } else {
      setRoomObjects([]);
    }

    if (savedCanvasSize) {
      const parsed = JSON.parse(savedCanvasSize);
      setCanvasSize({ width: parsed.canvasWidth, height: parsed.canvasHeight });
    }
  }, [eventId]);

  useEffect(() => {
    const usersData = localStorage.getItem('appUsers');
    if (usersData) {
      const users = JSON.parse(usersData);
      setGarzones(users.filter((u) => u.role === 'garzon'));
    }
  }, []);

  useEffect(() => {
    if (tables.length > 0) {
      localStorage.setItem(`tables_${eventId}`, JSON.stringify(tables));
    }
  }, [tables, eventId]);

  useEffect(() => {
    localStorage.setItem(`roomObjects_${eventId}`, JSON.stringify(roomObjects));
  }, [roomObjects, eventId]);

  const getBorderColor = (table) => {
    if (table.hasAllergy && table.hasVegan) return '#dc3545';
    if (table.hasAllergy) return '#fd7e14';
    if (table.hasVegan) return '#198754';
    return '#0d6efd';
  };

  const handleMouseDown = (e, table) => {
    e.stopPropagation();
    setIsDragging(false);

    const startX = e.clientX;
    const startY = e.clientY;
    const origX = table.x;
    const origY = table.y;
    let moved = false;

    const mapContainer = e.currentTarget.closest('.map-area');
    const mapRect = mapContainer?.getBoundingClientRect();

    const onMove = (ev) => {
      let newX = origX + (ev.clientX - startX);
      let newY = origY + (ev.clientY - startY);

      if (mapRect) {
        const margin = 65;
        const maxX = mapRect.width - margin;
        const maxY = mapRect.height - margin;
        newX = Math.max(margin, Math.min(newX, maxX));
        newY = Math.max(margin, Math.min(newY, maxY));
      }

      if (Math.abs(ev.clientX - startX) > 5 || Math.abs(ev.clientY - startY) > 5) {
        moved = true;
        setIsDragging(true);
      }

      setTables((prevTables) =>
        prevTables.map((t) =>
          t.id === table.id || t.number === table.number
            ? { ...t, x: newX, y: newY }
            : t
        )
      );
    };

    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);

      if (!moved) {
        const currentTable = tables.find(
          (t) => t.id === table.id || t.number === table.number
        );
        setSelectedTable(currentTable || table);
      }

      setTimeout(() => setIsDragging(false), 100);
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  };

  const handleRoomObjectMouseDown = (e, obj) => {
    e.stopPropagation();
    setIsDragging(false);

    const startX = e.clientX;
    const startY = e.clientY;
    const origX = obj.x;
    const origY = obj.y;
    let moved = false;

    const mapContainer = e.currentTarget.closest('.map-area');
    const mapRect = mapContainer?.getBoundingClientRect();

    const onMove = (ev) => {
      let newX = origX + (ev.clientX - startX);
      let newY = origY + (ev.clientY - startY);

      if (mapRect) {
        const marginX = obj.width / 2;
        const marginY = obj.height / 2;
        const maxX = mapRect.width - marginX;
        const maxY = mapRect.height - marginY;
        newX = Math.max(marginX, Math.min(newX, maxX));
        newY = Math.max(marginY, Math.min(newY, maxY));
      }

      if (Math.abs(ev.clientX - startX) > 5 || Math.abs(ev.clientY - startY) > 5) {
        moved = true;
        setIsDragging(true);
      }

      setRoomObjects((prevObjects) =>
        prevObjects.map((o) => (o.id === obj.id ? { ...o, x: newX, y: newY } : o))
      );
    };

    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      setTimeout(() => setIsDragging(false), 100);
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  };

  const userEmail = localStorage.getItem('userEmail');

  const modalGuests = selectedTable
    ? selectedTable.fullData?.length
      ? selectedTable.fullData
      : (selectedTable.guests || []).map((name) => ({ name }))
    : [];

  return (
    <div
      className={`container-fluid vh-100 ${darkMode ? 'dark-mode' : ''}`}
      style={{ backgroundColor: darkMode ? '' : '#f4f7fc' }}
    >
      <nav className="navbar navbar-light bg-white shadow-sm px-4 py-3">
        <div className="container-fluid">
          <div className="d-flex align-items-center gap-3">
            <button
              onClick={() => navigate('/dashboard')}
              className="btn btn-outline-secondary btn-sm"
            >
              <i className="bi bi-arrow-left"></i>
            </button>
            <span className="navbar-brand fw-bold">Evento #{eventId}</span>
            <span className="badge bg-secondary">
              {role === 'admin'
                ? 'Admin'
                : role === 'maitre'
                ? 'Maitre'
                : role === 'garzon'
                ? 'Garzón'
                : 'Barra'}
            </span>
          </div>

          <div>
            {hasPermission('edit_tables') && (
              <DocumentUpload
                onTablesLoaded={(newTables) =>
                  setTables([...newTables].sort((a, b) => a.number - b.number))
                }
                onRoomObjectsLoaded={setRoomObjects}
                onCanvasSizeLoaded={(cw, ch) => setCanvasSize({ width: cw, height: ch })}
                eventId={eventId}
              />
            )}

            {hasPermission('edit_inventory') && (
              <button
                className="btn btn-outline-primary btn-sm ms-2"
                onClick={() => navigate(`/event/${eventId}/inventory`)}
              >
                <i className="bi bi-box-seam me-1"></i> Inventario
              </button>
            )}

            {hasPermission('start_timer') && (
              <button
                className="btn btn-outline-success btn-sm ms-2"
                onClick={() => navigate(`/event/${eventId}/timer`)}
              >
                <i className="bi bi-clock-history me-1"></i> Cronometro
              </button>
            )}

            {hasPermission('edit_menu') && (
              <button
                className="btn btn-outline-info btn-sm ms-2"
                onClick={() => navigate(`/event/${eventId}/menu-editor`)}
              >
                <i className="bi bi-pencil-square me-1"></i> Editar Menú
              </button>
            )}

            {hasPermission('view_report') && (
              <button
                className="btn btn-outline-danger btn-sm ms-2"
                onClick={() => navigate(`/event/${eventId}/report`)}
              >
                <i className="bi bi-file-pdf me-1"></i> Reporte
              </button>
            )}

            {hasPermission('assign_garzon') && (
              <button
                className="btn btn-outline-warning btn-sm ms-2"
                onClick={() => setShowInviteModal(true)}
              >
                <i className="bi bi-person-plus me-1"></i> Invitar
              </button>
            )}
          </div>
        </div>
      </nav>

      <div className="container py-4">
        <div className="card p-3 shadow-sm">
          <div className="d-flex gap-3 mb-3 flex-wrap">
            <span className="badge bg-primary">Normal</span>
            <span className="badge bg-success">Vegano</span>
            <span className="badge bg-warning text-dark">Alergia</span>
            <span className="badge bg-danger">Alergia + Vegano</span>
          </div>

          <div className="map-container overflow-hidden mx-auto" style={{ width: '100%' }}>
            <div
              style={{
                width: `${canvasSize.width}px`,
                transform: 'scale(var(--map-scale, 1))',
                transformOrigin: 'top left',
              }}
            >
              <div
                className="map-area position-relative"
                style={{
                  width: `${canvasSize.width}px`,
                  height: `${canvasSize.height}px`,
                  borderRadius: '16px',
                  backgroundColor: '#d9d9d9',
                  backgroundImage:
                    'linear-gradient(to right, rgba(0,0,0,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.08) 1px, transparent 1px)',
                  backgroundSize: '80px 80px',
                  overflow: 'hidden',
                }}
              >
                {roomObjects.map((obj) => (
                  <div
                    key={obj.id}
                    onMouseDown={(e) => hasPermission('edit_tables') && handleRoomObjectMouseDown(e, obj)}
                    style={{
                      ...getRoomObjectStyle(obj),
                      cursor: hasPermission('edit_tables') ? 'grab' : 'default',
                      userSelect: 'none',
                    }}
                  >
                    {obj.label}
                  </div>
                ))}

                {tables.map((table) => (
                  <div
                    key={table.id || table.number}
                    className="no-select"
                    onMouseDown={(e) =>
                      hasPermission('edit_tables') && handleMouseDown(e, table)
                    }
                    onClick={() => {
                      if (!isDragging) {
                        const currentTable = tables.find(
                          (t) => t.id === table.id || t.number === table.number
                        );
                        setSelectedTable(currentTable || table);
                      }
                    }}
                    style={{
                      position: 'absolute',
                      left: table.x,
                      top: table.y,
                      transform: 'translate(-50%, -50%)',
                      cursor: hasPermission('edit_tables') ? 'grab' : 'default',
                      zIndex: 5,
                    }}
                  >
                    <div
                      className="bg-white rounded-circle shadow d-flex flex-column align-items-center justify-content-center"
                      style={{
                        width: `${table.diameter || 100}px`,
                        height: `${table.diameter || 100}px`,
                        borderColor: getBorderColor(table),
                        borderWidth: '4px',
                        borderStyle: 'solid',
                        position: 'relative',
                      }}
                    >
                      <strong style={{ fontSize: '15px' }}>Mesa {table.number}</strong>
                      <small className="text-muted" style={{ fontSize: '12px' }}>
                        {table.guests.length} inv.
                      </small>

                      {table.garzon && (
                        <small className="text-primary" style={{ fontSize: '8px' }}>
                          <i className="bi bi-person-badge me-1"></i>
                          {table.garzon.split('@')[0]}
                        </small>
                      )}

                      {role === 'garzon' && table.garzon === userEmail && (
                        <div className="position-absolute top-0 end-0 translate-middle">
                          <span
                            className="badge bg-success rounded-pill"
                            style={{ fontSize: '8px' }}
                          >
                            <i className="bi bi-check"></i>
                          </span>
                        </div>
                      )}

                      <div className="d-flex gap-1 mt-1 flex-wrap justify-content-center">
                        {table.hasVegan && (
                          <span className="badge bg-success" style={{ fontSize: '9px' }}>
                            Veg
                          </span>
                        )}
                        {table.hasAllergy && (
                          <span
                            className="badge bg-warning text-dark"
                            style={{ fontSize: '9px' }}
                          >
                            Alergia
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="text-end text-muted small pt-2">
            {tables.length} mesas cargadas | {roomObjects.length} objetos del salón
          </div>
        </div>
      </div>

      {selectedTable && (
        <div
          className="modal show d-block"
          style={{
            backgroundColor: 'rgba(0,0,0,0.5)',
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 1050,
          }}
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <div>
                  <h5 className="modal-title mb-1">Mesa {selectedTable.number}</h5>
                  <small className="text-muted">{modalGuests.length} invitados</small>
                </div>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setSelectedTable(null)}
                ></button>
              </div>

              <div className="modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                <div className="mb-3 d-flex gap-2 flex-wrap">
                  {selectedTable.hasVegan && (
                    <span className="badge bg-success">Vegetariano</span>
                  )}
                  {selectedTable.hasAllergy && (
                    <span className="badge bg-warning text-dark">Alergias</span>
                  )}
                  {selectedTable.garzon && (
                    <span className="badge bg-info">
                      <i className="bi bi-person-badge me-1"></i>
                      {selectedTable.garzon.split('@')[0]}
                    </span>
                  )}
                </div>

                <div className="row row-cols-1 row-cols-md-2 g-2">
                  {modalGuests.map((guest, idx) => (
                    <div key={idx} className="col">
                      <div className="card h-100 border-0 shadow-sm">
                        <div className="card-body py-2 px-3">
                          <div className="fw-semibold">{guest.name}</div>

                          {guest.observation && (
                            <div className="small text-muted mt-1">
                              Obs: {guest.observation}
                            </div>
                          )}

                          <div className="mt-2 d-flex gap-1 flex-wrap">
                            {guest.isVegan && (
                              <span className="badge bg-success">Vegetariano</span>
                            )}

                            {guest.allergies && (
                              <span className="badge bg-warning text-dark">
                                Alergia: {guest.allergies}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {hasPermission('assign_garzon') && (
                  <div className="mt-4 pt-3 border-top">
                    <label className="form-label small fw-bold">
                      <i className="bi bi-person-plus me-1"></i> Asignar Garzón:
                    </label>
                    <select
                      className="form-select form-select-sm"
                      value={selectedTable.garzon || ''}
                      onChange={(e) => {
                        const updatedTables = tables.map((t) =>
                          t.id === selectedTable.id
                            ? { ...t, garzon: e.target.value }
                            : t
                        );
                        setTables(updatedTables);
                        setSelectedTable({
                          ...selectedTable,
                          garzon: e.target.value,
                        });
                      }}
                    >
                      <option value="">Sin asignar</option>
                      {garzones.map((g) => (
                        <option key={g.id} value={g.email}>
                          {g.email}
                        </option>
                      ))}
                    </select>

                    {garzones.length === 0 && (
                      <small className="text-muted d-block mt-2">
                        No hay garzones registrados. Crea uno en Usuarios.
                      </small>
                    )}
                  </div>
                )}
              </div>

              <div className="modal-footer">
                <QRCode tableNumber={selectedTable.number} eventId={eventId} />
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setSelectedTable(null)}
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showInviteModal && (
        <div
          className="modal show d-block"
          style={{
            backgroundColor: 'rgba(0,0,0,0.5)',
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 1050,
          }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  <i className="bi bi-envelope-plus me-2"></i> Invitar a Evento #{eventId}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowInviteModal(false)}
                ></button>
              </div>

              <div className="modal-body text-center">
                <div className="mb-3">
                  <i
                    className="bi bi-link-45deg"
                    style={{ fontSize: '48px', color: '#1e3a5f' }}
                  ></i>
                </div>

                <p className="text-muted">
                  Comparte este enlace con los usuarios. Ellos deberan iniciar sesion y
                  seran asignados automaticamente al evento.
                </p>

                <button
                  className="btn btn-primary w-100"
                  onClick={() => {
                    const link = `${window.location.origin}/invite/${eventId}`;
                    navigator.clipboard.writeText(link);
                    alert('Enlace copiado al portapapeles');
                    setShowInviteModal(false);
                  }}
                >
                  <i className="bi bi-clipboard me-1"></i> Copiar Enlace
                </button>

                <div className="mt-3">
                  <small className="text-muted">
                    El enlace es valido para todos los usuarios registrados.
                  </small>
                </div>
              </div>

              <div className="modal-footer">
                <small className="text-muted">
                  Cada usuario sera asignado con su rol predefinido.
                </small>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}