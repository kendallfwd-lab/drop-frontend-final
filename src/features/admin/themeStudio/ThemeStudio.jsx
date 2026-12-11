import { useEffect, useMemo, useState } from 'react';
import { Check, RotateCcw, Send, Sparkles } from 'lucide-react';
import { adminRequest } from '../api/adminApi.js';
import { THEME_TEMPLATES, applyTheme, loadThemeConfig, saveThemeConfig } from './themeEngine.js';
import '../styles/theme-studio.css';
import '../styles/theme-anchored.css';
import '../styles/theme-contrast.css';

const modes = ['light', 'dark', 'system'];

function parseProposal(value) {
  try {
    const raw = typeof value === 'string' ? value.match(/\{[\s\S]*\}/)?.[0] : value;
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const source = parsed?.changes && typeof parsed.changes === 'object' ? parsed.changes : {};
    const changes = {};
    const template = THEME_TEMPLATES.find(item => item.id === source.templateId);
    if (template) changes.templateId = template.id;
    if (modes.includes(source.colorMode)) changes.colorMode = source.colorMode;
    if (Number.isFinite(Number(source.intensity))) changes.intensity = Math.max(0, Math.min(100, Number(source.intensity)));
    for (const key of ['decorations', 'reducedMotion', 'highContrast']) if (typeof source[key] === 'boolean') changes[key] = source[key];
    return { changes, message: typeof parsed?.message === 'string' ? parsed.message : 'Preparé una propuesta segura. Revisá la vista previa y confirmá para aplicarla.' };
  } catch { return null; }
}

function localProposal(text) {
  const lower = text.toLocaleLowerCase('es-CR');
  const template = THEME_TEMPLATES.find(item => lower.includes(item.name.toLocaleLowerCase('es-CR')));
  const colorMode = lower.includes('oscuro') ? 'dark' : lower.includes('sistema') ? 'system' : lower.includes('claro') ? 'light' : null;
  if (!template && !colorMode) return null;
  return { changes: { ...(template ? { templateId: template.id } : {}), ...(colorMode ? { colorMode } : {}) }, message: 'Preparé una propuesta local segura. Revisá la vista previa y confirmá para aplicarla.' };
}

export default function ThemeStudio() {
  const [config, setConfig] = useState(loadThemeConfig);
  const [message, setMessage] = useState('');
  const [chat, setChat] = useState([{ role: 'assistant', text: 'Elegí una plantilla y un modo visual para personalizar el administrador.' }]);
  const current = useMemo(() => THEME_TEMPLATES.find(item => item.id === config.templateId) || THEME_TEMPLATES[0], [config.templateId]);
  useEffect(() => { applyTheme(config); }, [config]);
  const update = patch => setConfig(value => ({ ...value, ...patch }));
  const apply = () => { saveThemeConfig(config); setChat(items => [...items, { role: 'assistant', text: `Apliqué ${current.name} en modo ${config.colorMode}.` }]); };
  const restore = () => { const next = { templateId: 'original', colorMode: 'light', reducedMotion: false, highContrast: false, decorations: true, intensity: 60 }; setConfig(next); saveThemeConfig(next); };
  const send = async event => {
    event.preventDefault(); const text = message.trim(); if (!text) return; setMessage('');
    setChat(items => [...items, { role: 'user', text }, { role: 'assistant', text: 'Analizando una propuesta visual segura…' }]);
    try {
      const result = await adminRequest('/agents/theme-studio/run', { method: 'POST', body: JSON.stringify({ message: text }) });
      const proposal = parseProposal(result.answer); if (!proposal) throw new Error('Respuesta no válida');
      if (Object.keys(proposal.changes).length) update(proposal.changes);
      setChat(items => [...items.slice(0, -1), { role: 'assistant', text: proposal.message }]);
    } catch {
      const proposal = localProposal(text);
      if (proposal) { update(proposal.changes); setChat(items => [...items.slice(0, -1), { role: 'assistant', text: `${proposal.message} Gemini no está disponible en este momento.` }]); }
      else setChat(items => [...items.slice(0, -1), { role: 'assistant', text: 'Escribí una plantilla o modo claro, oscuro o sistema. Gemini no está disponible en este momento.' }]);
    }
  };
  return <section className="dz-theme-studio" aria-labelledby="theme-studio-title">
    <div className="dz-theme-studio-head"><div><span className="dz-theme-eyebrow"><Sparkles size={15}/> APARIENCIA Y ACCESIBILIDAD</span><h2 id="theme-studio-title">Theme Studio IA</h2><p>La plantilla define la celebración; el modo visual define superficies y contraste.</p></div><button type="button" className="dz-secondary-btn" onClick={restore}><RotateCcw size={15}/> Restaurar original</button></div>
    <div className="dz-theme-studio-grid"><div className="dz-theme-card"><div className="dz-theme-card-title"><div><b>Plantillas predeterminadas</b><small>Vista previa segura antes de aplicar</small></div><span>{current.name}</span></div><div className="dz-theme-templates">{THEME_TEMPLATES.map(item => <button type="button" key={item.id} data-template={item.id} className={item.id === config.templateId ? 'selected' : ''} onClick={() => update({ templateId: item.id })}><i style={{ '--swatch': item.palette.primary, '--swatch-accent': item.palette.accent }} /><span><b>{item.name}</b><small>{item.description}</small></span>{item.id === config.templateId && <Check size={16}/>}</button>)}</div><div className="dz-theme-preview" data-preview-theme={current.id}><span>Vista previa</span><strong>{current.name}</strong><small>{config.colorMode === 'dark' ? 'Modo oscuro' : config.colorMode === 'system' ? 'Modo del sistema' : 'Modo claro'} · misma estructura, nueva apariencia.</small></div><button type="button" className="dz-primary-btn dz-theme-apply" onClick={apply}><Check size={15}/> Aplicar plantilla</button></div>
      <div className="dz-theme-side"><div className="dz-theme-card"><div className="dz-theme-card-title"><div><b>Modo visual y accesibilidad</b><small>Preferencias guardadas en este navegador</small></div></div><label className="dz-theme-toggle"><span>Modo visual</span><select value={config.colorMode} onChange={event => update({ colorMode: event.target.value })} aria-label="Modo visual"><option value="light">Claro</option><option value="dark">Oscuro</option><option value="system">Sistema</option></select></label><label className="dz-theme-range">Intensidad visual <output>{config.intensity}%</output><input type="range" min="0" max="100" value={config.intensity} onChange={event => update({ intensity: Number(event.target.value) })}/></label>{[['decorations','Mostrar decoraciones'],['reducedMotion','Movimiento reducido'],['highContrast','Alto contraste']].map(([key,label]) => <label className="dz-theme-toggle" key={key}><input type="checkbox" checked={config[key]} onChange={event => update({ [key]: event.target.checked })}/>{label}</label>)}</div><div className="dz-theme-card dz-theme-chat"><div className="dz-theme-card-title"><div><b>Diseñador IA</b><small>Propuestas limitadas a configuraciones visuales seguras</small></div></div><div className="dz-theme-chat-messages">{chat.map((item, index) => <p className={item.role} key={`${item.role}-${index}`}>{item.text}</p>)}</div><form onSubmit={send}><input value={message} onChange={event => setMessage(event.target.value)} placeholder="Ej.: Navidad en modo oscuro" aria-label="Instrucción para el diseñador IA"/><button type="submit" aria-label="Enviar instrucción"><Send size={15}/></button></form></div></div></div>
  </section>;
}
