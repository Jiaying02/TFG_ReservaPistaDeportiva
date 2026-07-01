import React, { useState, useEffect } from 'react';
import './MainHome.css';

function MainHome({ onLogout, anadirReserva, misReservas, cancelarReserva, usuarioActual, actualizarReservas, actualizarNombreUsuario}) {
  const [vista, setVista] = useState('campos');
  const [esModalAbierto, setEsModalAbierto] = useState(false); 
  const [campoSeleccionado, setCampoSeleccionado] = useState(null);
  const [lugarSeleccionado, setLugarSeleccionado] = useState(null);
  const [franjaSeleccionado, setFranjaSeleccionado] = useState([]);
  const [etapaDeReserva, setEtapaDeReserva] = useState('lugar');
  const [precioSeleccionado, setPrecioSeleccionado] = useState(0); 
  const [listaOcupados, setListaOcupados] = useState([]);
  const [nuevoNombre, setNuevoNombre] = useState(usuarioActual?.nombre_usuario || '');
  const [nuevaContrasena, setNuevaContrasena] = useState('');
  const [comprobaContrasena, setComprobaContrasena] = useState('');
  const [campos, setCampos] = useState([]);

  useEffect(() => {
    const obtenerPistasDelBackend = async () => {
      try {
        const respuesta = await fetch('http://localhost:5000/reservaP/pistas');
        const resultado = await respuesta.json();

        if (resultado.exito) {
          const agrupado = resultado.listaDePistas.reduce((acumula, actual) => {
            const key = actual.tipo;
            if (!acumula[key]) {
              acumula[key] = {
                nombre: actual.tipo,
                direccion: []
              };
            }
            
            acumula[key].direccion.push({
              id: actual.id_pista,
              direccion: actual.direccion,
              precio: parseFloat(actual.precio)
            });
            return acumula;
          }, {});

          setCampos(Object.values(agrupado));
        }
      } catch (error) {
        console.error(error);
      }
    };
    obtenerPistasDelBackend();
  }, []);

  const hora = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"];

  const obtenerDiasLaborales = () => {
    const dias = [];
    const diaDeSemana = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
    let diaActual = new Date();
    while (dias.length < 5) {
      const i = diaActual.getDay();
      if (i !== 0 && i !== 6) {
        dias.push({
          fechaCompleta: diaActual.toISOString().split('T')[0],
          fechaVisual: `${diaActual.getMonth() + 1}/${diaActual.getDate()}`,
          nombreDia: diaDeSemana[i]
        });
      }
      diaActual.setDate(diaActual.getDate() + 1);
    }
    return dias;
  };
  const semanaSinFinde = obtenerDiasLaborales();

  const abrirModal = (pista) => {
    setCampoSeleccionado(pista);
    setLugarSeleccionado(null);
    setPrecioSeleccionado(0);   
    setFranjaSeleccionado([]);     
    setEtapaDeReserva('lugar');    
    setEsModalAbierto(true);
    setNuevaContrasena('');
    setComprobaContrasena('');
  };

  const obtenerCasillasOcupadas = async (idPista) => {
    const resOcupados = await fetch(`http://localhost:5000/reservaP/casillaOcupadas/${idPista}`);
    const casillasOcupadas = await resOcupados.json();

    if (casillasOcupadas.exito) {
      const ocupadosFormateados = casillasOcupadas.listaCasillaOcupadas.map(o => {
      const fechaStr = new Date(o.fecha).toLocaleDateString('en-CA');
    
      return `${fechaStr}-${o.hora_inicio}`;
    });

    setListaOcupados(ocupadosFormateados);
  }};

  const elegirLugar = async(loc) => {
    setLugarSeleccionado(loc.direccion);
    setPrecioSeleccionado(loc.precio);

    await obtenerCasillasOcupadas(loc.id);

    setEtapaDeReserva('tiempo');
  };

  const clickCelda = (dia, slot) => {
    const yaElegido = franjaSeleccionado.find(s => s.dia === dia && s.slot === slot);
    if (yaElegido) {
      setFranjaSeleccionado(franjaSeleccionado.filter(s => !(s.dia === dia && s.slot === slot)));
    } else {
      if (franjaSeleccionado.length >= 2) return alert("Una vez solo permite reservar máximo 2 horas");
      const horaInicio = parseInt(slot.split(':')[0]);
      const horaFin = (horaInicio + 1).toString().padStart(2, '0');
      setFranjaSeleccionado([...franjaSeleccionado, { dia, slot, texto: `${slot}-${horaFin}:00` }]);
    }
  };

  const hacerConfirmacion = async() => {
    if (franjaSeleccionado.length === 0) {
      return alert("Selecciona al menos una hora al reservar pista");
    }

    const idPista = campoSeleccionado.direccion.find(d => d.direccion === lugarSeleccionado)?.id;

    const infoReserva = franjaSeleccionado.map(s => ({
      id_usuario: usuarioActual?.id,
      id_pista: idPista,
      fecha: s.dia,
      hora_inicio: s.slot
    }));

    try {
      const respuesta = await fetch('http://localhost:5000/reservaP/reserva', {
        method: 'POST',
        headers: { 'Content-type': 'application/json' },
        body: JSON.stringify({listaReservas: infoReserva})
      });
      const resultado = await respuesta.json();

      if (resultado.exito) {
        alert("¡Reserva confirmada con éxito!");
        actualizarReservas(); 
        setEsModalAbierto(false);
        setFranjaSeleccionado([]);
      } else{
        alert(resultado.mensaje);
          setFranjaSeleccionado([]);
        }   
    } catch (error){
      console.log("Error al realizar la reserva:", error);
      alert("Error de conexión con el servidor.");
    }
  };

  const volverAtras = () => {
    setEtapaDeReserva('lugar');
    setLugarSeleccionado(null);
    setPrecioSeleccionado(0);   
    setFranjaSeleccionado([]);
  };

  const cambiarPerfil = async () => {

    if (!usuarioActual?.id || !nuevoNombre || !nuevaContrasena || !comprobaContrasena) {
      return alert("Por favor, rellena todos los campos.");
    }

    if (nuevaContrasena !== comprobaContrasena) {
      setNuevaContrasena('');
      setComprobaContrasena(''); 
      return alert("Las nuevas contraseñas no coinciden. Por favor, comprueba otra vez.");
    }

    const respuesta = await fetch('http://localhost:5000/reservaP/usuario/actualizar', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id_usuario: usuarioActual.id,
        nuevoNombre: nuevoNombre,
        nuevaContrasena: nuevaContrasena
      })
    });

    const resultado = await respuesta.json();
    if (resultado.exito) {
      alert("Su perfil ha actualizado correctamente!");
      actualizarNombreUsuario?.(nuevoNombre);
      setNuevaContrasena('');
      setComprobaContrasena(''); 
      setVista('campos');
    } else {
        alert(resultado.mensaje);
      }
  };

  return (
    <div className="main-home">
      <nav className="navbar">
        <div className="nav-logo"><b><i>Bienvenido! usuario {usuarioActual?.nombre_usuario}</i></b></div>
        <div className="nav-links">
          <span className={`nav-item ${vista === 'campos' ? 'active' : ''}`} onClick={() => {
            setVista('campos');
            setNuevaContrasena('');
            setComprobaContrasena(''); 
            setNuevoNombre(usuarioActual?.nombre_usuario || '');
          }}>Reservar pista</span>
          <span className={`nav-item ${vista === 'miLista' ? 'active' : ''}`} onClick={() => {
            setVista('miLista');
            setNuevaContrasena('');
            setComprobaContrasena(''); 
            setNuevoNombre(usuarioActual?.nombre_usuario || '');
          }}>Mis reservas ({misReservas.length})</span>
          <span className={`nav-item ${vista === 'perfil' ? 'active' : ''}`} onClick={() => setVista('perfil')}>Editar perfil</span>
          <button className="logout-btn " onClick={() => {
            setNuevaContrasena('');
            setComprobaContrasena(''); 
            setNuevoNombre(usuarioActual?.nombre_usuario || '');
            onLogout();}
          }>Cerrar sesión</button>
        </div>
      </nav>

      
      <div className="content">
        {vista === 'campos' && ( 
          <div className="grid">
            {campos.map((pista, index) => (
              <div key={index} className="card">
                <h3>{pista.nombre}</h3>
                <button className="book-btn" onClick={() => abrirModal(pista)}>Reservar</button>
              </div>
            ))}
          </div>
        )}

        {vista === 'miLista' && (
          <div className="booking-list-container">
            <h2 className="section-title">Mis reservas</h2>
            <table className="booking-table">
              <thead><tr><th>Dirección</th><th>Fecha y hora</th><th>Nº de horas</th><th>Precio</th><th></th></tr></thead>
              <tbody>
                {misReservas.map(b => (
                  <tr key={b.id}>
                    <td>{b.nombreDePista}</td>
                    <td>{b.tiempo}</td>
                    <td>{b.duracion}</td>
                    <td className="table-precio">{b.precioTotal}€</td>
                    <td><button className="delete-btn" 
                          onClick={() => {
                            const isConfirmed = window.confirm("¿Está seguro de que desea cancelar esta reserva? Una vez cancelada, el cupo volverá a estar disponible.");
                            if (isConfirmed) {
                              cancelarReserva(b.id);
                            }
                          }}>
                        Cancelar
                      </button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {vista === 'perfil' && (
          <div className="perfil-contenedor">
            <div className="perfil-card">
              <div className="form-group">
                <label>Nombre de cuenta:</label>
                <input 
                  type="text" 
                  placeholder="Escribe su nuevo nombre de cuenta"
                  value={nuevoNombre} 
                  onChange={(e) => setNuevoNombre(e.target.value)} 
                />
              </div>
              <div className="form-group">
                <label>Nueva contraseña:</label>
                <input 
                  type="password" 
                  placeholder="Escribe su nueva contraseña"
                  value={nuevaContrasena} 
                  onChange={(e) => setNuevaContrasena(e.target.value)} 
                />
              </div>
              <div className="form-group">
                <label>Repetir nueva contraseña:</label>
                <input 
                  type="password" 
                  placeholder="Escribe de nuevo tu nueva contraseña"
                  value={comprobaContrasena} 
                  onChange={(e) => setComprobaContrasena(e.target.value)} 
                />
              </div>
              
              <div className="perfil-acciones">
                <button className="save-profile-btn" onClick={cambiarPerfil}>
                  Guardar Cambios
                </button>
              </div>
            </div>
          </div>         
        )}
      </div>


      {esModalAbierto && ( 
        <div className="modal-overlay">
          <div className="modal-box scheduler-modal">
            <div className="modal-header">
              <h3>
                {campoSeleccionado?.nombre} 
                {lugarSeleccionado ? `- ${lugarSeleccionado}` : ''}
              </h3>
              <button className="botonX" onClick={() => setEsModalAbierto(false)}>x</button>
            </div>

            <div className="modal-body">
              {etapaDeReserva === 'lugar' ? ( 
                <div className="lugar-list" key="step-lugar">
                    {campoSeleccionado?.direccion.map(loc => (
                      <button key={loc.id} className="unaLocalizacion" onClick={() => elegirLugar(loc)}>
                        {loc.direccion} - {loc.precio}€ /hora
                      </button>
                    ))}
                </div>
              ) : (
                <div className="tiempo-selector-area" key="step-tiempo">
                  <div className="scheduler-wrapper">
                    <table className="scheduler-table">
                      <thead>
                        <tr>
                          <th className="sticky-col">Franja de hora</th>
                          {semanaSinFinde.map(d => <th key={d.fechaCompleta}>{d.nombreDia}<br/><small>{d.fechaVisual}</small></th>)}
                        </tr>
                      </thead>
                      <tbody>
                        {hora.map(slot => (
                          <tr key={slot}>
                            <td className="sticky-col">{slot}</td>
                            {semanaSinFinde.map(d => {
                              const siSeleccionado = franjaSeleccionado.find(s => s.dia === d.fechaCompleta && s.slot === slot);
                              const casillaActual = `${d.fechaCompleta}-${slot}`;
                              const siOcupado = listaOcupados.includes(casillaActual);

                              // Para comprobar las horas pasadas
                              const fechaHoy = new Date().toLocaleDateString('en-CA');
                              const horaActual = new Date().getHours();
                              const horaSlot = parseInt(slot.split(':')[0]);
                              const siPasado = d.fechaCompleta === fechaHoy && horaSlot <= horaActual;

                              return (
                                <td key={casillaActual}
                                    className={`slot-cell ${siOcupado ? 'ocupado' : siPasado ? 'pasado' : siSeleccionado ? 'seleccionado' : ''}`}
                                    onClick={() => {
                                      if (siOcupado) return;
                                      clickCelda(d.fechaCompleta, slot)}}>
                                  {siOcupado ? "Reservado" : siPasado ? "No disponible" : siSeleccionado ? "Seleccionado" : ""}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="modal-precio-total">Total precio：<span>{precioSeleccionado * franjaSeleccionado.length}€</span></div>
                </div>
              )}
            </div>

            {etapaDeReserva === 'tiempo' && (
              <div className="modal-footer">
                <button className="back-link" onClick={volverAtras}>Cambiar lugar</button>
                <button className="confirm-btn" onClick={hacerConfirmacion}>Confimar</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default MainHome;