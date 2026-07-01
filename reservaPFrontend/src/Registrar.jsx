
import React, { useState } from 'react';
import './Login.css';


function Registrar({ irALogin }){

    const [nuevoUsuario, setNuevoUsuario] = useState('');
    const [nuevaContrasena, setNuevaContrasena] = useState('');

    const registarDatos = async(e) => {
        e.preventDefault();
        
        try{
          const respuesta = await fetch('http://localhost:5000/reservaP/registrar', {
            method: 'POST',
            headers: {'Content-type': 'application/json'},
            body: JSON.stringify({
              nombre_usuario: nuevoUsuario,
              contrasena: nuevaContrasena
            }),
          });

          const resultado = await respuesta.json();

          if (resultado.exito) {
            alert(resultado.mensaje);
            irALogin();
          } else{
            alert(resultado.mensaje);
          }
        } catch (error){
          alert("Error de conexión al registrar.");
        }
    };

    return (
    <div className="login-contenedor">
      <div className="login-caja">
        <h2>Crear Cuenta</h2>
        <form onSubmit={registarDatos}>
          <div className="input-grupo">
            <label>Nombre de cuenta</label>
            <input 
              className="login-input"
              type="text" 
              placeholder="Poner un nombre de cuenta" 
              value={nuevoUsuario}
              onChange={(e) => setNuevoUsuario(e.target.value)}
            />
          </div>
          <div className="input-grupo">
            <label>Contraseña</label>
            <input 
              className="login-input"
              type="password" 
              placeholder="Poner una contraseña" 
              value={nuevaContrasena}
              onChange={(e) => setNuevaContrasena(e.target.value)}
            />
          </div>
          <button type="submit" className="login-boton">Registrar</button>
        </form>

        <div className='registro-contenedor'>
          <button
            type="button"
            className='registrar-boton'
            onClick={irALogin}>Ya tiene cuenta? Iniciar Sesión</button>
        </div>
      </div>
    </div>
  );
}

export default Registrar;

