import axios from 'axios'
import { respuestaDemo } from './demo.js'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080/api',
})

// Modo demo (sin back): los GET del catálogo se responden con autos de ejemplo; el resto sigue igual.
if (import.meta.env.VITE_DEMO !== 'false') {
  const adaptadorReal = axios.getAdapter(api.defaults.adapter)
  api.defaults.adapter = (config) => {
    const data = config.method === 'get' ? respuestaDemo(config.url, config.params) : undefined
    return data === undefined
      ? adaptadorReal(config)
      : Promise.resolve({ data, status: 200, statusText: 'OK', headers: {}, config })
  }
}

// Lo registra AuthProvider: limpia la sesión y lleva a /login cuando el token venció.
let manejadorSesionVencida = null

export const registrarManejadorSesionVencida = (fn) => {
  manejadorSesionVencida = fn
}

// Lo registra AuthProvider: refresca la cuenta y lleva a /completar-datos cuando el back
// rechaza una acción con 403 CUENTA_NO_VERIFICADA (el servidor es la autoridad aunque el front crea que la cuenta está completa).
let manejadorCuentaNoVerificada = null

export const registrarManejadorCuentaNoVerificada = (fn) => {
  manejadorCuentaNoVerificada = fn
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  // Un Bearer viejo no debe viajar al login ni al registro: ahí no hace falta y puede romperlos.
  if (token && !config.url?.startsWith('/auth/')) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (res) => res,
  (error) => {
    // Un 401 de /auth/* es "credenciales incorrectas", no una sesión vencida.
    // El chequeo del token evita que varios 401 simultáneos disparen más de una redirección:
    // logout() borra el token de forma síncrona, así que solo el primero encuentra token.
    if (
      error.response?.status === 401 &&
      !error.config?.url?.startsWith('/auth/') &&
      localStorage.getItem('token')
    ) {
      manejadorSesionVencida?.()
    }
    if (error.response?.status === 403 && error.response?.data?.codigo === 'CUENTA_NO_VERIFICADA') {
      manejadorCuentaNoVerificada?.()
    }
    return Promise.reject(error)
  },
)

export default api
