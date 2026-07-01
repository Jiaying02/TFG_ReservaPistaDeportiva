
require('dotenv').config();

const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

db.getConnection((error, connection) => {
  if (error) {
    console.error("Error al conectar BD:", error.message);
  } else {
    console.log("Correctamente conectado a BD!");
    connection.release();
  }
});

app.post('/reservaP/login', (req, res) => {
  const { nombre_usuario, contrasena } = req.body;
  const sqlExisteUsuario = "SELECT id, nombre_usuario, contrasena FROM usuario WHERE nombre_usuario = ?";
  
  db.query(sqlExisteUsuario, [nombre_usuario, contrasena], (error, resultado) => {
    if (error) {
      return res.status(500).json({ exito: false, mensaje: "Error al consultar" });
    }
    
    if (resultado.length === 0) {
      return res.status(401).json({ 
        exito: false, 
        mensaje: "El usuario no está registrado. Por favor, Registrarse primero." 
      });
    }

    if (resultado[0].contrasena === contrasena) {
      res.json({ 
        exito: true, 
        usuario: resultado[0] 
      });
    } else {
      res.status(401).json({ 
        exito: false, 
        mensaje: "La contraseña es incorrecta."
      });
    }
  });
}); 


app.post('/reservaP/registrar', (req, res) => {
  const { nombre_usuario, contrasena } = req.body;
  const sql = "INSERT INTO usuario (nombre_usuario, contrasena) VALUES (?, ?)";

  db.query(sql, [nombre_usuario, contrasena], (error, resultado) => {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ 
        exito: false, 
        mensaje: "El usuario ya existe!" });
    }else{
      res.json({ 
      exito: true, 
      mensaje: "Su usuario se ha registrado con éxito!" });
    }
  });
});


app.get('/reservaP/pistas', (req, res) => {
  const sql = `SELECT pd.id AS id_pista, pc.tipo, pd.precio, pd.direccion 
    FROM pista_detalle pd
    JOIN pista_categoria pc ON pd.id_categoria = pc.id`;

  db.query(sql, (error, resultado) => {
    if (error) {
      console.log("Error al obtener las pistas: ", error.message);
      return res.status(500).json({ 
          exito: false, 
          mensaje: "Error al obtener las pistas." });
    }
    res.json({ 
      exito: true, 
      listaDePistas: resultado });
  });
});


app.post('/reservaP/reserva', (req,res) => {
  const { listaReservas } = req.body;

  if (!listaReservas || listaReservas.length === 0) {
    return res.status(400).json({
      exito: false, 
      mensaje: "No hay datos de reserva."});
  }

  const infoReserva = listaReservas.map(r => [
    r.id_usuario,
    r.id_pista,
    r.fecha,
    r.hora_inicio
  ]);
  const sql = `INSERT INTO reserva (id_usuario, id_pista, fecha, hora_inicio) VALUES ?`;

  db.query(sql, [infoReserva], (error, resultado) => {
    if (error) {
      return res.status(500).json({ 
        exito: false, 
        mensaje: "Error del servidor al guardar la reserva." 
      });
    }

    res.json({
      exito: true, 
      mensaje: "Se ha guardado con éxito!"
    });
  });
});


app.get('/reservaP/casillaOcupadas/:id_pista', (req, res) => {
  const { id_pista } = req.params;
  const sql = `SELECT fecha, hora_inicio FROM reserva WHERE id_pista = ?`;

  db.query(sql, [id_pista], (error, resultado) => {
    if (error) {
      console.log("Error al obtener las horas ocupadas: ", error.message);
      return res.status(500).json({
        exito: false,
        mensaje: "Error al consultar casillas ocupadas" 
      });
    }

    res.json({
      exito: true,
      listaCasillaOcupadas: resultado
    })
  });
}); 


app.get('/reservaP/misReservas/:id_usuario', (req, res) => {
  const { id_usuario } = req.params;
  const sql = `
    SELECT r.id, pc.tipo AS nombreDePista, pd.direccion, r.fecha, r.hora_inicio, pd.precio
    FROM reserva r
    JOIN pista_detalle pd ON r.id_pista = pd.id
    JOIN pista_categoria pc ON pd.id_categoria = pc.id
    WHERE r.id_usuario = ? AND r.fecha >= CURDATE()
    ORDER BY r.fecha, r.hora_inicio
  `;

  db.query(sql, [id_usuario], (error, resultado) => {
    if (error) {
      return res.status(500).json({ exito: false, mensaje: "Error al consultar tus reservas" });
    }
    res.json({
      exito: true,
      listaReservas: resultado
    });
  });
});


app.delete('/reservaP/cancelar/:id', (req, res) => {
  const { id } = req.params;
  const sql = "DELETE FROM reserva WHERE id = ?";

  db.query(sql, [id], (error, resultado) => {
    if (error) {
      return res.status(500).json({ 
        exito: false, 
        mensaje: "Error del servidor al cancelar la reserva." 
      });
    }

    if (resultado.affectedRows > 0) {
      res.json({ 
        exito: true, 
        mensaje: "Reserva cancelado correctamente." 
      });
    } else {
      res.status(404).json({ 
        exito: false, 
        mensaje: "No hemos encontrado la reserva para cancelar." 
      });
    }
  });
});


app.put('/reservaP/usuario/actualizar', (req, res) => {

  const { id_usuario, nuevoNombre, nuevaContrasena } = req.body;

  if (!nuevoNombre || !nuevaContrasena) {
    return res.status(400).json({ exito: false, mensaje: "No puede haber campos vacíos!" });
  }

  const sql = "UPDATE usuario SET nombre_usuario = ?, contrasena = ? WHERE id = ?";

  db.query(sql, [nuevoNombre, nuevaContrasena, id_usuario], (error, resultado) => {
    if (error) {
      return res.status(500).json({ exito: false, mensaje: "Error al actualizar el perfil" });
    }

    res.json({
      exito: true,
      mensaje: "Su perfil ha actualizado correctamente."
    });
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Servidor activado：http://localhost:${PORT}`);
});