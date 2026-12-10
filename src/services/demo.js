// Modo demo: mientras no hay back, el catálogo (home, listado y ficha) sale de estos autos de ejemplo.
// Todo lo demás (login, mensajes, favoritos, admin) sigue yendo al back. Para apagarlo: VITE_DEMO=false.
// Las fotos son de Wikimedia Commons; sus créditos están en data/creditosFotos.js.

const auto = (id, foto, datos) => ({
  id,
  moneda: 'USD',
  estado: 'DISPONIBLE',
  destacado: true,
  oferta: false,
  precioAnterior: null,
  combustible: 'NAFTA',
  condicion: 'MUY_BUENO',
  agenciaId: 1,
  agenciaNombre: 'Dante Automotores',
  agenciaZona: 'CABA',
  fotoPortada: `/images/demo/${foto}.jpg`,
  fotos: [{ id, url: `/images/demo/${foto}.jpg` }],
  descripcion: 'Auto de ejemplo para mostrar cómo se ve una publicación.',
  ...datos,
})

export const AUTOS_DEMO = [
  auto(1, 'corolla-1', { marca: 'Toyota', modelo: 'Corolla', anio: 2021, kilometraje: 38000, precio: 22500, transmision: 'AUTOMATICA', tipoCarroceria: 'SEDAN', color: 'Blanco' }),
  auto(2, 'compass-1', { marca: 'Jeep', modelo: 'Compass', anio: 2022, kilometraje: 27000, precio: 29900, transmision: 'AUTOMATICA', tipoCarroceria: 'SUV', color: 'Gris' }),
  auto(3, 'golf-1', { marca: 'Volkswagen', modelo: 'Golf GTI', anio: 2021, kilometraje: 31000, precio: 34000, transmision: 'AUTOMATICA', tipoCarroceria: 'HATCHBACK', color: 'Gris' }),
  auto(4, 'territory-1', { marca: 'Ford', modelo: 'Territory', anio: 2023, kilometraje: 15000, precio: 27500, transmision: 'AUTOMATICA', tipoCarroceria: 'SUV', color: 'Azul' }),
  auto(5, 'bmw320-1', { marca: 'BMW', modelo: '320i', anio: 2020, kilometraje: 45000, precio: 36500, transmision: 'AUTOMATICA', tipoCarroceria: 'SEDAN', color: 'Negro' }),
  auto(6, 'onix-1', { marca: 'Chevrolet', modelo: 'Onix', anio: 2022, kilometraje: 22000, precio: 15800, transmision: 'MANUAL', tipoCarroceria: 'SEDAN', color: 'Blanco' }),
]

const contar = (autos, clave) =>
  [...new Set(autos.map((a) => a[clave]))].map((valor) => ({ valor, cantidad: autos.filter((a) => a[clave] === valor).length }))

const rango = (autos, clave) => ({ min: Math.min(...autos.map((a) => a[clave])), max: Math.max(...autos.map((a) => a[clave])) })

function facetas() {
  return {
    marcas: contar(AUTOS_DEMO, 'marca'),
    modelos: AUTOS_DEMO.map((a) => ({ marca: a.marca, valor: a.modelo, cantidad: 1 })),
    tipos: contar(AUTOS_DEMO, 'tipoCarroceria'),
    zonas: contar(AUTOS_DEMO, 'agenciaZona'),
    colores: contar(AUTOS_DEMO, 'color'),
    transmisiones: contar(AUTOS_DEMO, 'transmision'),
    estados: contar(AUTOS_DEMO, 'estado'),
    anio: rango(AUTOS_DEMO, 'anio'),
    kilometraje: rango(AUTOS_DEMO, 'kilometraje'),
    precio: { ...rango(AUTOS_DEMO, 'precio'), histograma: [] },
  }
}

const ORDEN = {
  precio_asc: (a, b) => a.precio - b.precio,
  precio_desc: (a, b) => b.precio - a.precio,
  anio_desc: (a, b) => b.anio - a.anio,
  km_asc: (a, b) => a.kilometraje - b.kilometraje,
}

// Parámetro de la URL -> campo del auto, para los filtros que admiten varios valores.
const LISTAS = { marca: 'marca', modelo: 'modelo', color: 'color', transmision: 'transmision', tipo: 'tipoCarroceria', zona: 'agenciaZona', estado: 'estado' }

function listado(params) {
  const q = new URLSearchParams(params)
  const numero = (clave, porDefecto) => (q.get(clave) ? Number(q.get(clave)) : porDefecto)
  const texto = (q.get('busqueda') ?? '').toLowerCase()

  const contenido = AUTOS_DEMO.filter(
    (a) =>
      Object.entries(LISTAS).every(([clave, campo]) => {
        const pedidos = q.getAll(clave).map((v) => v.toLowerCase())
        return pedidos.length === 0 || pedidos.includes(a[campo].toLowerCase())
      }) &&
      `${a.marca} ${a.modelo}`.toLowerCase().includes(texto) &&
      a.precio >= numero('precioMin', 0) &&
      a.precio <= numero('precioMax', Infinity) &&
      a.anio >= numero('anioMin', 0) &&
      a.anio <= numero('anioMax', Infinity) &&
      a.kilometraje <= numero('kmMax', Infinity) &&
      (q.get('ofertas') !== 'true' || a.oferta),
  )
  if (ORDEN[q.get('orden')]) contenido.sort(ORDEN[q.get('orden')])

  return { contenido, pagina: 1, tamanio: contenido.length, totalElementos: contenido.length, totalPaginas: contenido.length ? 1 : 0 }
}

// Devuelve los datos de ejemplo para un GET del catálogo, o undefined si ese pedido tiene que ir al back.
export function respuestaDemo(url, params) {
  if (url === '/publicaciones') return listado(params)
  if (url === '/publicaciones/facetas') return facetas()
  if (url === '/publicaciones/destacados') return AUTOS_DEMO
  const ficha = url.match(/^\/publicaciones\/(\d+)$/)
  return ficha ? AUTOS_DEMO.find((a) => a.id === Number(ficha[1])) : undefined
}
