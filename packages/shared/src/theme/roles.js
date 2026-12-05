/**
 * Role colors for light and dark mode. The same names and values as the web portal's
 * (itrike-backend/resources/css/app.css: --canvas, --surface, --ink, ...).
 * Plain CommonJS so the Tailwind preset (Node) and the apps (Metro) share one source.
 */
const roles = {
  light: {
    canvas: '#F8FAFC', surface: '#FFFFFF', 'surface-2': '#F8FAFC', 'surface-3': '#F1F5F9',
    line: '#E2E8F0', 'line-soft': '#F1F5F9', 'line-strong': '#CBD5E1',
    ink: '#0F1E36', 'ink-2': '#334155', 'ink-3': '#475569', muted: '#64748B', faint: '#94A3B8',
  },
  dark: {
    canvas: '#0A1322', surface: '#101B2D', 'surface-2': '#142136', 'surface-3': '#1B2A42',
    line: '#23344E', 'line-soft': '#1B2A42', 'line-strong': '#314664',
    ink: '#EEF2F8', 'ink-2': '#CBD5E1', 'ink-3': '#B6C2D3', muted: '#94A3B8', faint: '#6E809A',
  },
};

module.exports = { roles };
