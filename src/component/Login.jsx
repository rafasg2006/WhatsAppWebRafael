import React, { useState } from 'react';
// Importamos las funciones de login y registro desde main.jsx
import { iniciarSesion, registrarse } from '../main';

// Componente de Login y Registro
// Muestra un formulario para iniciar sesion o crear cuenta
const Login = ({ alIniciarSesion }) => {
  // Estado para saber si estamos en modo registro o login
  const [esRegistro, setEsRegistro] = useState(false);
  // Estados para guardar lo que escribe el usuario en los inputs
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [nombre, setNombre] = useState('');
  // Estados para mostrar errores o mensajes de exito
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [exito, setExito] = useState('');

  // Esta funcion se ejecuta cuando el usuario envia el formulario
  const manejarEnvio = async (e) => {
    e.preventDefault(); // Evitamos que la pagina se recargue
    setError('');
    setExito('');
    setCargando(true);

    try {
      if (esRegistro) {
        // Si estamos en modo registro, llamamos a registrarse
        const datos = await registrarse(correo, contrasena, nombre);
        if (datos.access_token) {
          // Si nos devuelve un token, el registro fue bien y entramos
          alIniciarSesion(datos);
        } else {
          // Si no hay token, puede que necesite confirmar el email
          setExito('Cuenta creada. Revisa tu correo para confirmar o inicia sesion.');
          setEsRegistro(false);
        }
      } else {
        // Si estamos en modo login, llamamos a iniciarSesion
        const datos = await iniciarSesion(correo, contrasena);
        alIniciarSesion(datos);
      }
    } catch (err) {
      // Si algo falla, mostramos el error
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        {/* Titulo */}
        <div className="login-logo">
          <h1 className="login-title">WhatsApp Web</h1>
          <p className="login-subtitle">
            {esRegistro ? 'Crea tu cuenta' : 'Inicia sesion'}
          </p>
        </div>

        {/* Formulario */}
        <form onSubmit={manejarEnvio} className="login-form" id="login-form">
          {/* El campo nombre solo se muestra en modo registro */}
          {esRegistro && (
            <div className="input-group">
              <label htmlFor="nombre">Nombre</label>
              <input
                id="nombre"
                type="text"
                placeholder="Tu nombre"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                required={esRegistro}
              />
            </div>
          )}

          {/* Campo de email */}
          <div className="input-group">
            <label htmlFor="correo">Correo electronico</label>
            <input
              id="correo"
              type="email"
              placeholder="tu@correo.com"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              required
            />
          </div>

          {/* Campo de contrasena */}
          <div className="input-group">
            <label htmlFor="contrasena">Contrasena</label>
            <input
              id="contrasena"
              type="password"
              placeholder="********"
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
              required
              minLength={6}
            />
          </div>

          {/* Mensaje de error si algo falla */}
          {error && (
            <div className="login-error" id="login-error">
              {error}
            </div>
          )}

          {/* Mensaje de exito si el registro fue bien */}
          {exito && (
            <div className="login-success" id="login-success">
              {exito}
            </div>
          )}

          {/* Boton de enviar */}
          <button
            type="submit"
            className="login-btn"
            id="login-submit-btn"
            disabled={cargando}
          >
            {cargando ? 'Cargando...' : esRegistro ? 'Crear cuenta' : 'Iniciar sesion'}
          </button>
        </form>

        {/* Boton para cambiar entre login y registro */}
        <div className="login-toggle">
          <span>
            {esRegistro ? 'Ya tienes cuenta?' : 'No tienes cuenta?'}
          </span>
          <button
            type="button"
            className="toggle-btn"
            id="toggle-auth-mode"
            onClick={() => {
              setEsRegistro(!esRegistro);
              setError('');
              setExito('');
            }}
          >
            {esRegistro ? 'Iniciar sesion' : 'Registrate'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Login;
