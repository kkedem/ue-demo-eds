/**
 * Pearson Secondary Schools - EDS Main Scripts
 * Orchestrates page loading: eager (LCP), lazy, and delayed phases.
 * Integrates with AEM via Universal Editor.
 */

import {
  buildBlock,
  loadBlock,
  loadBlocks,
  loadCSS,
  decorateBlocks,
  decorateButtons,
  decorateIcons,
  decorateSections,
  decorateMain,
  setup,
  getMetadata,
  createOptimizedPicture,
} from './aem.js';

const LCP_BLOCKS = ['hero'];

/**
 * Auto-builds blocks that can be inferred from page structure without explicit markup.
 * @param {Element} main - The main element
 */
function buildAutoBlocks(main) {
  try {
    // Hero can be auto-built from first section if it has a picture + heading
    const firstSection = main.querySelector(':scope > div:first-child');
    if (
      firstSection
      && !firstSection.querySelector('.hero')
      && firstSection.querySelector('picture')
      && firstSection.querySelector('h1')
    ) {
      const hero = buildBlock('hero', { elems: [...firstSection.children] });
      firstSection.prepend(hero);
    }
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Auto-block building failed', error);
  }
}

/**
 * Loads the header block into the header element.
 * @param {Element} header - The <header> element
 */
async function loadHeader(header) {
  const headerBlock = buildBlock('header', '');
  header.append(headerBlock);
  decorateBlock(headerBlock);
  return loadBlock(headerBlock);
}

/**
 * Loads the footer block into the footer element.
 * @param {Element} footer - The <footer> element
 */
async function loadFooter(footer) {
  const footerBlock = buildBlock('footer', '');
  footer.append(footerBlock);
  decorateBlock(footerBlock);
  return loadBlock(footerBlock);
}

/**
 * Decorates a block element with required attributes and class.
 * (Local wrapper over aem.js decorateBlock for use in this file)
 */
function decorateBlock(block) {
  const shortBlockName = block.classList[0];
  if (shortBlockName) {
    block.classList.add('block');
    block.dataset.blockName = shortBlockName;
    block.dataset.blockStatus = 'initialized';
    const rows = [...block.children];
    rows.forEach((row) => {
      row.classList.add('block-row');
      [...row.children].forEach((cell) => cell.classList.add('block-col'));
    });
  }
}

/**
 * Loads everything needed to paint the LCP (Largest Contentful Paint) immediately.
 * @param {Element} doc - The document element
 */
async function loadEager(doc) {
  document.documentElement.lang = 'en-GB';
  decorateMain(doc.querySelector('main'));

  const block = doc.querySelector('.hero');
  if (block) {
    const { status } = block.dataset;
    await loadBlock(block);
  }
  document.body.classList.add('appear');
}

/**
 * Loads everything not needed immediately after the LCP.
 * @param {Element} doc - The document element
 */
async function loadLazy(doc) {
  const main = doc.querySelector('main');

  // Load remaining blocks (all sections except already-loaded LCP blocks)
  await loadBlocks(main);

  // Load header and footer in parallel
  const [header, footer] = await Promise.all([
    loadHeader(doc.querySelector('header')),
    loadFooter(doc.querySelector('footer')),
  ]);

  // Load lazy styles
  loadCSS(`${window.hlx.codeBasePath}/styles/lazy-styles.css`);

  // Fonts
  loadCSS(`${window.hlx.codeBasePath}/styles/fonts.css`);

  // Load Universal Editor library if in author mode
  const ueMeta = doc.querySelector(
    'meta[name="urn:adobe:aue:system:aemconnection"]',
  );
  if (ueMeta || window.location.search.includes('authorMode=true')) {
    loadScript(
      'https://universal-editor-service.adobe.io/corslib/LATEST',
      { async: true },
    );
  }
}

/**
 * Loads everything that can wait until after the page is interactive.
 * @param {Element} doc - The document element
 */
async function loadDelayed(doc) {
  // Load delayed.js dynamically to avoid blocking
  const { default: delayedInit } = await import('./delayed.js');
  delayedInit();
}

/**
 * Helper to load a script tag.
 */
function loadScript(src, attrs = {}) {
  return new Promise((resolve, reject) => {
    if (!document.querySelector(`head > script[src="${src}"]`)) {
      const script = document.createElement('script');
      script.src = src;
      Object.entries(attrs).forEach(([key, val]) => script.setAttribute(key, val));
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    } else {
      resolve();
    }
  });
}

/**
 * Main page initialization entry point.
 */
async function loadPage() {
  setup();
  await loadEager(document);
  await loadLazy(document);
  loadDelayed(document);
}

loadPage();
