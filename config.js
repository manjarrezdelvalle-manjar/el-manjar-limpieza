// =====================================================================
//  Configuración del proyecto «El Manjar Limpieza».
//  IMPORTANTE: estos datos deben ser del proyecto de LIMPIEZA,
//  nunca del proyecto del punto de venta.
//  (Estos valores no son secretos: la seguridad está en las reglas.)
// =====================================================================


export const firebaseConfig = {
  apiKey: "AIzaSyBCCYzUqHjvMm3qxnxcAtgglX5-hkBRbk4",
  authDomain: "el-manjar-limpieza.firebaseapp.com",
  projectId: "el-manjar-limpieza",
  storageBucket: "el-manjar-limpieza.firebasestorage.app",
  messagingSenderId: "747362853527",
  appId: "1:747362853527:web:47ee08013d17f1bf7f7fd2"
};


// App Check (se configura en una etapa posterior; vacío = desactivado).
// proveedor: "enterprise" o "v3"
export const appCheck = { proveedor: "", clave: "" };

// Empleados iniciales de la sucursal San Mateo.
// El panel del supervisor los carga una sola vez si la lista está vacía.
export const EMPLEADOS_INICIALES = [
  { id: "marlen", nombre: "Marlen", tarea: "Anaquel de semillas", orden: 1 },
  { id: "fanny",  nombre: "Fanny",  tarea: "Demostradores por dentro y por fuera", orden: 2 },
  { id: "pedro",  nombre: "Pedro",  tarea: "Botes de basura y cestas", orden: 3 },
  { id: "said",   nombre: "Said",   tarea: "Tres refrigeradores", orden: 4 },
  { id: "alexia", nombre: "Alexia", tarea: "Anaqueles de abarrotes", orden: 5 },
  { id: "ana",    nombre: "Ana",    tarea: "Desechables y organizar bodega", orden: 6 }
];
