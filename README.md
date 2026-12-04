# Kurogane 3D

Tienda y sistema de gestión para un taller de impresión 3D. La aplicación está
implementada en Django: publica el catálogo, permite a los clientes realizar
pedidos con cuenta y ofrece herramientas internas para administrar productos,
cotizaciones, ventas, costos y analítica.

> **Estado de pagos:** las integraciones con Stripe y Mercado Pago están
> implementadas, pero requieren credenciales y webhooks propios para procesar
> pagos. Sin esas variables, el checkout queda deshabilitado. Las pruebas del
> proyecto usan APIs simuladas; no se realizaron cargos reales.

## Funcionalidades

- Landing con slogan, llamadas a la acción, carrusel de hasta tres productos
  destacados sin precios y crédito de BaronDev.
- Catálogo con búsqueda, filtros y ordenamiento.
- Registro e inicio de sesión de clientes, carrito e historial privado de
  pedidos.
- Checkout alojado por Stripe Checkout o Mercado Pago Checkout Pro.
- Panel interno protegido por sesión y permiso `is_staff`: cotizador,
  publicaciones, pedidos, ventas, costos y analítica.
- Persistencia local SQLite o PostgreSQL (incluido Supabase PostgreSQL).

## Casos de uso

```mermaid
flowchart LR
  visitor([Visitante])
  customer([Cliente autenticado])
  staff([Personal del taller<br/>is_staff])
  stripe{{Stripe}}
  mercado{{Mercado Pago}}

  subgraph app["Kurogane 3D"]
    catalog((Consultar landing y catálogo))
    account((Crear cuenta e iniciar sesión))
    cart((Administrar carrito))
    checkout((Crear pedido y pagar))
    history((Consultar historial propio))
    dashboard((Acceder al panel interno))
    products((Administrar publicaciones y pedidos))
    quote((Cotizar una impresión))
    finance((Registrar ventas y costos))
    analytics((Consultar analítica))
    webhook((Procesar webhook firmado))
  end

  visitor --> catalog
  visitor --> account
  customer --> catalog
  customer --> cart
  customer --> checkout
  customer --> history
  checkout --> account
  staff --> dashboard
  dashboard --> products
  dashboard --> quote
  dashboard --> finance
  dashboard --> analytics
  stripe --> webhook
  mercado --> webhook
  checkout --> stripe
  checkout --> mercado
```

Los requisitos funcionales, casos de uso y requisitos no funcionales están en
la [Especificación de requisitos (SRS)](docs/SRS.md). Para el modelo de
seguridad, consultá [security_spec.md](security_spec.md).

## Arquitectura técnica

```mermaid
flowchart TB
  browser["Navegador"]
  django["Django<br/>vistas, formularios, sesiones y reglas de negocio"]
  db[("SQLite local<br/>o PostgreSQL/Supabase")]
  stripe["Stripe Checkout"]
  mp["Mercado Pago Checkout Pro"]
  staff["Personal autenticado"]
  customer["Cliente autenticado"]

  browser --> django
  staff --> django
  customer --> django
  django <--> db
  django -->|"Crear checkout"| stripe
  django -->|"Crear preferencia"| mp
  stripe -->|"Webhook firmado"| django
  mp -->|"Webhook firmado"| django
```

Los precios y totales se calculan en el servidor a partir de los productos. Los
pedidos permanecen pendientes hasta que un webhook válido confirme el importe,
la moneda y la referencia. La página de retorno del proveedor no confirma un
pago. La aplicación no recibe ni almacena datos de tarjetas.

### Componentes principales

| Ruta | Responsabilidad |
| --- | --- |
| `kurogane/settings.py` | Configuración Django, base de datos y variables de entorno. |
| `kurogane/urls.py` | Rutas públicas, de clientes, webhooks y panel interno. |
| `workshop/models.py` | Catálogo, pedidos, perfiles, intentos de pago y registros del taller. |
| `workshop/forms.py` | Validación de cuentas, checkout y datos de gestión. |
| `workshop/views.py` | Vistas públicas, flujos de compra y panel protegido. |
| `workshop/payment_services.py` | Adaptadores Stripe/Mercado Pago y validación de eventos de pago. |
| `workshop/migrations/` | Historial versionado del esquema de base de datos. |
| `templates/workshop/` | Plantillas HTML del sitio y del panel. |
| `workshop/static/workshop/` | CSS y JavaScript del sitio. |

El proyecto conserva `package.json` para ofrecer comandos npm sencillos; Node.js
no es necesario para ejecutar Django si se usan los comandos de Python.

## Requisitos

- Python 3.12 o posterior.
- pip.
- Opcional: Node.js/npm para usar los alias `npm run dev`, `npm test` y
  `npm run check`.
- Opcional: una instancia PostgreSQL para desarrollo compartido o producción.

## Instalación local en Windows (PowerShell)

Desde la carpeta del proyecto:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python manage.py migrate
python manage.py seed_products
python manage.py createsuperuser
python manage.py runserver 127.0.0.1:3000
```

Abrí <http://127.0.0.1:3000/>. Para iniciar el mismo servidor usando npm, con
las dependencias Python ya instaladas:

```powershell
npm run dev
```

Comandos de validación:

```powershell
python manage.py check
python manage.py test
python manage.py makemigrations --check --dry-run
```

## Variables de entorno

Copiá `.env.example` a `.env` y completá los valores apropiados para tu entorno.
`.env` y las variantes locales están ignoradas por Git; **no subas claves ni
credenciales**.

| Variable | Uso | Desarrollo |
| --- | --- | --- |
| `DJANGO_SECRET_KEY` | Firma de sesiones y tokens Django. Usá un valor aleatorio y privado fuera del entorno local. | Tiene un valor de ejemplo; reemplazar antes de desplegar. |
| `DJANGO_DEBUG` | Activa/desactiva el modo debug. | `true` |
| `DJANGO_ALLOWED_HOSTS` | Hosts permitidos separados por coma. | `localhost,127.0.0.1` |
| `DASHBOARD_PATH` | Segmento configurable para el panel de personal. No sustituye la autenticación. | `gestion-taller-interna-7f3b9c` |
| `SUPABASE_DB_URL` | URL PostgreSQL de Supabase; usa SSL. | Vacía: se usa SQLite. |
| `DATABASE_URL` | URL PostgreSQL alternativa cuando no se define `SUPABASE_DB_URL`. | Opcional. |
| `PAYMENT_CURRENCY` | Moneda ISO 4217 de los cobros. | `ARS` |
| `STRIPE_SECRET_KEY` | Clave privada de Stripe, sólo en el servidor. | Vacía: Stripe deshabilitado. |
| `STRIPE_WEBHOOK_SECRET` | Secreto de firma del endpoint de Stripe. | Vacía: Stripe deshabilitado. |
| `MERCADOPAGO_ACCESS_TOKEN` | Token privado de Mercado Pago, sólo en el servidor. | Vacía: Mercado Pago deshabilitado. |
| `MERCADOPAGO_WEBHOOK_SECRET` | Secreto de firma de notificaciones Mercado Pago. | Vacía: Mercado Pago deshabilitado. |

Generá una clave Django para un entorno de despliegue con:

```powershell
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

Configurá el resultado en el servicio de secretos del hosting, no en el
repositorio. El valor de `DASHBOARD_PATH` también debe cambiarse en producción;
el panel sigue protegido por `is_staff` aunque alguien conozca la ruta.

### Supabase/PostgreSQL

Asigná `SUPABASE_DB_URL` con la URL PostgreSQL del proyecto (incluyendo la
configuración de conexión requerida por Supabase) y ejecutá:

```powershell
python manage.py migrate
```

La aplicación administra el acceso a la base desde Django; no configures una
clave `service_role` en el navegador. SQLite es práctico para desarrollo local,
pero PostgreSQL es la opción recomendada para producción.

### Stripe y Mercado Pago

1. Cargá las credenciales privadas en `.env` o en el gestor de secretos del
   hosting. Stripe necesita su clave secreta y el secreto del endpoint; Mercado
   Pago necesita el access token y el secreto de firma.
2. Registrá los endpoints de notificación en el panel de cada proveedor:
   `/webhooks/stripe/` y `/webhooks/mercadopago/`.
3. En producción, publicá los webhooks en una URL HTTPS accesible desde el
   proveedor y configurá sus eventos de pago.
4. Probá primero con las credenciales de prueba/sandbox del proveedor. No uses
   claves reales en pruebas automatizadas.

El checkout sólo se habilita si el proveedor elegido tiene configuradas tanto
las credenciales de API como las de webhook. Si se vuelve desde el checkout
antes de recibir una notificación firmada, el pedido continúa pendiente.

## Rutas principales

| Ruta | Acceso |
| --- | --- |
| `/` | Público: landing. |
| `/catalogo/` | Público: productos publicados. |
| `/carrito/` | Carrito; requiere sesión de cliente para iniciar el pago. |
| `/cuenta/crear/` | Registro de clientes. |
| `/cuenta/ingresar/` | Inicio de sesión de clientes. |
| `/cuenta/pedidos/` | Cliente autenticado; sólo muestra sus propios pedidos. |
| `/webhooks/stripe/` | Notificaciones firmadas de Stripe. |
| `/webhooks/mercadopago/` | Notificaciones firmadas de Mercado Pago. |
| `/<DASHBOARD_PATH>/` | Personal autenticado (`is_staff`) únicamente. |

El acceso al panel no se muestra en la navegación pública. La ruta configurable
reduce exposición casual, pero no es un control de autorización.

## Despliegue

Antes de publicar:

1. Configurá `DJANGO_DEBUG=false`, una `DJANGO_SECRET_KEY` nueva y
   `DJANGO_ALLOWED_HOSTS` explícito.
2. Usá PostgreSQL y un proveedor de secretos para las credenciales.
3. Serví el sitio y los webhooks detrás de HTTPS; configurá cookies seguras y
   las opciones de seguridad del proxy/hosting.
4. Ejecutá `python manage.py migrate`, `python manage.py collectstatic` y creá
   el usuario del taller con `python manage.py createsuperuser`.
5. Configurá y probá los webhooks sandbox antes de habilitar cobros reales.
6. Ejecutá `python manage.py check` y `python manage.py test`.

No hay importación automática del antiguo Firestore/Firebase. La migración de
esos datos requiere credenciales de origen y un proceso de importación aparte.
