# Pearson Secondary Schools — AEM + EDS POC

A Proof of Concept demonstrating how to build the [Pearson UK Secondary Schools](https://www.pearson.com/en-gb/schools/secondary.html) page using **Adobe Experience Manager (AEM) as a Cloud Service** combined with **Edge Delivery Services (EDS)**, with content authored via the **Universal Editor**.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                        CONTENT AUTHORING                            │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │              AEM as a Cloud Service (Author)                 │  │
│  │                                                              │  │
│  │   ┌──────────────────────┐   ┌──────────────────────────┐  │  │
│  │   │   Universal Editor   │   │   AEM Content (JCR)      │  │  │
│  │   │  (React-based WYSIWYG│   │  /content/pearson-       │  │  │
│  │   │   editing overlay)   │   │   secondary/en-gb/...    │  │  │
│  │   └──────────┬───────────┘   └──────────────────────────┘  │  │
│  │              │ reads/writes via Admin API                    │  │
│  └──────────────┼───────────────────────────────────────────────┘  │
│                 │                                                    │
│        component-models.json defines editable fields                │
│        component-definition.json defines available blocks           │
└─────────────────────────────────────────────────────────────────────┘
                          │
                          │  fstab.yaml mountpoint
                          │  AEM renders HTML from JCR content
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    EDGE DELIVERY SERVICES (CDN)                     │
│                                                                     │
│   GitHub repo (this repo) ──push──► AEM EDS pipeline               │
│                                          │                          │
│   /blocks/*      → Block JS/CSS          │  HTML from AEM           │
│   /scripts/*     → Core EDS scripts      │  + Block decorators      │
│   /styles/*      → Global CSS            │  = Final page            │
│                                          │                          │
│   aem.page (preview)  aem.live (live)   ◄──── served at CDN edge   │
└─────────────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         END USER (BROWSER)                          │
│   Lighthouse score: Performance 90+, Accessibility 95+, SEO 90+    │
└─────────────────────────────────────────────────────────────────────┘
```

### Key Concepts

| Concept | Description |
|---------|-------------|
| **fstab.yaml** | Defines AEM as the content mountpoint. EDS fetches HTML from AEM. |
| **Universal Editor** | WYSIWYG editor that instruments AEM content with `data-aue-*` attributes, enabling in-context editing on the live preview URL. |
| **component-definition.json** | Registers all available blocks/components in the Universal Editor sidebar. |
| **component-models.json** | Defines the editable fields for each block (text, richtext, media references, selects). |
| **component-filters.json** | Controls which components can be inserted into which containers. |
| **Blocks** | Self-contained JS+CSS modules in `/blocks/`. EDS auto-discovers and loads them based on class names in the HTML. |

---

## Project Structure

```
pearson-secondary-eds/
│
├── fstab.yaml                    # AEM mountpoint config
├── paths.json                    # Path mapping AEM → EDS URL
├── head.html                     # Custom <head> HTML (UE meta tags)
├── helix-query.yaml              # Content query index config
├── package.json                  # Dev dependencies (ESLint, AEM CLI)
│
├── component-definition.json     # UE: available blocks in sidebar
├── component-models.json         # UE: editable fields per block
├── component-filters.json        # UE: which blocks go where
│
├── scripts/
│   ├── aem.js                    # EDS core library (helpers, loaders)
│   ├── scripts.js                # Main page orchestration (eager/lazy/delayed)
│   └── delayed.js                # Analytics, non-critical 3rd-party scripts
│
├── styles/
│   ├── styles.css                # Global styles + Pearson design tokens
│   ├── fonts.css                 # Web font definitions (lazy loaded)
│   └── lazy-styles.css           # Non-critical CSS (lazy loaded)
│
├── blocks/
│   ├── header/                   # Site header with sticky nav + mega menu
│   ├── footer/                   # Site footer with nav columns + social links
│   ├── hero/                     # Full-width hero with stats bar
│   ├── cards/                    # Product/feature card grid (multiple variants)
│   ├── subject-cards/            # Subject navigation grid with colour coding
│   ├── columns/                  # Flexible column layout (2-col, 3-col, 60/40)
│   ├── teaser/                   # Split image + text teaser
│   └── promo-banner/             # Full-width CTA banner
│
├── content/
│   └── secondary.html            # Sample AEM page content (with UE attributes)
│
└── .github/
    ├── workflows/
    │   └── build-deploy.yml      # CI/CD: lint → preview → live
    └── lighthouse-budget.json    # Performance budgets (LCP, CLS, TBT)
```

---

## Page Sections (Pearson Secondary)

The `content/secondary.html` models these sections from the live page:

| Section | Block | Variant | Description |
|---------|-------|---------|-------------|
| 1 | `hero` | default | Full-width hero with background image, eyebrow, h1, CTAs, stats bar |
| 2 | `cards` | `four-col` | Featured solutions: ActiveLearn, Revise, Assessment, IGCSE |
| 3 | `subject-cards` | default | 12 subject navigation cards with colour coding |
| 4 | `teaser` | default (image left) | ActiveLearn feature with bullet list |
| 5 | `teaser` | `image-right` | PD Academy feature |
| 6 | `cards` | default (3-col) | Latest blog articles |
| 7 | `columns` | `four-col` | Qualifications: GCSE, A Level, IGCSE, BTEC |
| 8 | `promo-banner` | `centered` | "Get in Touch" CTA section |

---

## Block Variants Quick Reference

### `hero`
```
hero                    default (dark background, left-aligned)
hero centered           center-aligned content
hero light              light blue background
hero no-stats           no stats bar below hero
```

### `cards`
```
cards                   auto-fill grid (default 3-col on desktop)
cards four-col          4-column grid
cards horizontal        horizontal card layout
cards icon-cards        icon-based cards (no full background images)
```

### `teaser`
```
teaser                  image left, content right
teaser image-right      image right, content left
teaser dark             dark navy background
teaser compact          narrower image column
```

### `promo-banner`
```
promo-banner            default (Pearson blue)
promo-banner navy       dark navy background
promo-banner light-blue light blue background
promo-banner white      white with border
promo-banner centered   centered layout (content + CTA stacked)
```

### `columns`
```
columns                 2 equal columns (default)
columns three-col       3 equal columns
columns sixty-forty     60/40 split
columns forty-sixty     40/60 split
```

---

## Universal Editor Integration

Each block and editable element carries `data-aue-*` attributes that tell Universal Editor:

- **`data-aue-resource`** — JCR path in AEM (e.g. `urn:aemconnection:/content/pearson-secondary/...`)
- **`data-aue-type`** — Type of element: `component`, `container`, `text`, `richtext`, `media`
- **`data-aue-filter`** — Which component filter applies (controls what can be added)
- **`data-aue-label`** — Display name in the editor panel
- **`data-aue-prop`** — Property name in the model (maps to `component-models.json`)

Example from the hero block:
```html
<div class="hero"
     data-aue-resource="urn:aemconnection:/content/pearson-secondary/en-gb/schools/secondary/jcr:content/root/container0/hero"
     data-aue-type="component"
     data-aue-label="Hero">
  <h1 data-aue-type="richtext" data-aue-prop="headline">
    Supporting every step of the secondary school journey
  </h1>
</div>
```

The `component-models.json` entry for `hero` defines `headline` as a richtext field, so Universal Editor renders a rich text editor when the author clicks on it.

---

## Setup & Local Development

### Prerequisites
- Node.js 20+
- AEM as a Cloud Service author instance (or use the AEM EDS simulator)
- GitHub repository connected to AEM EDS

### 1. Clone & Install

```bash
git clone https://github.com/<org>/pearson-secondary-eds.git
cd pearson-secondary-eds
npm install
```

### 2. Configure AEM Connection

Update `fstab.yaml` with your AEM author URL:
```yaml
mountpoints:
  /:
    url: https://author-p<programId>-e<environmentId>.adobeaemcloud.com/content/pearson-secondary
    type: markup
```

Update `head.html` with your AEM connection:
```html
<meta name="urn:adobe:aue:system:aemconnection"
      content="aem:https://author-p<programId>-e<environmentId>.adobeaemcloud.com">
```

### 3. Run Local Development Server

```bash
npx @adobe/aem-cli up
```

This starts a local proxy at `http://localhost:3000` that:
- Serves block JS/CSS from your local filesystem
- Proxies content requests to AEM (or .aem.page preview)

### 4. Deploy to AEM EDS

1. Push to `main` branch — GitHub Actions auto-runs lint + deploy
2. Preview: `https://main--pearson-secondary-eds--<org>.aem.page`
3. Live: Triggered manually via `workflow_dispatch` → environment `live`

### 5. Open in Universal Editor

```
https://experience.adobe.com/#/aem/editor/canvas/main--pearson-secondary-eds--<org>.aem.page/en-gb/schools/secondary.html
```

---

## GitHub Actions CI/CD

| Job | Trigger | Description |
|-----|---------|-------------|
| `lint` | All pushes + PRs | ESLint (JS), Stylelint (CSS), JSON validation |
| `accessibility` | PRs only | aXe accessibility audit + HTML structure checks |
| `deploy-preview` | Push to `main` | Notifies AEM EDS, purges cache, runs Lighthouse |
| `deploy-live` | Manual `workflow_dispatch` with `live` | Promotes preview to live via Admin API |

### Required GitHub Secrets

| Secret | Description |
|--------|-------------|
| `AEM_ORG` | Your AEM EDS organisation name |
| `AEM_ADMIN_TOKEN` | AEM Admin API authentication token |
| `SLACK_WEBHOOK_URL` | (Optional) Slack webhook for deployment notifications |

---

## Performance Targets (Lighthouse Budget)

| Metric | Budget |
|--------|--------|
| LCP (Largest Contentful Paint) | ≤ 2.5s |
| FCP (First Contentful Paint) | ≤ 1.5s |
| TBT (Total Blocking Time) | ≤ 200ms |
| CLS (Cumulative Layout Shift) | ≤ 0.1 |
| Performance score | ≥ 90 |
| Accessibility score | ≥ 95 |
| SEO score | ≥ 90 |

EDS achieves these targets through:
- **No framework** — vanilla JS only, zero runtime overhead
- **3-phase loading** — eager (LCP), lazy (rest of page), delayed (analytics)
- **Optimised images** — WebP with responsive srcsets via AEM asset delivery
- **Edge CDN** — content served from 300+ PoPs worldwide

---

## Adding a New Block

1. Create `/blocks/my-block/my-block.js` and `my-block.css`
2. Add component definition to `component-definition.json`
3. Add field model to `component-models.json`
4. Add filter rules to `component-filters.json`
5. Add a row to the content HTML using the block name as the class
6. EDS automatically discovers and loads it

---

## AEM Content Model (JCR Structure)

```
/content/pearson-secondary/en-gb/schools/secondary
  └── jcr:content
      ├── jcr:title = "Secondary Schools"
      ├── jcr:description = "Supporting secondary school education..."
      └── root [cq:Container]
          ├── container0 [cq:Container]    → Section 1 (hero)
          │   └── hero [core/franklin/components/block/v1/block]
          │       ├── name = "Hero"
          │       ├── model = "hero"
          │       ├── eyebrow = "Secondary Schools"
          │       ├── headline = "<h1>Supporting every step..."
          │       ├── description = "<p>From curriculum resources..."
          │       ├── primaryCTAText = "Explore Resources"
          │       └── primaryCTALink = "/en-gb/schools/secondary/resources.html"
          │
          ├── container1 [cq:Container]    → Section 2 (solutions cards)
          ├── container2 [cq:Container]    → Section 3 (subject cards)
          ├── container3 [cq:Container]    → Section 4 (ActiveLearn teaser)
          ├── container4 [cq:Container]    → Section 5 (PD Academy teaser)
          ├── container5 [cq:Container]    → Section 6 (blog cards)
          ├── container6 [cq:Container]    → Section 7 (qualifications columns)
          └── container7 [cq:Container]    → Section 8 (promo banner)
```
