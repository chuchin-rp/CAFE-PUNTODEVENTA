// ===== DATOS INICIALES =====
const DEFAULT_PRODUCTS = [
  { id: 1, name: 'Espresso Sencillo', category: 'Cafés Calientes', price: 35, icon: '☕', active: true },
  { id: 2, name: 'Café Americano', category: 'Cafés Calientes', price: 42, icon: '☕', active: true },
  { id: 3, name: 'Capuccino Clásico', category: 'Cafés Calientes', price: 55, icon: '☕', active: true },
  { id: 4, name: 'Latte Vainilla', category: 'Cafés Calientes', price: 60, icon: '☕', active: true },
  { id: 5, name: 'Moka Chocolate', category: 'Cafés Calientes', price: 62, icon: '🍫', active: true },
  { id: 6, name: 'Cold Brew', category: 'Bebidas Frías', price: 58, icon: '🧊', active: true },
  { id: 7, name: 'Frappé Caramelo', category: 'Bebidas Frías', price: 72, icon: '🥤', active: true },
  { id: 8, name: 'Latte Helado', category: 'Bebidas Frías', price: 60, icon: '🧊', active: true },
  { id: 9, name: 'Té Chai Latte', category: 'Tés e Infusiones', price: 58, icon: '🍵', active: true },
  { id: 10, name: 'Matcha Latte', category: 'Tés e Infusiones', price: 68, icon: '🍵', active: true },
  { id: 11, name: 'Infusión Frutos Rojos', category: 'Tés e Infusiones', price: 45, icon: '🍵', active: true },
  { id: 12, name: 'Croissant Mantequilla', category: 'Repostería', price: 45, icon: '🥐', active: true },
  { id: 13, name: 'Rol de Canela', category: 'Repostería', price: 52, icon: '🧁', active: true },
  { id: 14, name: 'Rebanada Pastel Zanahoria', category: 'Repostería', price: 65, icon: '🍰', active: true },
  { id: 15, name: 'Galleta Chispas Chocolate', category: 'Repostería', price: 32, icon: '🍪', active: true },
  { id: 16, name: 'Chapata Jamón y Queso', category: 'Comida', price: 78, icon: '🥪', active: true },
  { id: 17, name: 'Chilaquiles', category: 'Comida', price: 75, icon: '🍽️', active: true }
];

const VALID_CATEGORIES = [
  'Cafés Calientes',
  'Bebidas Frías',
  'Tés e Infusiones',
  'Repostería',
  'Comida'
];

const STORAGE_KEYS = {
  PRODUCTS: 'cafe_aroma_products_v2',
  ORDERS: 'cafe_aroma_orders_v2',
  FOLIO: 'cafe_aroma_folio_v2'
};

// ===== LECTURA SEGURA DE LOCALSTORAGE =====
function loadStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

// ===== ESTADO DE LA APLICACIÓN =====
let products = loadStorage(STORAGE_KEYS.PRODUCTS, structuredClone(DEFAULT_PRODUCTS));
let dailyOrders = loadStorage(STORAGE_KEYS.ORDERS, []);
let folioCounter = parseInt(localStorage.getItem(STORAGE_KEYS.FOLIO), 10) || 1;

let cart = [];
let selectedCategory = 'Todos';
let searchTerm = '';
let selectedPaymentMethod = 'Efectivo';
let currentCheckoutTotal = 0;

// ===== UTILIDADES =====
const formatMoney = (amount) => `$${Number(amount || 0).toFixed(2)}`;

const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const saveData = () => {
  localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(dailyOrders));
  localStorage.setItem(STORAGE_KEYS.FOLIO, String(folioCounter));
};

function showToast(message, isError = false) {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${isError ? 'error' : ''}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.25s';
    setTimeout(() => toast.remove(), 250);
  }, 2600);
}

const updateHeaderDate = () => {
  const now = new Date();
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  const dateStr = now.toLocaleDateString('es-MX', options);
  document.getElementById('currentDate').textContent =
    dateStr.charAt(0).toUpperCase() + dateStr.slice(1);
};

// ===== NAVEGACIÓN ENTRE VISTAS =====
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));

    btn.classList.add('active');
    document.getElementById(`view-${btn.dataset.view}`).classList.add('active');

    if (btn.dataset.view === 'corte') renderCorte();
    if (btn.dataset.view === 'crud') renderCrudTable();
  });
});

// ===== CATÁLOGO POS =====
function renderCatalog() {
  const grid = document.getElementById('productGrid');
  const term = searchTerm.toLowerCase();

  const filtered = products.filter((p) => {
    if (!p.active) return false;
    const matchCat = selectedCategory === 'Todos' || p.category === selectedCategory;
    const matchSearch = p.name.toLowerCase().includes(term);
    return matchCat && matchSearch;
  });

  if (filtered.length === 0) {
    grid.innerHTML = '<p class="empty-msg">No se encontraron productos disponibles.</p>';
    return;
  }

  grid.innerHTML = filtered
    .map(
      (prod) => `
      <div class="product-card" onclick="addToCart(${prod.id})">
        <div class="prod-icon">${escapeHtml(prod.icon)}</div>
        <div class="prod-name">${escapeHtml(prod.name)}</div>
        <div class="prod-cat">${escapeHtml(prod.category)}</div>
        <div class="prod-price">${formatMoney(prod.price)}</div>
      </div>
    `
    )
    .join('');
}

document.getElementById('searchInput').addEventListener('input', (e) => {
  searchTerm = e.target.value;
  renderCatalog();
});

document.querySelectorAll('.cat-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.cat-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedCategory = btn.dataset.cat;
    renderCatalog();
  });
});

// ===== COMANDA / CARRITO =====
function addToCart(productId) {
  const product = products.find((p) => p.id === productId);
  if (!product) return;

  const existing = cart.find((item) => item.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      category: product.category,
      price: product.price,
      qty: 1,
      note: ''
    });
  }
  renderCart();
}

function updateQty(index, delta) {
  if (!cart[index]) return;
  cart[index].qty += delta;
  if (cart[index].qty <= 0) {
    cart.splice(index, 1);
  }
  renderCart();
}

function updateNote(index, value) {
  if (cart[index]) {
    cart[index].note = value;
  }
}

function getOrderTotal() {
  return Number(cart.reduce((sum, item) => sum + item.price * item.qty, 0).toFixed(2));
}

function renderCart() {
  const container = document.getElementById('cartItems');
  const checkoutBtn = document.getElementById('checkoutBtn');

  if (cart.length === 0) {
    container.innerHTML =
      '<p class="empty-msg">Selecciona productos del menú para iniciar un pedido.</p>';
    document.getElementById('orderTotal').textContent = '$0.00';
    checkoutBtn.disabled = true;
    return;
  }

  container.innerHTML = cart
    .map(
      (item, idx) => `
      <div class="cart-item">
        <div class="cart-item-top">
          <div class="cart-item-info">
            <div class="cart-item-title">${escapeHtml(item.name)}</div>
            <small>${formatMoney(item.price)} c/u · <strong>${formatMoney(item.price * item.qty)}</strong></small>
          </div>
          <div class="cart-item-controls">
            <button class="qty-btn" onclick="updateQty(${idx}, -1)">-</button>
            <span>${item.qty}</span>
            <button class="qty-btn" onclick="updateQty(${idx}, 1)">+</button>
          </div>
        </div>
        <input
          type="text"
          class="cart-item-note"
          placeholder="Nota (ej. sin azúcar, leche deslactosada)..."
          value="${escapeHtml(item.note)}"
          oninput="updateNote(${idx}, this.value)"
        />
      </div>
    `
    )
    .join('');

  document.getElementById('orderTotal').textContent = formatMoney(getOrderTotal());
  checkoutBtn.disabled = false;
}

document.getElementById('clearCartBtn').addEventListener('click', () => {
  if (cart.length === 0) return;
  cart = [];
  document.getElementById('customerInput').value = '';
  renderCart();
});

// ===== MODAL DE COBRO =====
document.getElementById('checkoutBtn').addEventListener('click', () => {
  currentCheckoutTotal = getOrderTotal();
  if (currentCheckoutTotal <= 0) return;

  document.getElementById('modalTotalAmount').textContent = formatMoney(currentCheckoutTotal);
  selectPaymentMethod('Efectivo');
  document.getElementById('paymentModal').classList.remove('hidden');
});

function selectPaymentMethod(method) {
  selectedPaymentMethod = method;
  document.querySelectorAll('.pay-method-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.method === method);
  });
}

document.querySelectorAll('.pay-method-btn').forEach((btn) => {
  btn.addEventListener('click', () => selectPaymentMethod(btn.dataset.method));
});

document.getElementById('confirmSaleBtn').addEventListener('click', () => {
  const total = currentCheckoutTotal;
  if (total <= 0) return;

  const now = new Date();
  const newOrder = {
    folio: String(folioCounter).padStart(4, '0'),
    date: now.toLocaleDateString('es-MX'),
    time: now.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
    customer: document.getElementById('customerInput').value.trim() || 'Mostrador',
    items: structuredClone(cart),
    total,
    paymentMethod: selectedPaymentMethod
  };

  dailyOrders.unshift(newOrder);
  folioCounter += 1;
  saveData();

  cart = [];
  currentCheckoutTotal = 0;
  document.getElementById('customerInput').value = '';
  renderCart();

  document.getElementById('paymentModal').classList.add('hidden');
  showTicket(newOrder);
});

// ===== TICKET TÉRMICO =====
function showTicket(order) {
  const itemsHtml = order.items
    .map(
      (item) => `
      <div class="ticket-row">
        <span>${item.qty}x ${escapeHtml(item.name)} (${formatMoney(item.price)})</span>
        <span>${formatMoney(item.price * item.qty)}</span>
      </div>
      ${item.note ? `<div class="ticket-note">* ${escapeHtml(item.note)}</div>` : ''}
    `
    )
    .join('');

  document.getElementById('printableArea').innerHTML = `
    <div class="ticket-center">
      <strong>CAFÉ AROMA</strong><br>
      <span>Cafetería de Especialidad</span><br>
      <small>${escapeHtml(order.date)} · ${escapeHtml(order.time)}</small>
    </div>
    <div class="ticket-divider"></div>
    <div><strong>Folio:</strong> #${escapeHtml(order.folio)}</div>
    <div><strong>Cliente:</strong> ${escapeHtml(order.customer)}</div>
    <div><strong>Pago:</strong> ${escapeHtml(order.paymentMethod)}</div>
    <div class="ticket-divider"></div>
    ${itemsHtml}
    <div class="ticket-divider"></div>
    <div class="ticket-row">
      <strong>TOTAL:</strong>
      <strong>${formatMoney(order.total)}</strong>
    </div>
    <div class="ticket-divider"></div>
    <div class="ticket-center">
      <small>¡Gracias por su preferencia!</small>
    </div>
  `;

  document.getElementById('ticketModal').classList.remove('hidden');
}

document.getElementById('printTicketBtn').addEventListener('click', () => {
  window.print();
});

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById(btn.dataset.close).classList.add('hidden');
  });
});

// ===== CORTE DEL DÍA =====
function renderCorte() {
  const totalSales = dailyOrders.reduce((sum, o) => sum + o.total, 0);
  const orderCount = dailyOrders.length;
  const totalItemsSold = dailyOrders.reduce(
    (sum, o) => sum + o.items.reduce((itemSum, i) => itemSum + i.qty, 0),
    0
  );

  const cashSales = dailyOrders
    .filter((o) => o.paymentMethod === 'Efectivo')
    .reduce((sum, o) => sum + o.total, 0);

  const digitalSales = dailyOrders
    .filter((o) => o.paymentMethod !== 'Efectivo')
    .reduce((sum, o) => sum + o.total, 0);

  document.getElementById('kpiTotalSales').textContent = formatMoney(totalSales);
  document.getElementById('kpiOrderCount').textContent = orderCount;
  document.getElementById('kpiItemsCount').textContent = totalItemsSold;
  document.getElementById('kpiCash').textContent = formatMoney(cashSales);
  document.getElementById('kpiDigital').textContent = formatMoney(digitalSales);
  document.getElementById('breakdownGrandTotal').textContent = formatMoney(totalSales);

  const breakdownContainer = document.getElementById('ticketBreakdownList');
  if (dailyOrders.length === 0) {
    breakdownContainer.innerHTML =
      '<p class="empty-msg">Aún no hay tickets registrados hoy. Al cobrar un pedido aparecerá aquí su desglose.</p>';
  } else {
    breakdownContainer.innerHTML = dailyOrders
      .map((o, idx) => {
        const linesHtml = o.items
          .map(
            (item) => `
            <div class="ticket-item-line">
              <span>${item.qty} × ${escapeHtml(item.name)} <small>(${formatMoney(item.price)} c/u)</small></span>
              <strong>${formatMoney(item.price * item.qty)}</strong>
            </div>
            ${item.note ? `<div class="ticket-item-note-text">Nota: ${escapeHtml(item.note)}</div>` : ''}
          `
          )
          .join('');

        return `
          <div class="ticket-card-item">
            <div class="ticket-card-header">
              <div>
                <strong>Ticket #${escapeHtml(o.folio)}</strong> · <span class="ticket-meta-info">${escapeHtml(o.time)} · ${escapeHtml(o.customer)}</span>
              </div>
              <div class="ticket-card-actions">
                <span class="badge badge-active">${escapeHtml(o.paymentMethod)}</span>
                <button class="action-icon-btn" title="Ver/Imprimir Ticket" onclick="viewOrderTicket(${idx})">🧾</button>
                <button class="action-icon-btn" title="Anular Ticket" onclick="deleteOrder(${idx})">🗑️</button>
              </div>
            </div>
            <div class="ticket-card-items">
              ${linesHtml}
            </div>
            <div class="ticket-card-footer">
              <span>Total Ticket #${escapeHtml(o.folio)}</span>
              <strong>${formatMoney(o.total)}</strong>
            </div>
          </div>
        `;
      })
      .join('');
  }

  const soldMap = {};
  dailyOrders.forEach((order) => {
    order.items.forEach((item) => {
      if (!soldMap[item.name]) {
        soldMap[item.name] = {
          name: item.name,
          category: item.category,
          qty: 0,
          revenue: 0
        };
      }
      soldMap[item.name].qty += item.qty;
      soldMap[item.name].revenue += item.price * item.qty;
    });
  });

  const soldList = Object.values(soldMap).sort((a, b) => b.qty - a.qty);
  const soldBody = document.getElementById('soldProductsBody');

  soldBody.innerHTML =
    soldList.length === 0
      ? '<tr><td colspan="4" class="text-center">Aún no hay productos vendidos hoy.</td></tr>'
      : soldList
          .map(
            (p) => `
          <tr>
            <td><strong>${escapeHtml(p.name)}</strong></td>
            <td>${escapeHtml(p.category)}</td>
            <td class="text-right">${p.qty}</td>
            <td class="text-right">${formatMoney(p.revenue)}</td>
          </tr>
        `
          )
          .join('');

  document.getElementById('soldTotalQty').textContent = totalItemsSold;
  document.getElementById('soldTotalAmount').textContent = formatMoney(totalSales);
}

function viewOrderTicket(index) {
  if (dailyOrders[index]) showTicket(dailyOrders[index]);
}

function deleteOrder(index) {
  const order = dailyOrders[index];
  if (!order) return;
  if (!confirm(`¿Anular el ticket #${order.folio} por ${formatMoney(order.total)}?`)) return;
  dailyOrders.splice(index, 1);
  saveData();
  renderCorte();
  showToast(`Ticket #${order.folio} anulado`);
}

// Imprimir Corte del Día
document.getElementById('printCorteBtn').addEventListener('click', () => {
  const totalSales = dailyOrders.reduce((sum, o) => sum + o.total, 0);
  const cashSales = dailyOrders
    .filter((o) => o.paymentMethod === 'Efectivo')
    .reduce((sum, o) => sum + o.total, 0);
  const digitalSales = dailyOrders
    .filter((o) => o.paymentMethod !== 'Efectivo')
    .reduce((sum, o) => sum + o.total, 0);

  const ticketsHtml =
    dailyOrders.length === 0
      ? '<div>Sin tickets hoy</div>'
      : dailyOrders
          .map((o) => {
            const itemsText = o.items
              .map(
                (i) =>
                  `<div class="ticket-row"><span>${i.qty}x ${escapeHtml(i.name)}</span><span>${formatMoney(i.price * i.qty)}</span></div>`
              )
              .join('');
            return `
              <div class="ticket-divider"></div>
              <div><strong>Ticket #${escapeHtml(o.folio)}</strong> (${escapeHtml(o.time)} - ${escapeHtml(o.paymentMethod)})</div>
              ${itemsText}
              <div class="ticket-row"><strong>Subtotal #${escapeHtml(o.folio)}:</strong><strong>${formatMoney(o.total)}</strong></div>
            `;
          })
          .join('');

  document.getElementById('printableArea').innerHTML = `
    <div class="ticket-center">
      <strong>DESGLOSE POR TICKET</strong><br>
      <span>CAFÉ AROMA</span><br>
      <small>${new Date().toLocaleString('es-MX')}</small>
    </div>
    ${ticketsHtml}
    <div class="ticket-divider"></div>
    <div class="ticket-row"><span>Total Tickets:</span><strong>${dailyOrders.length}</strong></div>
    <div class="ticket-row"><span>Efectivo:</span><span>${formatMoney(cashSales)}</span></div>
    <div class="ticket-row"><span>Tarjeta/Transf.:</span><span>${formatMoney(digitalSales)}</span></div>
    <div class="ticket-divider"></div>
    <div class="ticket-row"><strong>SUMA TOTAL:</strong><strong>${formatMoney(totalSales)}</strong></div>
  `;

  document.getElementById('ticketModal').classList.remove('hidden');
});

// Generar PDF Estilizado al Cerrar Día
function generateDailySalesPdf() {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    showToast('No se encontró la librería PDF. Verifica tu conexión.', true);
    return false;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  const todayISO = new Date().toISOString().slice(0, 10);

  const C_PRIMARY = [92, 58, 33];      // #5c3a21 (Café Espresso)
  const C_ACCENT = [200, 125, 75];     // #c87d4b (Caramelo)
  const C_TEXT = [43, 33, 24];         // #2b2118
  const C_MUTED = [120, 106, 94];      // #786a5e
  const C_BORDER = [228, 220, 211];    // #e4dcd3
  const C_BG_ALT = [250, 247, 243];    // #faf7f3
  const C_ACCENT_BG = [245, 239, 231]; // #f5efe7

  const totalSales = dailyOrders.reduce((sum, o) => sum + o.total, 0);
  const orderCount = dailyOrders.length;
  const totalItemsSold = dailyOrders.reduce(
    (sum, o) => sum + o.items.reduce((itemSum, i) => itemSum + i.qty, 0),
    0
  );
  const cashSales = dailyOrders
    .filter((o) => o.paymentMethod === 'Efectivo')
    .reduce((sum, o) => sum + o.total, 0);
  const digitalSales = dailyOrders
    .filter((o) => o.paymentMethod !== 'Efectivo')
    .reduce((sum, o) => sum + o.total, 0);

  // 1. Encabezado editorial
  doc.setFillColor(...C_ACCENT);
  doc.rect(margin, 15, 2.5, 18, 'F');

  doc.setTextColor(...C_PRIMARY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('CAFÉ AROMA', margin + 6, 22);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...C_MUTED);
  doc.text('Reporte de Corte de Caja Diario', margin + 6, 27.5);

  doc.setFontSize(8.5);
  doc.text(`Cierre de turno: ${new Date().toLocaleString('es-MX')}`, margin + 6, 32.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...C_TEXT);
  doc.text(`CORTE #${todayISO.replace(/-/g, '')}`, pageWidth - margin, 22, { align: 'right' });

  doc.setDrawColor(...C_BORDER);
  doc.setLineWidth(0.4);
  doc.line(margin, 38, pageWidth - margin, 38);

  // 2. Tarjetas KPI
  const kpis = [
    { label: 'SUMA TOTAL DEL DÍA', value: formatMoney(totalSales), highlight: true },
    { label: 'TICKETS EMITIDOS', value: String(orderCount), highlight: false },
    { label: 'ARTÍCULOS', value: String(totalItemsSold), highlight: false },
    { label: 'EFECTIVO EN CAJA', value: formatMoney(cashSales), highlight: false },
    { label: 'TARJETA / TRANSF.', value: formatMoney(digitalSales), highlight: false }
  ];

  const gap = 3;
  const cardWidth = (contentWidth - gap * (kpis.length - 1)) / kpis.length;
  const cardY = 43;
  const cardHeight = 19;

  kpis.forEach((kpi, idx) => {
    const x = margin + idx * (cardWidth + gap);
    doc.setFillColor(...(kpi.highlight ? C_ACCENT_BG : C_BG_ALT));
    doc.setDrawColor(...(kpi.highlight ? C_ACCENT : C_BORDER));
    doc.setLineWidth(kpi.highlight ? 0.5 : 0.3);
    doc.roundedRect(x, cardY, cardWidth, cardHeight, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(...(kpi.highlight ? C_ACCENT : C_MUTED));
    doc.text(kpi.label, x + 2.8, cardY + 6.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.8);
    doc.setTextColor(...(kpi.highlight ? C_PRIMARY : C_TEXT));
    doc.text(kpi.value, x + 2.8, cardY + 14.5);
  });

  // Agrupación de productos
  const soldMap = {};
  dailyOrders.forEach((order) => {
    order.items.forEach((item) => {
      if (!soldMap[item.name]) {
        soldMap[item.name] = { name: item.name, category: item.category, qty: 0, revenue: 0 };
      }
      soldMap[item.name].qty += item.qty;
      soldMap[item.name].revenue += item.price * item.qty;
    });
  });
  const soldList = Object.values(soldMap).sort((a, b) => b.qty - a.qty);

  if (typeof doc.autoTable === 'function') {
    let currentY = cardY + cardHeight + 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...C_PRIMARY);
    doc.text('1. Resumen de Productos Vendidos', margin, currentY);

    doc.autoTable({
      startY: currentY + 3,
      head: [['PRODUCTO', 'CATEGORÍA', 'CANTIDAD', 'SUBTOTAL']],
      body: soldList.map((p) => [p.name, p.category, String(p.qty), formatMoney(p.revenue)]),
      foot: [['SUMA TOTAL DE PRODUCTOS', '', String(totalItemsSold), formatMoney(totalSales)]],
      theme: 'plain',
      headStyles: {
        fillColor: C_BG_ALT,
        textColor: C_MUTED,
        fontStyle: 'bold',
        fontSize: 7.5,
        cellPadding: { top: 2.8, bottom: 2.8, left: 3, right: 3 },
        lineWidth: { bottom: 0.5 },
        lineColor: C_PRIMARY
      },
      bodyStyles: {
        fontSize: 8.5,
        textColor: C_TEXT,
        cellPadding: { top: 2.5, bottom: 2.5, left: 3, right: 3 },
        lineWidth: { bottom: 0.2 },
        lineColor: C_BORDER
      },
      footStyles: {
        fillColor: C_BG_ALT,
        textColor: C_PRIMARY,
        fontStyle: 'bold',
        fontSize: 8.5,
        cellPadding: { top: 3, bottom: 3, left: 3, right: 3 },
        lineWidth: { top: 0.5, bottom: 0.5 },
        lineColor: C_BORDER
      },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 68 },
        1: { textColor: C_MUTED, cellWidth: 54 },
        2: { halign: 'right', cellWidth: 26 },
        3: { halign: 'right', fontStyle: 'bold', cellWidth: 40 }
      },
      didParseCell: (data) => {
        if ((data.section === 'head' || data.section === 'foot') && (data.column.index === 2 || data.column.index === 3)) {
          data.cell.styles.halign = 'right';
        }
      },
      margin: { left: margin, right: margin }
    });

    currentY = doc.lastAutoTable.finalY + 10;
    if (currentY > pageHeight - 45) {
      doc.addPage();
      currentY = 20;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...C_PRIMARY);
    doc.text('2. Desglose por Ticket', margin, currentY);

    const ticketRows = [...dailyOrders].reverse().map((o) => {
      const itemsText = o.items
        .map(
          (i) =>
            `${i.qty} × ${i.name} (${formatMoney(i.price)} c/u) — ${formatMoney(i.price * i.qty)}${
              i.note ? `\n   Nota: ${i.note}` : ''
            }`
        )
        .join('\n');
      return [`#${o.folio}\n${o.time}`, `${o.customer}\n[${o.paymentMethod}]`, itemsText, formatMoney(o.total)];
    });

    doc.autoTable({
      startY: currentY + 3,
      head: [['FOLIO / HORA', 'CLIENTE / PAGO', 'DETALLE DEL CONSUMO', 'TOTAL']],
      body: ticketRows,
      foot: [['SUMA TOTAL DE TODOS LOS TICKETS', '', `${orderCount} tickets emitidos`, formatMoney(totalSales)]],
      theme: 'plain',
      headStyles: {
        fillColor: C_BG_ALT,
        textColor: C_MUTED,
        fontStyle: 'bold',
        fontSize: 7.5,
        cellPadding: { top: 2.8, bottom: 2.8, left: 3, right: 3 },
        lineWidth: { bottom: 0.5 },
        lineColor: C_PRIMARY
      },
      bodyStyles: {
        fontSize: 8.2,
        textColor: C_TEXT,
        valign: 'top',
        cellPadding: { top: 2.8, bottom: 2.8, left: 3, right: 3 },
        lineWidth: { bottom: 0.25 },
        lineColor: C_BORDER
      },
      footStyles: {
        fillColor: C_PRIMARY,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8.8,
        cellPadding: { top: 3.5, bottom: 3.5, left: 3, right: 3 }
      },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 26 },
        1: { cellWidth: 36 },
        2: { cellWidth: 96 },
        3: { halign: 'right', fontStyle: 'bold', cellWidth: 30 }
      },
      didParseCell: (data) => {
        if ((data.section === 'head' || data.section === 'foot') && data.column.index === 3) {
          data.cell.styles.halign = 'right';
        }
      },
      margin: { left: margin, right: margin }
    });

    let signY = doc.lastAutoTable.finalY + 20;
    if (signY > pageHeight - 24) {
      doc.addPage();
      signY = 30;
    }

    doc.setDrawColor(...C_BORDER);
    doc.setLineWidth(0.4);
    doc.line(margin + 12, signY, margin + 76, signY);
    doc.line(pageWidth - margin - 76, signY, pageWidth - margin - 12, signY);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...C_TEXT);
    doc.text('ENTREGA (CAJERO / TURNO)', margin + 44, signY + 4.5, { align: 'center' });
    doc.text('RECIBE (SUPERVISOR / GERENCIA)', pageWidth - margin - 44, signY + 4.5, { align: 'center' });
  }

  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...C_BORDER);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 14, pageWidth - margin, pageHeight - 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...C_MUTED);
    doc.text(`Café Aroma · Corte de Caja (${todayISO})`, margin, pageHeight - 9.5);
    doc.text(`Página ${i} de ${totalPages}`, pageWidth - margin, pageHeight - 9.5, { align: 'right' });
  }

  const fileName = `corte_cafe_aroma_${todayISO}.pdf`;
  try {
    doc.save(fileName);
  } catch {
    window.open(doc.output('bloburl'), '_blank');
  }

  return true;
}

document.getElementById('closeDayBtn').addEventListener('click', () => {
  if (dailyOrders.length === 0) {
    showToast('La caja ya se encuentra en $0.00', true);
    return;
  }

  const pdfGenerated = generateDailySalesPdf();
  if (!pdfGenerated) return;

  if (
    confirm(
      'Se generó el PDF con todo el desglose de ventas. ¿Deseas reiniciar la caja a $0.00 para el siguiente día?'
    )
  ) {
    dailyOrders = [];
    folioCounter = 1;
    saveData();
    renderCorte();
    showToast('Caja reiniciada a $0.00');
  }
});

// ===== CRUD DE PRODUCTOS =====
document.querySelectorAll('.icon-opt').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.icon-opt').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('prodIcon').value = btn.dataset.icon;
  });
});

document.getElementById('productForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const id = document.getElementById('prodId').value;
  const name = document.getElementById('prodName').value.trim();
  const category = document.getElementById('prodCategory').value;
  const price = parseFloat(document.getElementById('prodPrice').value);
  const icon = document.getElementById('prodIcon').value;

  if (!name || Number.isNaN(price) || price <= 0) return;

  if (id) {
    const index = products.findIndex((p) => p.id === Number(id));
    if (index !== -1) {
      products[index] = { ...products[index], name, category, price, icon };
    }
    showToast(`"${name}" actualizado`);
  } else {
    const newId = products.length > 0 ? Math.max(...products.map((p) => p.id)) + 1 : 1;
    products.push({ id: newId, name, category, price, icon, active: true });
    showToast(`"${name}" agregado al menú`);
  }

  saveData();
  resetProductForm();
  renderCrudTable();
  renderCatalog();
});

function editProduct(id) {
  const prod = products.find((p) => p.id === id);
  if (!prod) return;

  document.getElementById('formTitle').textContent = 'Editar Producto';
  document.getElementById('prodId').value = prod.id;
  document.getElementById('prodName').value = prod.name;
  document.getElementById('prodCategory').value = prod.category;
  document.getElementById('prodPrice').value = prod.price;
  document.getElementById('prodIcon').value = prod.icon;

  document.querySelectorAll('.icon-opt').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.icon === prod.icon);
  });

  document.getElementById('saveProdBtn').textContent = 'Actualizar Producto';
  document.getElementById('cancelEditBtn').classList.remove('hidden');
  document.getElementById('prodName').focus();
}

function quickUpdatePrice(id, newValue) {
  const newPrice = parseFloat(newValue);
  const prod = products.find((p) => p.id === id);
  if (!prod || Number.isNaN(newPrice) || newPrice <= 0) {
    renderCrudTable();
    showToast('Ingresa un precio válido mayor a $0', true);
    return;
  }

  if (prod.price !== newPrice) {
    prod.price = newPrice;
    saveData();
    renderCatalog();
    showToast(`Precio de "${prod.name}" actualizado a ${formatMoney(newPrice)}`);
  }
}

function resetProductForm() {
  document.getElementById('productForm').reset();
  document.getElementById('prodId').value = '';
  document.getElementById('prodIcon').value = '☕';
  document.getElementById('formTitle').textContent = 'Agregar Nuevo Producto';
  document.getElementById('saveProdBtn').textContent = 'Guardar Producto';
  document.getElementById('cancelEditBtn').classList.add('hidden');
  document.querySelectorAll('.icon-opt').forEach((btn, i) => {
    btn.classList.toggle('active', i === 0);
  });
}

document.getElementById('cancelEditBtn').addEventListener('click', resetProductForm);

function toggleProductStatus(id) {
  const prod = products.find((p) => p.id === id);
  if (!prod) return;
  prod.active = !prod.active;
  saveData();
  renderCrudTable();
  renderCatalog();
  showToast(`"${prod.name}" marcado como ${prod.active ? 'Disponible' : 'Agotado'}`);
}

function deleteProduct(id) {
  const prod = products.find((p) => p.id === id);
  if (!prod) return;
  if (!confirm(`¿Eliminar permanentemente "${prod.name}" del catálogo?`)) return;

  products = products.filter((p) => p.id !== id);
  saveData();
  renderCrudTable();
  renderCatalog();
  showToast(`"${prod.name}" eliminado`);
}

function renderCrudTable() {
  const filter = document.getElementById('crudSearchInput').value.toLowerCase();
  const tbody = document.getElementById('crudTableBody');

  const filtered = products.filter(
    (p) => p.name.toLowerCase().includes(filter) || p.category.toLowerCase().includes(filter)
  );

  tbody.innerHTML = filtered
    .map(
      (p) => `
      <tr>
        <td style="font-size: 1.3rem;">${escapeHtml(p.icon)}</td>
        <td><strong>${escapeHtml(p.name)}</strong></td>
        <td>${escapeHtml(p.category)}</td>
        <td class="text-right">
          <div class="inline-price-wrap">
            <span>$</span>
            <input
              type="number"
              class="inline-price-input"
              step="0.50"
              min="1"
              value="${p.price.toFixed(2)}"
              onchange="quickUpdatePrice(${p.id}, this.value)"
              title="Haz clic para cambiar el precio"
            />
          </div>
        </td>
        <td class="text-center">
          <button
            type="button"
            class="status-pill-btn ${p.active ? 'active' : 'inactive'}"
            onclick="toggleProductStatus(${p.id})"
            title="Clic para activar o pausar en el menú"
          >
            ${p.active ? '● Disponible' : '○ Agotado'}
          </button>
        </td>
        <td class="text-center">
          <button class="action-icon-btn" title="Editar detalles" onclick="editProduct(${p.id})">✏️</button>
          <button class="action-icon-btn" title="Eliminar producto" onclick="deleteProduct(${p.id})">🗑️</button>
        </td>
      </tr>
    `
    )
    .join('');
}

document.getElementById('crudSearchInput').addEventListener('input', renderCrudTable);

// ===== GUARDAR Y CARGAR RESPALDO =====
document.getElementById('exportMenuBtn').addEventListener('click', () => {
  if (products.length === 0) {
    showToast('No hay productos para respaldar', true);
    return;
  }

  const blob = new Blob([JSON.stringify(products, null, 2)], { type: 'application/json;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `respaldo_menu_${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
  showToast('Respaldo del menú descargado');
});

const importMenuFile = document.getElementById('importMenuFile');
document.getElementById('importMenuBtn').addEventListener('click', () => {
  importMenuFile.value = '';
  importMenuFile.click();
});

importMenuFile.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const parsed = JSON.parse(event.target.result);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        showToast('El archivo seleccionado no es un respaldo válido', true);
        return;
      }

      const normalized = parsed
        .filter((item) => item && typeof item.name === 'string' && !Number.isNaN(Number(item.price)))
        .map((item, idx) => ({
          id: Number(item.id) || idx + 1,
          name: item.name.trim(),
          category: VALID_CATEGORIES.includes(item.category) ? item.category : 'Comida',
          price: Math.max(1, Number(item.price)),
          icon: typeof item.icon === 'string' && item.icon.trim() ? item.icon.trim() : '☕',
          active: item.active !== false
        }));

      if (normalized.length === 0) {
        showToast('No se encontraron productos válidos en el archivo', true);
        return;
      }

      if (!confirm(`Se cargarán ${normalized.length} productos del respaldo. ¿Continuar?`)) return;

      products = normalized;
      saveData();
      resetProductForm();
      renderCrudTable();
      renderCatalog();
      showToast(`Menú actualizado (${normalized.length} productos)`);
    } catch {
      showToast('No se pudo leer el archivo de respaldo', true);
    }
  };
  reader.readAsText(file, 'UTF-8');
});

// ===== INICIALIZACIÓN =====
updateHeaderDate();
renderCatalog();
renderCart();