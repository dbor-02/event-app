import React, { useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';

export default function QRCode({ tableNumber, eventId }) {
  const [show, setShow] = useState(false);

  const url = `${window.location.origin}/menu/${eventId}/${tableNumber}`;

  return (
    <div className="text-center">
      <button className="btn btn-outline-primary btn-sm" onClick={() => setShow(!show)}>
        {show ? 'Ocultar QR' : 'Mostrar QR'}
      </button>
      {show && (
        <div className="mt-2">
          <QRCodeCanvas value={url} size={120} />
          <p className="text-muted small mt-1">Mesa {tableNumber}</p>
        </div>
      )}
    </div>
  );
}