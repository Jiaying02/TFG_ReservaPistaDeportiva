
import React, { useState } from 'react';
import './Login.css';

function Login({ onLogin, irARegistrar }) {
  const [nombreUsuario, setNombreUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');

  const entregarDatos = async(e) => {
    e.preventDefault();   
    
    try {
      const respuesta = await fetch('http://localhost:5000/reservaP/login', {
        method: 'POST',
        headers: {
          'Content-type' : 'application/json',
        },
        body: JSON.stringify({
          nombre_usuario: nombreUsuario,
          contrasena: contrasena
        }),
    });

    const resultado =  await respuesta.json();

    if (resultado.exito) {
      onLogin(resultado.usuario);
    } else{
      alert(resultado.mensaje);
    }
  } catch(error){
    console.error("Error al conectar con el backend", error);
    alert("No se ha podido conectar con el servidor.");
  }
};

  return (
    <div className="login-contenedor">
      <div className="login-caja">
        <h2>Reserva de pistas</h2>
        <form onSubmit={entregarDatos}>
          <div className="input-grupo">
            <label>Nombre de cuenta</label>
            <input 
              className="login-input"
              type="text" 
              placeholder="Introduce el nombre de cuenta" 
              value={nombreUsuario}
              onChange={(e) => setNombreUsuario(e.target.value)}
            />
          </div>
          <div className="input-grupo">
            <label>Contraseña</label>
            <input 
              className="login-input"
              type="password" 
              placeholder="Introduce la contraseña" 
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
            />
          </div>
          <button type="submit" className="login-boton">Iniciar Sesión</button>
        </form>
        <div className='registro-contenedor'>
          <p>No tienes cuenta?</p>
          <button
            type="button"
            className='registrar-boton'
            onClick={irARegistrar}
          >Registrar</button>
        </div>
      </div>
    </div>
  );
}

export default Login;
