import React, { useState } from 'react';
import * as XLSX from 'xlsx';

export default function UploadExcel({ onTablesLoaded, eventId }) {
  const [loading, setLoading] = useState(false);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setLoading(true);
    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json(sheet);

        const tables = {};
        json.forEach((row) => {
          const tableNum = row['Mesa'] || row['Table'] || '1';
          if (!tables[tableNum]) {
            tables[tableNum] = {
              number: tableNum,
              guests: [],
              hasVegan: false,
              hasAllergy: false,
              x: 150 + (Object.keys(tables).length % 5) * 120,
              y: 100 + Math.floor(Object.keys(tables).length / 5) * 120
            };
          }

          const guest = {
            name: row['Nombre'] || row['Name'] || 'Invitado',
            isVegan: row['Vegano'] === 'Si' || row['Vegan'] === 'Yes',
            allergies: row['Alergias'] || row['Allergies'] || ''
          };

          tables[tableNum].guests.push(guest);
          if (guest.isVegan) tables[tableNum].hasVegan = true;
          if (guest.allergies) tables[tableNum].hasAllergy = true;
        });

        // Asignar ID único a cada mesa
        const tablesArray = Object.values(tables).map((table, index) => ({
          ...table,
          id: `table_${Date.now()}_${index}`
        }));
        
        onTablesLoaded(tablesArray);
        localStorage.setItem(`tables_${eventId}`, JSON.stringify(tablesArray));
        
        setLoading(false);
        alert('Mesas cargadas: ' + tablesArray.length);
      } catch (error) {
        alert('Error al leer el archivo: ' + error.message);
        setLoading(false);
      }
    };

    reader.readAsArrayBuffer(file);
  };

  return (
    <div className="mb-3">
      <input
        type="file"
        accept=".xlsx,.xls"
        onChange={handleFileUpload}
        className="form-control"
        disabled={loading}
      />
      {loading && <div className="mt-2 text-primary">Procesando...</div>}
    </div>
  );
}