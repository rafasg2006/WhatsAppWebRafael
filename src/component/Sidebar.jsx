import React, { useState, useEffect } from 'react';
// Importamos las funciones de base de datos y sesion desde main.jsx
import { consultarDatos, obtenerUsuario, cerrarSesion } from '../main';

// Componente Sidebar
// Muestra la lista de contactos en el lado izquierdo
const Sidebar = ({ alSeleccionarChat, alCerrarSesion }) => {
  // Lista de contactos que vamos a mostrar
  const [contactos, setContactos] = useState([]);
  // Texto del buscador
  const [busqueda, setBusqueda] = useState('');
  // Para saber si estamos cargando datos
  const [cargando, setCargando] = useState(true);
  // Obtenemos los datos del usuario logueado
  const usuario = obtenerUsuario();

  // useEffect se ejecuta cuando el componente se monta
  // Cargamos los contactos y ponemos un intervalo para actualizar cada 5 segundos
  useEffect(() => {
    cargarContactos();
    const intervalo = setInterval(cargarContactos, 5000);
    // Limpiamos el intervalo cuando el componente se desmonta
    return () => clearInterval(intervalo);
  }, []);

  // Funcion que trae los contactos de la base de datos
  const cargarContactos = async () => {
    try {
      // Comprobamos que hay un usuario logueado
      if (!usuario || !usuario.id) {
        console.error('No hay usuario logueado');
        setCargando(false);
        return;
      }

      // Traemos todos los perfiles menos el nuestro
      const perfiles = await consultarDatos(
        'perfiles',
        `id=neq.${usuario.id}&select=*`
      );

      // Para cada perfil, buscamos el ultimo mensaje de la conversacion
      const listaContactos = await Promise.all(
        perfiles.map(async (perfil) => {
          try {
            // Buscamos mensajes entre nosotros y este contacto
            const mensajes = await consultarDatos(
              'mensajes',
              `or=(and(emisor_id.eq.${usuario.id},receptor_id.eq.${perfil.id}),and(emisor_id.eq.${perfil.id},receptor_id.eq.${usuario.id}))&order=created_at.desc&limit=1`
            );
            const ultimoMsj = mensajes[0];
            // Devolvemos un objeto con los datos del contacto
            return {
              id: perfil.id,
              nombre: perfil.nombre || perfil.email || 'Usuario',
              mensaje: ultimoMsj ? ultimoMsj.texto : 'Sin mensajes',
              hora: ultimoMsj
                ? new Date(ultimoMsj.created_at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : '',
              online: perfil.online || false,
            };
          } catch {
            // Si falla, devolvemos datos basicos
            return {
              id: perfil.id,
              nombre: perfil.nombre || 'Usuario',
              mensaje: 'Sin mensajes',
              hora: '',
              online: false,
            };
          }
        })
      );

      // Guardamos los contactos en el estado
      setContactos(listaContactos);
    } catch (err) {
      console.error('Error al cargar contactos:', err);
    } finally {
      setCargando(false);
    }
  };

  // Filtramos los contactos segun lo que escriba el usuario en el buscador
  const contactosFiltrados = contactos.filter((c) =>
    c.nombre.toLowerCase().includes(busqueda.toLowerCase())
  );

  // Funcion para cerrar sesion
  const manejarCierreSesion = () => {
    cerrarSesion();
    alCerrarSesion();
  };

  return (
    <div className="sidebar">
      {/* Cabecera con el nombre del usuario y boton de salir */}
      <div className="sidebar-header">
        <span className="user-name-header">
          {usuario?.user_metadata?.display_name || 'Yo'}
        </span>
        <button className="logout-btn" onClick={manejarCierreSesion} id="logout-btn">
          Salir
        </button>
      </div>

      {/* Buscador de contactos */}
      <div className="search-container">
        <input
          type="text"
          placeholder="Buscar chat..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          id="search-contacts"
        />
      </div>

      {/* Lista de contactos */}
      <div className="list">
        {cargando ? (
          // Si esta cargando, mostramos un texto
          <div className="loading-contacts">
            <p>Cargando contactos...</p>
          </div>
        ) : contactosFiltrados.length === 0 ? (
          // Si no hay contactos, mostramos un mensaje
          <div className="no-contacts">
            <p>No hay contactos</p>
          </div>
        ) : (
          // Si hay contactos, los mostramos uno por uno
          contactosFiltrados.map((c) => (
            <div
              key={c.id}
              className="item"
              onClick={() => alSeleccionarChat(c)}
              id={`contact-${c.id}`}
            >
              {/* Circulo con la inicial del nombre */}
              <div className="pic-placeholder">
                {c.nombre.charAt(0).toUpperCase()}
              </div>
              {/* Nombre y ultimo mensaje */}
              <div className="text-content">
                <div className="text-header">
                  <h4>{c.nombre}</h4>
                  <span className="time">{c.hora}</span>
                </div>
                <p className="last-msg">{c.mensaje}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Sidebar;