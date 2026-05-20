import React, { useState, useEffect, useRef } from 'react';
// Importamos funciones para leer e insertar datos en la base de datos
import { consultarDatos, insertarDatos, obtenerUsuario } from '../main';


// Muestra la ventana de chat con un contacto, con los mensajes y el input para escribir
const ChatWindow = ({ contacto }) => {
  // Estado para el texto que escribe el usuario en el input
  const [nuevoMsj, setNuevoMsj] = useState('');
  // Array con todos los mensajes del chat
  const [historial, setHistorial] = useState([]);
  // Para saber si estamos cargando los mensajes
  const [cargando, setCargando] = useState(true);
  // Referencia al final de la lista para hacer scroll automatico
  const refFinalMsjs = useRef(null);
  // Datos del usuario logueado
  const usuario = obtenerUsuario();

  // Cargamos los mensajes al abrir el chat y cada 2 segundos
  useEffect(() => {
    cargarMensajes();
    const intervalo = setInterval(cargarMensajes, 2000);
    return () => clearInterval(intervalo);
  }, [contacto.id]);

  // Cada vez que cambia el historial, hacemos scroll al ultimo mensaje
  useEffect(() => {
    refFinalMsjs.current?.scrollIntoView({ behavior: 'smooth' });
  }, [historial]);

  // Funcion para traer los mensajes de la base de datos
  const cargarMensajes = async () => {
    try {
      // Buscamos mensajes entre el usuario y el contacto en ambas direcciones
      const mensajes = await consultarDatos(
        'mensajes',
        `or=(and(emisor_id.eq.${usuario.id},receptor_id.eq.${contacto.id}),and(emisor_id.eq.${contacto.id},receptor_id.eq.${usuario.id}))&order=created_at.asc`
      );

      // Transformamos los datos para saber cuales son nuestros y cuales del otro
      setHistorial(
        mensajes.map((m) => ({
          id: m.id,
          texto: m.texto,
          esMio: m.emisor_id === usuario.id, // true si lo envie yo
          hora: new Date(m.created_at).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        }))
      );
    } catch (err) {
      console.error('Error al cargar mensajes:', err);
    } finally {
      setCargando(false);
    }
  };

  // Funcion para enviar un mensaje nuevo
  const enviarMensaje = async (e) => {
    e.preventDefault(); // Evitamos que se recargue la pagina
    if (!nuevoMsj.trim()) return; // No enviamos mensajes vacios

    const textoEnviar = nuevoMsj.trim();
    setNuevoMsj(''); // Limpiamos el input

    // Mostramos el mensaje inmediatamente sin esperar a la base de datos
    const idTemporal = `temp-${Date.now()}`;
    const msjTemporal = {
      id: idTemporal,
      texto: textoEnviar,
      esMio: true,
      hora: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setHistorial((anterior) => [...anterior, msjTemporal]);

    // Ahora si lo guardamos en la base de datos
    try {
      await insertarDatos('mensajes', {
        emisor_id: usuario.id,
        receptor_id: contacto.id,
        texto: textoEnviar,
      });
    } catch (err) {
      console.error('Error al enviar:', err);
      // Si falla, quitamos el mensaje que habiamos mostrado
      setHistorial((anterior) => anterior.filter((m) => m.id !== idTemporal));
    }
  };

  return (
    <div className="chat-window">
      {/* Cabecera del chat con el nombre del contacto */}
      <header className="chat-header">
        <div className="chat-info">
          <div className="avatar-mini">
            {contacto.nombre?.charAt(0)?.toUpperCase() || '?'}
          </div>
          <div className="chat-details">
            <h3>{contacto.nombre}</h3>
            <span className="status">
              {contacto.online ? 'en linea' : 'desconectado'}
            </span>
          </div>
        </div>
      </header>

      {/* Area donde se muestran los mensajes */}
      <div className="messages-area" id="messages-area">
        {cargando ? (
          <div className="loading-messages">
            <p>Cargando mensajes...</p>
          </div>
        ) : historial.length === 0 ? (
          <div className="empty-chat">
            <p>No hay mensajes aun</p>
            <small>Envia el primer mensaje a {contacto.nombre}</small>
          </div>
        ) : (
          // Mostramos cada mensaje con una clase diferente si es mio o del otro
          historial.map((m) => (
            <div
              key={m.id}
              className={`message-bubble ${m.esMio ? 'mio' : 'tuyo'}`}
            >
              <span className="message-text">{m.texto}</span>
              <span className="message-time">{m.hora}</span>
            </div>
          ))
        )}
        {/* Este div vacio sirve para hacer scroll al final */}
        <div ref={refFinalMsjs} />
      </div>

      {/* Formulario para escribir y enviar mensajes */}
      <form className="chat-footer" onSubmit={enviarMensaje} id="message-form">
        <input
          type="text"
          value={nuevoMsj}
          onChange={(e) => setNuevoMsj(e.target.value)}
          placeholder="Escribe un mensaje"
          id="message-input"
          autoComplete="off"
        />
        <button type="submit" className="send-btn" id="send-message-btn">
          Enviar
        </button>
      </form>
    </div>
  );
};

export default ChatWindow;