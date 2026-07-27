import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PDFDownloadLink, Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';

const styles = StyleSheet.create({
  page: { padding: 30 },
  title: { fontSize: 24, marginBottom: 20, textAlign: 'center' },
  section: { marginBottom: 10 },
  sectionTitle: { fontSize: 16, marginBottom: 5, fontWeight: 'bold' },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: '#ccc' },
  label: { fontSize: 12 },
  value: { fontSize: 12 }
});

function ReportDocument({ eventId, tables, inventory }) {
  const totalGuests = tables.reduce((sum, t) => sum + t.guests.length, 0);
  const totalVegans = tables.reduce((sum, t) => sum + t.guests.filter(g => g.isVegan).length, 0);
  const totalAllergies = tables.reduce((sum, t) => sum + t.guests.filter(g => g.allergies).length, 0);
  const totalInventoryItems = inventory.length;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Reporte de Evento</Text>
        <Text style={{ fontSize: 14, marginBottom: 20 }}>Evento ID: {eventId}</Text>
        
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Resumen General</Text>
          <View style={styles.row}><Text style={styles.label}>Total Mesas:</Text><Text style={styles.value}>{tables.length}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Total Invitados:</Text><Text style={styles.value}>{totalGuests}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Vegetarianos:</Text><Text style={styles.value}>{totalVegans}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Alergias:</Text><Text style={styles.value}>{totalAllergies}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Items en Inventario:</Text><Text style={styles.value}>{totalInventoryItems}</Text></View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Inventario de Barra</Text>
          <View style={styles.row}><Text style={styles.label}>Item</Text><Text style={styles.label}>Inicial</Text><Text style={styles.label}>Final</Text><Text style={styles.label}>Consumido</Text></View>
          {inventory.map((item, idx) => (
            <View key={idx} style={styles.row}>
              <Text style={styles.label}>{item.name}</Text>
              <Text style={styles.value}>{item.initial}</Text>
              <Text style={styles.value}>{item.final || 0}</Text>
              <Text style={styles.value}>{item.initial - (item.final || 0)}</Text>
            </View>
          ))}
          {inventory.length === 0 && (
            <View style={styles.row}>
              <Text style={styles.label}>Sin items en inventario</Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Detalle por Mesa</Text>
          {tables.map((table, idx) => (
            <View key={idx} style={{ marginVertical: 5, backgroundColor: '#f5f5f5', padding: 5 }}>
              <Text style={{ fontWeight: 'bold' }}>Mesa {table.number} - {table.guests.length} invitados</Text>
              {table.guests.map((guest, i) => (
                <Text key={i}>• {guest.name}{guest.isVegan ? ' (Vegetariano)' : ''}{guest.allergies ? ` (Alergia: ${guest.allergies})` : ''}</Text>
              ))}
            </View>
          ))}
        </View>

        <Text style={{ marginTop: 30, fontSize: 10, color: '#999' }}>Generado por EventApp</Text>
      </Page>
    </Document>
  );
}

export default function ReportPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  
  const [tables, setTables] = useState([]);
  const [inventory, setInventory] = useState([]);

  useEffect(() => {
    // Cargar mesas desde localStorage
    const savedTables = localStorage.getItem(`tables_${eventId}`);
    if (savedTables) {
      setTables(JSON.parse(savedTables));
    }

    // Cargar inventario desde localStorage (por evento)
    const savedInventory = localStorage.getItem(`inventory_${eventId}`);
    if (savedInventory) {
      setInventory(JSON.parse(savedInventory));
    }
  }, [eventId]);

  return (
    <div className="container-fluid vh-100 bg-light">
      <nav className="navbar navbar-light bg-white shadow-sm px-4 py-3">
        <div className="container-fluid">
          <button onClick={() => navigate(-1)} className="btn btn-outline-secondary btn-sm">
            <i className="bi bi-arrow-left me-1"></i> Volver
          </button>
          <span className="navbar-brand fw-bold">Reporte - Evento {eventId}</span>
          <div></div>
        </div>
      </nav>

      <div className="container py-4">
        <div className="card">
          <div className="card-body text-center py-5">
            <h3>Generar Reporte PDF</h3>
            <p className="text-muted">El reporte incluye: mesas, invitados, restricciones e inventario de barra</p>
            
            <PDFDownloadLink 
              document={<ReportDocument eventId={eventId} tables={tables} inventory={inventory} />} 
              fileName={`reporte_evento_${eventId}.pdf`}
              className="btn btn-primary btn-lg mt-3"
            >
              {({ loading }) => loading ? 'Generando PDF...' : <><i className="bi bi-file-pdf me-1"></i> Descargar PDF</>}
            </PDFDownloadLink>
          </div>
        </div>

        <div className="row mt-3">
          <div className="col-md-6">
            <div className="card">
              <div className="card-header">
                <h5><i className="bi bi-table me-1"></i> Resumen de Mesas</h5>
              </div>
              <div className="card-body">
                <div><strong>Mesas:</strong> {tables.length}</div>
                <div><strong>Invitados:</strong> {tables.reduce((s, t) => s + t.guests.length, 0)}</div>
                <div><strong>Vegetarianos:</strong> {tables.reduce((s, t) => s + t.guests.filter(g => g.isVegan).length, 0)}</div>
              </div>
            </div>
          </div>
          <div className="col-md-6">
            <div className="card">
              <div className="card-header">
                <h5><i className="bi bi-box-seam me-1"></i> Resumen de Barra</h5>
              </div>
              <div className="card-body">
                <div><strong>Items:</strong> {inventory.length}</div>
                <div><strong>Total Inicial:</strong> {inventory.reduce((s, i) => s + i.initial, 0)}</div>
                <div><strong>Total Consumido:</strong> {inventory.reduce((s, i) => s + (i.initial - i.final), 0)}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}