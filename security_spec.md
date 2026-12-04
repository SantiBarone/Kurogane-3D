# Security Specification — Kurogane 3D

## Acceso y sesiones

- El dashboard y sus acciones requieren una sesión Django autenticada con el
  indicador `is_staff`.
- El segmento del dashboard se configura mediante `DASHBOARD_PATH` y no se
  publica en el navbar. La ruta no sustituye la autenticación.
- El registro de clientes es público, valida contraseñas y crea usuarios
  estándar de Django. Sólo `is_staff` puede acceder al dashboard.
- Los pedidos y su historial se consultan filtrados por el usuario autenticado.
- Los formularios POST, incluidos cambios y eliminaciones, usan protección
  CSRF. Los endpoints de webhooks están exentos únicamente porque validan la
  firma criptográfica del proveedor.

## Datos y secretos

- La configuración de Supabase PostgreSQL se recibe únicamente en el servidor
  mediante `SUPABASE_DB_URL`; no se exponen claves ni URL de conexión al cliente.
- La aplicación puede usar SQLite en desarrollo cuando no se define una base
  externa. Las migraciones Django son la fuente del esquema.
- No se activa RLS de Supabase en esta configuración: Django conecta al servidor
  con credenciales de base de datos. No publiques esas credenciales ni uses la
  clave `service_role` en el navegador.
- En despliegues, configura `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=false`,
  `DJANGO_ALLOWED_HOSTS` y HTTPS antes de almacenar información real.

## Validaciones

- Los formularios Django validan categorías, cantidades, fechas y montos antes
  de escribir en la base.
- Los precios del carrito y los totales de pedidos se calculan en el servidor a
  partir del catálogo; el navegador no puede fijar el precio.
- Volver desde el checkout no marca un pedido como pagado. Stripe y Mercado Pago
  deben enviar notificaciones firmadas; se valida proveedor, referencia, monto
  y moneda antes de actualizar el pedido. Los eventos se deduplican por
  proveedor e identificador.
- No se almacenan números de tarjeta ni credenciales de los proveedores.
- La conversión de un pedido a venta se realiza una sola vez y requiere personal
  autenticado.

## Consideraciones pendientes

- La URL de Firebase/Firestore anterior no se importa automáticamente. La
  migración de sus datos necesita credenciales y una tarea explícita de
  exportación/importación.
- Para un despliegue público, configura cookies seguras y encabezados HTTPS en
  la plataforma de hosting y limita el acceso a la instancia de PostgreSQL.
- Configura `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`,
  `MERCADOPAGO_ACCESS_TOKEN` y `MERCADOPAGO_WEBHOOK_SECRET` sólo como secretos
  del servidor. Los endpoints de webhook requieren HTTPS público en producción.
