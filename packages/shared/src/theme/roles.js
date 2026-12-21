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
    // Passenger app (emerald and gold): mobile only, the portal does not use these.
    primary: '#005D42', 'on-primary': '#FFFFFF', 'primary-dot': '#047857',
    gold: '#D97707', 'gold-tint': '#FFEDE3', 'gold-ink': '#4D2600', 'gold-icon': '#904D00',
    // Highlights that follow the season (Phase 44); gold the rest of the year. Never for warnings, prices or main buttons.
    accent: '#D97707', 'accent-tint': '#FFEDE3', 'accent-ink': '#4D2600', 'accent-icon': '#904D00',
    field: '#F0F5F0', outline: '#BDC9C1', 'ink-variant': '#3E4943',
  },
  dark: {
    canvas: '#0A1322', surface: '#101B2D', 'surface-2': '#142136', 'surface-3': '#1B2A42',
    line: '#23344E', 'line-soft': '#1B2A42', 'line-strong': '#314664',
    ink: '#EEF2F8', 'ink-2': '#CBD5E1', 'ink-3': '#B6C2D3', muted: '#94A3B8', faint: '#6E809A',
    primary: '#7BD8B1', 'on-primary': '#003827', 'primary-dot': '#7BD8B1',
    gold: '#D97707', 'gold-tint': '#3C1C00', 'gold-ink': '#FFB77D', 'gold-icon': '#FFB77D',
    accent: '#D97707', 'accent-tint': '#3C1C00', 'accent-ink': '#FFB77D', 'accent-icon': '#FFB77D',
    field: '#1B2A42', outline: '#314664', 'ink-variant': '#B6C2D3',
  },
};

module.exports = { roles };
