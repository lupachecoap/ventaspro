# VentasPro – Registro de Ventas

Aplicación web para registrar y analizar ventas. Reemplaza la hoja de Google Sheets compartida que usaban los vendedores y el administrador de una distribuidora (datos ficticios).

**App publicada:** https://TU-USUARIO.github.io/ventaspro/
**Desarrollada con:** Google Antigravity (agente de IA) · HTML, CSS, JavaScript · Chart.js · API de Gemini

## Usuarios
| Rol | Qué puede hacer |
|-----|-----------------|
| Vendedor | Registrar ventas, ver su historial y su total del mes |
| Administrador | Ver todas las ventas, filtrar, consultar indicadores y gráficos, cargar/exportar CSV, pedir un análisis con IA |

## Funciones
- Formulario de venta con total automático y validación por campo
- Carga de CSV con reporte de importación (filas aceptadas y rechazadas, con el motivo)
- Exportación a CSV (compatible con Google Sheets)
- Panel con total vendido, ticket promedio, ranking de vendedores y gráficos
- **Análisis con IA**: hallazgos y recomendaciones generados por Gemini a partir de totales agregados

## Cómo ejecutar
**Opción 1 – En línea:** abre el enlace de GitHub Pages.

**Opción 2 – En tu computadora:**
```bash
git clone https://github.com/TU-USUARIO/ventaspro.git
cd ventaspro
python -m http.server 8000      # o la extensión "Live Server" de VS Code
```
Luego abre http://localhost:8000

## Datos de ejemplo
- `data/ventas_ejemplo.csv`: 60 ventas ficticias de noviembre de 2026 (4 vendedores, 8 productos, 4 regiones). Total: S/ 121,210.
- `data/ventas_invalidas.csv`: 5 filas con errores intencionales para probar las validaciones.

## Configurar la IA (opcional)
1. Consigue una API key gratuita en Google AI Studio.
2. En la app, ve a ⚙️ Configuración y pega la clave. Se guarda **solo en tu navegador** (localStorage).
3. Sin una clave, la app muestra un análisis básico calculado localmente.

> 🔒 Este repositorio no contiene contraseñas ni claves de API.

## Estructura
```
index.html
css/styles.css
js/app.js
data/ventas_ejemplo.csv
data/ventas_invalidas.csv
```
