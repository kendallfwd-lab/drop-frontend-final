import { useEffect, useState } from 'react';
import { Check, Eye, RefreshCw, Truck } from 'lucide-react';
import { adminRequest } from '../api/adminApi.js';

const labels={PENDING_PREPARATION:'Pendiente de preparación',PREPARING:'Preparando',READY_FOR_DISPATCH:'Listo para enviar',IN_TRANSIT:'En camino',OUT_FOR_DELIVERY:'En reparto',DELIVERED:'Entregado',DELIVERY_FAILED:'Entrega fallida',RETURNED:'Devuelto'};
const transitions={PENDING_PREPARATION:['PREPARING'],PREPARING:['READY_FOR_DISPATCH'],READY_FOR_DISPATCH:['IN_TRANSIT'],IN_TRANSIT:['OUT_FOR_DELIVERY','DELIVERED','DELIVERY_FAILED'],OUT_FOR_DELIVERY:['DELIVERED','DELIVERY_FAILED'],DELIVERY_FAILED:['IN_TRANSIT','RETURNED']};
const statuses=Object.keys(labels);

export default function DeliveriesPanel(){
 const[items,setItems]=useState([]);const[operators,setOperators]=useState([]);const[selected,setSelected]=useState(null);
 const[search,setSearch]=useState('');const[statusFilter,setStatusFilter]=useState('');const[assignedFilter,setAssignedFilter]=useState('');
 const[viewMode,setViewMode]=useState('table');
 const[incidentType,setIncidentType]=useState('');const[publicDescription,setPublicDescription]=useState('');const[internalNotes,setInternalNotes]=useState('');
 const[loading,setLoading]=useState(true);const[busy,setBusy]=useState(false);const[error,setError]=useState('');const[notice,setNotice]=useState('');
 const load=async(filters={})=>{
  setLoading(true);setError('');
  try{
   const params=new URLSearchParams();
   if(filters.status)params.set('status',filters.status);
   if(filters.assignedTo)params.set('assignedTo',filters.assignedTo);
   if(filters.search)params.set('search',filters.search);
   const query=params.size?`?${params}`:'';
   const[data,operatorData]=await Promise.all([adminRequest(`/logistics/shipments${query}`),adminRequest('/logistics/operators')]);
   setItems(data.items||[]);setOperators(operatorData.items||[]);
  }catch(e){setError(e.message)}finally{setLoading(false)}
 };
 useEffect(()=>{load()},[]);
 const counts=statuses.slice(0,4).map(status=>({status,count:items.filter(item=>item.logisticsStatus===status).length}));
 const updateStatus=async(item,status)=>{
  setBusy(true);setError('');setNotice('');
  try{await adminRequest(`/logistics/shipments/${item.id}/status`,{method:'PATCH',body:JSON.stringify({status,version:item.version})});setNotice(`Entrega ${item.orderCode}: ${labels[status]}.`);await load({status:statusFilter,assignedTo:assignedFilter,search})}
  catch(e){setError(e.message)}finally{setBusy(false)}
 };
 const assign=async(item,value)=>{
  setBusy(true);setError('');setNotice('');
  try{
   const result=await adminRequest(`/logistics/shipments/${item.id}/assignment`,{method:'PATCH',body:JSON.stringify({assignedUserId:value||null,version:item.version})});
   setNotice('Responsable actualizado.');await load({status:statusFilter,assignedTo:assignedFilter,search});
   if(selected?.id===item.id)openShipment(item.id);
   return result;
  }catch(e){setError(e.message)}finally{setBusy(false)}
 };
 const openShipment=async id=>{
  setBusy(true);setError('');
  try{const data=await adminRequest(`/logistics/shipments/${id}`);setSelected(data.shipment)}
  catch(e){setError(e.message)}finally{setBusy(false)}
 };
 const createIncident=async event=>{
  event.preventDefault();if(!selected)return;
  setBusy(true);setError('');setNotice('');
  try{
   await adminRequest(`/logistics/shipments/${selected.id}/incidents`,{method:'POST',body:JSON.stringify({incidentType,publicDescription,internalNotes})});
   setIncidentType('');setPublicDescription('');setInternalNotes('');setNotice('Incidencia registrada y auditada.');
   await openShipment(selected.id);await load({status:statusFilter,assignedTo:assignedFilter,search});
  }catch(e){setError(e.message)}finally{setBusy(false)}
 };
 const resolveIncident=async incident=>{
  setBusy(true);setError('');setNotice('');
  try{
   await adminRequest(`/logistics/incidents/${incident.id}/resolve`,{method:'PATCH',body:JSON.stringify({})});
   setNotice('Incidencia resuelta.');await openShipment(selected.id);await load({status:statusFilter,assignedTo:assignedFilter,search});
  }catch(e){setError(e.message)}finally{setBusy(false)}
 };
 return <>
  <section className="dz-kpis dz-delivery-kpis">{counts.map(item=><article className="dz-kpi" key={item.status}><span>{labels[item.status]}</span><b className="dz-kpi-value">{item.count}</b></article>)}</section>
  <section className="dz-panel dz-resource-panel">
   <div className="dz-table-toolbar"><div><b>Entregas</b><small>{items.length} pedidos sincronizados con MySQL</small></div><div className="dz-delivery-view-actions"><button className="dz-filter-btn" aria-pressed={viewMode==='table'} onClick={()=>setViewMode('table')}>Tabla</button><button className="dz-filter-btn" aria-pressed={viewMode==='board'} onClick={()=>setViewMode('board')}>Kanban</button><button className="dz-filter-btn" onClick={()=>load({status:statusFilter,assignedTo:assignedFilter,search})} disabled={loading}><RefreshCw size={14}/> Actualizar</button></div></div>
   <form className="dz-delivery-filters" onSubmit={event=>{event.preventDefault();load({status:statusFilter,assignedTo:assignedFilter,search})}}>
    <input aria-label="Buscar pedido o cliente" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Buscar por pedido, factura o cliente"/>
    <select aria-label="Filtrar por estado" value={statusFilter} onChange={event=>setStatusFilter(event.target.value)}><option value="">Todos los estados</option>{statuses.map(status=><option key={status} value={status}>{labels[status]}</option>)}</select>
    <select aria-label="Filtrar por responsable" value={assignedFilter} onChange={event=>setAssignedFilter(event.target.value)}><option value="">Todos los responsables</option>{operators.map(operator=><option key={operator.id} value={operator.id}>{operator.name}</option>)}</select>
    <button className="dz-secondary-btn" disabled={loading}>Filtrar</button>
   </form>
   {error&&<div className="dz-error-banner" role="alert">{error}</div>}{notice&&<div className="dz-success-banner" role="status">{notice}</div>}
   {loading?<div className="dz-empty">Cargando entregas…</div>:viewMode==='board'?<div className="dz-delivery-board">{statuses.map(status=><section className="dz-delivery-board__column" key={status}><header><b>{labels[status]}</b><span>{items.filter(item=>item.logisticsStatus===status).length}</span></header>{items.filter(item=>item.logisticsStatus===status).map(item=><article key={item.id} className="dz-delivery-board__card"><b>{item.orderCode}</b><small>{item.customerName} · {item.itemSummary||'Sin productos'}</small><small>{item.assignedUser||'Sin responsable'} · {item.paymentStatus||'Pago pendiente'}</small>{item.openIncidents>0&&<small className="dz-delivery-board__incident">{item.openIncidents} incidencia(s) abierta(s)</small>}<div className="dz-delivery-actions"><button className="dz-secondary-btn" onClick={()=>openShipment(item.id)} disabled={busy}><Eye size={14}/> Detalle</button>{(transitions[status]||[]).map(nextStatus=><button key={nextStatus} className="dz-secondary-btn" onClick={()=>updateStatus(item,nextStatus)} disabled={busy}>{labels[nextStatus]}</button>)}</div></article>)}</section>)}</div>:<div className="dz-table-scroll"><table><thead><tr><th>Pedido</th><th>Cliente</th><th>Productos</th><th>Pago</th><th>Estado logístico</th><th>Responsable</th><th>Acción</th></tr></thead><tbody>{items.map(item=><tr key={item.id}>
    <td data-label="Pedido"><b>{item.orderCode}</b><small>{item.invoiceNumber||'Sin comprobante'}</small></td><td data-label="Cliente">{item.customerName}</td><td data-label="Productos">{item.itemSummary}</td><td data-label="Pago">{item.paymentStatus||'Pendiente'}</td>
    <td data-label="Estado logístico"><span className="dz-status"><i/>{labels[item.logisticsStatus]||item.logisticsStatus}</span><small>{item.openIncidents?`${item.openIncidents} incidencia(s) abierta(s)`:''}</small></td>
    <td data-label="Responsable"><select aria-label={`Responsable de ${item.orderCode}`} value={item.assignedUserId||''} onChange={event=>assign(item,event.target.value)} disabled={busy}><option value="">Sin asignar</option>{operators.map(operator=><option key={operator.id} value={operator.id}>{operator.name}</option>)}</select></td>
    <td data-label="Acción" className="dz-delivery-actions"><button className="dz-secondary-btn" onClick={()=>openShipment(item.id)} disabled={busy}><Eye size={14}/> Detalle</button>{transitions[item.logisticsStatus]?.length?<button className="dz-secondary-btn" onClick={()=>updateStatus(item,transitions[item.logisticsStatus][0])} disabled={busy}><Truck size={14}/> {labels[transitions[item.logisticsStatus][0]]}</button>:item.logisticsStatus==='DELIVERED'||item.logisticsStatus==='RETURNED'?<span><Check size={14}/> Finalizado</span>:null}</td>
   </tr>)}</tbody></table>{!items.length&&<div className="dz-empty">No hay entregas para los filtros seleccionados.</div>}</div>}
  </section>
  {selected&&<div className="dz-modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setSelected(null)}}><section className="dz-modal dz-delivery-detail" role="dialog" aria-modal="true" aria-labelledby="delivery-detail-title">
   <header className="dz-modal-head"><div><b id="delivery-detail-title">Entrega {selected.orderCode}</b><small>{selected.customerName} · {labels[selected.current_status]||labels[selected.logisticsStatus]||selected.currentStatus}</small></div><button type="button" onClick={()=>setSelected(null)} aria-label="Cerrar detalle">×</button></header>
   <div className="dz-delivery-detail__summary"><span>Pago: {selected.paymentStatus||'Pendiente'}</span><span>Método: {selected.delivery_method||selected.deliveryMethod||'Por coordinar'}</span><span>Teléfono: {selected.customerPhone||'No registrado'}</span><span>Dirección: {selected.delivery_address||selected.deliveryAddress||'No registrada'}</span></div>
   <h3>Historial logístico</h3><ol className="dz-delivery-events">{(selected.events||[]).map(event=><li key={event.id}><b>{event.publicDescription}</b><small>{new Date(event.eventTimestamp).toLocaleString('es-CR')} · {event.source}</small>{event.internalNotes&&<p>Nota interna: {event.internalNotes}</p>}</li>)}</ol>
   <h3>Incidencias</h3><div className="dz-delivery-incidents">{(selected.incidents||[]).map(incident=><article key={incident.id}><b>{incident.incidentType} · {incident.status}</b><p>{incident.publicDescription}</p>{incident.internalNotes&&<small>Nota interna: {incident.internalNotes}</small>}{incident.resolutionNote&&<small>Resolución: {incident.resolutionNote}</small>}{incident.status==='OPEN'&&<button type="button" className="dz-secondary-btn" onClick={()=>resolveIncident(incident)} disabled={busy}>Resolver</button>}</article>)}</div>
   <form className="dz-delivery-incident-form" onSubmit={createIncident}><h3>Registrar incidencia</h3><label>Tipo<input required maxLength="60" value={incidentType} onChange={event=>setIncidentType(event.target.value)}/></label><label>Descripción visible para el cliente<textarea maxLength="300" rows="2" value={publicDescription} onChange={event=>setPublicDescription(event.target.value)}/></label><label>Notas internas<textarea maxLength="1000" rows="2" value={internalNotes} onChange={event=>setInternalNotes(event.target.value)}/></label><button className="dz-primary-btn" disabled={busy}>Registrar incidencia</button></form>
  </section></div>}
 </>;
}
