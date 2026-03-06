/**
 * Pearson Secondary Schools - Delayed Scripts
 * Loaded after the page is interactive. Used for analytics, third-party scripts, etc.
 */

/**
 * Initializes analytics and third-party integrations.
 * In production: integrate with Adobe Analytics / Launch, Google Tag Manager, etc.
 */
export default function init() {
  // Initialize analytics data layer
  window.adobeDataLayer = window.adobeDataLayer || [];
  window.adobeDataLayer.push({
    event: 'pageLoad',
    page: {
      siteSection: 'schools',
      subSection: 'secondary',
      template: 'landing',
      language: 'en-GB',
      country: 'UK',
    },
  });

  // Load Adobe Launch / AppMeasurement (replace with actual script URL)
  // loadScript('//assets.adobedtm.com/YOUR_LAUNCH_SCRIPT.js', { async: true });

  // Cookie consent (e.g. OneTrust)
  // loadScript('https://cdn.cookielaw.org/scripttemplates/otSDKStub.js', {
  //   'data-domain-script': 'YOUR_ONETRUST_DOMAIN_SCRIPT_ID',
  // });

  // Lazy-load non-critical images
  if ('IntersectionObserver' in window) {
    const lazyImages = document.querySelectorAll('img[loading="lazy"]');
    const imageObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const img = entry.target;
          if (img.dataset.src) {
            img.src = img.dataset.src;
            img.removeAttribute('data-src');
          }
          imageObserver.unobserve(img);
        }
      });
    });
    lazyImages.forEach((img) => imageObserver.observe(img));
  }

  // Track CTA clicks for analytics
  document.querySelectorAll('.button, a[class*="button"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      window.adobeDataLayer.push({
        event: 'ctaClick',
        cta: {
          text: btn.textContent.trim(),
          href: btn.href || btn.querySelector('a')?.href,
          section: btn.closest('[data-block-name]')?.dataset?.blockName,
        },
      });
    });
  });
}
