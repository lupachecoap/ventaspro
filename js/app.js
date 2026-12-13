(() => {
  'use strict';

  const STORAGE_SALES_KEY = 'ventaspro_sales_v2';
  const STORAGE_API_KEY = 'ventaspro_gemini_api_key';
  const STORAGE_ROLE_KEY = 'ventaspro_active_role';

  const SELLERS = [
    'V001 - Ana Torres',
    'V002 - Luis Ramos',
    'V003 - Carla Díaz',
    'V004 - Jorge Salas'
  ];

  const PRODUCTS_CATALOG = {
    'Audífonos Bluetooth': { categoria: 'Accesorios', precio: 150 },
    'Mouse inalámbrico': { categoria: 'Accesorios', precio: 45 },
    'Teclado mecánico': { categoria: 'Accesorios', precio: 180 },
    'Escritorio en L': { categoria: 'Mobiliario', precio: 890 },
    'Silla ergonómica': { categoria: 'Mobiliario', precio: 540 },
    'Impresora Epson L3250': { categoria: 'Tecnología', precio: 790 },
    'Laptop Lenovo IdeaPad': { categoria: 'Tecnología', precio: 2450 },
    'Monitor 24" LG': { categoria: 'Tecnología', precio: 620 }
  };

  const PAYMENT_METHODS = ['Efectivo', 'Yape', 'Transferencia', 'Tarjeta'];
  const REGIONS = ['Lima', 'Arequipa', 'Trujillo', 'Piura'];
  const EXPECTED_HEADERS = [
    'id_venta',
    'fecha',
    'vendedor',
    'cliente',
    'producto',
    'categoria',
    'cantidad',
    'precio_unitario',
    'total',
    'metodo_pago',
    'region'
  ];

  const state = {
    sales: [],
    activeRole: 'admin',
    touchedFields: new Set(),
    formSubmittedOnce: false,
    lastImportReport: null,
    charts: {
      daily: null,
      category: null
    }
  };

  // DOM References
  const el = {};

  function cacheDom() {
    const ids = [
      'roleSelector', 'btnOpenSettings', 'toastBanner',
      'sellerSummarySection', 'sellerSummarySubtitle', 'sellerMonthLabel',
      'sellerMonthTotal', 'sellerMonthHint', 'sellerAllTimeTotal',
      'sellerSalesCount', 'sellerAvgTicket',
      'adminDashboardSection', 'dashboardScopeText',
      'kpiTotalVendido', 'kpiNumVentas', 'kpiUnidadesVendidas',
      'kpiTicketPromedio', 'kpiTopVendedor', 'kpiTopVendedorTotal',
      'btnAnalyzeAI', 'aiResultSection', 'aiModeSubtitle', 'btnCloseAI',
      'aiLoading', 'aiError', 'aiContent', 'aiFindingsList', 'aiRecommendationsList',
      'dailySalesChart', 'categorySalesChart', 'dailyChartEmpty', 'categoryChartEmpty',
      'sellerRankingList',
      'saleForm', 'fecha', 'vendedor', 'cliente', 'producto', 'categoria',
      'cantidad', 'precio_unitario', 'metodo_pago', 'region',
      'formTotalPreview', 'btnSaveSale', 'btnResetForm',
      'csvFileInput', 'btnExportCsv', 'btnClearData',
      'importReportBox', 'btnDownloadReportCsv', 'btnCloseReport',
      'reportImportedCount', 'reportRejectedCount', 'reportBlankCount',
      'reportTableWrapper', 'reportTableBody', 'reportAllValidMsg',
      'tableCountText', 'filterSearch', 'filterSellerWrapper', 'filterVendedor',
      'filterRegion', 'filterCategoria', 'filterDateFrom', 'filterDateTo',
      'btnClearFilters', 'salesTableBody',
      'settingsModal', 'btnCloseSettings', 'geminiApiKeyInput',
      'btnToggleKeyVisibility', 'apiKeyStatusText', 'btnRemoveApiKey', 'btnSaveApiKey'
    ];
    ids.forEach((id) => {
      el[id] = document.getElementById(id);
    });
  }

  // Helpers
  function getTodayLocalISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function formatCurrency(value) {
    const num = Number(value) || 0;
    const isWhole = Math.abs(num - Math.round(num)) < 0.005;
    const formatted = num.toLocaleString('en-US', {
      minimumFractionDigits: isWhole ? 0 : 2,
      maximumFractionDigits: 2
    });
    return `S/ ${formatted}`;
  }

  function roundMoney(value) {
    return Math.round(value * 100) / 100;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message, type = 'success') {
    el.toastBanner.textContent = message;
    el.toastBanner.className = `toast toast-${type}`;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      el.toastBanner.classList.add('hidden');
    }, 5000);
  }

  // Storage
  function loadState() {
    try {
      const savedSales = localStorage.getItem(STORAGE_SALES_KEY);
      state.sales = savedSales ? JSON.parse(savedSales) : [];
      if (!Array.isArray(state.sales)) state.sales = [];
    } catch {
      state.sales = [];
    }

    const savedRole = localStorage.getItem(STORAGE_ROLE_KEY);
    if (savedRole && (savedRole === 'admin' || SELLERS.includes(savedRole))) {
      state.activeRole = savedRole;
    }
    el.roleSelector.value = state.activeRole;
  }

  function persistSales() {
    localStorage.setItem(STORAGE_SALES_KEY, JSON.stringify(state.sales));
  }

  function getApiKey() {
    return (localStorage.getItem(STORAGE_API_KEY) || '').trim();
  }

  // Date & Field Validation
  function validateDateString(dateStr) {
    const clean = String(dateStr || '').trim();
    if (!clean) return 'La fecha es obligatoria.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
      return 'Formato de fecha inválido (usa AAAA-MM-DD).';
    }
    const [year, month, day] = clean.split('-').map(Number);
    const parsed = new Date(year, month - 1, day);
    if (
      parsed.getFullYear() !== year ||
      parsed.getMonth() !== month - 1 ||
      parsed.getDate() !== day
    ) {
      return `La fecha "${clean}" no existe en el calendario.`;
    }
    if (clean > getTodayLocalISO()) {
      return 'La fecha no puede ser futura.';
    }
    return '';
  }

  function validateIntegerPositive(raw, label = 'La cantidad') {
    const clean = String(raw ?? '').trim();
    if (!clean) return `${label} es obligatoria.`;
    if (!/^-?\d+$/.test(clean)) {
      return `${label} debe ser un número entero válido.`;
    }
    const num = Number(clean);
    if (!Number.isSafeInteger(num) || num <= 0) {
      return `${label} debe ser mayor a 0.`;
    }
    return '';
  }

  function validatePositiveNumber(raw, label = 'El precio unitario') {
    const clean = String(raw ?? '').trim();
    if (!clean) return `${label} es obligatorio.`;
    if (!/^-?\d+(\.\d+)?$/.test(clean)) {
      return `${label} debe ser un número válido.`;
    }
    const num = Number(clean);
    if (!Number.isFinite(num) || num <= 0) {
      return `${label} debe ser mayor a 0.`;
    }
    return '';
  }

  function validateFormFields() {
    const values = {
      fecha: el.fecha.value.trim(),
      vendedor: el.vendedor.value.trim(),
      cliente: el.cliente.value.trim(),
      producto: el.producto.value.trim(),
      categoria: el.categoria.value.trim(),
      cantidad: el.cantidad.value.trim(),
      precio_unitario: el.precio_unitario.value.trim(),
      metodo_pago: el.metodo_pago.value.trim(),
      region: el.region.value.trim()
    };

    const errors = {
      fecha: validateDateString(values.fecha),
      vendedor: !values.vendedor
        ? 'Selecciona un vendedor.'
        : (!SELLERS.includes(values.vendedor) ? 'Vendedor fuera de catálogo.' : ''),
      cliente: !values.cliente ? 'El cliente es obligatorio.' : '',
      producto: !values.producto
        ? 'Selecciona un producto.'
        : (!PRODUCTS_CATALOG[values.producto] ? 'Producto fuera de catálogo.' : ''),
      categoria: '',
      cantidad: validateIntegerPositive(values.cantidad, 'La cantidad'),
      precio_unitario: validatePositiveNumber(values.precio_unitario, 'El precio unitario'),
      metodo_pago: !values.metodo_pago
        ? 'Selecciona un método de pago.'
        : (!PAYMENT_METHODS.includes(values.metodo_pago) ? 'Método de pago fuera de catálogo.' : ''),
      region: !values.region
        ? 'Selecciona una región.'
        : (!REGIONS.includes(values.region) ? 'Región fuera de catálogo.' : '')
    };

    return { values, errors };
  }

  function updateFormUI(forceShowAllErrors = false) {
    const { values, errors } = validateFormFields();
    const errorEntries = Object.entries(errors);
    const hasErrors = errorEntries.some(([, msg]) => Boolean(msg));

    errorEntries.forEach(([field, msg]) => {
      const inputEl = el[field];
      const errEl = document.getElementById(`error-${field}`);
      const groupEl = inputEl ? inputEl.closest('.form-group') : null;
      const shouldShow = Boolean(msg) && (forceShowAllErrors || state.formSubmittedOnce || state.touchedFields.has(field));

      if (errEl) errEl.textContent = shouldShow ? msg : '';
      if (groupEl) groupEl.classList.toggle('has-error', shouldShow);
    });

    // Update automatic total preview
    if (!errors.cantidad && !errors.precio_unitario) {
      const calcTotal = roundMoney(Number(values.cantidad) * Number(values.precio_unitario));
      el.formTotalPreview.textContent = formatCurrency(calcTotal);
    } else {
      el.formTotalPreview.textContent = 'S/ 0';
    }

    // Disable Guardar while any errors are active/shown or after first validation attempt
    const anyVisibleError = errorEntries.some(
      ([field, msg]) => Boolean(msg) && (forceShowAllErrors || state.formSubmittedOnce || state.touchedFields.has(field))
    );
    el.btnSaveSale.disabled = hasErrors && (anyVisibleError || state.formSubmittedOnce || state.touchedFields.size > 0);

    return { values, errors, hasErrors };
  }

  function generateNextSaleId() {
    const existingIds = new Set(state.sales.map((s) => s.id_venta));
    let maxNum = 0;
    state.sales.forEach((s) => {
      const match = /^VTA-(\d+)$/i.exec(s.id_venta || '');
      if (match) {
        const n = Number(match[1]);
        if (n > maxNum) maxNum = n;
      }
    });
    let nextNum = maxNum + 1;
    let candidate = `VTA-${String(nextNum).padStart(4, '0')}`;
    while (existingIds.has(candidate)) {
      nextNum += 1;
      candidate = `VTA-${String(nextNum).padStart(4, '0')}`;
    }
    return candidate;
  }

  function resetSaleForm() {
    el.saleForm.reset();
    el.fecha.value = getTodayLocalISO();
    el.categoria.value = '';
    el.precio_unitario.value = '';
    if (state.activeRole !== 'admin') {
      el.vendedor.value = state.activeRole;
    }
    state.touchedFields.clear();
    state.formSubmittedOnce = false;
    el.btnSaveSale.disabled = false;
    updateFormUI(false);
  }

  function handleProductChange() {
    const product = el.producto.value;
    const item = PRODUCTS_CATALOG[product];
    if (item) {
      el.categoria.value = item.categoria;
      el.precio_unitario.value = String(item.precio);
      state.touchedFields.add('precio_unitario');
    } else {
      el.categoria.value = '';
      el.precio_unitario.value = '';
    }
    state.touchedFields.add('producto');
    updateFormUI(false);
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    state.formSubmittedOnce = true;
    const formFields = ['fecha', 'vendedor', 'cliente', 'producto', 'cantidad', 'precio_unitario', 'metodo_pago', 'region'];
    formFields.forEach((f) => state.touchedFields.add(f));

    const { values, errors, hasErrors } = updateFormUI(true);
    if (hasErrors) {
      const firstBad = formFields.find((f) => errors[f]);
      if (firstBad && el[firstBad]) el[firstBad].focus();
      showToast('Corrige los errores del formulario antes de guardar.', 'error');
      return;
    }

    const qty = Number(values.cantidad);
    const price = Number(values.precio_unitario);
    const newSale = {
      id_venta: generateNextSaleId(),
      fecha: values.fecha,
      vendedor: values.vendedor,
      cliente: values.cliente,
      producto: values.producto,
      categoria: PRODUCTS_CATALOG[values.producto].categoria,
      cantidad: qty,
      precio_unitario: price,
      total: roundMoney(qty * price),
      metodo_pago: values.metodo_pago,
      region: values.region
    };

    state.sales.unshift(newSale);
    persistSales();
    resetSaleForm();
    renderAll();
    showToast(`Venta ${newSale.id_venta} registrada (${formatCurrency(newSale.total)}).`, 'success');
  }

  // CSV Parser (RFC 4180 compliant)
  function parseCSV(rawText) {
    const text = String(rawText || '').replace(/^\uFEFF/, '');
    const rows = [];
    let currentRow = [];
    let currentCell = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i += 1) {
      const ch = text[i];
      const next = text[i + 1];

      if (inQuotes) {
        if (ch === '"' && next === '"') {
          currentCell += '"';
          i += 1;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          currentCell += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentCell);
        currentCell = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentCell);
        rows.push(currentRow);
        currentRow = [];
        currentCell = '';
        i += 1;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentCell);
        rows.push(currentRow);
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += ch;
      }
    }

    if (currentCell.length > 0 || currentRow.length > 0) {
      currentRow.push(currentCell);
      rows.push(currentRow);
    }

    return rows;
  }

  function escapeCsvField(value) {
    const str = String(value ?? '');
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function downloadCsvFile(filename, headers, dataRows) {
    const lines = [
      headers.map(escapeCsvField).join(','),
      ...dataRows.map((row) => row.map(escapeCsvField).join(','))
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function handleCsvFileSelected(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      processCsvImport(String(reader.result || ''), file.name);
      el.csvFileInput.value = '';
    };
    reader.onerror = () => {
      showToast('No se pudo leer el archivo CSV seleccionado.', 'error');
      el.csvFileInput.value = '';
    };
    reader.readAsText(file, 'UTF-8');
  }

  function processCsvImport(csvText, filename) {
    const rows = parseCSV(csvText);
    if (rows.length === 0) {
      showToast('El archivo CSV está vacío.', 'warning');
      return;
    }

    const headerCells = rows[0].map((h) => h.trim().toLowerCase());
    const colIndex = {};
    EXPECTED_HEADERS.forEach((col) => {
      colIndex[col] = headerCells.indexOf(col);
    });

    const missingCols = EXPECTED_HEADERS.filter((col) => colIndex[col] === -1);
    if (missingCols.length > 0) {
      showToast(`Encabezado inválido. Faltan columnas: ${missingCols.join(', ')}`, 'error');
      return;
    }

    const existingIds = new Set(state.sales.map((s) => s.id_venta.trim().toUpperCase()));
    const imported = [];
    const rejected = [];
    let blankIgnored = 0;

    for (let i = 1; i < rows.length; i += 1) {
      const row = rows[i];
      const fileRowNumber = i + 1;

      // Ignore completely blank rows (including rows with only commas like ",,,,,,,,,,")
      if (row.every((cell) => cell.trim() === '')) {
        blankIgnored += 1;
        continue;
      }

      const getVal = (col) => (row[colIndex[col]] ?? '').trim();
      const idVenta = getVal('id_venta');
      const fecha = getVal('fecha');
      const vendedor = getVal('vendedor');
      const cliente = getVal('cliente');
      const producto = getVal('producto');
      let categoria = getVal('categoria');
      const cantidadRaw = getVal('cantidad');
      const precioRaw = getVal('precio_unitario');
      const metodoPago = getVal('metodo_pago');
      const region = getVal('region');

      const reasons = [];

      if (!idVenta) {
        reasons.push('id_venta obligatorio');
      } else if (existingIds.has(idVenta.toUpperCase())) {
        reasons.push(`id_venta duplicado (${idVenta})`);
      }

      const dateErr = validateDateString(fecha);
      if (dateErr) reasons.push(dateErr);

      if (!vendedor) reasons.push('vendedor obligatorio');
      if (!cliente) reasons.push('cliente obligatorio');
      if (!producto) reasons.push('producto obligatorio');

      if (!categoria && PRODUCTS_CATALOG[producto]) {
        categoria = PRODUCTS_CATALOG[producto].categoria;
      } else if (!categoria) {
        reasons.push('categoría obligatoria');
      }

      const qtyErr = validateIntegerPositive(cantidadRaw, 'cantidad');
      if (qtyErr) reasons.push(`${qtyErr} (valor: "${cantidadRaw}")`);

      const priceErr = validatePositiveNumber(precioRaw, 'precio_unitario');
      if (priceErr) reasons.push(`${priceErr} (valor: "${precioRaw}")`);

      if (!PAYMENT_METHODS.includes(metodoPago)) {
        reasons.push(`metodo_pago fuera de catálogo ("${metodoPago || 'vacío'}")`);
      }

      if (!REGIONS.includes(region)) {
        reasons.push(`region fuera de catálogo ("${region || 'vacío'}")`);
      }

      if (reasons.length > 0) {
        rejected.push({
          fila: fileRowNumber,
          id_venta: idVenta || '(sin ID)',
          motivo: reasons.join('; ')
        });
        continue;
      }

      const qty = Number(cantidadRaw);
      const price = Number(precioRaw);
      existingIds.add(idVenta.toUpperCase());

      imported.push({
        id_venta: idVenta,
        fecha,
        vendedor,
        cliente,
        producto,
        categoria,
        cantidad: qty,
        precio_unitario: price,
        total: roundMoney(qty * price), // Always recalculate, ignore CSV total
        metodo_pago: metodoPago,
        region
      });
    }

    if (imported.length > 0) {
      state.sales = [...imported, ...state.sales];
      persistSales();
    }

    state.lastImportReport = {
      filename,
      importedCount: imported.length,
      rejected,
      blankIgnored
    };

    renderImportReport();
    renderAll();

    if (imported.length > 0 && rejected.length === 0) {
      showToast(`Se importaron ${imported.length} ventas desde ${filename}.`, 'success');
    } else if (imported.length > 0) {
      showToast(`Importadas: ${imported.length}. Rechazadas: ${rejected.length}. Revisa el reporte.`, 'warning');
    } else {
      showToast(`No se importaron filas válidas. Rechazadas: ${rejected.length}.`, 'error');
    }
  }

  function renderImportReport() {
    const report = state.lastImportReport;
    if (!report) {
      el.importReportBox.classList.add('hidden');
      return;
    }

    el.importReportBox.classList.remove('hidden');
    el.reportImportedCount.textContent = String(report.importedCount);
    el.reportRejectedCount.textContent = String(report.rejected.length);
    el.reportBlankCount.textContent = String(report.blankIgnored);

    if (report.rejected.length > 0) {
      el.reportTableWrapper.classList.remove('hidden');
      el.reportAllValidMsg.classList.add('hidden');
      el.btnDownloadReportCsv.classList.remove('hidden');
      el.reportTableBody.innerHTML = report.rejected
        .map(
          (item) => `
          <tr>
            <td><strong>#${item.fila}</strong></td>
            <td>${escapeHtml(item.id_venta)}</td>
            <td>${escapeHtml(item.motivo)}</td>
          </tr>`
        )
        .join('');
    } else {
      el.reportTableWrapper.classList.add('hidden');
      el.reportAllValidMsg.classList.remove('hidden');
      el.btnDownloadReportCsv.classList.add('hidden');
      el.reportTableBody.innerHTML = '';
    }
  }

  function handleDownloadReportCsv() {
    const report = state.lastImportReport;
    if (!report || report.rejected.length === 0) return;

    const rows = report.rejected.map((r) => [r.fila, r.id_venta, r.motivo]);
    downloadCsvFile('reporte_importacion.csv', ['fila', 'id_venta', 'motivo'], rows);
  }

  function handleExportSalesCsv() {
    const visibleSales = getFilteredSales();
    const listToExport = visibleSales.length > 0 ? visibleSales : getRoleScopedSales();
    if (listToExport.length === 0) {
      showToast('No hay ventas para exportar.', 'warning');
      return;
    }

    const rows = listToExport.map((s) => [
      s.id_venta,
      s.fecha,
      s.vendedor,
      s.cliente,
      s.producto,
      s.categoria,
      s.cantidad,
      s.precio_unitario,
      roundMoney(s.cantidad * s.precio_unitario),
      s.metodo_pago,
      s.region
    ]);

    downloadCsvFile('ventas_exportadas.csv', EXPECTED_HEADERS, rows);
    showToast(`Exportadas ${listToExport.length} ventas a CSV.`, 'success');
  }

  // Filtering & Role Scoping
  function getRoleScopedSales() {
    if (state.activeRole === 'admin') {
      return state.sales;
    }
    return state.sales.filter((s) => s.vendedor === state.activeRole);
  }

  function getFilteredSales() {
    const search = el.filterSearch.value.trim().toLowerCase();
    const vendedor = state.activeRole === 'admin' ? el.filterVendedor.value : state.activeRole;
    const region = el.filterRegion.value;
    const categoria = el.filterCategoria.value;
    const dateFrom = el.filterDateFrom.value;
    const dateTo = el.filterDateTo.value;

    return getRoleScopedSales()
      .filter((s) => {
        if (vendedor && s.vendedor !== vendedor) return false;
        if (region && s.region !== region) return false;
        if (categoria && s.categoria !== categoria) return false;
        if (dateFrom && s.fecha < dateFrom) return false;
        if (dateTo && s.fecha > dateTo) return false;
        if (search) {
          const haystack = `${s.id_venta} ${s.cliente} ${s.producto} ${s.vendedor} ${s.region}`.toLowerCase();
          if (!haystack.includes(search)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.fecha.localeCompare(a.fecha) || b.id_venta.localeCompare(a.id_venta)));
  }

  // Rendering
  function renderRoleUI() {
    const isAdmin = state.activeRole === 'admin';
    el.adminDashboardSection.classList.toggle('hidden', !isAdmin);
    el.sellerSummarySection.classList.toggle('hidden', isAdmin);
    el.filterSellerWrapper.classList.toggle('hidden', !isAdmin);

    if (isAdmin) {
      el.vendedor.disabled = false;
    } else {
      el.vendedor.value = state.activeRole;
      el.vendedor.disabled = true;
      el.sellerSummarySubtitle.textContent = `Historial y avance de ${state.activeRole}`;
      renderSellerSummary();
    }
  }

  function renderSellerSummary() {
    const mySales = getRoleScopedSales();
    const currentMonth = getTodayLocalISO().slice(0, 7);
    let activeMonth = currentMonth;
    let monthSales = mySales.filter((s) => s.fecha.startsWith(currentMonth));

    if (monthSales.length === 0 && mySales.length > 0) {
      const latestDate = mySales.map((s) => s.fecha).sort().pop();
      activeMonth = latestDate.slice(0, 7);
      monthSales = mySales.filter((s) => s.fecha.startsWith(activeMonth));
      el.sellerMonthHint.textContent = `Último mes con ventas (${activeMonth})`;
    } else {
      el.sellerMonthHint.textContent = `${monthSales.length} ventas este mes`;
    }

    const monthTotal = monthSales.reduce((acc, s) => acc + roundMoney(s.cantidad * s.precio_unitario), 0);
    const allTotal = mySales.reduce((acc, s) => acc + roundMoney(s.cantidad * s.precio_unitario), 0);
    const avg = mySales.length > 0 ? allTotal / mySales.length : 0;

    el.sellerMonthLabel.textContent = activeMonth;
    el.sellerMonthTotal.textContent = formatCurrency(monthTotal);
    el.sellerAllTimeTotal.textContent = formatCurrency(allTotal);
    el.sellerSalesCount.textContent = String(mySales.length);
    el.sellerAvgTicket.textContent = `Ticket promedio: ${formatCurrency(avg)}`;
  }

  function renderAdminDashboard(filteredSales) {
    if (state.activeRole !== 'admin') return;

    const totalVendido = filteredSales.reduce((acc, s) => acc + roundMoney(s.cantidad * s.precio_unitario), 0);
    const numVentas = filteredSales.length;
    const totalUnidades = filteredSales.reduce((acc, s) => acc + Number(s.cantidad), 0);
    const ticketPromedio = numVentas > 0 ? totalVendido / numVentas : 0;

    el.kpiTotalVendido.textContent = formatCurrency(totalVendido);
    el.kpiNumVentas.textContent = String(numVentas);
    el.kpiUnidadesVendidas.textContent = `${totalUnidades} unidades vendidas`;
    el.kpiTicketPromedio.textContent = formatCurrency(ticketPromedio);

    const hasActiveFilter = Boolean(
      el.filterSearch.value.trim() ||
      el.filterVendedor.value ||
      el.filterRegion.value ||
      el.filterCategoria.value ||
      el.filterDateFrom.value ||
      el.filterDateTo.value
    );
    el.dashboardScopeText.textContent = hasActiveFilter
      ? `Mostrando indicadores filtrados (${numVentas} de ${state.sales.length} ventas)`
      : `Consolidado general en tiempo real (${numVentas} ventas válidas)`;

    // Seller ranking
    const bySeller = new Map();
    filteredSales.forEach((s) => {
      const entry = bySeller.get(s.vendedor) || { vendedor: s.vendedor, total: 0, count: 0 };
      entry.total += roundMoney(s.cantidad * s.precio_unitario);
      entry.count += 1;
      bySeller.set(s.vendedor, entry);
    });

    const ranking = Array.from(bySeller.values()).sort((a, b) => b.total - a.total);
    if (ranking.length > 0) {
      el.kpiTopVendedor.textContent = ranking[0].vendedor;
      el.kpiTopVendedorTotal.textContent = `${formatCurrency(ranking[0].total)} (${ranking[0].count} ventas)`;

      const maxVal = ranking[0].total || 1;
      el.sellerRankingList.innerHTML = ranking
        .map((r, idx) => {
          const share = totalVendido > 0 ? ((r.total / totalVendido) * 100).toFixed(1) : '0.0';
          const barWidth = Math.max(4, Math.round((r.total / maxVal) * 100));
          return `
            <div class="ranking-item">
              <div class="ranking-row">
                <span class="ranking-name">
                  <span class="rank-pos ${idx === 0 ? 'rank-pos-1' : ''}">${idx + 1}</span>
                  ${escapeHtml(r.vendedor)}
                </span>
                <strong>${formatCurrency(r.total)}</strong>
              </div>
              <div class="ranking-bar-bg">
                <div class="ranking-bar-fill" style="width: ${barWidth}%"></div>
              </div>
              <div class="ranking-meta">${r.count} ventas · ${share}% del total</div>
            </div>`;
        })
        .join('');
    } else {
      el.kpiTopVendedor.textContent = '—';
      el.kpiTopVendedorTotal.textContent = 'Sin registros';
      el.sellerRankingList.innerHTML = '<p class="empty-note">Sin ventas para mostrar ranking.</p>';
    }

    renderCharts(filteredSales);
  }

  function renderCharts(salesList) {
    if (typeof Chart === 'undefined') {
      el.dailyChartEmpty.classList.remove('hidden');
      el.dailyChartEmpty.textContent = 'Chart.js no disponible sin conexión.';
      el.categoryChartEmpty.classList.remove('hidden');
      el.categoryChartEmpty.textContent = 'Chart.js no disponible sin conexión.';
      return;
    }

    // Daily chart
    const dailyMap = new Map();
    salesList.forEach((s) => {
      dailyMap.set(s.fecha, (dailyMap.get(s.fecha) || 0) + roundMoney(s.cantidad * s.precio_unitario));
    });
    const sortedDays = Array.from(dailyMap.keys()).sort();

    if (state.charts.daily) {
      state.charts.daily.destroy();
      state.charts.daily = null;
    }

    if (sortedDays.length === 0) {
      el.dailySalesChart.classList.add('hidden');
      el.dailyChartEmpty.classList.remove('hidden');
    } else {
      el.dailySalesChart.classList.remove('hidden');
      el.dailyChartEmpty.classList.add('hidden');

      state.charts.daily = new Chart(el.dailySalesChart, {
        type: 'bar',
        data: {
          labels: sortedDays.map((d) => d.slice(5)),
          datasets: [{
            label: 'Ventas (S/)',
            data: sortedDays.map((d) => dailyMap.get(d)),
            backgroundColor: 'rgba(37, 99, 235, 0.8)',
            borderColor: '#1d4ed8',
            borderWidth: 1,
            borderRadius: 4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                callback: (v) => `S/ ${Number(v).toLocaleString('en-US')}`
              }
            }
          }
        }
      });
    }

    // Category chart
    const catMap = new Map();
    salesList.forEach((s) => {
      catMap.set(s.categoria, (catMap.get(s.categoria) || 0) + roundMoney(s.cantidad * s.precio_unitario));
    });
    const categories = Array.from(catMap.keys());

    if (state.charts.category) {
      state.charts.category.destroy();
      state.charts.category = null;
    }

    if (categories.length === 0) {
      el.categorySalesChart.classList.add('hidden');
      el.categoryChartEmpty.classList.remove('hidden');
    } else {
      el.categorySalesChart.classList.remove('hidden');
      el.categoryChartEmpty.classList.add('hidden');

      state.charts.category = new Chart(el.categorySalesChart, {
        type: 'doughnut',
        data: {
          labels: categories,
          datasets: [{
            data: categories.map((c) => catMap.get(c)),
            backgroundColor: ['#2563eb', '#7c3aed', '#0ea5e9', '#10b981'],
            borderWidth: 2,
            borderColor: '#ffffff'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom' }
          }
        }
      });
    }
  }

  function renderTable(filteredSales) {
    const scopedTotal = getRoleScopedSales().length;
    el.tableCountText.textContent = `Mostrando ${filteredSales.length} de ${scopedTotal} ventas`;

    if (filteredSales.length === 0) {
      el.salesTableBody.innerHTML = `
        <tr>
          <td colspan="12" class="empty-table">No hay ventas que coincidan con los criterios actuales.</td>
        </tr>`;
      return;
    }

    el.salesTableBody.innerHTML = filteredSales
      .map((s) => {
        const lineTotal = roundMoney(s.cantidad * s.precio_unitario);
        return `
          <tr>
            <td><strong>${escapeHtml(s.id_venta)}</strong></td>
            <td>${escapeHtml(s.fecha)}</td>
            <td>${escapeHtml(s.vendedor)}</td>
            <td>${escapeHtml(s.cliente)}</td>
            <td>${escapeHtml(s.producto)}</td>
            <td>${escapeHtml(s.categoria)}</td>
            <td class="num">${s.cantidad}</td>
            <td class="num">${formatCurrency(s.precio_unitario)}</td>
            <td class="num"><strong>${formatCurrency(lineTotal)}</strong></td>
            <td>${escapeHtml(s.metodo_pago)}</td>
            <td>${escapeHtml(s.region)}</td>
            <td class="center">
              <button type="button" class="btn btn-ghost btn-sm" data-delete-id="${escapeHtml(s.id_venta)}" title="Eliminar venta">🗑️</button>
            </td>
          </tr>`;
      })
      .join('');
  }

  function renderAll() {
    renderRoleUI();
    const filtered = getFilteredSales();
    renderAdminDashboard(filtered);
    renderTable(filtered);
  }

  // Aggregated Summary & AI Analysis (NO personal/client data sent)
  function buildAggregatedSummary(salesList) {
    const totalVendido = roundMoney(salesList.reduce((acc, s) => acc + roundMoney(s.cantidad * s.precio_unitario), 0));
    const numeroVentas = salesList.length;
    const ticketPromedio = numeroVentas > 0 ? roundMoney(totalVendido / numeroVentas) : 0;

    const aggregateBy = (key) => {
      const map = new Map();
      salesList.forEach((s) => {
        const k = s[key];
        const prev = map.get(k) || { nombre: k, ventas: 0, total: 0 };
        prev.ventas += 1;
        prev.total = roundMoney(prev.total + roundMoney(s.cantidad * s.precio_unitario));
        map.set(k, prev);
      });
      return Array.from(map.values()).sort((a, b) => b.total - a.total);
    };

    const dates = salesList.map((s) => s.fecha).sort();
    return {
      total_vendido_soles: totalVendido,
      numero_ventas: numeroVentas,
      ticket_promedio_soles: ticketPromedio,
      rango_fechas: dates.length ? { inicio: dates[0], fin: dates[dates.length - 1] } : null,
      por_vendedor: aggregateBy('vendedor'),
      por_categoria: aggregateBy('categoria'),
      por_region: aggregateBy('region'),
      por_metodo_pago: aggregateBy('metodo_pago'),
      top_productos: aggregateBy('producto').slice(0, 5),
      por_dia: aggregateBy('fecha').slice(0, 5)
    };
  }

  function generateLocalAnalysis(summary) {
    const topSeller = summary.por_vendedor[0];
    const lowSeller = summary.por_vendedor[summary.por_vendedor.length - 1];
    const topCat = summary.por_categoria[0];
    const topReg = summary.por_region[0];
    const topPay = summary.por_metodo_pago[0];
    const topProd = summary.top_productos[0];

    const share = (part) => (summary.total_vendido_soles > 0 ? ((part / summary.total_vendido_soles) * 100).toFixed(1) : '0.0');

    const hallazgos = [
      topSeller
        ? `${topSeller.nombre} lidera las ventas con ${formatCurrency(topSeller.total)} (${share(topSeller.total)}% del total en ${topSeller.ventas} operaciones).`
        : 'No hay suficientes vendedores para comparar desempeño.',
      topCat
        ? `La categoría ${topCat.nombre} concentra el mayor ingreso (${formatCurrency(topCat.total)}, ${share(topCat.total)}%), impulsada por ${topProd ? topProd.nombre : 'productos principales'}.`
        : 'No hay categorías registradas para analizar.',
      topReg && topPay
        ? `La región ${topReg.nombre} aporta ${formatCurrency(topReg.total)} (${share(topReg.total)}%), y el método de pago más usado es ${topPay.nombre} (${topPay.ventas} ventas).`
        : 'No hay suficientes datos regionales o de pago.'
    ];

    const recomendaciones = [
      lowSeller && topSeller && lowSeller.nombre !== topSeller.nombre
        ? `Replicar las prácticas de cierre de ${topSeller.nombre} mediante mentoría o paquetes sugeridos para impulsar a ${lowSeller.nombre} (${formatCurrency(lowSeller.total)}).`
        : 'Definir metas semanales por vendedor para sostener la tasa de conversión.',
      `Aprovechar la demanda en ${topCat ? topCat.nombre : 'la categoría líder'} creando combos con Accesorios (como Mouse o Audífonos) para elevar el ticket promedio actual de ${formatCurrency(summary.ticket_promedio_soles)}.`,
      `Reforzar campañas y stock prioritario en ${topReg ? topReg.nombre : 'las regiones clave'} con promociones digitales asociadas a ${topPay ? topPay.nombre : 'los medios de pago más frecuentes'}.`
    ];

    return { hallazgos, recomendaciones };
  }

  function renderAILists(result) {
    el.aiFindingsList.innerHTML = (result.hallazgos || [])
      .slice(0, 3)
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join('');
    el.aiRecommendationsList.innerHTML = (result.recomendaciones || [])
      .slice(0, 3)
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join('');
    el.aiContent.classList.remove('hidden');
  }

  async function handleAnalyzeAI() {
    const filtered = getFilteredSales();
    if (filtered.length === 0) {
      showToast('Carga o registra al menos una venta antes de analizar.', 'warning');
      return;
    }

    const summary = buildAggregatedSummary(filtered);
    const apiKey = getApiKey();

    el.aiResultSection.classList.remove('hidden');
    el.aiError.classList.add('hidden');
    el.aiContent.classList.add('hidden');

    if (!apiKey) {
      el.aiLoading.classList.add('hidden');
      el.aiModeSubtitle.textContent = 'Análisis básico calculado localmente (no hay API key de Gemini configurada en ⚙️ Configuración IA).';
      renderAILists(generateLocalAnalysis(summary));
      return;
    }

    el.aiModeSubtitle.textContent = 'Generado con Gemini API usando únicamente totales agregados (sin datos personales).';
    el.aiLoading.classList.remove('hidden');
    el.btnAnalyzeAI.disabled = true;

    const prompt = [
      'Eres un analista comercial experto en distribuidoras minoristas en Perú (moneda S/).',
      'Analiza el siguiente resumen agregado de ventas (no contiene datos personales) y devuelve exclusivamente un JSON válido con la estructura:',
      '{"hallazgos": ["...", "...", "..."], "recomendaciones": ["...", "...", "..."]}',
      'Reglas: exactamente 3 hallazgos concretos con cifras y exactamente 3 recomendaciones accionables en español.',
      `Datos agregados: ${JSON.stringify(summary)}`
    ].join('\n');

    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.4,
            responseMimeType: 'application/json'
          }
        })
      });

      if (!response.ok) {
        const errBody = await response.text();
        throw new Error(`Error HTTP ${response.status}: ${errBody.slice(0, 180)}`);
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const parsed = JSON.parse(cleaned);

      if (!Array.isArray(parsed.hallazgos) || !Array.isArray(parsed.recomendaciones)) {
        throw new Error('La respuesta de Gemini no incluyó los campos esperados.');
      }

      renderAILists(parsed);
    } catch (err) {
      el.aiError.textContent = `No se pudo completar la consulta a Gemini (${err.message}). Se muestra un análisis local de respaldo.`;
      el.aiError.classList.remove('hidden');
      el.aiModeSubtitle.textContent = 'Respaldo local tras error en API de Gemini.';
      renderAILists(generateLocalAnalysis(summary));
    } finally {
      el.aiLoading.classList.add('hidden');
      el.btnAnalyzeAI.disabled = false;
    }
  }

  // Settings Modal
  function updateApiKeyStatusText() {
    const key = getApiKey();
    el.apiKeyStatusText.textContent = key
      ? 'Estado: Clave guardada en localStorage (lista para usar Gemini).'
      : 'Estado: Sin clave (se usará análisis local).';
  }

  function openSettingsModal() {
    el.geminiApiKeyInput.value = getApiKey();
    el.geminiApiKeyInput.type = 'password';
    el.btnToggleKeyVisibility.textContent = 'Mostrar';
    updateApiKeyStatusText();
    el.settingsModal.classList.remove('hidden');
  }

  function closeSettingsModal() {
    el.settingsModal.classList.add('hidden');
  }

  // Event Wiring
  function bindEvents() {
    el.roleSelector.addEventListener('change', () => {
      state.activeRole = el.roleSelector.value;
      localStorage.setItem(STORAGE_ROLE_KEY, state.activeRole);
      if (state.activeRole !== 'admin') {
        el.vendedor.value = state.activeRole;
      }
      renderAll();
      updateFormUI(false);
    });

    // Form field live validation
    const watchedFields = ['fecha', 'vendedor', 'cliente', 'cantidad', 'precio_unitario', 'metodo_pago', 'region'];
    watchedFields.forEach((field) => {
      const node = el[field];
      const eventName = node.tagName === 'SELECT' || node.type === 'date' ? 'change' : 'input';
      node.addEventListener(eventName, () => {
        state.touchedFields.add(field);
        updateFormUI(false);
      });
      node.addEventListener('blur', () => {
        state.touchedFields.add(field);
        updateFormUI(false);
      });
    });

    el.producto.addEventListener('change', handleProductChange);
    el.saleForm.addEventListener('submit', handleFormSubmit);
    el.btnResetForm.addEventListener('click', resetSaleForm);

    // CSV & Data actions
    el.csvFileInput.addEventListener('change', handleCsvFileSelected);
    el.btnExportCsv.addEventListener('click', handleExportSalesCsv);
    el.btnDownloadReportCsv.addEventListener('click', handleDownloadReportCsv);
    el.btnCloseReport.addEventListener('click', () => {
      el.importReportBox.classList.add('hidden');
    });

    el.btnClearData.addEventListener('click', () => {
      if (state.sales.length === 0) {
        showToast('No hay registros para vaciar.', 'warning');
        return;
      }
      if (confirm('¿Seguro que deseas eliminar todas las ventas almacenadas en este navegador?')) {
        state.sales = [];
        persistSales();
        el.aiResultSection.classList.add('hidden');
        renderAll();
        showToast('Se eliminaron todos los registros de ventas.', 'success');
      }
    });

    // Table delete delegation
    el.salesTableBody.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-delete-id]');
      if (!btn) return;
      const id = btn.getAttribute('data-delete-id');
      if (confirm(`¿Eliminar la venta ${id}?`)) {
        state.sales = state.sales.filter((s) => s.id_venta !== id);
        persistSales();
        renderAll();
        showToast(`Venta ${id} eliminada.`, 'success');
      }
    });

    // Filters
    ['filterSearch', 'filterVendedor', 'filterRegion', 'filterCategoria', 'filterDateFrom', 'filterDateTo'].forEach((id) => {
      const eventName = el[id].type === 'search' ? 'input' : 'change';
      el[id].addEventListener(eventName, renderAll);
    });

    el.btnClearFilters.addEventListener('click', () => {
      el.filterSearch.value = '';
      el.filterVendedor.value = '';
      el.filterRegion.value = '';
      el.filterCategoria.value = '';
      el.filterDateFrom.value = '';
      el.filterDateTo.value = '';
      renderAll();
    });

    // AI & Settings Modal
    el.btnAnalyzeAI.addEventListener('click', handleAnalyzeAI);
    el.btnCloseAI.addEventListener('click', () => el.aiResultSection.classList.add('hidden'));

    el.btnOpenSettings.addEventListener('click', openSettingsModal);
    el.btnCloseSettings.addEventListener('click', closeSettingsModal);
    el.settingsModal.addEventListener('click', (e) => {
      if (e.target === el.settingsModal) closeSettingsModal();
    });

    el.btnToggleKeyVisibility.addEventListener('click', () => {
      const isHidden = el.geminiApiKeyInput.type === 'password';
      el.geminiApiKeyInput.type = isHidden ? 'text' : 'password';
      el.btnToggleKeyVisibility.textContent = isHidden ? 'Ocultar' : 'Mostrar';
    });

    el.btnSaveApiKey.addEventListener('click', () => {
      const val = el.geminiApiKeyInput.value.trim();
      if (!val) {
        showToast('Ingresa una API key o usa "Eliminar clave".', 'warning');
        return;
      }
      localStorage.setItem(STORAGE_API_KEY, val);
      updateApiKeyStatusText();
      closeSettingsModal();
      showToast('API key guardada en localStorage del navegador.', 'success');
    });

    el.btnRemoveApiKey.addEventListener('click', () => {
      localStorage.removeItem(STORAGE_API_KEY);
      el.geminiApiKeyInput.value = '';
      updateApiKeyStatusText();
      showToast('API key eliminada de localStorage.', 'success');
    });
  }

  // Init
  document.addEventListener('DOMContentLoaded', () => {
    cacheDom();
    loadState();
    el.fecha.value = getTodayLocalISO();
    bindEvents();
    updateFormUI(false);
    renderAll();
  });
})();
