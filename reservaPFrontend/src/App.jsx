
import React, { useState } from 'react';
import Login from './Login';
import MainHome from './MainHome';
import Registrar from './Registrar';
import './App.css';

function App() {

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [misReservas, setMisReservas] = useState([]);
  const [etapa, setEtapa] = useState('login');
  const [vistaLogout, setVistaLogout] = useState(false);
  const [usuarioActual, setUsuarioActual] = useState(null);

  const anadirReserva = (nuevaReserva) => {
    setMisReservas([...misReservas, nuevaReserva]);
  };

  const cancelarReserva = async(id) => {
    try {
      const respuesta = await fetch(`http://localhost:5000/reservaP/cancelar/${id}`, {
        method: 'DELETE'
      });
      const resultado = await respuesta.json();

      if (resultado.exito) {
        alert("¡Reserva cancelada con éxito!");

        const actualizaReservas = misReservas.filter(reserva => reserva.id !== id);
        setMisReservas(actualizaReservas);
      } else {
        alert(resultado.mensaje);
      }
    } catch (error) {
      console.error("Error al conectar con el backend:", error);
      alert("Error al conectar con el servidor.");
    }
  };

  const cargarMisReservas = async (usuarioID) => {
  if (!usuarioID) return;

  try {
    const respuesta = await fetch(`http://localhost:5000/reservaP/misReservas/${usuarioID}`);
    const resultado = await respuesta.json();

    if (resultado.exito) {
      const reservasFormateadas = resultado.listaReservas.map(res => {
        const fechaStr = new Date(res.fecha).toLocaleDateString('en-CA');
        const horaInicio = parseInt(res.hora_inicio.split(':')[0]);
        const horaFin = (horaInicio + 1).toString().padStart(2, '0');
        
        return {
          id: res.id,
          nombreDePista: `${res.nombreDePista} - ${res.direccion}`,
          tiempo: `${fechaStr} (${res.hora_inicio}-${horaFin}:00)`,
          duracion: "1 Hora",
          precioTotal: res.precio
        };
      });
      setMisReservas(reservasFormateadas);
    }
  } catch (error) {
    console.error("Error al cargar reservas:", error);
  }};

  const actualizarNombreUsuarioActual = (nuevoNombre) => {
    setUsuarioActual(prev => ({
      ...prev,
      nombre_usuario: nuevoNombre
    }));
  };

  return (
    <div className="App">
      {isLoggedIn ? (
        <>
          <MainHome 
            usuarioActual = {usuarioActual}
            onLogout={() => setVistaLogout(true)} 
            anadirReserva={anadirReserva} 
            misReservas={misReservas} 
            cancelarReserva={cancelarReserva}
            actualizarReservas={() => cargarMisReservas(usuarioActual?.id)}
            actualizarNombreUsuario={actualizarNombreUsuarioActual}
          />

          {vistaLogout && (
            <div className="logout-overlay">
              <div className="logout-box">
                <h3>Cerrar sesión</h3>
                <p>¿Está seguro de que quiere salir de su cuenta?</p>
                <div className="botones-confirmar">
                  <button 
                    className="btn-confirmar" 
                    onClick={() => {
                      setIsLoggedIn(false);
                      setVistaLogout(false);
                      setUsuarioActual(null);
                    }}
                  >Estoy seguro</button>
                
                  <button 
                    className="btn-cancelar" 
                    onClick={() => setVistaLogout(false)}
                  >No</button>
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        etapa === 'login' ? (
          <Login 
            onLogin={async(usuario) => {
              setUsuarioActual(usuario);
              cargarMisReservas(usuario.id);
              setIsLoggedIn(true)}}
            irARegistrar={() => setEtapa('registrar')}  
          />
        ) : (
          <Registrar irALogin={() => setEtapa('login')}/>
        )
      )}
    </div>
  );
}

export default App;