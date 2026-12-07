import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, ShoppingCart, Trash2, X } from 'lucide-react';
import { QuantityStepper, WhatsAppMark } from '../../components/common/Shared.jsx';
import { audioProductCount, cartDiscountBreakdown, cartItemCount, cartSubtotal, cartTotal, caseProductCount, createCartWhatsAppUrl, formatCRC, applePencilProductCount, iphoneCaseProductCount } from './cart.js';
import { createDropZoneOrder } from '../admin/integrations/storefrontOrderClient.js';

const createIdempotencyKey=()=>globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;

export default function CartDrawer({ open, cart, settings, onClose, onUpdateQuantity, onRemove, onEditProduct, triggerRef }) {
  const closeButtonRef = useRef(null);
  const dialogRef = useRef(null);
  const count = cartItemCount(cart);
  const subtotal = cartSubtotal(cart);
  const total = cartTotal(cart);
  const audioCount = audioProductCount(cart);
  const caseCount = caseProductCount(cart);
  const iphoneCaseCount = iphoneCaseProductCount(cart);
  const applePencilCount = applePencilProductCount(cart);
  const discountBreakdown = cartDiscountBreakdown(cart);
  const [checkoutOpen,setCheckoutOpen]=useState(false);const [checkoutBusy,setCheckoutBusy]=useState(false);const [checkoutError,setCheckoutError]=useState('');const [createdOrder,setCreatedOrder]=useState(null);const idempotencyRef=useRef(createIdempotencyKey());
  const submitOrder=async event=>{event.preventDefault();setCheckoutBusy(true);setCheckoutError('');const form=new FormData(event.currentTarget);try{const order=await createDropZoneOrder({customerName:form.get('customerName'),customerEmail:form.get('customerEmail'),phone:form.get('phone'),deliveryAddress:form.get('deliveryAddress'),items:cart.map(item=>({productId:item.productId,quantity:item.quantity,options:item.options})),privacyAccepted:form.get('privacyAccepted')==='on',termsAccepted:form.get('termsAccepted')==='on',marketingAccepted:form.get('marketingAccepted')==='on',idempotencyKey:idempotencyRef.current});setCreatedOrder(order);idempotencyRef.current=createIdempotencyKey()}catch(error){setCheckoutError(error.message)}finally{setCheckoutBusy(false)}};

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    const previouslyFocusedElement = triggerRef.current || document.activeElement;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      if (previouslyFocusedElement instanceof HTMLElement && previouslyFocusedElement.isConnected) {
        previouslyFocusedElement.focus();
      }
    };
  }, [open, onClose, triggerRef]);

  const trapDialogFocus = (event) => {
    if (event.key !== 'Tab') return;
    const focusable = dialogRef.current?.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])');
    if (!focusable?.length) {
      event.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !dialogRef.current.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !dialogRef.current.contains(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  };

  if (!open) return null;
  return <div className="cart-layer" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <aside ref={dialogRef} className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title" onKeyDown={trapDialogFocus}>
      <div className="cart-drawer__header">
        <div><span>TU PEDIDO</span><h2 id="cart-title">Carrito de compras</h2></div>
        <button ref={closeButtonRef} type="button" onClick={onClose} aria-label="Cerrar carrito"><X size={20} aria-hidden="true" /></button>
      </div>
      {cart.length === 0 ? <div className="cart-empty">
        <span><ShoppingCart size={25} aria-hidden="true" /></span>
        <h3>Tu carrito está vacío</h3>
        <p>Elegí un producto, configurá sus opciones y agregalo al pedido.</p>
        <button type="button" className="button button--secondary" onClick={onClose}>Explorar productos</button>
      </div> : <>
        <div className="cart-items">
          {cart.map((item) => <article className="cart-item" key={item.key}>
            <img src={item.image} alt="" aria-hidden="true" />
            <div className="cart-item__content">
              <div className="cart-item__heading"><div><h3>{item.name}</h3>{item.options.map((option) => <p key={option}>{option}</p>)}</div><button type="button" onClick={() => onRemove(item.key)} aria-label={`Eliminar ${item.name} del carrito`}><Trash2 size={16} aria-hidden="true" /></button></div>
              <div className="cart-item__controls"><QuantityStepper value={item.quantity} onChange={(quantity) => onUpdateQuantity(item.key, quantity)} /><strong>{formatCRC(item.unitPriceCRC * item.quantity)}</strong></div>
              <button type="button" className="cart-item__edit" onClick={() => onEditProduct(item.productId)}>Cambiar opciones del producto</button>
            </div>
          </article>)}
        </div>
        <div className="cart-drawer__summary">
          <div className="cart-drawer__summary-title"><span>Resumen del pedido</span><span>{count} {count === 1 ? 'producto' : 'productos'}</span></div>
          <div className="cart-drawer__summary-row"><span>Subtotal</span><strong>{formatCRC(subtotal)}</strong></div>
          {discountBreakdown.map((item) => <div className="cart-drawer__discount" key={item.id}><span><Check size={14} aria-hidden="true" />{item.label}</span><strong>-{formatCRC(item.amount)}</strong></div>)}
          <div className="cart-drawer__total"><span className="sr-only">Total</span><strong>Total: {formatCRC(total)}</strong></div>
          {discountBreakdown.length ? <p className="cart-drawer__promo cart-drawer__promo--active">{discountBreakdown.map((item) => item.message).join(' ')}</p> : audioCount === 1 ? <p className="cart-drawer__promo">Agregá otro producto de Audio y obtené ₡5.000 de descuento.</p> : caseCount === 1 ? <p className="cart-drawer__promo">Agregá otro estuche para AirPods y obtené ₡1.500 de descuento.</p> : iphoneCaseCount === 1 ? <p className="cart-drawer__promo">Agregá otro estuche para iPhone y obtené ₡2.000 de descuento.</p> : applePencilCount === 1 ? <p className="cart-drawer__promo">Agregá otro Apple Pencil y obtené ₡3.000 de descuento.</p> : null}
          <p>La disponibilidad y entrega se confirman por WhatsApp.</p>
        </div>
        <div className="cart-drawer__actions">
          {!checkoutOpen&&!createdOrder&&<button className="button button--whatsapp" type="button" onClick={()=>setCheckoutOpen(true)}><WhatsAppMark />Registrar pedido <ArrowRight size={17}/></button>}
          {checkoutOpen&&!createdOrder&&<form className="cart-checkout" onSubmit={submitOrder}><label>Nombre completo<input name="customerName" required minLength="2"/></label><label>Correo<input name="customerEmail" type="email" required/></label><label>Teléfono / WhatsApp<input name="phone" type="tel"/></label><label>Dirección o punto de entrega<textarea name="deliveryAddress" rows="2"/></label><label className="cart-checkout__check"><input name="privacyAccepted" type="checkbox" required/> Acepto la política de privacidad</label><label className="cart-checkout__check"><input name="termsAccepted" type="checkbox" required/> Acepto los términos del pedido</label><label className="cart-checkout__check"><input name="marketingAccepted" type="checkbox"/> Deseo recibir novedades</label>{checkoutError&&<p role="alert">{checkoutError}</p>}<button className="button button--whatsapp" disabled={checkoutBusy}>{checkoutBusy?'Registrando…':'Confirmar y registrar pedido'}</button></form>}
          {createdOrder&&<div className="cart-order-success"><Check size={20}/><b>Pedido {createdOrder.code} registrado</b><p>Guardá el enlace de seguimiento antes de continuar.</p><a className="button button--secondary" href={`/rastrear-pedido?token=${encodeURIComponent(createdOrder.trackingToken)}`}>Ver seguimiento</a><a className="button button--whatsapp" href={createCartWhatsAppUrl(settings.whatsappPhone, cart)} target="_blank" rel="noopener noreferrer"><WhatsAppMark />Coordinar por WhatsApp</a></div>}
          <button type="button" className="cart-continue" onClick={onClose}>Seguir comprando</button>
        </div>
      </>}
    </aside>
  </div>;
}
