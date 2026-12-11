import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import './customer.css';
import './customer-invoice.css';

const money = value => `₡${Number(value || 0).toLocaleString('es-CR')}`;
const dateTime = value => value ? new Date(value).toLocaleString('es-CR', { dateStyle: 'full', timeStyle: 'short' }) : 'Fecha no disponible';

export default function CustomerDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    let active = true;
    const load = () => fetch('/api/customer/dashboard', { credentials: 'include' })
      .then(response => { if (!response.ok) throw new Error('No se pudo cargar tu cuenta.'); return response.json(); })
      .then(result => { if (active) { setData(result); setError(''); } })
      .catch(reason => { if (active) setError(reason.message); });
    load();
    const timer = window.setInterval(load, 15000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  if (error) return <main className="customer-dashboard"><p className="customer-access__error">{error}</p><Link to="/cuenta/acceso">Volver al acceso</Link></main>;
  if (!data) return <main className="customer-dashboard"><p>Cargando tu cuenta...</p></main>;

  return <main className="customer-dashboard">
    <header><Link to="/" className="customer-access__brand">DROP ZONE CR</Link><Link to="/catalogo">Seguir comprando</Link></header>
    <section className="customer-dashboard__hero"><span>DROP ZONE CLUB</span><h1>Hola, {data.user.name}</h1><p>Tus compras ahora tienen recompensa.</p></section>
    <div className="customer-dashboard__grid">
      <article><small>MEMBRESÍA</small><h2>{data.membership.tier}</h2><p>{data.membership.points} puntos acumulados</p></article>
      <article><small>CUPONES DISPONIBLES</small><h2>{data.coupons.length}</h2><p>Beneficios listos para usar</p></article>
      <article className="customer-dashboard__wide"><small>MIS PEDIDOS Y FACTURAS</small>
        {data.orders.length ? data.orders.map(order => <button type="button" className="customer-order" key={order.id} onClick={() => setSelectedOrder(order)}>
          <strong>{order.code}<small>Factura: {order.invoiceNumber || 'generándose'}</small></strong>
          <span>{order.status}<small>Pago: {order.paymentStatus || 'Pendiente'}</small></span>
          <b>{money(order.totalCRC)}</b>
        </button>) : <p>Aún no tenés compras registradas en tu cuenta.</p>}
      </article>
    </div>
    {selectedOrder && <div className="customer-invoice-backdrop" role="presentation" onClick={event => { if (event.target === event.currentTarget) setSelectedOrder(null); }}>
      <section className="customer-invoice" role="dialog" aria-modal="true" aria-labelledby="customer-invoice-title">
        <div className="customer-invoice__header"><div><small>COMPROBANTE COMERCIAL INTERNO</small><h2 id="customer-invoice-title">{selectedOrder.invoiceNumber || 'Factura generándose'}</h2><p>{dateTime(selectedOrder.createdAt)}</p></div><button type="button" className="customer-invoice__close" onClick={() => setSelectedOrder(null)} aria-label="Cerrar factura">×</button></div>
        <div className="customer-invoice__status"><span>Pedido <b>{selectedOrder.status}</b></span><span>Pago <b>{selectedOrder.paymentStatus || 'Pendiente'}</b></span><span>Total <b>{money(selectedOrder.totalCRC)}</b></span></div>
        <h3>Detalle del pedido</h3>
        <div className="customer-invoice__items">{(selectedOrder.items || []).map((item, index) => <div key={`${item.productName}-${index}`}><span><b>{item.productName}</b><small>{item.quantity} × {money(item.unitPriceCRC)}</small></span><strong>{money(item.lineTotalCRC)}</strong></div>)}</div>
        {!selectedOrder.items?.length && <p className="customer-invoice__muted">El detalle se está preparando.</p>}
        <p className="customer-invoice__live">Esta información se actualiza automáticamente. Si el administrador cambia el pago o el estado del pedido, aquí aparecerá el cambio.</p>
      </section>
    </div>}
  </main>;
}
