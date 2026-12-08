import { useEffect, useMemo, useState } from 'react';
import { Check, Download, ImagePlus, Loader2, Save, Send, Upload } from 'lucide-react';
import { adminRequest, listProducts, listPromotions } from '../api/adminApi.js';
import LightningMascot from './LightningMascot.jsx';
import { renderBoldMarkdown } from './BoldMarkdownText.jsx';
import '../styles/creative-assistant.css';

const templates = [
  { id: 'PREMIUM_DARK', label: 'Premium oscuro' },
  { id: 'PREMIUM_LIGHT', label: 'Premium claro' },
  { id: 'EXCLUSIVE_OFFER', label: 'Oferta exclusiva' },
  { id: 'PRODUCT_LAUNCH', label: 'Lanzamiento' },
  { id: 'MINIMAL', label: 'Minimalista' },
];
const money = value => new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC', maximumFractionDigits: 0 }).format(Number(value || 0));

export default function CreativeAssistantChat({ user }) {
  const [products, setProducts] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [price, setPrice] = useState('');
  const [template, setTemplate] = useState('PREMIUM_DARK');
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [localImage, setLocalImage] = useState('');

  useEffect(() => {
    Promise.all([listProducts(), listPromotions()]).then(([productData, promotionData]) => {
      const nextProducts = productData.items || [];
      setProducts(nextProducts);
      setPromotions(promotionData.items || []);
      if (nextProducts[0]) {
        setSelectedId(String(nextProducts[0].id));
        setPrice(String(nextProducts[0].priceCRC || ''));
      }
    }).catch(error => setNotice(`No pude cargar el catálogo: ${error.message}`));
  }, []);

  const selected = useMemo(() => products.find(item => String(item.id) === selectedId), [products, selectedId]);
  const selectedPromotion = useMemo(() => promotions.find(item => String(item.productId) === selectedId || item.productIds?.map(String).includes(selectedId)), [promotions, selectedId]);
  const current = draft || {
    headline: selectedPromotion?.headline || `${selected?.name || 'Producto'} a precio especial`,
    description: selectedPromotion?.description || 'Una propuesta visual preparada con información autorizada del catálogo.',
    buttonText: selectedPromotion?.buttonText || 'Conocé más',
  };

  const chooseProduct = event => {
    const id = event.target.value;
    const product = products.find(item => String(item.id) === id);
    setSelectedId(id);
    setPrice(String(selectedPromotion?.priceCRC || product?.priceCRC || ''));
    setDraft(null);
  };

  const handleImageFile = event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setNotice('Usá una imagen PNG, JPG o WebP de máximo 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setLocalImage(String(reader.result));
    reader.readAsDataURL(file);
  };

  const downloadStory = async () => {
    const imageSource = localImage || draft?.imageUrl || selected?.image;
    if (!imageSource) { setNotice('Seleccioná un producto o cargá una imagen primero.'); return; }
    setBusy(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1080; canvas.height = 1920;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('El navegador no permite crear la imagen.');
      const gradient = context.createLinearGradient(0, 0, 1080, 1920);
      gradient.addColorStop(0, template === 'PREMIUM_LIGHT' ? '#fbfcfe' : '#10151f');
      gradient.addColorStop(1, template === 'PREMIUM_LIGHT' ? '#dce9fb' : '#263f68');
      context.fillStyle = gradient; context.fillRect(0, 0, 1080, 1920);
      const image = new Image(); image.crossOrigin = 'anonymous';
      await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = imageSource; });
      const scale = Math.min(820 / image.naturalWidth, 760 / image.naturalHeight);
      const width = image.naturalWidth * scale; const height = image.naturalHeight * scale;
      context.drawImage(image, (1080 - width) / 2, 220, width, height);
      const light = template === 'PREMIUM_LIGHT';
      context.fillStyle = light ? '#10151f' : '#fff'; context.font = '700 30px Inter, Arial'; context.fillText('DROP ZONE CR · OFERTA', 90, 115);
      context.font = '700 68px Inter, Arial'; const headline = String(current.headline || 'Oferta especial').slice(0, 42); context.fillText(headline, 90, 1210);
      context.font = '400 30px Inter, Arial'; context.fillText(String(current.description || '').slice(0, 65), 90, 1280);
      context.font = '700 52px Inter, Arial'; context.fillText(price ? money(price) : 'Precio especial', 90, 1400);
      context.fillStyle = '#1662eb'; context.roundRect(90, 1480, 420, 82, 28); context.fill(); context.fillStyle = '#fff'; context.font = '700 28px Inter, Arial'; context.fillText(current.buttonText || 'Conocé más', 135, 1532);
      const link = document.createElement('a'); link.download = 'drop-zone-historia-instagram.png'; link.href = canvas.toDataURL('image/png'); link.click();
      setNotice('Historia PNG descargada en tu carpeta de descargas.');
    } catch { setNotice('No se pudo preparar la descarga. Probá con una imagen del catálogo.'); }
    finally { setBusy(false); }
  };

  const send = async event => {
    event.preventDefault();
    const text = message.trim();
    if (!text || !selectedId || busy) return;
    setMessages(items => [...items, { role: 'user', text }]);
    setMessage('');
    setBusy(true);
    setNotice('');
    try {
      const result = await adminRequest('/promotions/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message: text, productIds: [selectedId], priceCRC: Number(price), imageUrl: selected?.image || '', templateKey: template }),
      });
      const config = result.config || {};
      setDraft({ ...current, ...config, templateKey: config.templateKey || template, imageUrl: config.imageUrl || selected?.image });
      setMessages(items => [...items, { role: 'assistant', text: result.fallback ? 'Preparé un borrador local con los datos autorizados. Revisá la vista antes de guardarlo.' : 'Listo. Preparé una propuesta con tu promoción, producto, precio y estilo de marca.' }]);
    } catch (error) {
      setMessages(items => [...items, { role: 'assistant', error: true, text: `No pude preparar la propuesta: ${error.message}` }]);
    } finally { setBusy(false); }
  };

  const saveDraft = async () => {
    if (!selectedId || !price) return;
    setBusy(true);
    try {
      await adminRequest('/promotions', { method: 'POST', body: JSON.stringify({
        name: current.headline, headline: current.headline, description: current.description,
        buttonText: current.buttonText, productIds: [selectedId], priceCRC: Number(price),
        imageUrl: selected?.image || '', templateKey: draft?.templateKey || template, source: 'ai',
      }) });
      setNotice('Borrador guardado. La publicación todavía requiere revisión humana.');
    } catch (error) { setNotice(`No se pudo guardar: ${error.message}`); }
    finally { setBusy(false); }
  };

  return <section className="dz-creative-chat" aria-label="Chat de IA para crear imágenes de promociones">
    <div className="dz-creative-layout">
      <aside className="dz-creative-context"><div className="dz-creative-context-head"><div><b>Contexto de la pieza</b><small>Tomado de Promociones</small></div><ImagePlus size={18}/></div><label>Producto o promoción<select value={selectedId} onChange={chooseProduct}>{products.map(product => <option value={product.id} key={product.id}>{product.name}</option>)}</select></label><label>Precio autorizado CRC<input type="number" min="1" value={price} onChange={event => setPrice(event.target.value)} placeholder="Se toma del catálogo"/></label><label>Estilo visual<select value={template} onChange={event => setTemplate(event.target.value)}>{templates.map(item => <option value={item.id} key={item.id}>{item.label}</option>)}</select></label><label className="dz-creative-upload"><span>Imagen para editar</span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImageFile}/><small><Upload size={13}/> {localImage ? 'Imagen local cargada' : 'Cargar PNG, JPG o WebP'}</small></label><div className="dz-creative-source"><Check size={14}/><span><b>Información protegida</b><small>Producto, precio e imagen vienen del catálogo local.</small></span></div>{selectedPromotion&&<div className="dz-creative-promotion"><span>Promoción relacionada</span><b>{selectedPromotion.name || selectedPromotion.headline}</b><small>{selectedPromotion.status || 'Registrada'} · {money(selectedPromotion.priceCRC)}</small></div>}</aside>
      <div className="dz-creative-main"><div className="dz-creative-messages">{!messages.length&&<div className="dz-creative-welcome"><LightningMascot size="medium"/><span>Hola{user?.name ? `, ${user.name.split(' ')[0]}` : ''}.</span><h3>¿Qué imagen querés crear?</h3><p>Podés pedir una historia, un post cuadrado o una oferta con un tono específico.</p><div className="dz-creative-suggestions"><button type="button" onClick={() => setMessage('Creá una historia elegante con foco en el precio y una llamada a la acción clara.')}>Historia premium</button><button type="button" onClick={() => setMessage('Hacé un post cuadrado de oferta especial, limpio y fácil de leer.')}>Post de oferta</button><button type="button" onClick={() => setMessage('Prepará una pieza tecnológica minimalista para redes sociales.')}>Estilo minimalista</button></div></div>}{messages.map((item, index) => <article key={`${item.role}-${index}`} className={`dz-creative-message ${item.role}${item.error ? ' error' : ''}`}>{item.role === 'assistant'&&<LightningMascot size="tiny"/>}<div><b>{item.role === 'assistant' ? 'IA creativa' : 'Vos'}</b><p>{item.role === 'assistant' ? renderBoldMarkdown(item.text) : item.text}</p></div></article>)}{busy&&<div className="dz-creative-loading"><Loader2 className="spin" size={16}/> Preparando composición…</div>}</div><form className="dz-creative-composer" onSubmit={send}><textarea value={message} onChange={event => setMessage(event.target.value)} placeholder="Ej.: hacé una imagen para Instagram con un tono premium…" rows="2" maxLength="1200"/><button type="submit" disabled={busy || !message.trim()}><Send size={17}/> Crear</button></form><small className="dz-creative-helper">La IA prepara el concepto y la composición. Revisá y aprobá antes de publicar.</small></div>
      <aside className="dz-creative-preview"><div className="dz-creative-preview-head"><div><b>Vista previa</b><small>Se actualiza con la conversación</small></div><span>{templates.find(item => item.id === (draft?.templateKey || template))?.label}</span></div><article className={`dz-creative-card ${(draft?.templateKey || template) === 'PREMIUM_LIGHT' ? 'light' : 'dark'}`}><img src={localImage || draft?.imageUrl || selected?.image} alt={selected?.name || 'Producto seleccionado'}/><div><span className="dz-creative-card-kicker">DROP ZONE CR · OFERTA</span><h3>{current.headline}</h3><p>{current.description}</p><strong>{price ? money(price) : 'Precio por definir'}</strong><button type="button">{current.buttonText}</button></div></article><div className="dz-creative-preview-actions"><button type="button" onClick={saveDraft} disabled={busy || !draft}><Save size={15}/> Guardar borrador</button><button type="button" onClick={downloadStory} disabled={busy}><Download size={15}/> Descargar historia PNG</button>{notice&&<span role="status">{notice}</span>}</div></aside>
    </div>
  </section>;
}
