# Especificación de requisitos de software (SRS)

**Sistema:** Kurogane 3D  
**Versión:** 1.0  
**Estado:** Especificación del alcance implementado en la aplicación Django  
**Idioma de interfaz:** Español (Argentina)

## 1. Propósito

Este documento describe los requisitos funcionales, reglas de negocio y
requisitos de calidad del sitio de Kurogane 3D. Está dirigido al responsable
del taller, a quienes mantienen el software y a quienes preparan el despliegue.

## 2. Alcance del producto

El sistema reúne:

- Un sitio público con landing y catálogo de productos impresos en 3D.
- Cuentas de clientes para iniciar compras y consultar pedidos propios.
- Un proceso de compra en línea que crea sesiones alojadas por Stripe o Mercado
  Pago.
- Una interfaz interna, restringida a personal, para productos, cotizaciones,
  ventas, costos y analítica.

El sistema no almacena datos de tarjetas. La importación de clientes o ventas
desde el sistema Firestore anterior no forma parte del alcance actual.

## 3. Términos y actores

| Actor/término | Descripción |
| --- | --- |
| Visitante | Persona sin sesión; puede consultar el sitio y el catálogo. |
| Cliente | Usuario estándar de Django con cuenta; compra y consulta sólo sus pedidos. |
| Personal | Usuario Django con `is_staff`; usa el panel de gestión. |
| Proveedor de pago | Stripe o Mercado Pago; aloja el checkout y notifica el resultado. |
| Webhook | Notificación servidor-a-servidor cuya firma se valida antes de cambiar el estado del pago. |
| Pedido | Registro de compra con cliente, artículos, total y estado. |

## 4. Diagrama general de casos de uso

```mermaid
flowchart LR
  visitor([Visitante])
  customer([Cliente])
  staff([Personal<br/>is_staff])
  stripe{{Stripe}}
  mp{{Mercado Pago}}

  subgraph system["Sistema Kurogane 3D"]
    browse((Ver landing y catálogo))
    register((Registrarse / iniciar sesión))
    cart((Administrar carrito))
    buy((Crear pedido y pagar))
    history((Consultar pedidos propios))
    panel((Acceder al panel))
    products((Gestionar productos y pedidos))
    quote((Cotizar impresiones))
    books((Registrar ventas y costos))
    stats((Consultar analítica))
    notify((Procesar notificación de pago))
  end

  visitor --> browse
  visitor --> register
  customer --> browse
  customer --> cart
  customer --> buy
  customer --> history
  buy -. requiere cuenta .-> register
  staff --> panel
  panel --> products
  panel --> quote
  panel --> books
  panel --> stats
  buy --> stripe
  buy --> mp
  stripe --> notify
  mp --> notify
```

## 5. Requisitos funcionales

### RF-01 — Landing pública

El sistema debe mostrar el slogan, botones de navegación, hasta tres productos
destacados en un carrusel y el crédito “Desarrollado por BaronDev”. La landing
no debe presentar precios.

### RF-02 — Catálogo

El sistema debe mostrar productos publicados y permitir búsqueda, filtro por
categoría/material y ordenamiento. Un producto no publicado no debe aparecer en
el catálogo ni poder agregarse al carrito.

### RF-03 — Registro e inicio de sesión

El sistema debe permitir que un cliente cree una cuenta con email, nombre,
apellido, teléfono y contraseña. Debe validar la contraseña y su confirmación.
El cliente debe poder iniciar y cerrar sesión usando su email.

### RF-04 — Carrito y autenticación de compra

El visitante puede mantener un carrito, pero el sistema debe exigir una sesión
de cliente antes de crear un pedido o iniciar un pago. Si no tiene sesión, debe
dirigirlo al login sin eliminar su carrito.

### RF-05 — Precio y creación de pedido

El sistema debe calcular cantidades, precios y total en el servidor a partir
del catálogo. Debe guardar una instantánea del nombre, material, color, cantidad
y precio unitario para mantener el detalle del pedido aunque cambie el
producto. No debe confiar en totales enviados desde el navegador.

### RF-06 — Inicio del pago

El sistema debe poder crear un checkout alojado por Stripe o una preferencia de
Checkout Pro de Mercado Pago. El monto y la moneda enviados al proveedor deben
corresponder al pedido guardado. El sistema debe usar una referencia idempotente
para reducir la creación duplicada de sesiones.

### RF-07 — Confirmación de pago

El pedido debe permanecer pendiente hasta procesar una notificación válida del
proveedor. El sistema debe:

1. Verificar la firma del webhook con el secreto del servidor.
2. Asociar la notificación a un intento de pago existente.
3. Comprobar referencia, importe y moneda.
4. Registrar el identificador de evento para evitar procesarlo más de una vez.
5. Actualizar el pago/pedido sólo después de las validaciones anteriores.

La URL de retorno del navegador no debe marcar el pedido como pagado.

### RF-08 — Historial del cliente

El cliente debe poder consultar sus pedidos, sus artículos y los estados de
pago. No debe poder consultar pedidos que pertenecen a otra cuenta.

### RF-09 — Panel privado

El panel debe usar un segmento de ruta configurable y exigir una cuenta con
`is_staff`. Conocer la URL no debe otorgar acceso. El panel no debe aparecer en
la navegación pública.

### RF-10 — Productos y pedidos

El personal debe poder administrar publicaciones y revisar pedidos recibidos.
Un pedido pagado puede registrarse como venta una sola vez. Un pedido pendiente,
rechazado o cancelado no debe registrarse como ingreso de venta.

### RF-11 — Cotizador

El panel debe permitir estimar costos y precio sugerido según material, peso,
tiempo de impresión, desperdicio, riesgo, margen, IVA, comisión y cantidad.

### RF-12 — Cuentas y analítica

El personal debe poder registrar ventas y costos y consultar indicadores
financieros. La analítica debe distinguir las ventas registradas de los pedidos
pagados y pendientes, y mostrar el conteo de clientes.

## 6. Reglas de negocio y estados

- Sólo usuarios autenticados pueden confirmar compras; el historial se filtra
  por el usuario de la sesión.
- Los importes se calculan y se almacenan en el servidor con campos decimales.
- El pago pasa a “pagado” sólo tras validación del proveedor. Los estados de
  checkout incluyen pendiente, pagado, rechazado y cancelado.
- Eventos webhook duplicados deben ser idempotentes.
- Una notificación de fallo tardía no debe hacer que un pedido ya pagado vuelva
  a pendiente o rechazado.
- Las credenciales de proveedores y base de datos son secretos de servidor.

```mermaid
stateDiagram-v2
  [*] --> Pendiente: Se crea pedido y checkout
  Pendiente --> Pagado: Webhook válido aprobado
  Pendiente --> Rechazado: Webhook válido rechazado
  Pendiente --> Cancelado: Checkout cancelado/expirado
  Rechazado --> Pendiente: Nuevo intento autorizado
  Cancelado --> Pendiente: Nuevo intento autorizado
  Pagado --> Pagado: Evento repetido (idempotente)
```

## 7. Casos de uso detallados

### CU-01 — Consultar y seleccionar un producto

**Actor principal:** Visitante o cliente.  
**Precondición:** Hay productos publicados.  
**Flujo:** El actor abre el catálogo, busca o filtra productos y agrega uno o
más al carrito.  
**Resultado:** El carrito de sesión conserva producto, cantidad y variante
seleccionada. Los precios se vuelven a consultar desde la base al mostrarlo.

### CU-02 — Registrar una compra

**Actor principal:** Cliente.  
**Precondición:** Carrito con al menos un producto publicado y sesión iniciada.  
**Flujo:** El cliente confirma sus datos de entrega y el proveedor; el servidor
recalcula el total, guarda el pedido pendiente y solicita un checkout al
proveedor. El navegador es redirigido al checkout alojado.  
**Alternativa:** Si no hay sesión, el sistema conserva el carrito y solicita
iniciar sesión. Si el proveedor no está configurado o falla, no se presenta la
compra como completada y se informa el error.

### CU-03 — Confirmar un pago

**Actor principal:** Stripe o Mercado Pago.  
**Precondición:** Existe un intento de pago pendiente y el proveedor envía una
notificación al endpoint HTTPS configurado.  
**Flujo:** Django valida firma, referencia, moneda e importe; almacena el evento
de forma idempotente y actualiza el intento y el pedido.  
**Alternativa:** Si la firma o los datos no coinciden, no se cambia el estado y
se devuelve una respuesta de error para que el proveedor pueda reintentar o
registrar el rechazo.

### CU-04 — Revisar pedidos

**Actor principal:** Personal con `is_staff`.  
**Precondición:** Sesión de personal válida.  
**Flujo:** El personal abre el panel, consulta el pedido y su estado de pago.
Puede registrar como venta sólo un pedido pagado (o un registro histórico que no
requiera pago en línea).  
**Alternativa:** Un usuario sin `is_staff` es rechazado aunque conozca la ruta.

## 8. Requisitos no funcionales

### RNF-01 — Seguridad

- Autenticación de Django y autorización separada para clientes y personal.
- Formularios protegidos con CSRF; sólo los webhooks firmados están exentos.
- Contraseñas gestionadas por el framework; claves privadas sólo en variables
  de entorno.
- El retorno del proveedor no es una fuente confiable de estado de pago.

### RNF-02 — Integridad

- La base de datos es la fuente de verdad para pedidos y precios.
- Las referencias de pago son únicas; los eventos usan una restricción de
  unicidad por proveedor e identificador.
- La conversión de pedido a venta se realiza como operación atómica.

### RNF-03 — Privacidad

- No almacenar números de tarjeta ni CVV.
- Limitar la consulta de pedidos al propietario y al personal autorizado.
- Evitar registrar secretos o contenido sensible en logs.

### RNF-04 — Mantenibilidad

- Aplicación organizada en modelos, formularios, vistas, servicios de pago,
  plantillas y migraciones Django.
- Configuración externa separada del código.
- Los flujos críticos deben poder probarse sin credenciales reales usando
  mocks.

### RNF-05 — Portabilidad y configuración

- SQLite para desarrollo local; PostgreSQL para despliegues con varios usuarios.
- `SUPABASE_DB_URL` o `DATABASE_URL` configura PostgreSQL.
- Las dependencias Python se declaran en `requirements.txt`.

### RNF-06 — Idioma y región

- Interfaz en español, zona horaria `America/Argentina/Buenos_Aires` y moneda
  configurable (por defecto `ARS`).

## 9. Modelo de datos lógico

```mermaid
erDiagram
  AUTH_USER ||--o| CUSTOMER_PROFILE : tiene
  AUTH_USER ||--o{ STORE_ORDER : realiza
  STORE_ORDER ||--|{ STORE_ORDER_ITEM : contiene
  PRODUCT o|--o{ STORE_ORDER_ITEM : referencia
  STORE_ORDER ||--o{ PAYMENT_ATTEMPT : recibe
  QUOTE {
    decimal total_cost
    decimal suggested_price
  }
  SALE {
    decimal price
    decimal production_cost
  }
  COST {
    decimal amount
    string category
  }
  PAYMENT_WEBHOOK_EVENT {
    string provider
    string event_id
  }
```

`StoreOrderItem` conserva campos de producto como instantánea; su referencia a
`Product` es opcional para que el historial sobreviva a la eliminación de una
publicación. Cotizaciones, ventas y costos son registros de gestión separados.
Los eventos webhook se deduplican por proveedor e identificador.

## 10. Dependencias externas, supuestos y límites

- Stripe y Mercado Pago deben proporcionar credenciales de prueba/producción y
  secretos de webhook correctamente configurados.
- Para recibir notificaciones en un entorno real, el endpoint debe ser público
  y HTTPS. Una URL localhost no permite verificar de extremo a extremo los
  webhooks externos.
- No se afirma que se hayan procesado pagos reales; las pruebas automatizadas
  simulan las APIs.
- Supabase es opcional; sin URL se usa SQLite.
- Los datos del Firestore anterior no se migran automáticamente.
- El segmento del panel reduce exposición casual, pero no es confidencial ni
  reemplaza la autorización.

## 11. Criterios de aceptación

1. Un visitante puede navegar por el landing y catálogo sin ver el panel.
2. El checkout no crea un pedido si falta autenticación o no hay proveedor
   configurado.
3. El servidor calcula los importes del pedido y un cliente sólo ve sus pedidos.
4. Una firma inválida, referencia ajena, importe o moneda incorrectos no cambia
   un pedido a pagado.
5. Un webhook válido actualiza el pago una sola vez; una repetición no duplica
   eventos ni ventas.
6. Un usuario sin `is_staff` no puede acceder a las secciones administrativas.
7. El proyecto pasa `python manage.py check` y `python manage.py test`.
