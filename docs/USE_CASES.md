# Casos de Uso — Kurogane 3D

## Actores

- **Visitante:** Consulta el landing y el catálogo, arma un carrito y solicita un
  pedido.
- **Personal del taller:** Administra cotizaciones, productos, pedidos, ventas,
  costos y analítica.

## Casos principales

### CU01 — Explorar productos y solicitar un pedido

El visitante consulta los productos, filtra el catálogo, elige cantidad y color,
completa datos de contacto y modalidad de entrega. Django calcula el total desde
los precios guardados y persiste el pedido como pendiente.

### CU02 — Acceder al panel privado

El personal abre la ruta configurada en `DASHBOARD_PATH` e inicia sesión con una
cuenta de Django autorizada. La URL no se anuncia en la navegación pública y no
se considera un sustituto de la autenticación.

### CU03 — Cotizar una impresión

El personal proporciona peso, material, precio de filamento, tiempo, costos
adicionales, desperdicio, riesgo, margen, comisión e IVA. El servidor calcula y
guarda la cotización. Una cotización puede eliminarse o convertirse en venta.

### CU04 — Gestionar publicaciones y pedidos

El personal crea y edita productos, controla su publicación y selección como
destacado, revisa los pedidos recibidos y convierte un pedido en venta una sola
vez.

### CU05 — Administrar ventas y costos

El personal registra o edita una venta o un costo, aplica búsqueda y filtros,
elimina movimientos y descarga los resultados filtrados como CSV.

### CU06 — Consultar analítica

El personal revisa ingresos, costos, ganancia neta, venta promedio, comparación
mensual de ingresos y costos, y costos por categoría.

## Fórmulas del cotizador

- Costo de material = peso efectivo (g) / 1000 × precio por kg.
- Costo de máquina = minutos de impresión / 60 × tarifa horaria.
- Costo total = (material + máquina + insumos) × (1 + riesgo / 100).
- Precio neto = costo total × (1 + margen / 100), ajustado por comisión.
- Precio sugerido = precio neto ajustado × (1 + IVA / 100).
