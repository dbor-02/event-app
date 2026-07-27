import * as pdfParse from 'pdf-parse';

export const parsePDF = async (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = async (event) => {
      try {
        const data = new Uint8Array(event.target.result);
        const pdfText = await pdfParse(data);
        const lines = pdfText.text.split('\n').map(line => line.trim()).filter(line => line);
        
        const eventData = {
          novios: { novia: '', novio: '' },
          fecha: '',
          telefono: '',
          invitados: 0,
          catering: '',
          timing: [],
          menu: { aperitivos: [], bienvenida: [], ninos: [], adultos: [], vegano: [], postres: [], bar: [], trasnoche: [] },
          decoracion: { novios: {}, salon: {}, ceremonia: {}, general: {} },
          servicios: [],
          observaciones: []
        };
        
        let currentSection = '';
        
        lines.forEach(line => {
          if (line.includes('DATOS PERSONALES')) currentSection = 'datos';
          else if (line.includes('TIMING')) currentSection = 'timing';
          else if (line.includes('BANQUETERIA')) currentSection = 'menu';
          else if (line.includes('DECORACION')) currentSection = 'decoracion';
          else if (line.includes('SERVICIOS ADICIONALES')) currentSection = 'servicios';
          else if (line.includes('OBSERVACIONES')) currentSection = 'observaciones';
          
          if (currentSection === 'datos') {
            if (line.includes('Novia:')) eventData.novios.novia = line.replace('Novia:', '').trim();
            else if (line.includes('Novio:')) eventData.novios.novio = line.replace('Novio:', '').trim();
            else if (line.includes('Fecha:')) eventData.fecha = line.replace('Fecha:', '').trim();
            else if (line.includes('Contacto:')) eventData.telefono = line.replace('Contacto:', '').trim();
            else if (line.includes('N° invitados:')) {
              const num = line.replace('N° invitados:', '').trim();
              eventData.invitados = parseInt(num) || 0;
            }
            else if (line.includes('Catering:')) eventData.catering = line.replace('Catering:', '').trim();
          }
          
          if (currentSection === 'timing' && line.match(/^\d{2}:\d{2}/)) {
            eventData.timing.push(line);
          }
        });
        
        resolve(eventData);
      } catch (error) {
        reject(error);
      }
    };
    
    reader.readAsArrayBuffer(file);
  });
};