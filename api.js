const express = require('express')
const fs = require('node:fs')
const pc = require('picocolors')

const app = express()
const port = 4567

app.use(express.json())

const conciertos = require('./BBDD/conciertos.json')
const reservas = require('./BBDD/reservas.json')

app.use((req, res, next) => {
    res.on('finish', () => {
        const status = res.statusCode < 400 ? pc.green(res.statusCode) : pc.red(res.statusCode)
        const metodo = pc.bold(pc.cyan(req.method))
        const url = req.url

        console.log(`[${metodo}] ${url} Estado => ${status}`)
    })
    next()
})

app.get('/api/conciertos', (req, res) => {
    res.json(conciertos)
})

app.get('/api/conciertos/:id', (req, res) => {
    const id = Number(req.params.id)
    const concierto = conciertos.find(c => c.id === id)

    if(!concierto) {
        return res.status(404).json({ error: 'Concierto no encontrado' })
    }

    res.json(concierto)
})

app.post('/api/conciertos', (req, res) => {
    const ultimoId = conciertos.length > 0 ? conciertos[conciertos.length - 1].id : 0
    const nuevoConcierto = {
        id: ultimoId + 1,
        titulo: req.body.titulo,
        artista: req.body.artista,
        fecha: req.body.fecha,
        sala: req.body.sala,
        precio: req.body.precio,
        cancelado: false,
        entradasVendidas: 0
    }

    conciertos.push(nuevoConcierto)

    fs.writeFileSync('./BBDD/conciertos.json', JSON.stringify(conciertos, null, 2))

    res.status(201).json(nuevoConcierto)
})

app.put('/api/conciertos/:id', (req, res) => {
    const id = Number(req.params.id)
    const index = conciertos.findIndex(c => c.id === id)

    if (index === -1) {
        return res.status(404).json({ error: 'Concierto no encontrado' })
    }

    conciertos[index] = {
        id: conciertos[index].id,
        titulo: req.body.titulo || conciertos[index].titulo,
        artista: req.body.artista || conciertos[index].artista,
        fecha: req.body.fecha || conciertos[index].fecha,
        sala: req.body.sala || conciertos[index].sala,
        precio: req.body.precio || conciertos[index].precio,
        cancelado: conciertos[index].cancelado,
        entradasVendidas: conciertos[index].entradasVendidas
    }

    fs.writeFileSync('./BBDD/conciertos.json', JSON.stringify(conciertos, null, 2))

    res.json(conciertos[index])
})

app.delete('/api/conciertos/:id', (req, res) => {
    const id = Number(req.params.id)
    const index = conciertos.findIndex(c => c.id === id)
    
    if (index === -1) {
        return res.status(404).json({ error: 'Concierto no encontrado' })
    }

    if (reservas.some(r => r.conciertoId === id && r.estado === 'Activa')) {
        return res.status(409).json({ error: 'Concierto con almenos una reserva en estado activa' })
    }

    conciertos.splice(index, 1)

    fs.writeFileSync('./BBDD/conciertos.json', JSON.stringify(conciertos, null, 2))

    res.json({ mensaje: 'Concierto eliminado correctamente' })
})

app.delete('/api/conciertos/titulo/:titulo', (req, res) => {
    const titulo = req.params.titulo
    const index = conciertos.findIndex(c => c.titulo === titulo)
    
    if (index === -1) {
        return res.status(404).json({ error: 'Concierto no encontrado' })
    }

    if (reservas.some(r => r.conciertoId === conciertos[index].titulo && r.estado === 'Activa')) {
        return res.status(409).json({ error: 'Concierto con almenos una reserva en estado activa' })
    }

    conciertos.splice(index, 1)

    fs.writeFileSync('./BBDD/conciertos.json', JSON.stringify(conciertos, null, 2))

    res.json({ mensaje: 'Concierto eliminado correctamente' })
})

app.get('/api/reservas', (req, res) => {
    res.json(reservas)
})

app.get('/api/reservas/:titulo', (req, res) => {
    const titulo = req.params.titulo
    const concierto = conciertos.find(c => c.titulo === titulo)

    if (!concierto) {
        return res.status(404).json({ error: 'Concierto no encontrado'})
    }

    const reservasConcierto = reservas.filter(r => r.conciertoId === concierto.id)
    
    res.json(reservasConcierto)
})

app.post('/api/reservas', (req, res) => {
    if (!conciertos.find(c => c.id === req.body.conciertoId)) {
        return res.status(404).json({ error: 'Concierto no encontrado'})
    }

    if (conciertos.find(c => c.id === req.body.conciertoId && c.cancelado === true)) {
        return res.status(409).json({ error: 'Concierto está cancelado'})
    }

    if (reservas.find(r => r.espectador === req.body.espectador && r.estado === "Activa" && r.conciertoId === req.body.conciertoId)) {
        return res.status(409).json({ error: 'Ya tiene una reserva activa para ese concierto'})
    }

    const nuevaReserva = {
        "codigo": 'R' + String(reservas.length + 1).padStart(3, '0'),
        "conciertoId": req.body.conciertoId,
        "espectador": req.body.espectador,
        "fecha": req.body.fecha,
        "estado": "Activa"
    }

    reservas.push(nuevaReserva)

    const indexConcierto = conciertos.findIndex(c => c.id === req.body.conciertoId)

    conciertos[indexConcierto].entradasVendidas = conciertos[indexConcierto].entradasVendidas + 1

    fs.writeFileSync('./BBDD/reservas.json', JSON.stringify(reservas, null, 2))
    fs.writeFileSync('./BBDD/conciertos.json', JSON.stringify(conciertos, null, 2))

    res.status(201).json(nuevaReserva)
})

app.put('/api/reservas/:codigo/cancelar', (req, res) => {
    const codigo = req.params.codigo
    const index = reservas.findIndex(r => r.codigo === req.params.codigo)
    
    if (index === -1) {
        return res.status(404).json({ error: 'Reserva no encontrada' })
    }

    if (reservas[index].estado === 'Cancelada') {
        return res.status(409).json({ error: 'La reserva ya está cancelada' })
    }

    reservas[index].estado = 'Cancelada'

    const indexConcierto = conciertos.findIndex(c => c.id === reservas[index].conciertoId)

    conciertos[indexConcierto].entradasVendidas = conciertos[indexConcierto].entradasVendidas - 1

    fs.writeFileSync('./BBDD/reservas.json', JSON.stringify(reservas, null, 2))
    fs.writeFileSync('./BBDD/conciertos.json', JSON.stringify(conciertos, null, 2))

    res.json(reservas[index])
})

app.use((req, res) => {
    res.status(404).send(`
        <h1>Error 404</h1>
        <h2>Page Not Found</h2>
        `)
})

app.listen(port, () => {
    console.log(pc.yellow(`Servidor escuchando en http://localhost:${port}`))
})