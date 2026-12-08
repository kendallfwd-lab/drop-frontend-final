import { useEffect, useState } from 'react';
import { CheckCircle2, Clock3, PackageSearch, Truck } from 'lucide-react';
import { getDropZoneTracking } from '../../admin/integrations/storefrontOrderClient.js';
import { formatCRC } from '../../cart/cart.js';
import '../tracking.css';

const steps = ['PENDING_PREPARATION', 'PREPARING', 'READY_FOR_DISPATCH', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED'];
const labels = { PENDING_PREPARATION: 'Pedido recibido', PREPARING: 'En revisión', READY_FOR_DISPATCH: 'Preparando pedido', IN_TRANSIT: 'En camino', OUT_FOR_DELIVERY: 'Próximo a entrega', DELIVERED: 'Entregado' };

export default function TrackingPage() {
  const initial = new URLSearchParams(location.search).get('token') || '';
  const [token, setToken] = useState(initial);
  const [loadedToken, setLoadedToken] = useState('');
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const lookup = async (value) => {
    if (!value.trim()) { setError('Ingresá el código seguro de seguimiento.'); return; }
    setLoading(true); setError('');
    try { setOrder(await getDropZoneTracking(value.trim())); setLoadedToken(value.trim()); }
    catch (e) { setOrder(null); setLoadedToken(''); setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (initial) lookup(initial); }, []);
  const orderCode = order?.code;
  useEffect(() => {
    if (!loadedToken || !orderCode) return undefined;
    let active = true;
    const refresh = async () => { try { const updated = await getDropZoneTracking(loadedToken); if (active) setOrder(updated); } catch (e) { if (active) setError(e.message); } };
    const refreshWhenVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    const interval = window.setInterval(refreshWhenVisible, 60000);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => { active = false; window.clearInterval(interval); document.removeEventListener('visibilitychange', refreshWhenVisible); };
  }, [loadedToken, orderCode]);

  const currentIndex = order ? steps.indexOf(order.logisticsStatus) : -1;
  const trackingStatus = order?.trackingStatus;
  return <main className="tracking-page">
    <section className="tracking-hero">
      <span><PackageSearch size={18} /> DROP ZONE LOGISTICS</span>
      <h1>¿Dónde está tu pedido?</h1>
      <p>Consultá el progreso mediante el código seguro que recibiste al registrar el pedido.</p>
      <form onSubmit={(e) => { e.preventDefault(); lookup(token); }}>
        <label>Código seguro<input value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" placeholder="Pegá aquí tu código" /></label>
        <button className="button" disabled={loading}>{loading ? 'Consultando…' : 'Consultar pedido'}</button>
      </form>
      {error && <p className="tracking-error" role="alert">{error}</p>}
    </section>
    {order && <section className="tracking-result" aria-live="polite">
      <header><div><small>Pedido</small><h2>{order.code}</h2><p>{order.invoiceNumber ? `Factura interna ${order.invoiceNumber}` : 'Referencia de facturación pendiente'}</p></div><div className="tracking-status"><Truck size={20} /><b>{trackingStatus?.label || order.logisticsLabel}</b></div></header>
      {trackingStatus && <div className="tracking-estimate"><div><small>{trackingStatus.confirmed ? 'ESTADO CONFIRMADO' : 'ESTADO ESTIMADO'}</small><b>{trackingStatus.label}</b></div><p>{trackingStatus.message}</p><div className="tracking-progress"><span style={{ width: `${trackingStatus.progress}%` }} /></div></div>}
      <ol className="tracking-timeline">{steps.map((step, index) => { const event = order.events.find((item) => item.status === step); const done = index <= currentIndex; return <li className={done ? 'done' : ''} key={step}><span>{done ? <CheckCircle2 /> : <Clock3 />}</span><div><b>{event?.description || labels[step]}</b>{event && <small>{new Date(event.eventTimestamp).toLocaleString('es-CR')}</small>}</div></li>; })}</ol>
      <div className="tracking-products">{order.items.map((item, index) => <article key={`${item.productName}-${index}`}>{item.image && <img src={item.image} alt="" />}<div><b>{item.productName}</b><small>Cantidad: {item.quantity}</small></div><strong>{formatCRC(Number(item.unitPriceCRC) * Number(item.quantity))}</strong></article>)}</div>
      <footer><span>Total registrado</span><strong>{formatCRC(order.totalCRC)}</strong></footer>
    </section>}
  </main>;
}
