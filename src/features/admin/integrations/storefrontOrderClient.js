const adminApiBase=String(import.meta.env.VITE_ADMIN_API_URL||'').replace(/\/$/,'');

export async function createWhatsAppOrder({items,idempotencyKey=crypto.randomUUID()}){
  const response=await fetch(`${adminApiBase}/api/store/whatsapp-orders`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items,idempotencyKey})});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.message||'No se pudo registrar el pedido de WhatsApp.');
  return result;
}

/** Use from the existing checkout submit handler after the customer explicitly accepts privacy and terms. */
export async function createDropZoneOrder({customerName,customerEmail,phone,items,privacyAccepted,termsAccepted,marketingAccepted=false,deliveryMethod='coordination_pending',deliveryAddress='',province='',canton='',district='',idempotencyKey=crypto.randomUUID()}){
  const response=await fetch(`${adminApiBase}/api/store/orders`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({customerName,customerEmail,phone,items,privacyAccepted,termsAccepted,marketingAccepted,deliveryMethod,deliveryAddress,province,canton,district,idempotencyKey})});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.message||'No se pudo registrar el pedido.');
  return result;
}

export async function getDropZoneTracking(token){
  const response=await fetch(`${adminApiBase}/api/store/tracking/${encodeURIComponent(token)}`);
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.message||'No se pudo consultar el seguimiento.');
  return result.order;
}
