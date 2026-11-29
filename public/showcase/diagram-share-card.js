var AkDiagramShare = {
  escapeXml: function (unsafe) {
    if (typeof unsafe !== 'string') return '';
    return unsafe
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  },
exportCard: function (root, irData) {
  const svg = root.querySelector('.ak-diagram-svg');
  if (!svg) return;

  const title = (irData.meta && irData.meta.title) || 'AgentKit System Map';
  const preset = root.getAttribute('data-preset') || 'classic';
  const theme = root.getAttribute('data-theme') || 'light';

  const VAR_WHITELIST = [
    '--ak-bg', '--ak-surface', '--ak-surface-border',
    '--ak-text-primary', '--ak-text-secondary', '--ak-text-muted',
    '--ak-accent', '--ak-accent-light',
    '--ak-node-bg', '--ak-node-border',
    '--ak-edge-stroke', '--ak-edge-active',
    '--ak-badge-bg', '--ak-font-sans', '--ak-font-mono'
  ];

  const paletteKey = `${preset}:${theme}`;
  const fallbackPalette = AkDiagramPalettes[paletteKey] || AkDiagramPalettes['classic:light'];

  let computed = null;
  if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
    try { computed = window.getComputedStyle(root); } catch (e) { computed = null; }
  }

  const resolvedVars = {};
  VAR_WHITELIST.forEach(varName => {
    let val = '';
    if (computed && typeof computed.getPropertyValue === 'function') {
      val = computed.getPropertyValue(varName);
    }
    resolvedVars[varName] = (val && val.trim()) ? val.trim() : (fallbackPalette[varName] || '#000000');
  });

  const cardBg = resolvedVars['--ak-bg'];
  const cardSurface = resolvedVars['--ak-surface'];
  const cardBorder = resolvedVars['--ak-surface-border'];
  const textPrimary = resolvedVars['--ak-text-primary'];
  const textMuted = resolvedVars['--ak-text-muted'];
  const accent = resolvedVars['--ak-accent'];

  const cssDeclarations = Object.entries(resolvedVars)
    .map(([k, v]) => `${k}: ${v};`)
    .join(' ');

  const styleBlock = `<style>
    svg {
      ${cssDeclarations}
      font-family: var(--ak-font-sans);
    }
  </style>`;

  // Construct canonical 1200x630 Share Card SVG with self-contained resolved variables
  const shareCardSvg = `<svg viewBox="0 0 1200 630" width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <defs>
      ${styleBlock}
    </defs>
    <rect width="1200" height="630" fill="${cardBg}" rx="12" stroke="${cardBorder}" stroke-width="2"/>
    <g transform="translate(48, 56)">
      <text x="0" y="0" font-family="system-ui, sans-serif" font-size="28" font-weight="700" fill="${textPrimary}">${AkDiagramShare.escapeXml(title)}</text>
      <text x="0" y="28" font-family="system-ui, sans-serif" font-size="14" fill="${textMuted}">AgentKit System Map • Preset: ${AkDiagramShare.escapeXml(preset)} • Theme: ${AkDiagramShare.escapeXml(theme)}</text>
    </g>
    <g transform="translate(48, 120)">
      <rect width="1104" height="450" fill="${cardSurface}" rx="8" stroke="${cardBorder}" stroke-width="1.5"/>
      <svg x="20" y="20" width="1064" height="410" viewBox="${svg.getAttribute('viewBox') || '0 0 1000 600'}">
        ${svg.innerHTML}
      </svg>
    </g>
    <g transform="translate(1050, 595)">
      <text x="0" y="0" font-family="system-ui, sans-serif" font-size="12" font-weight="600" fill="${accent}">AgentKit • Archify v2.16</text>
    </g>
  </svg>`;

  const blob = new Blob([shareCardSvg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-share-card-1200x630.svg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
};
