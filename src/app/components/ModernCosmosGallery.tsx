import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Maximize2, Monitor, Smartphone, X } from 'lucide-react';
import './ModernCosmosGallery.css';

type Device = 'desktop' | 'mobile';
type PageId = 'home' | 'astrology' | 'consultation' | 'testimonials';

interface WebsitePage {
  id: PageId;
  title: string;
  path: string;
  desktop: string;
  mobile: string;
}

// Keep filenames in sync with the screenshot captures placed in public/case-studies/modern-cosmos-gallery/.
export const MODERN_COSMOS_SCREENSHOTS: WebsitePage[] = [
  {
    id: 'home',
    title: 'Homepage',
    path: '/',
    desktop: 'home-desktop.webp',
    mobile: 'home-mobile.webp',
  },
  {
    id: 'astrology',
    title: 'Astrology',
    path: '/archetypal-astrologer/',
    desktop: 'astrology-desktop.webp',
    mobile: 'astrology-mobile.webp',
  },
  {
    id: 'consultation',
    title: 'Consultation',
    path: '/nebular/',
    desktop: 'consultation-desktop.webp',
    mobile: 'consultation-mobile.webp',
  },
  {
    id: 'testimonials',
    title: 'Testimonials',
    path: '/testimonials/',
    desktop: 'testimonials-desktop.webp',
    mobile: 'testimonials-mobile.webp',
  },
];

const ASSET_BASE = '/case-studies/modern-cosmos-gallery/';
const DEVICE_LABEL: Record<Device, string> = { desktop: 'Desktop', mobile: 'Mobile' };

function assetPath(filename: string) {
  return `${ASSET_BASE}${filename}`;
}

export function ModernCosmosGallery() {
  const [devices, setDevices] = useState<Record<PageId, Device>>({
    home: 'desktop',
    astrology: 'desktop',
    consultation: 'desktop',
    testimonials: 'desktop',
  });
  const [active, setActive] = useState<{ page: WebsitePage; device: Device } | null>(null);
  const [unavailable, setUnavailable] = useState<Record<string, boolean>>({});
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (active && !dialog.open) dialog.showModal();
    if (!active && dialog.open) dialog.close();
  }, [active]);

  const setDevice = (pageId: PageId, device: Device) => {
    setDevices((current) => ({ ...current, [pageId]: device }));
  };

  const openViewer = (page: WebsitePage, device: Device) => {
    setActive({ page, device });
  };

  const markUnavailable = (src: string) => {
    setUnavailable((current) => ({ ...current, [src]: true }));
  };

  const activeFilename = active ? active.page[active.device] : '';
  const activeSrc = active ? assetPath(activeFilename) : '';
  const activeLabel = active ? `${active.page.title} — ${DEVICE_LABEL[active.device]} screenshot` : '';

  return (
    <section className="mc-gallery" aria-labelledby="mc-gallery-title">
      <div className="mc-gallery__intro">
        <div>
          <p className="mc-gallery__eyebrow">Modern Cosmos · Website views</p>
          <h2 className="mc-gallery__title" id="mc-gallery-title">The site, page by page</h2>
          <p className="mc-gallery__description">
            Explore the homepage and three live sections in desktop and mobile views. Open any capture to inspect the full page.
          </p>
        </div>
        <span className="mc-gallery__count" aria-label="Four pages, eight screenshot views">04 pages <span aria-hidden="true">/</span> 08 views</span>
      </div>

      <div className="mc-gallery__grid">
        {MODERN_COSMOS_SCREENSHOTS.map((page) => {
          const device = devices[page.id];
          const filename = page[device];
          const src = assetPath(filename);
          const pageLabel = `${page.title} — ${DEVICE_LABEL[device]} screenshot`;

          return (
            <article className="mc-shot" key={page.id}>
              <div className="mc-shot__header">
                <div>
                  <h3 className="mc-shot__title">{page.title}</h3>
                  <p className="mc-shot__path">{page.path}</p>
                </div>
                <a
                  className="mc-shot__live-link"
                  href={`https://modern-cosmos.com${page.path}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Visit the live Modern Cosmos ${page.title.toLowerCase()} page (opens in a new tab)`}
                >
                  Live page <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              </div>

              <div className={`mc-shot__stage mc-shot__stage--${device}`}>
                {unavailable[src] ? (
                  <div className="mc-shot__missing" role="status">
                    <span>Screenshot awaiting capture</span>
                    <code>{filename}</code>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="mc-shot__preview"
                    onClick={() => openViewer(page, device)}
                    aria-label={`Open full-page ${pageLabel}`}
                  >
                    <img
                      src={src}
                      alt={pageLabel}
                      loading="lazy"
                      onError={() => markUnavailable(src)}
                    />
                    <span className="mc-shot__expand"><Maximize2 size={14} aria-hidden="true" /> View full page</span>
                  </button>
                )}
              </div>

              <div className="mc-shot__footer">
                <div className="mc-shot__switch" role="group" aria-label={`${page.title} screenshot device view`}>
                  <button
                    type="button"
                    className={device === 'desktop' ? 'is-selected' : ''}
                    aria-pressed={device === 'desktop'}
                    onClick={() => setDevice(page.id, 'desktop')}
                  >
                    <Monitor size={14} aria-hidden="true" /> Desktop
                  </button>
                  <button
                    type="button"
                    className={device === 'mobile' ? 'is-selected' : ''}
                    aria-pressed={device === 'mobile'}
                    onClick={() => setDevice(page.id, 'mobile')}
                  >
                    <Smartphone size={14} aria-hidden="true" /> Mobile
                  </button>
                </div>
                <span className="mc-shot__device-label">{DEVICE_LABEL[device]} view</span>
              </div>
            </article>
          );
        })}
      </div>

      <dialog
        ref={dialogRef}
        className={`mc-viewer${active?.device === 'mobile' ? ' mc-viewer--mobile' : ''}`}
        aria-label={activeLabel || 'Modern Cosmos page screenshot'}
        onClose={() => setActive(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setActive(null);
        }}
      >
        {active && (
          <div className="mc-viewer__content">
            <div className="mc-viewer__toolbar">
              <div>
                <p className="mc-gallery__eyebrow">{active.page.title} · {DEVICE_LABEL[active.device]} view</p>
                <p className="mc-viewer__caption">Full-page screenshot</p>
              </div>
              <button className="mc-viewer__close" type="button" onClick={() => setActive(null)} aria-label="Close full-page screenshot">
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            {unavailable[activeSrc] ? (
              <p className="mc-shot__missing" role="status">Screenshot file not found: <code>{activeFilename}</code></p>
            ) : (
              <img className="mc-viewer__image" src={activeSrc} alt={activeLabel} onError={() => markUnavailable(activeSrc)} />
            )}
            <a className="mc-viewer__open" href={activeSrc} target="_blank" rel="noopener noreferrer">
              Open original image <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </div>
        )}
      </dialog>
    </section>
  );
}
