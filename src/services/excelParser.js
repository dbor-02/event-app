import * as XLSX from 'xlsx';

export const parseExcelTables = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json(sheet, { header: 1 });
        
        const tables = [];
        
        // Recorrer todas las filas
        for (let rowIndex = 0; rowIndex < json.length; rowIndex++) {
          const row = json[rowIndex];
          if (!row) continue;
          
          // Buscar filas que contienen "MESA" en cualquier columna (no solo la primera)
          let mesaFound = false;
          let mesaNum = 0;
          let groupName = '';
          let colOffset = 0;
          
          for (let col = 0; col < row.length; col++) {
            const cell = row[col]?.toString() || '';
            if (cell.match(/MESA\s+\d+/i)) {
              const mesaMatch = cell.match(/MESA\s+(\d+)/i);
              mesaNum = mesaMatch ? parseInt(mesaMatch[1]) : 0;
              mesaFound = true;
              colOffset = col;
              // Obtener nombre del grupo (fila siguiente, misma columna)
              if (json[rowIndex + 1]) {
                groupName = json[rowIndex + 1][col]?.toString()?.trim() || '';
              }
              break;
            }
          }
          
          if (mesaFound) {
            const currentMesa = {
              number: mesaNum,
              group: groupName,
              guests: []
            };
            
            // Leer invitados desde la fila actual + 4 (saltar título y subtítulo)
            let dataRowIndex = rowIndex + 3;
            let hasGuests = false;
            
            while (dataRowIndex < json.length) {
              const dataRow = json[dataRowIndex];
              if (!dataRow) break;
              
              // El nombre está en colOffset + 1, observación en colOffset + 2
              const nombre = dataRow[colOffset + 1]?.toString()?.trim() || '';
              const observacion = dataRow[colOffset + 2]?.toString()?.trim() || '';
              
              // Detener si encontramos "Total invitados por mesa"
              if (nombre.includes('Total invitados por mesa')) {
                break;
              }
              
              // Solo agregar si tiene nombre (ignorar filas vacías o con solo número)
              if (nombre && !nombre.match(/^\d+$/) && !nombre.includes('MESA')) {
                const isVegan = observacion.toLowerCase().includes('vegano') || observacion.toLowerCase().includes('vegetariano');
                const hasAllergy = observacion.toLowerCase().includes('alerg') || observacion.toLowerCase().includes('intolerante');
                
                currentMesa.guests.push({
                  name: nombre,
                  observation: observacion || '',
                  isVegan: isVegan,
                  hasAllergy: hasAllergy,
                  allergies: observacion || ''
                });
                hasGuests = true;
              }
              
              dataRowIndex++;
            }
            
            if (hasGuests) {
              tables.push(currentMesa);
            }
          }
        }
        
        resolve(tables);
      } catch (error) {
        reject(error);
      }
    };
    
    reader.readAsArrayBuffer(file);
  });
};