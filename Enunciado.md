# Examen de recuperación: API REST de conciertos y reservas

## Objetivo

Desarrollar una API REST con Express para gestionar dos recursos relacionados: **conciertos** y **reservas de entradas**. Los datos se guardarán en dos ficheros JSON independientes.

## Instrucciones generales

* El fichero principal se llamará `api.js`.
* Los ficheros de datos estarán en la carpeta `BBDD/`.
* El servidor escuchará en el puerto **4567**.
* Usa `express.json()` para procesar los cuerpos JSON.
* No uses bases de datos.
* Implementa un middleware global con `picocolors` que muestre método, URL y código HTTP final. Los estados 2xx/3xx deben aparecer en verde y los 4xx/5xx en rojo.

## Datos iniciales

Crea `BBDD/conciertos.json`:

```json
[
  {
    "id": 1,
    "titulo": "Noche de Jazz",
    "artista": "Cuarteto Azul",
    "fecha": "2026-12-10T20:00:00",
    "sala": "Sala A",
    "precio": 18.5,
    "cancelado": false,
    "entradasVendidas": 1
  },
  {
    "id": 2,
    "titulo": "Electrónica Norte",
    "artista": "DJ Iker",
    "fecha": "2026-12-18T22:00:00",
    "sala": "Sala B",
    "precio": 22,
    "cancelado": false,
    "entradasVendidas": 1
  },
  {
    "id": 3,
    "titulo": "Festival Suspendido",
    "artista": "Varios artistas",
    "fecha": "2026-12-20T18:00:00",
    "sala": "Recinto Norte",
    "precio": 35,
    "cancelado": true,
    "entradasVendidas": 0
  }
]
```

Crea `BBDD/reservas.json`:

```json
[
  {
    "codigo": "R001",
    "conciertoId": 2,
    "espectador": "Gorka Oñederra",
    "fecha": "2026-11-30T00:00:00",
    "estado": "Activa"
  }
]
```

## Endpoints para conciertos

* `GET /api/conciertos`: devuelve todos los conciertos con `200 OK`.
* `GET /api/conciertos/:id`: devuelve el concierto por ID; devuelve `404` si no existe.
* `POST /api/conciertos`: crea un concierto y responde `201 Created`.
* `PUT /api/conciertos/:id`: actualiza los campos editables; devuelve `404` si no existe.
* `DELETE /api/conciertos/:id`: elimina por ID; devuelve `404` si no existe y `409 Conflict` si tiene reservas en estado `Activa`.
* `DELETE /api/conciertos/titulo/:titulo`: elimina por título exacto; aplica las mismas respuestas `404` y `409`.

### Reglas del POST de conciertos

El cliente envía `titulo`, `artista`, `fecha`, `sala` y `precio`. El servidor asigna:

* `id`: el siguiente número disponible.
* `cancelado`: `false`.
* `entradasVendidas`: `0`.

El `PUT` solo puede modificar `titulo`, `artista`, `fecha`, `sala` y `precio`; no debe modificar `cancelado` ni `entradasVendidas`.

## Endpoints para reservas

* `GET /api/reservas`: devuelve todas las reservas con `200 OK`.
* `GET /api/reservas/:titulo`: devuelve un **array** con las reservas del concierto cuyo título coincide exactamente. Devuelve `404` si no existe un concierto con ese título. Si existe pero no tiene reservas, devuelve `200` y `[]`.
* `POST /api/reservas`: crea una reserva, siguiendo las reglas siguientes.
* `PUT /api/reservas/:codigo/cancelar`: cancela una reserva.

### Reglas del POST de reservas

El cliente envía `conciertoId`, `espectador` y `fecha`. Antes de crear la reserva, el servidor debe comprobar:

* Si el concierto no existe, responder `404` con un error JSON.
* Si el concierto está cancelado (`cancelado: true`), responder `409 Conflict`.
* Si el mismo espectador ya tiene una reserva `Activa` para ese concierto, responder `409 Conflict`.

Si la petición es válida, el servidor asigna:

* `codigo`: la letra `R` seguida de un número de tres cifras. Con los datos iniciales, la primera reserva nueva será `R002`.
* `estado`: siempre `"Activa"`.
* `entradasVendidas` del concierto asociado aumenta en 1.

Se deben guardar `reservas.json` y `conciertos.json`. Guarda la fecha tal como llega; no la conviertas con `new Date()`.

### Reglas del PUT de cancelación

Para `PUT /api/reservas/:codigo/cancelar`:

* Devuelve `404` si la reserva no existe.
* Devuelve `409 Conflict` si ya está `Cancelada`.
* Si existe y está activa, cambia su estado a `"Cancelada"`, resta 1 a `entradasVendidas` del concierto asociado, guarda ambos ficheros y responde `200 OK` con la reserva actualizada.
* No hace falta enviar cuerpo en la petición.

## Persistencia y alcance

* Cada alta, modificación o baja debe persistirse en el fichero JSON correspondiente.
* El POST de reservas y su cancelación afectan a ambos recursos y deben guardar ambos ficheros.
* No hace falta validar formatos, precios, campos obligatorios, autenticación ni paginación.

## Pruebas mínimas

Ejecuta las peticiones del fichero `pruebas.http`. El orden importa porque algunas pruebas dependen de reservas y conciertos creados anteriormente.

1. Listar conciertos: `200` y 3 resultados.
2. Consultar el ID 99: `404`.
3. Crear un concierto: `201`, ID 4, `cancelado: false`, `entradasVendidas: 0`.
4. Reservar el concierto cancelado con ID 3: `409`.
5. Reservar el concierto inexistente con ID 99: `404`.
6. Reservar el concierto 1 para Ane Etxeberria: `201`, código `R002`, contador del concierto 1 igual a 2.
7. Repetir la reserva de Ane para el concierto 1: `409`.
8. Consultar reservas por el título `Noche de Jazz`: `200` y array con `R002`.
9. Consultar reservas por título inexistente: `404`.
10. Cancelar `R001`: `200`, estado `Cancelada`, contador del concierto 2 igual a 0.
11. Cancelar `R001` por segunda vez: `409`.
12. Borrar por ID el concierto 1, que tiene una reserva activa: `409`.
13. Borrar por ID el concierto 4, que no tiene reservas activas: `200`.
14. Borrar por título `Festival Suspendido`: `200`.

## Entrega

Entrega `api.js`, la carpeta `BBDD/` con los datos iniciales y el fichero de pruebas utilizado.
