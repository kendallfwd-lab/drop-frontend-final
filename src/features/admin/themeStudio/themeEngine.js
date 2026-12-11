export const THEME_STORAGE_KEY = 'dropzone-admin-theme-config';

export const THEME_TEMPLATES = [
  { id: 'original', name: 'Original', description: 'Identidad original de Drop Zone CR.', palette: { primary: '#7167ed', background: '#f7f8fb', surface: '#ffffff', accent: '#7167ed', text: '#171724' } },
  { id: 'christmas', name: 'Navidad', description: 'Rojo, blanco nieve, dorado y detalles festivos.', palette: { primary: '#c80919', background: '#faf7f7', surface: '#ffffff', accent: '#ffba35', text: '#171717' } },
  { id: 'halloween', name: 'Halloween', description: 'Naranja y violeta con contraste accesible.', palette: { primary: '#c45b12', background: '#fcf8f3', surface: '#ffffff', accent: '#6f3c91', text: '#1e1722' } },
  { id: 'new-year', name: 'Año Nuevo', description: 'Azul noche y dorado elegante.', palette: { primary: '#1e4b8f', background: '#f5f8fc', surface: '#ffffff', accent: '#c89524', text: '#172033' } },
  { id: 'valentine', name: 'San Valentín', description: 'Rosa suave y rojo cordial.', palette: { primary: '#c13d62', background: '#fff8fa', surface: '#ffffff', accent: '#e9a1b5', text: '#291820' } },
  { id: 'costa-rica', name: 'Independencia CR', description: 'Azul, blanco y rojo inspirados en Costa Rica.', palette: { primary: '#174ea6', background: '#f5f8ff', surface: '#ffffff', accent: '#c62032', text: '#172033' } },
  { id: 'black-friday', name: 'Black Friday', description: 'Negro y acentos comerciales.', palette: { primary: '#222222', background: '#f5f5f5', surface: '#ffffff', accent: '#d69a25', text: '#111111' } },
  { id: 'summer', name: 'Verano', description: 'Turquesa luminoso y ambiente tropical.', palette: { primary: '#087f8c', background: '#f2fbfb', surface: '#ffffff', accent: '#f2a23a', text: '#102629' } },
  { id: 'futuristic', name: 'Futurista', description: 'Azul eléctrico con superficies limpias.', palette: { primary: '#3157d5', background: '#f4f7ff', surface: '#ffffff', accent: '#6c8cff', text: '#151a2e' } },
];

const defaults = { templateId: 'original', colorMode: 'light', reducedMotion: false, highContrast: false, decorations: true, intensity: 60 };
export function loadThemeConfig() { try { return { ...defaults, ...JSON.parse(localStorage.getItem(THEME_STORAGE_KEY) || '{}') }; } catch { return defaults; } }
export function saveThemeConfig(config) { localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(config)); applyTheme(config); }
export function applyTheme(config) {
  const root = document.querySelector('[data-admin-root]');
  if (!root) return;
  const theme = THEME_TEMPLATES.find(item => item.id === config.templateId) || THEME_TEMPLATES[0];
  const colorMode = config.colorMode === 'system' ? (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : config.colorMode === 'dark' ? 'dark' : 'light';
  const dark = colorMode === 'dark';
  const p = theme.palette;
  const templateSurface = {
    christmas: '#fff5f2',
    halloween: '#fff4e8',
    'new-year': '#eef4ff',
    valentine: '#fff0f5',
    'costa-rica': '#edf5ff',
    'black-friday': '#ededed',
    summer: '#e9fbf8',
    futuristic: '#edf2ff',
  }[theme.id] || p.surface;
  const backgroundGradient = {
    christmas: 'radial-gradient(circle at 90% 0%, #ffe8ec 0 16%, transparent 42%), linear-gradient(145deg, #fff7f8, #fff)',
    halloween: 'radial-gradient(circle at 82% 8%, #7c3aed55, transparent 32%), linear-gradient(145deg, #160d24, #32163f)',
    'new-year': 'radial-gradient(circle at 85% 0%, #c8952444, transparent 30%), linear-gradient(145deg, #101a38, #1e4b8f)',
    valentine: 'radial-gradient(circle at 90% 0%, #f9b4c855, transparent 34%), linear-gradient(145deg, #fff0f5, #fff)',
    'costa-rica': 'linear-gradient(135deg, #eef6ff, #fff 48%, #fff1f2)',
    'black-friday': 'radial-gradient(circle at 85% 0%, #d69a2540, transparent 30%), linear-gradient(145deg, #111318, #29231a)',
    summer: 'radial-gradient(circle at 90% 0%, #f2a23a55, transparent 30%), linear-gradient(145deg, #e6fbfb, #fff)',
    futuristic: 'radial-gradient(circle at 90% 0%, #6c8cff55, transparent 32%), linear-gradient(145deg, #111a3a, #17244e)',
  }[theme.id] || (dark ? `linear-gradient(145deg, ${p.background}, #111827)` : `linear-gradient(145deg, ${p.background}, #ffffff)`);
  const tokens = {
    '--bg-app': dark ? '#09090b' : '#f5f6f8', '--bg-sidebar': dark ? '#111113' : templateSurface, '--bg-header': dark ? '#111113' : templateSurface, '--bg-card': dark ? '#18181b' : templateSurface, '--bg-elevated': dark ? '#1f1f23' : templateSurface, '--bg-input': dark ? '#202024' : templateSurface, '--bg-hover': dark ? '#27272a' : '#f4f4f5', '--bg-active': dark ? '#3f3f46' : '#f0efff', '--text-primary': dark ? '#fafafa' : '#18181b', '--text-secondary': dark ? '#a1a1aa' : '#52525b', '--text-muted': dark ? '#71717a' : '#737382', '--border-color': dark ? '#3f3f46' : '#e4e4e7', '--accent-primary': dark ? '#a78bfa' : p.primary, '--accent-hover': p.accent, '--text-on-accent': '#ffffff', '--color-success': dark ? '#34d399' : '#047857', '--color-warning': dark ? '#fbbf24' : '#92400e', '--color-danger': dark ? '#f87171' : '#b91c1c', '--color-info': dark ? '#60a5fa' : '#2563eb', '--focus-ring': dark ? '#a78bfa' : p.primary, '--shadow-color': dark ? '#00000080' : '#24243a18',
    '--ink': dark ? '#fafafa' : '#18181b', '--muted': dark ? '#a1a1aa' : '#737382', '--line': dark ? '#3f3f46' : '#e4e4e7', '--bg': dark ? '#09090b' : '#f5f6f8', '--card': dark ? '#18181b' : templateSurface, '--sidebar': dark ? '#111113' : templateSurface, '--soft': dark ? '#1f1f23' : '#f5f5f7', '--theme-primary': p.primary, '--theme-primary-hover': p.accent, '--theme-primary-gradient': `linear-gradient(135deg, ${p.primary}, ${dark ? p.accent : p.primary})`,
    '--theme-background': p.background, '--theme-background-gradient': backgroundGradient,
    '--theme-sidebar-background': dark ? '#171923' : templateSurface, '--theme-sidebar-text': dark ? '#f8fafc' : p.text, '--theme-sidebar-active-background': p.primary, '--theme-sidebar-active-text': '#ffffff',
    '--theme-header-background': dark ? '#1e2230' : templateSurface, '--theme-header-text': dark ? '#f8fafc' : p.text, '--theme-surface-primary': templateSurface, '--theme-surface-secondary': dark ? '#24283a' : p.background, '--theme-surface-elevated': dark ? '#2e3348' : templateSurface,
    '--theme-card-background': dark ? '#202536' : templateSurface, '--theme-card-border': dark ? `${p.accent}66` : `${p.primary}2b`, '--theme-card-shadow': dark ? `0 10px 28px ${p.primary}38` : `0 8px 24px ${p.primary}16`,
    '--theme-secondary': p.accent, '--theme-accent': p.accent, '--theme-text-primary': dark ? '#f8fafc' : p.text, '--theme-text-secondary': dark ? '#d1d5db' : '#4b5563', '--theme-text-muted': dark ? '#9ca3af' : '#737382', '--theme-text': dark ? '#f8fafc' : p.text,
    '--theme-border': dark ? `${p.accent}4d` : `${p.primary}26`, '--theme-divider': dark ? '#ffffff1f' : '#e5e7eb', '--theme-input-background': dark ? '#171923' : templateSurface, '--theme-input-border': dark ? `${p.accent}66` : '#d9dce5', '--theme-focus-ring': `${p.accent}66`,
    '--theme-table-background': dark ? '#202536' : templateSurface, '--theme-table-header': dark ? '#2b3042' : `${p.primary}0d`, '--theme-table-row-alternate': dark ? '#252a3b' : `${p.primary}05`, '--theme-table-row-hover': `${p.accent}18`, '--theme-modal-background': dark ? '#202536' : templateSurface, '--theme-dropdown-background': dark ? '#202536' : templateSurface, '--theme-chat-background': dark ? '#171923' : p.background, '--theme-scrollbar': p.primary, '--theme-chart-primary': p.primary, '--theme-chart-secondary': p.accent,
  };
  if (config.highContrast) Object.assign(tokens, {
    '--theme-text-primary': dark ? '#ffffff' : '#090909',
    '--theme-text-secondary': dark ? '#f3f4f6' : '#202020',
    '--theme-text-muted': dark ? '#e5e7eb' : '#3f3f46',
    '--theme-card-border': dark ? '#ffffff80' : '#00000055',
    '--theme-input-border': dark ? '#ffffffaa' : '#00000088',
    '--theme-focus-ring': p.accent,
  });
  root.dataset.adminTheme = theme.id;
  root.dataset.colorMode = colorMode;
  document.documentElement.dataset.theme = colorMode;
  document.documentElement.style.colorScheme = colorMode;
  try { localStorage.setItem('drop-zone-color-mode', colorMode); } catch { /* storage is optional */ }
  root.dataset.themeIntensity = String(config.intensity ?? 60);
  const intensity = Number(config.intensity ?? 60);
  root.dataset.themeIntensityLevel = intensity < 12 ? '0' : intensity < 38 ? '25' : intensity < 63 ? '50' : intensity < 88 ? '75' : '100';
  Object.entries(tokens).forEach(([name, value]) => root.style.setProperty(name, value));
  root.classList.toggle('dz-theme-reduced-motion', Boolean(config.reducedMotion));
  root.classList.toggle('dz-theme-high-contrast', Boolean(config.highContrast));
  root.classList.toggle('dz-theme-no-decorations', !config.decorations);
}
