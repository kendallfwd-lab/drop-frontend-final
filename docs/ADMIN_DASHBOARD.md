# Drop Zone Admin — integración del panel FWD

Este módulo se prepara para el repositorio `kendallfwd-lab/Drop_Zone`. El logo de la tienda abre `/admin/login`; el dashboard `/admin` usa API Express y MySQL. El ZIP incluye los componentes pertinentes al panel y documentos de referencia; no es el proyecto completo de la tienda ni su anteproyecto académico.

## Qué incluye

- Login administrativo, sesión protegida con cookie HttpOnly/JWT, bcrypt, expiración y autorización por rol en servidor.
- Resumen conectado a pedidos, catálogo, existencias, clientes, comprobantes internos, promociones, reportes, equipo, bitácora y solicitudes de privacidad.
- Ocho agentes Gemini con permisos por rol para tareas asistidas (requieren `GEMINI_API_KEY`) y chat IA directo a MySQL/documentos, sin depender de Gemini para recuperar cifras o políticas.
- Tipo de cambio USD/CRC consultado en servidor, con caché y atribución visible.
- Cuatro workflows n8n exportados: alerta de stock, resumen diario, confirmación de pedido y notificación de solicitudes de datos.
- API pública de pedido con validación, idempotencia y consentimiento. El checkout del sitio debe llamar al helper incluido.
- Páginas iniciales de privacidad, términos y solicitud de derechos; textos en estado borrador hasta completar y revisar.
- Esquema SQL, ERD, diccionario de datos, matriz FWD, instrucciones de despliegue y pruebas unitarias nativas.

La matriz de requisitos y el alcance se encuentran en `docs/REQUISITOS_Y_ALCANCE.md`.

## Integrar al repositorio

En Windows, si querés aplicar los archivos de una vez con copia de seguridad de los archivos reemplazados, ejecutá desde PowerShell:

```powershell
.\Drop_Zone_Admin_Dashboard\install-admin.ps1 -RepoPath 'C:\ruta\a\Drop_Zone'
```

También podés hacerlo manualmente:

1. Copiá `src/features/admin/` a `src/features/admin/` del repositorio.
2. Usá `integration/App.jsx`, `integration/AppRoutes.jsx` e `integration/Header.jsx` en sus rutas equivalentes `src/app/App.jsx`, `src/routes/AppRoutes.jsx` y `src/components/layout/Header.jsx`.
3. Usá `integration/vite.config.js` como guía para agregar proxies de API. Conserva toda configuración local que ya exista; deben mantenerse los proxies `/api/auth`, `/api/admin`, `/api/privacy` y `/api/store` hacia Express `4000`, y el proxy público `/api` hacia JSON Server `3001`.
4. Copiá `backend/` a la raíz. Agregá `integration/gitignore.append` al `.gitignore` existente; no reemplaces el archivo.
5. Copiá `run-admin-local.bat` a la raíz si trabajás en Windows.
6. El helper `integration/storefrontOrderClient.js` se copia a `src/features/admin/integrations/storefrontOrderClient.js`. Para registrar compras desde el checkout público, importá `createDropZoneOrder` desde esa ruta y llamalo tras aceptar los términos y la privacidad. Pasa los `productId` y cantidades del carrito. Sin ese enlace, las ventas por WhatsApp u otros canales no aparecen automáticamente en el dashboard.

El frontend usa React Router y `lucide-react` que el repositorio ya instala. Node 20+ y MySQL 8 se requieren para el backend.

## Configurar base y administrador

```bash
cd backend
copy .env.example .env
```

Editá `backend/.env` con tu MySQL, `JWT_SECRET` de 32 o más caracteres y una contraseña privada de 12 o más caracteres. No subas `.env` a GitHub ni pongas claves en `VITE_*`.

Desde la raíz del proyecto:

```bash
npm --prefix backend install
npm --prefix backend run schema
npm --prefix backend run seed:catalog
npm --prefix backend run create-admin
```

Esto crea tablas, importa el catálogo desde `db.json` y crea/actualiza el admin inicial con bcrypt. El inventario importado inicia sin conteo; ingresá las existencias físicas antes de depender de alertas o recomendaciones.

Para reproducir los números de la imagen, solo en una base local vacía:

```bash
npm --prefix backend run seed:demo
```

La demo muestra ₡284.500, 18 pedidos, ₡15.806 de ticket promedio, 5 productos bajos y ₡1.842.300 semanales con etiqueta **MODO DEMO · DATOS DE EJEMPLO**. No mezcles esas filas con ventas reales.

## Ejecutar en local

En tres terminales, desde la raíz:

```bash
npm run api
npm --prefix backend run dev
npm run dev
```

Abrí la URL de Vite. El logo te lleva al login. La contraseña del administrador se define únicamente en `backend/.env` antes de ejecutar `create-admin`.

## Workflows de n8n

Importá los JSON de `n8n/workflows`. En n8n creá variables `DROPZONE_API_URL`, `DROPZONE_N8N_KEY`, `DROPZONE_OPS_EMAIL`, `DROPZONE_FROM_EMAIL`, `DROPZONE_ORDER_HOOK_SECRET` y `DROPZONE_DATA_RIGHTS_SECRET`; las claves deben coincidir con las variables privadas `N8N_API_KEY`, `N8N_ORDER_WEBHOOK_SECRET` y `N8N_DATA_RIGHTS_WEBHOOK_SECRET` del backend. Asigná una credencial SMTP en los nodos de correo, probá y activá los workflows. Configurá `N8N_ORDER_WEBHOOK_URL` y `N8N_DATA_RIGHTS_WEBHOOK_URL` con sus Production URLs.

## Agentes e integraciones

La lista de agentes, finalidades, entradas y roles está en `docs/AGENTES_IA.md`. Gemini procesa la consulta y el contexto mínimo del módulo. El tipo de cambio usa el endpoint abierto de ExchangeRate-API (actualización diaria, caché y enlace de atribución en UI). El BCCR no se usa en este paquete porque su aviso comunica una transición de disponibilidad de API en diciembre de 2026.

## Seguridad, datos y límites

- Roles: `admin` administra todo; `colaborador` opera catálogo, pedidos e inventario; `auditor` consulta módulos de lectura y solicitudes de datos.
- Al aprobar una solicitud de eliminación, el admin debe verificar identidad; el sistema anonimiza el registro de cliente, pedidos y comprobantes asociados, dejando montos y detalles operativos. Definí retenciones con asesoría competente antes de usarlo en producción.
- Las páginas de privacidad y términos están marcadas como borrador. Deben describir los datos, finalidades, terceros, conservación y canal de contacto reales de Drop Zone antes de publicarse.
- La facturación crea un comprobante interno e imprime/guarda PDF; no es factura electrónica oficial ni está conectada con Hacienda.
- Ocho agentes funcionales requieren clave Gemini y pueden generar costos/límites del proveedor. El agente lector procesa texto pegado; no lee adjuntos ni correos.
- El tipo de cambio es una referencia externa, no una tasa de liquidación de pagos.

## Pruebas

```bash
npm --prefix backend test
```

Son pruebas unitarias de validaciones y autorización. No reemplazan una prueba integral contra MySQL, n8n, Gemini, el dominio HTTPS y el checkout real.

## Despliegue

Seguí `docs/PRODUCCION.md`. Configurá `NODE_ENV=production`, `COOKIE_SECURE=true`, `FRONTEND_ORIGIN` exacto, `JWT_SECRET`, `DB_*`, `GEMINI_API_KEY`, `N8N_API_KEY` y `N8N_ORDER_WEBHOOK_URL` desde el proveedor. Define `VITE_ADMIN_API_URL` al compilar el frontend y vuelve a desplegarlo. No ejecutes `seed:demo` en producción. URLs, costos, respaldos, capturas de pruebas y credenciales de evaluación deben completarse tras usar las cuentas reales.

## Referencias para replicar el diseño en Codex

El paquete incluye cuatro mockups en `docs/mockups/`, una guía de fidelidad y un prompt listo para pegar en Codex: `PROMPT_CODEX_VISUAL.md`. La interfaz React está implementada en `src/features/admin/` y utiliza `admin-visual.css` para acercar el panel a esas referencias. Las imágenes muestran una propuesta visual; los datos y productos ilustrados no deben copiarse como si fueran ventas reales.


## Chat IA con consultas directas

El apartado **IA** abre una conversación persistente en el navegador para el usuario autenticado, con historial, búsqueda, nueva conversación, eliminación, copiar respuesta, accesos rápidos y la mascota animada Rayo. Las consultas de ventas, pedidos, productos, precios, promociones, facturación interna y existencias se resuelven directamente con consultas de MySQL; el chat no requiere `GEMINI_API_KEY`. Las respuestas indican sus fuentes y si los datos provienen del seed de demostración.

El backend lee políticas aprobadas desde `backend/knowledge/` en archivos `.md`, `.txt`, `.json` o `.csv`. Se indexan al consultar, sin reiniciar la API. Convierte PDF/DOCX a texto o Markdown antes de agregarlos. El ZIP trae una guía de referencia y un archivo inicial que aclara que las políticas legales y comerciales oficiales deben cargarse aprobadas; el asistente no inventa garantías, devoluciones o envíos. Protegé esa carpeta: no guardes claves, tarjetas ni datos personales innecesarios.
