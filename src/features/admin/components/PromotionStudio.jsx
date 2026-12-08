import { useMemo, useState } from 'react';
import { Check, ImagePlus, Loader2, Monitor, Save, Send, Smartphone, Sparkles, Tablet, Upload, X } from 'lucide-react';
import { adminRequest } from '../api/adminApi.js';
import InteractivePromotionStudio from './InteractivePromotionStudio.jsx';
import { renderBoldMarkdown } from './BoldMarkdownText.jsx';
import '../styles/promotion-products.css';

const templates = [
  { id: 'CASES_PREMIUM', label: 'Cases Premium', accent: 'slate' },
  { id: 'AUDIO_PREMIUM', label: 'Audio Premium', accent: 'blue' },
  { id: 'USB_C_CHARGING', label: 'USB-C Charging', accent: 'slate' },
  { id: 'PORTABLE_ENERGY', label: 'Portable Energy', accent: 'ice' },
];
const money = value => new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC', maximumFractionDigits: 0 }).format(Number(value || 0));
const readGalleryImages = gallery => {
  if (Array.isArray(gallery)) return gallery.map(item => typeof item === 'string' ? item : item?.image).filter(Boolean);
  if (typeof gallery !== 'string') return [];
  try {
    const parsed = JSON.parse(gallery);
    return Array.isArray(parsed) ? parsed.map(item => typeof item === 'string' ? item : item?.image).filter(Boolean) : [];
  } catch {
    return [];
  }
};
const readPromotionImage = file => new Promise((resolve, reject) => {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) return reject(new Error('Elegí una imagen PNG, JPG o WebP.'));
  if (file.size > 2 * 1024 * 1024) return reject(new Error('La imagen debe pesar 2 MB o menos.'));
  const reader = new FileReader();
  reader.onerror = () => reject(new Error('No se pudo leer el archivo de imagen.'));
  reader.onload = () => {
    const image = new Image();
    image.onerror = () => reject(new Error('El archivo seleccionado no es una imagen válida.'));
    image.onload = () => {
      try {
        const scale = Math.min(1, 1400 / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext('2d');
        if (!context) return reject(new Error('No se pudo procesar la imagen en este navegador.'));
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/webp', 0.82));
      } catch {
        reject(new Error('No se pudo procesar la imagen seleccionada.'));
      }
    };
    image.src = String(reader.result);
  };
  reader.readAsDataURL(file);
});

function localDraft(text, selected, templateKey, imageUrl) {
  const productName = selected?.name || 'productos seleccionados';
  return { templateKey, headline: `${productName} a precio especial`, description: text || 'Una seleccion especial del catalogo Drop Zone, preparada para vos.', secondaryText: productName, priceLabel: 'Precio especial', buttonText: 'Ver promocion', imageUrl: imageUrl || selected?.image, imageAlt: `Promocion de ${productName}` };
}

export default function PromotionStudio({ promotion = null, products = [], onClose, onSaved, onManual }) {
  const [selectedProductIds, setSelectedProductIds] = useState(() => promotion?.productIds?.map(String) || []);
  const [priceCRC, setPriceCRC] = useState(() => promotion?.priceCRC == null ? '' : String(promotion.priceCRC));
  const [imageUrl, setImageUrl] = useState(() => promotion?.imageUrl || '');
  const [templateKey, setTemplateKey] = useState(() => promotion?.templateKey || 'CASES_PREMIUM');
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([{ role: 'assistant', text: promotion ? 'Podes conversar con Gemini para ajustar esta promocion. Los productos, fechas e imagen se conservan salvo que los modifiques explicitamente.' : 'Hola. Selecciona productos y precio. Despues contame que promocion queres y preparo el contenido para revisar.' }]);
  const [draft, setDraft] = useState(() => promotion ? { ...promotion } : null);
  const [busy, setBusy] = useState(false);
  const [savedId, setSavedId] = useState(() => promotion?.id || null);
  const [viewport, setViewport] = useState('desktop');
  const [localPreview, setLocalPreview] = useState(() => promotion?.imageGallery?.[0] || '');
  const [interactiveOpen, setInteractiveOpen] = useState(false);

  const selectedProducts = useMemo(() => selectedProductIds.map(id => products.find(product => String(product.id) === String(id))).filter(Boolean), [products, selectedProductIds]);
  const selected = selectedProducts[0];
  const current = draft || { templateKey, headline: selected ? `${selected.name} a precio especial` : 'Tu promocion especial', description: 'Prepara una propuesta para tus clientes con productos del catalogo.', secondaryText: selected?.name || 'Selecciona productos del catalogo', priceLabel: 'Precio especial', buttonText: 'Ver promocion', imageUrl: imageUrl || selected?.image, imageAlt: selected?.name || 'Promocion Drop Zone' };
  const template = templates.find(item => item.id === current.templateKey) || templates[0];
  const previewImages = useMemo(() => {
    const images = selectedProducts.flatMap(product => [product.image, ...readGalleryImages(product.gallery)]).filter(Boolean);
    const uniqueImages = [...new Set(images)].slice(0, 4);
    const fallbackImage = uniqueImages.length ? null : current.imageUrl || imageUrl || selected?.image;
    return [...new Set([localPreview, ...uniqueImages, fallbackImage].filter(Boolean))].slice(0, 4);
  }, [current.imageUrl, imageUrl, localPreview, selected, selectedProducts]);

  const toggleProduct = product => {
    const nextIds = selectedProductIds.includes(String(product.id)) ? selectedProductIds.filter(id => id !== String(product.id)) : [...selectedProductIds, String(product.id)];
    const nextProducts = nextIds.map(id => products.find(item => String(item.id) === id)).filter(Boolean);
    setSelectedProductIds(nextIds);
    setDraft(null);
    setLocalPreview('');
    setImageUrl(nextProducts[0]?.image || '');
  };
  const payload = () => ({ name: promotion?.name || current.headline || 'Promocion Drop Zone', legacyKey: promotion?.legacyKey || null, templateKey: current.templateKey || templateKey, headline: current.headline, description: current.description, secondaryText: current.secondaryText, priceLabel: current.priceLabel, buttonText: current.buttonText, imageUrl: localPreview?.startsWith('data:image/') ? (imageUrl || selected?.image || '') : current.imageUrl || imageUrl || previewImages[0], imageGallery: previewImages, imageAlt: current.imageAlt, productIds: selectedProductIds, priceCRC: Number(priceCRC), startsAt: promotion?.startsAt, endsAt: promotion?.endsAt, promotionType: promotion?.promotionType, actionType: promotion?.actionType, sortOrder: promotion?.sortOrder, source: 'ai' });
  const reportError = error => setMessages(items => [...items, { role: 'assistant', error: true, text: error.message }]);

  const sendMessage = async event => {
    event.preventDefault();
    const text = message.trim();
    if (!text) return;
    if (!selectedProductIds.length || !priceCRC) { setMessages(items => [...items, { role: 'user', text }, { role: 'assistant', text: 'Antes de generar, selecciona al menos un producto y define el precio promocional autorizado.' }]); setMessage(''); return; }
    setMessages(items => [...items, { role: 'user', text }]); setMessage(''); setBusy(true);
    try {
      const result = await adminRequest('/promotions/ai/chat', { method: 'POST', body: JSON.stringify({ message: text, productIds: selectedProductIds, priceCRC: Number(priceCRC), imageUrl, templateKey }) });
      const config = result.config || {};
      setDraft({ ...config, templateKey: config.templateKey || templateKey, imageUrl: config.imageUrl || imageUrl });
      setTemplateKey(config.templateKey || templateKey);
      const selectedTemplate = templates.find(item => item.id === (config.templateKey || templateKey));
      const confirmation = result.fallback
        ? 'Preparé un borrador local con los datos autorizados. Revisá la vista previa antes de guardarlo.'
        : `Preparé una propuesta con la plantilla ${selectedTemplate?.label || 'Drop Zone'}. Revisá el contenido y autorizá la publicación cuando esté listo.`;
      setMessages(items => [...items, { role: 'assistant', text: confirmation }]);
    } catch (error) { setDraft(localDraft(text, selected, templateKey, imageUrl)); setMessages(items => [...items, { role: 'assistant', error: true, text: `Gemini no esta disponible ahora (${error.message}). Prepare un borrador local para revisar.` }]); }
    finally { setBusy(false); }
  };
  const saveDraft = async () => { setBusy(true); try { const result = await adminRequest(savedId ? `/promotions/${savedId}` : '/promotions', { method: savedId ? 'PATCH' : 'POST', body: JSON.stringify(payload()) }); setSavedId(savedId || result.id); onSaved?.('Borrador de promocion guardado en MySQL.'); } catch (error) { reportError(error); } finally { setBusy(false); } };
  const publish = async () => { setBusy(true); try { let id = savedId; if (id) await adminRequest(`/promotions/${id}`, { method: 'PATCH', body: JSON.stringify(payload()) }); else { const result = await adminRequest('/promotions', { method: 'POST', body: JSON.stringify(payload()) }); id = result.id; setSavedId(id); } const result = await adminRequest(`/promotions/${id}/publish`, { method: 'POST' }); onSaved?.(`Promocion ${result.status === 'scheduled' ? 'programada' : 'publicada'} en Precios exclusivos.`); } catch (error) { reportError(error); } finally { setBusy(false); } };

  return <><div className="dz-modal-backdrop dz-promotion-studio-backdrop" role="presentation"><section className="dz-promotion-studio" aria-labelledby="promotion-studio-title">
    <header className="dz-promotion-studio__header"><div><span className="dz-studio-eyebrow"><Sparkles size={14}/> DROP ZONE AI PROMOTION STUDIO</span><h2 id="promotion-studio-title">{promotion ? 'Editar promocion con Gemini' : 'Crear una promocion con Gemini'}</h2><p>La IA prepara el contenido; vos autorizas productos, precio y publicacion.</p></div><button type="button" className="dz-icon-close" onClick={onClose} aria-label="Cerrar estudio"><X size={18}/></button></header>
    <div className="dz-promotion-studio__body"><section className="dz-studio-chat" aria-label="Conversacion con Gemini"><div className="dz-studio-chat__messages">{messages.map((item, index) => <div key={`${item.role}-${index}`} className={`dz-studio-message ${item.role}${item.error ? ' error' : ''}`}><b>{item.role === 'assistant' ? 'Gemini' : 'Vos'}</b><p>{item.role === 'assistant' ? renderBoldMarkdown(item.text) : item.text}</p></div>)}</div><form className="dz-studio-compose" onSubmit={sendMessage}><textarea value={message} onChange={event => setMessage(event.target.value)} placeholder="Ej.: crea un texto mas elegante para esta promocion..." rows={3} disabled={busy}/><button type="submit" disabled={busy || !message.trim()} aria-label="Enviar mensaje">{busy ? <Loader2 className="spin" size={17}/> : <Send size={17}/>}</button></form><small className="dz-studio-helper">Gemini no cambia precios ni publica sin tu autorizacion.</small></section>
      <section className="dz-studio-preview" aria-label="Vista previa de promocion"><div className="dz-studio-preview__toolbar"><b>Vista previa</b><div className="dz-viewport-switcher" role="group" aria-label="Tamano de vista previa"><button className={viewport === 'desktop' ? 'active' : ''} onClick={() => setViewport('desktop')} type="button"><Monitor size={14}/></button><button className={viewport === 'tablet' ? 'active' : ''} onClick={() => setViewport('tablet')} type="button"><Tablet size={14}/></button><button className={viewport === 'mobile' ? 'active' : ''} onClick={() => setViewport('mobile')} type="button"><Smartphone size={14}/></button></div></div><div className={`dz-studio-preview__canvas ${viewport}`}><article className={`promotion-slide promotion-slide--${template.accent} promotion-slide--active dz-studio-slide`}><div className="promotion-slide__copy"><span className="promotion-slide__eyebrow">{current.category || template.label}</span><h3>{current.headline}</h3><p>{current.description}</p><span className="promotion-slide__detail">{current.secondaryText}</span><span className="promotion-slide__price"><small>{current.priceLabel}</small> {priceCRC ? money(priceCRC) : 'Precio por definir'}</span><button type="button" className="button promotion-slide__cta">{current.buttonText}</button></div><div className={`promotion-slide__media dz-promotion-media dz-promotion-media--${Math.min(previewImages.length, 4) || 1}`}><div className="promotion-slide__halo"/>{previewImages.map((image, index) => <img className="promotion-slide__image dz-promotion-media__image" key={`${image}-${index}`} src={image} alt={`${current.imageAlt} ${index + 1}`}/>)}</div></article></div><div className="dz-studio-validation"><span><Check size={14}/> Diseno protegido: plantilla {template.label}</span><span>{selectedProducts.length} producto(s) - {priceCRC ? money(priceCRC) : 'sin precio autorizado'}</span></div></section></div>
    <footer className="dz-promotion-studio__footer"><div className="dz-studio-controls"><label>Productos</label><div className="dz-studio-products">{products.slice(0, 20).map(product => <button type="button" key={product.id} className={selectedProductIds.includes(String(product.id)) ? 'selected' : ''} onClick={() => toggleProduct(product)}><img src={product.image} alt=""/><span>{product.name}</span>{selectedProductIds.includes(String(product.id)) && <Check size={14}/>}</button>)}</div></div><div className="dz-studio-fields"><label>Precio autorizado CRC<input type="number" min="1" value={priceCRC} onChange={event => setPriceCRC(event.target.value)} placeholder="20000"/></label><label>Plantilla<select value={templateKey} onChange={event => setTemplateKey(event.target.value)}>{templates.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label><label>Imagen del catalogo<input value={imageUrl} onChange={event => setImageUrl(event.target.value)} placeholder="/images/products/..."/><span className="dz-file-action"><ImagePlus size={13}/> URL local o imagen seleccionada</span></label><label className="dz-upload-label"><span>Imagen que se guardará en la promoción</span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={async event => { const file = event.target.files?.[0]; event.target.value = ''; if (!file) return; try { setLocalPreview(await readPromotionImage(file)); } catch (error) { setMessages(items => [...items, { role: 'assistant', error: true, text: error.message }]); } }}/><span className="dz-file-action"><Upload size={13}/> Subir imagen (máx. 2 MB)</span></label></div></footer>
    <div className="dz-promotion-studio__actions"><button type="button" className="dz-secondary-btn" onClick={onManual}>Crear manualmente</button><button type="button" className="dz-secondary-btn" onClick={() => setInteractiveOpen(true)} disabled={!savedId} title={!savedId ? 'Guarda primero el banner para editar su experiencia' : 'Editar experiencia interactiva'}>Editar experiencia interactiva</button><span className="dz-studio-spacer"/><button type="button" className="dz-secondary-btn" onClick={saveDraft} disabled={busy || !selectedProductIds.length || !priceCRC}><Save size={15}/> Guardar borrador</button><button type="button" className="dz-primary-btn" onClick={publish} disabled={busy || !selectedProductIds.length || !priceCRC}>{busy ? <Loader2 className="spin" size={15}/> : <Check size={15}/>} Publicar promocion</button></div>
  </section></div>{interactiveOpen&&<InteractivePromotionStudio promotion={{...(promotion||{}),id:savedId,productIds:selectedProductIds,headline:current.headline,interactiveConfig:promotion?.interactiveConfig}} products={products} onClose={()=>setInteractiveOpen(false)} onSaved={message=>{onSaved?.(message);setInteractiveOpen(false)}}/>}</>;
}
