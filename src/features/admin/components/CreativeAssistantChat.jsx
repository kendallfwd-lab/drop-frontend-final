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
  { id: 'CHRISTMAS', label: 'Navidad' },
  { id: 'HALLOWEEN', label: 'Halloween' },
  { id: 'VALENTINE', label: 'San Valentín' },
  { id: 'BLACK_FRIDAY', label: 'Black Friday' },
];
const money = value => new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC', maximumFractionDigits: 0 }).format(Number(value || 0));
const cleanCreativeText = (value, fallback = '') => String(value || fallback)
  .replace(/<[^>]*>/g, ' ')
  .replace(/```[\s\S]*?```/g, ' ')
  .replace(/\*\*|__|`|^#+\s*/gm, '')
  .replace(/^\s*[-•]\s*/gm, '')
  .replace(/Promoci\uFFFDn/g, 'Promoción')
  .replace(/informaci\uFFFDn/g, 'información')
  .replace(/Conoc\uFFFD m\uFFFDs/g, 'Conocé más')
  .replace(/Revis\uFFFD/g, 'Revisá')
  .replace(/Prepar\uFFFD/g, 'Prepará')
  .replace(/Cre\uFFFD/g, 'Creá')
  .replace(/\uFFFD/g, 'ó')
  .replace(/Promoci[�?]n/g, 'Promoción')
  .replace(/informaci[�?]n/g, 'información')
  .replace(/Conoc[�?] m[�?]s/g, 'Conocé más')
  .replace(/Revis[�?]/g, 'Revisá')
  .replace(/Prepar[�?]/g, 'Prepará')
  .replace(/Cre[�?]/g, 'Creá')
  .replace(/Sos Drop Zone AI[\s\S]*?(?=Una|Descubr|Ideal|Producto|$)/i, ' ')
  .replace(/sin markdown[\s\S]*$/i, ' ')
  .replace(/\s+/g, ' ')
  .trim()
  .slice(0, 220);
const visualStyles = {
  PREMIUM_DARK: { background: 'linear-gradient(145deg,#111827 0%,#294d83 100%)', accent: '#8fc5ff', button: '#1662eb', text: '#fff' },
  PREMIUM_LIGHT: { background: 'linear-gradient(145deg,#fbfcfe 0%,#cbdcf4 100%)', accent: '#1662eb', button: '#1662eb', text: '#10151f' },
  EXCLUSIVE_OFFER: { background: 'linear-gradient(145deg,#20133d 0%,#6e3aa1 55%,#ed9f3c 100%)', accent: '#ffd27b', button: '#f08b26', text: '#fff' },
  PRODUCT_LAUNCH: { background: 'linear-gradient(145deg,#071b3d 0%,#1266c5 60%,#54d4ef 100%)', accent: '#a6ecff', button: '#0d8eea', text: '#fff' },
  MINIMAL: { background: 'linear-gradient(145deg,#f7f8fa 0%,#dfe5ed 100%)', accent: '#2764a5', button: '#202b3d', text: '#10151f' },
  CHRISTMAS: { background: 'linear-gradient(145deg,#102e25 0%,#8d1e2d 58%,#d4a84e 100%)', accent: '#ffe09a', button: '#c92e3f', text: '#fff' },
  HALLOWEEN: { background: 'linear-gradient(145deg,#1d1029 0%,#4d1c56 52%,#e56b24 100%)', accent: '#ffc267', button: '#e56b24', text: '#fff' },
  VALENTINE: { background: 'linear-gradient(145deg,#42132e 0%,#ae2b62 60%,#f59bbd 100%)', accent: '#ffd0df', button: '#d63d76', text: '#fff' },
  BLACK_FRIDAY: { background: 'linear-gradient(145deg,#050505 0%,#26212e 60%,#7763a8 100%)', accent: '#d5c9ff', button: '#8e6ee9', text: '#fff' },
};
const exportPalettes = {
  PREMIUM_DARK: { start: '#111827', end: '#294d83', accent: '#8fc5ff', button: '#1662eb', text: '#fff' },
  PREMIUM_LIGHT: { start: '#fbfcfe', end: '#cbdcf4', accent: '#1662eb', button: '#1662eb', text: '#10151f' },
  EXCLUSIVE_OFFER: { start: '#20133d', end: '#ed9f3c', accent: '#ffd27b', button: '#f08b26', text: '#fff' },
  PRODUCT_LAUNCH: { start: '#071b3d', end: '#54d4ef', accent: '#a6ecff', button: '#0d8eea', text: '#fff' },
  MINIMAL: { start: '#f7f8fa', end: '#dfe5ed', accent: '#2764a5', button: '#202b3d', text: '#10151f' },
  CHRISTMAS: { start: '#102e25', end: '#d4a84e', accent: '#ffe09a', button: '#c92e3f', text: '#fff' },
  HALLOWEEN: { start: '#1d1029', end: '#e56b24', accent: '#ffc267', button: '#e56b24', text: '#fff' },
  VALENTINE: { start: '#42132e', end: '#f59bbd', accent: '#ffd0df', button: '#d63d76', text: '#fff' },
  BLACK_FRIDAY: { start: '#050505', end: '#7763a8', accent: '#d5c9ff', button: '#8e6ee9', text: '#fff' },
};
const inferTemplate = text => {
  const value = String(text || '').toLocaleLowerCase('es-CR');
  if (value.includes('navidad') || value.includes('navide')) return 'CHRISTMAS';
  if (value.includes('halloween')) return 'HALLOWEEN';
  if (value.includes('san valent') || value.includes('amor')) return 'VALENTINE';
  if (value.includes('black friday')) return 'BLACK_FRIDAY';
  if (value.includes('minimal')) return 'MINIMAL';
  if (value.includes('lanzamiento')) return 'PRODUCT_LAUNCH';
  return null;
};
const drawWrappedText = (context, value, x, y, maxWidth, lineHeight, maxLines = 3) => {
  const words = String(value || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  words.forEach(word => {
    const candidate = line ? `${line} ${word}` : word;
    if (line && context.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else line = candidate;
  });
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((lineValue, index) => context.fillText(lineValue, x, y + index * lineHeight));
  return Math.min(lines.length, maxLines);
};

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
  const activeTemplate = draft?.templateKey || template;
  const visualStyle = visualStyles[activeTemplate] || visualStyles.PREMIUM_DARK;
  const rawCurrent = draft || {
    headline: selectedPromotion?.headline || `${selected?.name || 'Producto'} a precio especial`,
    description: selectedPromotion?.description || 'Una propuesta visual preparada con información autorizada del catálogo.',
    buttonText: selectedPromotion?.buttonText || 'Conocé más',
  };
  const fallbackDescription = selectedPromotion?.description || `Descubrí ${selected?.name || 'este producto'} con una propuesta especial para tus clientes.`;
  const current = {
    ...rawCurrent,
    headline: cleanCreativeText(rawCurrent.headline, `${selected?.name || 'Producto'} a precio especial`),
    description: cleanCreativeText(rawCurrent.description, fallbackDescription) || fallbackDescription,
    buttonText: cleanCreativeText(rawCurrent.buttonText, 'Conocé más'),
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
      const palette = exportPalettes[activeTemplate] || exportPalettes.PREMIUM_DARK;
      const gradient = context.createLinearGradient(0, 0, 1080, 1920);
      gradient.addColorStop(0, palette.start);
      gradient.addColorStop(1, palette.end);
      context.fillStyle = gradient; context.fillRect(0, 0, 1080, 1920);
      context.fillStyle = palette.accent; context.globalAlpha = 0.16;
      context.beginPath(); context.arc(900, 180, 340, 0, Math.PI * 2); context.fill(); context.globalAlpha = 1;
      context.font = '700 42px Inter, Arial';
      if (activeTemplate === 'CHRISTMAS') context.fillText('✦  •  ✦', 790, 125);
      if (activeTemplate === 'HALLOWEEN') context.fillText('☾', 890, 145);
      if (activeTemplate === 'VALENTINE') context.fillText('♥  ♥', 800, 130);
      if (activeTemplate === 'BLACK_FRIDAY') { context.font = '900 22px Inter, Arial'; context.fillText('SALE', 870, 125); }
      const image = new Image(); image.crossOrigin = 'anonymous';
      await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = imageSource; });
      const scale = Math.min(820 / image.naturalWidth, 760 / image.naturalHeight);
      const width = image.naturalWidth * scale; const height = image.naturalHeight * scale;
      const isLight = activeTemplate === 'PREMIUM_LIGHT' || activeTemplate === 'MINIMAL';
      const panelColor = isLight ? 'rgba(255,255,255,.76)' : 'rgba(255,255,255,.12)';
      const panelText = isLight ? '#10151f' : '#ffffff';
      const mutedText = isLight ? '#53627a' : 'rgba(255,255,255,.78)';
      context.fillStyle = 'rgba(255,255,255,.12)';
      context.beginPath(); context.arc(150, 260, 260, 0, Math.PI * 2); context.fill();
      context.fillStyle = 'rgba(0,0,0,.18)';
      context.beginPath(); context.roundRect(66, 182, 948, 730, 42); context.fill();
      context.fillStyle = isLight ? '#ffffff' : 'rgba(255,255,255,.92)';
      context.beginPath(); context.roundRect(54, 170, 948, 730, 42); context.fill();
      const imageScale = Math.min(820 / image.naturalWidth, 620 / image.naturalHeight);
      const imageWidth = image.naturalWidth * imageScale; const imageHeight = image.naturalHeight * imageScale;
      context.drawImage(image, (1080 - imageWidth) / 2, 220 + (620 - imageHeight) / 2, imageWidth, imageHeight);
      context.fillStyle = panelColor;
      context.beginPath(); context.roundRect(50, 820, 980, 1010, 44); context.fill();
      context.fillStyle = palette.accent; context.beginPath(); context.roundRect(84, 875, 22, 22, 11); context.fill();
      context.fillStyle = palette.accent; context.font = '800 28px Inter, Arial'; context.fillText('DROP ZONE CR', 126, 896);
      context.fillStyle = mutedText; context.font = '700 22px Inter, Arial'; context.fillText('OFERTA ESPECIAL', 126, 936);
      context.fillStyle = palette.accent; context.font = '800 24px Inter, Arial';
      if (activeTemplate === 'CHRISTMAS') context.fillText('NAVIDAD · REGALOS QUE CONECTAN', 650, 895);
      if (activeTemplate === 'HALLOWEEN') context.fillText('EDICIÓN ESPECIAL', 760, 895);
      if (activeTemplate === 'BLACK_FRIDAY') context.fillText('BLACK FRIDAY', 790, 895);
      context.fillStyle = panelText; context.font = '800 70px Inter, Arial';
      const professionalHeadlineLines = drawWrappedText(context, current.headline || 'Oferta especial', 84, 1035, 900, 82, 3);
      const professionalDescriptionY = 1035 + professionalHeadlineLines * 82 + 38;
      context.fillStyle = mutedText; context.font = '400 30px Inter, Arial';
      const professionalDescriptionLines = drawWrappedText(context, current.description || '', 84, professionalDescriptionY, 850, 42, 3);
      const professionalPriceY = professionalDescriptionY + professionalDescriptionLines * 42 + 82;
      context.fillStyle = panelText; context.font = '800 64px Inter, Arial'; context.fillText(price ? money(price) : 'Precio especial', 84, professionalPriceY);
      const professionalButtonText = current.buttonText || 'Conocé más';
      context.font = '800 28px Inter, Arial';
      const professionalButtonWidth = Math.max(320, Math.min(560, context.measureText(professionalButtonText).width + 105));
      const professionalButtonY = professionalPriceY + 62;
      context.fillStyle = palette.button; context.beginPath(); context.roundRect(84, professionalButtonY, professionalButtonWidth, 86, 24); context.fill();
      context.fillStyle = '#ffffff'; context.fillText(professionalButtonText, 126, professionalButtonY + 55);
      context.fillStyle = mutedText; context.font = '500 22px Inter, Arial'; context.fillText('Información autorizada del catálogo · Revisá antes de publicar', 84, 1780);
      context.fillStyle = palette.accent; context.font = '800 22px Inter, Arial'; context.fillText('INSTAGRAM STORY · 1080 × 1920', 84, 1820);
      const professionalLink = document.createElement('a'); professionalLink.download = `drop-zone-${activeTemplate.toLowerCase()}-historia-instagram.png`; professionalLink.href = canvas.toDataURL('image/png'); professionalLink.click();
      setNotice('Historia profesional descargada en tu carpeta de descargas.');
      return;
      if (false) {
      const light = template === 'PREMIUM_LIGHT';
      context.fillStyle = light ? '#10151f' : '#fff'; context.font = '700 30px Inter, Arial'; context.fillText('DROP ZONE CR · OFERTA', 90, 115);
      context.font = '700 68px Inter, Arial'; const headline = String(current.headline || 'Oferta especial').slice(0, 42); context.fillText(headline, 90, 1210);
      context.font = '400 30px Inter, Arial'; context.fillText(String(current.description || '').slice(0, 65), 90, 1280);
      context.font = '700 52px Inter, Arial'; context.fillText(price ? money(price) : 'Precio especial', 90, 1400);
      context.fillStyle = '#1662eb'; context.roundRect(90, 1480, 420, 82, 28); context.fill(); context.fillStyle = '#fff'; context.font = '700 28px Inter, Arial'; context.fillText(current.buttonText || 'Conocé más', 135, 1532);
      const link = document.createElement('a'); link.download = 'drop-zone-historia-instagram.png'; link.href = canvas.toDataURL('image/png'); link.click();
      }
      context.fillStyle = palette.text; context.font = '700 30px Inter, Arial'; context.fillText('DROP ZONE CR · OFERTA', 90, 115);
      context.font = '700 68px Inter, Arial';
      const headlineLines = drawWrappedText(context, current.headline || 'Oferta especial', 90, 1210, 900, 76, 3);
      const descriptionY = 1210 + headlineLines * 76 + 44;
      context.font = '400 30px Inter, Arial';
      const descriptionLines = drawWrappedText(context, current.description || '', 90, descriptionY, 900, 40, 3);
      const priceY = descriptionY + descriptionLines * 40 + 72;
      context.font = '700 52px Inter, Arial'; context.fillText(price ? money(price) : 'Precio especial', 90, priceY);
      const buttonText = current.buttonText || 'Conocé más';
      context.font = '700 28px Inter, Arial';
      const buttonWidth = Math.max(300, Math.min(540, context.measureText(buttonText).width + 90));
      const buttonY = priceY + 78;
      context.fillStyle = palette.button; context.beginPath(); context.roundRect(90, buttonY, buttonWidth, 82, 28); context.fill();
      context.fillStyle = '#fff'; context.fillText(buttonText, 135, buttonY + 52);
      const styledLink = document.createElement('a'); styledLink.download = `drop-zone-${activeTemplate.toLowerCase()}-historia-instagram.png`; styledLink.href = canvas.toDataURL('image/png'); styledLink.click();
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
      setDraft({ ...current, ...config, templateKey: inferTemplate(text) || config.templateKey || template, imageUrl: config.imageUrl || selected?.image });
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
      <aside className="dz-creative-context"><div className="dz-creative-context-head"><div><b>Contexto de la pieza</b><small>Tomado de Promociones</small></div><ImagePlus size={18}/></div><label>Producto o promoción<select value={selectedId} onChange={chooseProduct}>{products.map(product => <option value={product.id} key={product.id}>{product.name}</option>)}</select></label><label>Precio autorizado CRC<input type="number" min="1" value={price} onChange={event => setPrice(event.target.value)} placeholder="Se toma del catálogo"/></label><label>Estilo visual<select value={template} onChange={event => { const value = event.target.value; setTemplate(value); setDraft(previous => previous ? { ...previous, templateKey: value } : previous); }}>{templates.map(item => <option value={item.id} key={item.id}>{item.label}</option>)}</select></label><label className="dz-creative-upload"><span>Imagen para editar</span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImageFile}/><small><Upload size={13}/> {localImage ? 'Imagen local cargada' : 'Cargar PNG, JPG o WebP'}</small></label><div className="dz-creative-source"><Check size={14}/><span><b>Información protegida</b><small>Producto, precio e imagen vienen del catálogo local.</small></span></div>{selectedPromotion&&<div className="dz-creative-promotion"><span>Promoción relacionada</span><b>{selectedPromotion.name || selectedPromotion.headline}</b><small>{selectedPromotion.status || 'Registrada'} · {money(selectedPromotion.priceCRC)}</small></div>}</aside>
      <div className="dz-creative-main"><div className="dz-creative-messages">{!messages.length&&<div className="dz-creative-welcome"><LightningMascot size="medium"/><span>Hola{user?.name ? `, ${user.name.split(' ')[0]}` : ''}.</span><h3>¿Qué imagen querés crear?</h3><p>Podés pedir una historia, un post cuadrado o una oferta con un tono específico.</p><div className="dz-creative-suggestions"><button type="button" onClick={() => setMessage('Creá una historia elegante con foco en el precio y una llamada a la acción clara.')}>Historia premium</button><button type="button" onClick={() => setMessage('Hacé un post cuadrado de oferta especial, limpio y fácil de leer.')}>Post de oferta</button><button type="button" onClick={() => setMessage('Prepará una pieza tecnológica minimalista para redes sociales.')}>Estilo minimalista</button></div></div>}{messages.map((item, index) => <article key={`${item.role}-${index}`} className={`dz-creative-message ${item.role}${item.error ? ' error' : ''}`}>{item.role === 'assistant'&&<LightningMascot size="tiny"/>}<div><b>{item.role === 'assistant' ? 'IA creativa' : 'Vos'}</b><p>{item.role === 'assistant' ? renderBoldMarkdown(item.text) : item.text}</p></div></article>)}{busy&&<div className="dz-creative-loading"><Loader2 className="spin" size={16}/> Preparando composición…</div>}</div><form className="dz-creative-composer" onSubmit={send}><textarea value={message} onChange={event => setMessage(event.target.value)} placeholder="Ej.: hacé una imagen para Instagram con un tono premium…" rows="2" maxLength="1200"/><button type="submit" disabled={busy || !message.trim()}><Send size={17}/> Crear</button></form><small className="dz-creative-helper">La IA prepara el concepto y la composición. Revisá y aprobá antes de publicar.</small></div>
      <aside className="dz-creative-preview"><div className="dz-creative-preview-head"><div><b>Vista previa</b><small>Se actualiza con la conversación y el estilo pedido</small></div><span>{templates.find(item => item.id === activeTemplate)?.label || 'Estilo personalizado'}</span></div><article className={`dz-creative-card ${activeTemplate === 'PREMIUM_LIGHT' || activeTemplate === 'MINIMAL' ? 'light' : 'dark'}`} style={{ background: visualStyle.background, '--dz-accent': visualStyle.accent, '--dz-button': visualStyle.button, color: visualStyle.text }}><div className={`dz-creative-style-decor dz-style-${activeTemplate.toLowerCase()}`} aria-hidden="true"/><img src={localImage || draft?.imageUrl || selected?.image} alt={selected?.name || 'Producto seleccionado'}/><div><span className="dz-creative-card-kicker">DROP ZONE CR · OFERTA</span><h3>{current.headline}</h3><p>{current.description}</p><strong>{price ? money(price) : 'Precio por definir'}</strong><button type="button">{current.buttonText}</button></div></article><div className="dz-creative-preview-actions"><button type="button" onClick={saveDraft} disabled={busy || !draft}><Save size={15}/> Guardar borrador</button><button type="button" onClick={downloadStory} disabled={busy}><Download size={15}/> Descargar historia PNG</button>{notice&&<span role="status">{notice}</span>}</div></aside>
    </div>
  </section>;
}
