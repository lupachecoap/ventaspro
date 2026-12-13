# Prompts para Antigravity – "VentasPro: Registro de Ventas"

> Copia cada prompt en el panel del agente de Antigravity (Agent Manager / modo *Planning*).
> Guarda capturas de pantalla del **plan** que te propone el agente y de cada iteración: eso es lo que se evalúa.

---

## 0. Preparación (antes de empezar)
1. Crea una carpeta vacía `ventaspro` y ábrela en Antigravity.
2. Copia dentro `data/ventas_ejemplo.csv` y `data/ventas_invalidas.csv`.
3. Usa el modo **Planning** (no *Fast*) para que el agente presente primero un plan (artefacto *Implementation Plan*) que puedas revisar y comentar.

---

## 1. Prompt inicial (primera versión)

```
Actúa como desarrollador web. Antes de escribir código, propón un PLAN BREVE (máximo 10 pasos)
y espera mi aprobación.

CONTEXTO
Hoy el registro de ventas de una pequeña distribuidora se hace en una hoja de Google Sheets
compartida. Hay errores de digitación, filas incompletas y el administrador tarda en consolidar
los totales. Necesito reemplazarla por una aplicación web llamada "VentasPro".

USUARIOS
- Vendedor: registra sus ventas y ve solo su historial y su total del mes.
- Administrador: ve todas las ventas, filtra por vendedor/fecha/región y consulta indicadores.
(Selector simple de rol/vendedor en la cabecera; sin login real, son datos ficticios.)

FUNCIONES DE LA PRIMERA VERSIÓN
1. Formulario de venta con: fecha, vendedor, cliente, producto (lista desplegable con precio
   automático), categoría, cantidad, precio unitario, método de pago (Efectivo, Yape,
   Transferencia, Tarjeta) y región (Lima, Arequipa, Trujillo, Piura). El total se calcula solo.
2. Cargar un CSV con el mismo formato que data/ventas_ejemplo.csv (columnas: id_venta, fecha,
   vendedor, cliente, producto, categoria, cantidad, precio_unitario, total, metodo_pago, region).
3. Exportar las ventas a CSV para seguir usándolas en Google Sheets.
4. Tabla de ventas con búsqueda y filtros.
5. Panel del administrador: total vendido, número de ventas, ticket promedio, ranking de
   vendedores y un gráfico de ventas por día y por categoría (Chart.js).
6. IA dentro de la app: botón "Analizar con IA" que envía un resumen agregado de las ventas
   (no datos personales) a la API de Gemini y muestra 3 hallazgos y 3 recomendaciones en español.
   La API key la ingresa el usuario en un campo de configuración y se guarda solo en
   localStorage del navegador. NUNCA escribas una clave en el código ni en el repositorio.
   Si no hay clave, mostrar un análisis básico calculado localmente.

RESTRICCIONES TÉCNICAS
- HTML + CSS + JavaScript puro (sin backend), para publicar en GitHub Pages.
- Persistencia en localStorage. Archivos: index.html, css/styles.css, js/app.js, data/.
- Interfaz en español, responsive y simple.
- Agrega un .gitignore y un README.md con instrucciones para ejecutar y publicar.

Al terminar, abre la app en el navegador del agente, carga data/ventas_ejemplo.csv y
muéstrame una captura del panel del administrador.
```

---

## 2. Instrucción de mejora (después de revisar la v1)

> Ajusta este texto a lo que **tú** observes al probar la v1. Lo que sigue es lo más probable:
> al cargar `ventas_invalidas.csv`, la v1 suele aceptar filas con fechas inexistentes, cantidades
> negativas o campos vacíos, y eso descuadra los totales del panel.

```
Revisé la primera versión. Al cargar data/ventas_invalidas.csv la aplicación aceptó filas con
fecha inexistente (2026-11-31), cantidad negativa, cantidad con texto ("dos"), precio "abc",
campos obligatorios vacíos y valores fuera de catálogo (método "Bitcoin", región "Cusco").
Esto altera los totales del panel.

Implementa esta mejora:
1. Validación en el formulario y en la carga de CSV: fecha válida y no futura; vendedor, cliente
   y producto obligatorios; cantidad entera > 0; precio numérico > 0; método de pago y región
   dentro del catálogo; total recalculado como cantidad × precio_unitario (ignorar el del CSV);
   id_venta sin duplicados.
2. Al cargar un CSV, NO detener todo el proceso: importar solo las filas válidas y mostrar un
   "Reporte de importación" con el número de filas importadas/rechazadas y, por cada fila
   rechazada, el número de fila y el motivo. Permitir descargar ese reporte en CSV.
3. En el formulario, mostrar el error junto a cada campo y deshabilitar "Guardar" mientras
   haya errores.
4. Ignorar filas completamente vacías sin contarlas como error.

Antes de cambiar código, muéstrame el plan de la mejora. Luego prueba con ventas_invalidas.csv
y con ventas_ejemplo.csv y muéstrame capturas de ambos resultados.
```

---

## 3. Instrucción opcional de publicación

```
Inicializa un repositorio git, crea el commit inicial y dime los comandos exactos para
subirlo a GitHub y activar GitHub Pages desde la rama main. Verifica que ningún archivo
contenga una API key.
```
