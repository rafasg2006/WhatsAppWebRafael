import React, { useState, useEffect } from 'react';
// Importamos funciones de sesion desde main.jsx
import { obtenerUsuario, cerrarSesion } from '../main';
// Importamos los 3 componentes de la app
import Login from './Login';
import Sidebar from './Sidebar';
import ChatWindow from './ChatWindow';

// Componente principal de la aplicacion
// Controla si el usuario esta logueado o no y muestra la pantalla correspondiente
const WhatsAppBus = () => {
  // Estado de la sesion del usuario (null si no esta logueado)
  const [sesion, setSesion] = useState(null);
  // El contacto con el que estamos chateando (null si no hay chat abierto)
  const [chatActivo, setChatActivo] = useState(null);
  // Para saber si estamos comprobando la sesion al cargar
  const [cargando, setCargando] = useState(true);

  // Al cargar la app, comprobamos si hay una sesion guardada en localStorage
  useEffect(() => {
    const datosSesion = localStorage.getItem('sb_session');
    if (datosSesion) {
      try {
        const sesionGuardada = JSON.parse(datosSesion);
        // Solo aceptamos la sesion si tiene un token valido
        if (sesionGuardada.access_token) {
          setSesion(sesionGuardada);
        }
      } catch {
        // Si los datos estan corruptos, los borramos
        localStorage.removeItem('sb_session');
      }
    }
    setCargando(false);
  }, []);

  // Cuando el usuario inicia sesion, guardamos sus datos
  const manejarLogin = (datos) => {
    setSesion(datos);
  };

  // Cuando el usuario cierra sesion, limpiamos todo
  const manejarCierreSesion = () => {
    cerrarSesion();
    setSesion(null);
    setChatActivo(null);
  };

  // Mientras comprobamos la sesion, mostramos un texto de carga
  if (cargando) {
    return (
      <div className="app-loading">
        <p>Cargando...</p>
      </div>
    );
  }

  // Si no hay sesion, mostramos la pantalla de login
  if (!sesion) {
    return <Login alIniciarSesion={manejarLogin} />;
  }

  // Si hay sesion, mostramos la app con el sidebar y el chat
  return (
    <div className="app-container">
      {/* Barra verde de arriba */}
      <div className="green-banner"></div>
      <div className="main-layout">
        {/* Sidebar con la lista de contactos */}
        <Sidebar alSeleccionarChat={setChatActivo} alCerrarSesion={manejarCierreSesion} />
        {chatActivo ? (
          // Si hay un chat activo, mostramos la ventana de chat
          // key={chatActivo.id} hace que se recargue el componente al cambiar de contacto
          <ChatWindow key={chatActivo.id} contacto={chatActivo} />
        ) : (
          // Si no hay chat activo, mostramos un mensaje de bienvenida
          <div className="empty-state">
            <h1>WhatsApp Web</h1>
            <p>Selecciona un contacto para empezar a chatear</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default WhatsAppBus;