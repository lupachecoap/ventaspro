# Ficha de entrega – VentasPro

Dec 13, 2026 · @Luis Pacheco

## Datos generales

| Campo | Detalle |
| --- | --- |
| Nombre | VentasPro – Registro de Ventas |
| Usuarios objetivo | Vendedores (registran sus ventas y ven su avance) y administrador (consolida, filtra y analiza todas las ventas) |
| Problema | Las ventas se registran en una hoja de Google Sheets compartida: hay errores de digitación, filas incompletas, nadie valida los datos y el administrador consolida los totales a mano |
| Solución | App web con formulario validado, carga y exportación de CSV, panel de indicadores y gráficos, y análisis de ventas con IA (Gemini) |
| Herramientas | Google Antigravity (agente), HTML/CSS/JavaScript, Chart.js, API de Gemini, GitHub Pages |
| Datos | Ficticios: 60 ventas de noviembre de 2026, 4 vendedores, 8 productos, 4 regiones (total S/ 121,210) |

## Enlaces

- Repositorio (código, datos de ejemplo y README.md): https://github.com/TU-USUARIO/ventaspro
- Aplicación publicada (GitHub Pages): https://TU-USUARIO.github.io/ventaspro/

El repositorio es público y no contiene contraseñas ni claves de API. La clave de Gemini se ingresa en la app y se guarda solo en el navegador del usuario.

## Prompts utilizados en Antigravity

**Prompt inicial (modo Planning, resumido; el texto completo está en PROMPTS\_ANTIGRAVITY.md del repositorio):**

> Actúa como desarrollador web. Antes de escribir código, propón un plan breve (máximo 10 pasos) y espera mi aprobación. Hoy el registro de ventas se hace en Google Sheets y hay errores y consolidación manual. Crea "VentasPro" para vendedores y administrador: formulario de venta con total automático, carga y exportación de CSV (formato de data/ventas\_ejemplo.csv), tabla con filtros, panel con total vendido, ticket promedio, ranking de vendedores y gráficos (Chart.js), y un botón "Analizar con IA" que envíe totales agregados a Gemini y devuelva 3 hallazgos y 3 recomendaciones. La API key la ingresa el usuario y se guarda solo en localStorage; nunca en el código. HTML, CSS y JavaScript sin backend, para GitHub Pages. Al terminar, abre la app, carga el CSV y muéstrame una captura del panel.

**Instrucción de mejora:**

> Al cargar data/ventas\_invalidas.csv la app aceptó una fecha inexistente, cantidades negativas o con texto, precios no numéricos, campos vacíos y valores fuera de catálogo, y eso alteró los totales. Agrega validación en el formulario y en la carga de CSV, recalcula el total, importa solo las filas válidas y muestra un "Reporte de importación" con cada fila rechazada y su motivo (descargable en CSV). Muestra los errores junto a cada campo y deshabilita Guardar mientras haya errores. Primero muéstrame el plan.

**Qué cambió:** Antes de escribir código, el agente presentó un plan de 8 pasos y luego construyó `index.html`, `css/styles.css` y `js/app.js` integrando las validaciones estrictas de formulario y CSV, el recálculo automático de `total = cantidad × precio_unitario`, el botón **Guardar venta** deshabilitado ante errores y el **Reporte de importación** descargable en CSV (`reporte_importacion.csv`) ignorando filas vacías. Durante la verificación en navegador también se detectó y corrigió un error en el análisis local donde el primer hallazgo mostraba `undefined` por leer `.vendedor` en lugar de `.nombre`.

## Pruebas realizadas

Completa la columna "Qué ocurrió" con lo que veas al probar en tu equipo. Los resultados esperados se calcularon con los datos de ejemplo.

| # | Tipo de prueba | Datos utilizados | Resultado esperado | Qué ocurrió |
| --- | --- | --- | --- | --- |
| 1 | Caso de uso habitual | Carga de data/ventas\_ejemplo.csv (60 ventas) y registro manual de 1 venta: V001 Ana Torres, Bodega San Martín, 2 × Mouse inalámbrico (S/ 45), Yape, Lima | Se importan 60 ventas; el panel muestra S/ 121,210 y luego S/ 121,300 al guardar la venta (total de la fila: S/ 90); el ranking y los gráficos se actualizan; el botón de IA devuelve hallazgos | Se importaron 60 ventas; el panel mostró S/ 121,210 (ticket promedio S/ 2,020.17), ranking y gráficos actualizados, y el botón de IA (modo local sin API key) mostró 3 hallazgos y 3 recomendaciones. Al registrar la venta manual (S/ 90), el panel subió a S/ 121,300 (61 ventas). |
| 2 | Datos vacíos o inválidos | Formulario enviado vacío; formulario con cantidad -3 y precio "abc" | Aparecen mensajes de error junto a cada campo y la venta no se guarda; los totales no cambian | Al enviar vacío aparecieron errores junto a cada campo obligatorio y **Guardar venta** se deshabilitó sin registrar ventas. Con cantidad `-3` y precio `"abc"` se mostraron los errores en ambos campos y **Guardar venta** permaneció deshabilitado sin alterar los totales. |
| 3 | Comprobación de la mejora | Carga de data/ventas\_invalidas.csv (5 filas: fecha 2026-11-31, cantidad negativa, cantidad "dos", precio "abc" y método "Bitcoin", fila vacía) | Reporte de importación: 0 importadas, 4 rechazadas con su motivo y la fila vacía ignorada; el reporte se descarga en CSV; los totales del panel no cambian | El Reporte de importación mostró **0 importadas**, **4 rechazadas** con el detalle por fila (#2 fecha inexistente `2026-11-31`, #3 fecha/cliente vacíos y `-3`, #4 vendedor/producto vacíos y `"dos"`, #5 `"abc"`, `"Bitcoin"` y `"Cusco"`) y **1 fila vacía ignorada**. Se descargó `reporte_importacion.csv` y el panel permaneció en S/ 121,300 (61 ventas). |

**Captura de la función principal:** Ver captura generada durante la prueba en navegador (`panel_admin_ventas_ejemplo.png`, panel del administrador con `S/ 121,210`, 60 ventas, gráficos, ranking y resultado local de "Analizar con IA", sin API key visible).
