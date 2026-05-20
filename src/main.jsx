// Importaciones de React necesarias para que funcione la app
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import React from 'react';

// Archivo de estilos CSS
import "./styles/index.css"; 

// Componente principal que contiene toda la app
import WhatsAppBus from './component/WhatsAppBus';

// URL y clave publica de nuestro proyecto en Supabase
// Estos datos se sacan de la configuracion del proyecto en supabase.com
const URL_SUPABASE = 'https://fuwrtmmjjbrijubeizpm.supabase.co';
const CLAVE_SUPABASE = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ1d3J0bW1qamJyaWp1YmVpenBtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg1NDI3MTMsImV4cCI6MjA5NDExODcxM30.4__S-_l3NXd3oC0SEUazbLow0Rl2kZdhn7C3x5o6lIw';

// Esta funcion crea las cabeceras que necesita Supabase en cada peticion
// Le pasamos la clave y el token del usuario logueado
function obtenerCabeceras(token = null) {
  return {
    'Content-Type': 'application/json',
    'apikey': CLAVE_SUPABASE,
    'Authorization': `Bearer ${token || CLAVE_SUPABASE}`,
  };
}

// Saca el token de la sesion guardada en localStorage
// El token es lo que identifica al usuario en cada peticion
function obtenerToken() {
  const sesion = localStorage.getItem('sb_session');
  if (!sesion) return null;
  try { return JSON.parse(sesion).access_token; } catch { return null; }
}

// Saca los datos del usuario de la sesion guardada
// Devuelve un objeto con id, email, etc.
function obtenerUsuario() {
  const sesion = localStorage.getItem('sb_session');
  if (!sesion) return null;
  try { return JSON.parse(sesion).user; } catch { return null; }
}

// Funcion para leer datos de una tabla de Supabase
// Ejemplo: consultarDatos('perfiles', 'select=*') trae todos los perfiles
async function consultarDatos(tabla, consulta = '') {
  const token = obtenerToken();
  const respuesta = await fetch(`${URL_SUPABASE}/rest/v1/${tabla}?${consulta}`, {
    headers: obtenerCabeceras(token),
  });
  if (!respuesta.ok) {
    const error = await respuesta.json();
    throw new Error(error.message || 'Error al consultar');
  }
  return respuesta.json();
}

// Funcion para insertar una fila nueva en una tabla
// Ejemplo: insertarDatos('mensajes', {texto: 'hola', emisor_id: '...'})
async function insertarDatos(tabla, fila) {
  const token = obtenerToken();
  const respuesta = await fetch(`${URL_SUPABASE}/rest/v1/${tabla}`, {
    method: 'POST',
    headers: { ...obtenerCabeceras(token), 'Prefer': 'return=representation' },
    body: JSON.stringify(fila),
  });
  if (!respuesta.ok) {
    const error = await respuesta.json();
    throw new Error(error.message || 'Error al insertar');
  }
  return respuesta.json();
}

// Funcion para actualizar datos en una tabla
async function actualizarDatos(tabla, consulta, cambios) {
  const token = obtenerToken();
  const respuesta = await fetch(`${URL_SUPABASE}/rest/v1/${tabla}?${consulta}`, {
    method: 'PATCH',
    headers: { ...obtenerCabeceras(token), 'Prefer': 'return=representation' },
    body: JSON.stringify(cambios),
  });
  if (!respuesta.ok) {
    const error = await respuesta.json();
    throw new Error(error.message || 'Error al actualizar');
  }
  return respuesta.json();
}

// Funcion para borrar datos de una tabla
async function borrarDatos(tabla, consulta) {
  const token = obtenerToken();
  const respuesta = await fetch(`${URL_SUPABASE}/rest/v1/${tabla}?${consulta}`, {
    method: 'DELETE',
    headers: obtenerCabeceras(token),
  });
  if (!respuesta.ok) {
    const error = await respuesta.json();
    throw new Error(error.message || 'Error al eliminar');
  }
  return true;
}

// Funcion para registrar un usuario nuevo
// Despues de registrarse, crea su perfil en la tabla perfiles
// y le manda mensajes de bienvenida de los contactos bot
async function registrarse(correo, contrasena, nombre) {
  // Llamamos al endpoint de registro de Supabase
  const respuesta = await fetch(`${URL_SUPABASE}/auth/v1/signup`, {
    method: 'POST',
    headers: obtenerCabeceras(),
    body: JSON.stringify({ email: correo, password: contrasena }),
  });

  // Si la respuesta no es correcta, lanzamos error
  if (!respuesta.ok) {
    const error = await respuesta.json().catch(() => ({}));
    throw new Error(error.msg || error.message || 'Error al registrarse');
  }
  const datos = await respuesta.json();
  if (datos.error) throw new Error(datos.error.message || 'Error al registrarse');

  // Si el registro fue bien y tenemos token, guardamos la sesion
  if (datos.access_token) {
    localStorage.setItem('sb_session', JSON.stringify(datos));
    const idUsuario = datos.user.id;

    // Creamos el perfil del usuario en la tabla perfiles
    try {
      await insertarDatos('perfiles', {
        id: idUsuario,
        nombre: nombre || correo.split('@')[0],
        email: correo,
      });
    } catch (e) {
      console.warn('Error al crear perfil:', e.message);
    }

    // Creamos mensajes de bienvenida de los contactos bot
    // Los IDs son los de los perfiles que insertamos en la base de datos
    const msjsBienvenida = [
      { emisor_id: '00000000-0000-0000-0000-000000000001', receptor_id: idUsuario, texto: 'Bienvenido a WhatsApp Web. Si necesitas ayuda, escribenos aqui.' },
      { emisor_id: '00000000-0000-0000-0000-000000000002', receptor_id: idUsuario, texto: 'Hola, que tal? Soy Maria, encantada de conocerte' },
      { emisor_id: '00000000-0000-0000-0000-000000000003', receptor_id: idUsuario, texto: 'Hey, viste el partido de ayer? Fue increible' },
      { emisor_id: '00000000-0000-0000-0000-000000000004', receptor_id: idUsuario, texto: 'Bienvenido al grupo de React Devs. Comparte tus proyectos aqui' },
    ];
    for (const msj of msjsBienvenida) {
      try { await insertarDatos('mensajes', msj); } catch (e) { console.warn('Error msj:', e.message); }
    }
  }
  return datos;
}

// Funcion para iniciar sesion con email y contrasena
async function iniciarSesion(correo, contrasena) {
  // Llamamos al endpoint de login de Supabase
  const respuesta = await fetch(`${URL_SUPABASE}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: obtenerCabeceras(),
    body: JSON.stringify({ email: correo, password: contrasena }),
  });
  const datos = await respuesta.json();

  // Comprobamos si hubo algun error en la respuesta
  if (!respuesta.ok || datos.error || datos.error_code || !datos.access_token) {
    throw new Error(datos.error_description || datos.msg || 'Credenciales incorrectas');
  }

  // Si todo fue bien, guardamos la sesion en localStorage
  localStorage.setItem('sb_session', JSON.stringify(datos));
  return datos;
}

// Funcion para cerrar sesion, simplemente borra la sesion guardada
function cerrarSesion() {
  localStorage.removeItem('sb_session');
}

// Exportamos todas las funciones para usarlas en los componentes
export {
  URL_SUPABASE, CLAVE_SUPABASE,
  registrarse, iniciarSesion, cerrarSesion,
  obtenerUsuario, obtenerToken,
  consultarDatos, insertarDatos, actualizarDatos, borrarDatos,
};

// Renderizamos la app en el div con id "root" del index.html
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <WhatsAppBus />
  </StrictMode>
);