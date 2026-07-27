import React, { createContext, useState, useContext, useEffect } from 'react';

const RoleContext = createContext();

export function RoleProvider({ children }) {
  const [role, setRole] = useState('admin');

  // Cargar rol al iniciar
  useEffect(() => {
    const saved = localStorage.getItem('userRole');
    if (saved) {
      setRole(saved);
    }
  }, []);

  // Función para actualizar el rol manualmente
  const updateRole = (newRole) => {
    setRole(newRole);
    localStorage.setItem('userRole', newRole);
  };

  const hasPermission = (action) => {
    const permissions = {
      admin: ['view_tables', 'edit_tables', 'view_inventory', 'edit_inventory', 'view_timer', 'start_timer', 'edit_menu', 'view_report', 'assign_garzon'],
      maitre: ['view_tables', 'edit_tables', 'view_timer', 'start_timer', 'assign_garzon'],
      garzon: ['view_tables'],
      barra: ['view_tables', 'view_inventory', 'edit_inventory']
    };
    return permissions[role]?.includes(action) || false;
  };

  return (
    <RoleContext.Provider value={{ role, setRole: updateRole, hasPermission }}>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  return useContext(RoleContext);
}