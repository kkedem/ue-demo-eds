/*
 * Copyright 2024 Adobe. All rights reserved.
 * AEM EDS Core Library - adapted for Pearson Secondary Schools POC
 * Handles block decoration, section loading, lazy loading, and Universal Editor integration
 */

/* Core EDS helper functions */

/**
 * Sanitizes a string for use as a CSS class name.
 * @param {string} name - The string to sanitize
 * @returns {string} Sanitized class name
 */
export function toClassName(name) {
  return typeof name === 'string'
    ? name
        .toLowerCase()
        .replace(/[^0-9a-z]/gi, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
    : '';
}

/**
 * Returns a picture element with appropriate srcsets for responsive images.
 * @param {string} src - Image source URL
 * @param {string} [alt] - Alt text
 * @param {boolean} [eager] - Whether to load eagerly (LCP images)
 * @param {Array} [breakpoints] - Array of breakpoint config objects
 * @returns {Element} The picture element
 */
export function createOptimizedPicture(
  src,
  alt = '',
  eager = false,
  breakpoints = [
    { media: '(min-width: 600px)', width: '2000' },
    { width: '750' },
  ],
) {
  const url = new URL(src, window.location.href);
  const picture = document.createElement('picture');
  const { pathname } = url;
  const ext = pathname.substring(pathname.lastIndexOf('.') + 1);

  // WebP sources for supported formats
  if (ext !== 'svg') {
    breakpoints.forEach((br) => {
      const source = document.createElement('source');
      if (br.media) source.setAttribute('media', br.media);
      source.setAttribute('type', 'image/webp');
      source.setAttribute(
        'srcset',
        `${pathname}?width=${br.width}&format=webply&optimize=medium`,
      );
      picture.appendChild(source);
    });
  }

  // Fallback img
  const img = document.createElement('img');
  img.setAttribute('loading', eager ? 'eager' : 'lazy');
  img.setAttribute('alt', alt);
  picture.appendChild(img);
  img.setAttribute(
    'src',
    `${pathname}?width=${breakpoints[breakpoints.length - 1].width}&format=${ext}&optimize=medium`,
  );

  return picture;
}

/**
 * Normalize block name from class string to kebab-case.
 */
function normalizeBlockName(name) {
  return toClassName(name);
}

/**
 * Gets the list of block classes from an element.
 */
function getBlockClassList(block) {
  return [...block.classList].filter((cls) => cls !== 'block');
}

/**
 * Decorates a block element with data attributes and extra classes.
 * @param {Element} block - The block element
 */
export function decorateBlock(block) {
  const shortBlockName = block.classList[0];
  if (shortBlockName) {
    block.classList.add('block');
    block.dataset.blockName = shortBlockName;
    block.dataset.blockStatus = 'initialized';

    // Wrap block cells
    const rows = [...block.children];
    rows.forEach((row) => {
      row.classList.add('block-row');
      [...row.children].forEach((cell) => cell.classList.add('block-col'));
    });
  }
}

/**
 * Decorates all blocks within a given element.
 * @param {Element} main - The main element
 */
export function decorateBlocks(main) {
  main
    .querySelectorAll('div.section > div > div')
    .forEach((block) => decorateBlock(block));
}

/**
 * Builds a block element from a section's content.
 * @param {string} blockName - Name of the block
 * @param {string|Element} content - Block content
 * @returns {Element} The constructed block element
 */
export function buildBlock(blockName, content) {
  const table = typeof content === 'string' ? [[content]] : content;
  const blockEl = document.createElement('div');
  blockEl.classList.add(blockName);
  table.forEach((row) => {
    const rowEl = document.createElement('div');
    row.forEach((col) => {
      const colEl = document.createElement('div');
      const vals = col.elems ? col.elems : [col];
      vals.forEach((val) => {
        if (val) {
          if (typeof val === 'string') {
            colEl.innerHTML += val;
          } else {
            colEl.appendChild(val);
          }
        }
      });
      rowEl.appendChild(colEl);
    });
    blockEl.appendChild(rowEl);
  });
  return blockEl;
}

/**
 * Loads a CSS file.
 * @param {string} href - The path to the CSS file
 */
export function loadCSS(href) {
  return new Promise((resolve, reject) => {
    if (!document.querySelector(`head > link[href="${href}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.onload = resolve;
      link.onerror = reject;
      document.head.appendChild(link);
    } else {
      resolve();
    }
  });
}

/**
 * Loads a script file.
 * @param {string} src - The path to the script
 * @param {Object} [attrs] - Optional attributes for the script tag
 */
export function loadScript(src, attrs = {}) {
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
 * Reads options from a block's class list (e.g. "hero centered dark").
 * @param {Element} block - The block element
 * @returns {Object} Options object
 */
export function readBlockConfig(block) {
  const config = {};
  block.querySelectorAll(':scope > div').forEach((row) => {
    if (row.children) {
      const cols = [...row.children];
      if (cols[1]) {
        const col = cols[1];
        const name = toClassName(cols[0].textContent);
        let val;
        if (col.querySelector('a')) {
          const as = [...col.querySelectorAll('a')];
          if (as.length === 1) {
            val = as[0].href;
          } else {
            val = as.map((a) => a.href);
          }
        } else if (col.querySelector('img')) {
          val = col.querySelector('img').src;
        } else if (col.querySelector('p')) {
          const ps = [...col.querySelectorAll('p')];
          if (ps.length === 1) {
            val = ps[0].textContent;
          } else {
            val = ps.map((p) => p.textContent);
          }
        } else val = col.textContent;
        config[name] = val;
      }
    }
  });
  return config;
}

/**
 * Decorates sections with metadata and section classes.
 * @param {Element} main - The main element
 */
export function decorateSections(main) {
  main.querySelectorAll(':scope > div').forEach((section) => {
    const wrappers = [];
    let defaultContent = false;
    [...section.children].forEach((e) => {
      if (e.tagName === 'DIV' || !defaultContent) {
        const wrapper = document.createElement('div');
        wrappers.push(wrapper);
        defaultContent = e.tagName !== 'DIV';
        if (defaultContent) wrapper.classList.add('default-content-wrapper');
      }
      wrappers[wrappers.length - 1].append(e);
    });
    wrappers.forEach((wrapper) => section.append(wrapper));
    section.classList.add('section');
    section.dataset.sectionStatus = 'initialized';

    // Apply section metadata
    const sectionMeta = section.querySelector('div.section-metadata');
    if (sectionMeta) {
      const meta = readBlockConfig(sectionMeta);
      Object.keys(meta).forEach((key) => {
        if (key === 'style') {
          const styles = meta.style.split(',').map((s) => toClassName(s.trim()));
          styles.forEach((s) => section.classList.add(s));
        } else {
          section.dataset[toClassName(key)] = meta[key];
        }
      });
      sectionMeta.parentNode.remove();
    }
  });
}

/**
 * Decorates anchors as buttons where appropriate.
 * @param {Element} element - The element to search within
 */
export function decorateButtons(element) {
  element.querySelectorAll('a').forEach((a) => {
    a.title = a.title || a.textContent;
    if (a.href !== a.textContent) {
      const up = a.parentElement;
      const twoup = a.parentElement.parentElement;
      if (!a.querySelector('img')) {
        if (
          up.childNodes.length === 1
          && (up.tagName === 'P' || up.tagName === 'DIV')
        ) {
          a.className = 'button primary';
          up.classList.add('button-container');
        }
        if (
          up.childNodes.length === 1
          && up.tagName === 'STRONG'
          && twoup.childNodes.length === 1
          && twoup.tagName === 'P'
        ) {
          a.className = 'button primary';
          twoup.classList.add('button-container');
        }
        if (
          up.childNodes.length === 1
          && up.tagName === 'EM'
          && twoup.childNodes.length === 1
          && twoup.tagName === 'P'
        ) {
          a.className = 'button secondary';
          twoup.classList.add('button-container');
        }
      }
    }
  });
}

/**
 * Decorates icons within the page.
 * @param {Element} element - Root element to search within
 * @param {string} [prefix] - Prefix for icon paths
 */
export function decorateIcons(element, prefix = '') {
  const icons = [...element.querySelectorAll('span.icon')];
  icons.forEach((span) => {
    const iconName = [...span.classList]
      .find((c) => c.startsWith('icon-'))
      ?.substring(5);
    if (iconName) {
      const icon = document.createElement('img');
      icon.dataset.iconName = iconName;
      icon.src = `${window.hlx.codeBasePath}${prefix}/icons/${iconName}.svg`;
      icon.alt = iconName;
      icon.loading = 'lazy';
      span.appendChild(icon);
    }
  });
}

/**
 * Loads a block's JS and CSS.
 * @param {Element} block - The block element
 */
export async function loadBlock(block) {
  const status = block.dataset.blockStatus;
  if (status !== 'loading' && status !== 'loaded') {
    block.dataset.blockStatus = 'loading';
    const blockName = block.dataset.blockName;
    try {
      const cssLoaded = loadCSS(
        `${window.hlx.codeBasePath}/blocks/${blockName}/${blockName}.css`,
      );
      const decorationComplete = new Promise((resolve) => {
        (async () => {
          try {
            const mod = await import(
              `${window.hlx.codeBasePath}/blocks/${blockName}/${blockName}.js`
            );
            if (mod.default) {
              await mod.default(block);
            }
          } catch (error) {
            // eslint-disable-next-line no-console
            console.log(`Failed to load block: ${blockName}`, error);
          }
          resolve();
        })();
      });
      await Promise.all([cssLoaded, decorationComplete]);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.log(`Failed loading ${blockName}`, error);
    }
    block.dataset.blockStatus = 'loaded';
  }
  return block;
}

/**
 * Loads all blocks within a section.
 * @param {Element} section - The section element
 */
export async function loadBlocks(section) {
  const blocks = [...section.querySelectorAll('div.block')];
  for (let i = 0; i < blocks.length; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await loadBlock(blocks[i]);
    section.dataset.sectionStatus = 'loaded';
  }
}

/**
 * Gets metadata value by name.
 * @param {string} name - The meta name
 * @returns {string} Meta content value
 */
export function getMetadata(name) {
  const attr = name && name.includes(':') ? 'property' : 'name';
  const meta = [...document.head.querySelectorAll(`meta[${attr}="${name}"]`)]
    .map((m) => m.content)
    .join(', ');
  return meta || '';
}

/**
 * Sets up HLX global object.
 */
export function setup() {
  window.hlx = window.hlx || {};
  window.hlx.RUM_MASK_URL = 'full';
  window.hlx.codeBasePath = '';
  window.hlx.lighthouse = new URLSearchParams(window.location.search).get('lighthouse') === 'on';

  const scriptEl = document.querySelector('script[src$="/scripts/scripts.js"]');
  if (scriptEl) {
    try {
      [window.hlx.codeBasePath] = new URL(scriptEl.src).pathname.split('/scripts/scripts.js');
    } catch (error) {
      // eslint-disable-next-line no-console
      console.log(error);
    }
  }
}

/**
 * Decorates the main element with sections, blocks, and content.
 * @param {Element} main - The main element
 */
export function decorateMain(main) {
  decorateButtons(main);
  decorateIcons(main);
  decorateSections(main);
  decorateBlocks(main);
}

/**
 * Checks if Universal Editor is active.
 * @returns {boolean}
 */
export function isUniversalEditorActive() {
  return window.location.search.includes('authorMode=true')
    || !!document.querySelector('meta[name="urn:adobe:aue:system:aemconnection"]');
}

/**
 * Instruments a block with Universal Editor data attributes.
 * @param {Element} el - Element to instrument
 * @param {string} resource - JCR resource path
 * @param {string} type - AUE type (component, container, etc.)
 * @param {string} label - Display label
 */
export function instrumentForUE(el, resource, type = 'component', label = '') {
  if (!el) return;
  el.dataset.aueResource = resource;
  el.dataset.aueType = type;
  if (label) el.dataset.aueLabel = label;
}
