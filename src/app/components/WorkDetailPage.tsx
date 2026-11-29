import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router';
import {
  fetchPortfolioProjects,
  resolveMediaAlt,
  resolveMediaUrl,
  type SanityPortfolioProject,
} from '../../lib/sanityContent';
import { canonicalProjectId, FALLBACK_PROJECTS, mapSanityProject, toMetaDescription, type PortfolioProject } from '../../lib/portfolioProjects';
import { COLORS, FONTS, GRAIN_SVG_PATTERN } from '../../lib/constants';
import { retryWithBackoff } from '../../lib/retry';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { NotFoundPage } from './NotFoundPage';
import { SEO } from './SEO';
import { ModernCosmosGallery } from './ModernCosmosGallery';

interface DetailImage {
  src: string;
  alt: string;
}

interface WorkDetail {
  id: string;
  title: string;
  client?: string;
  classification: PortfolioProject['classification'];
  status: PortfolioProject['status'];
  category?: string;
  date?: string;
  description?: string;
  tags: string[];
  heroImage?: string;
  heroImageAlt: string;
  gallery: DetailImage[];
  testimonial?: string;
  testimonialAuthor?: string;
}

function detailFromSanity(project: SanityPortfolioProject): WorkDetail {
  const displayProject = mapSanityProject(project, 0);
  const heroImage = resolveMediaUrl(project.thumbnail, 2200);
  const gallery = (project.images || [])
    .map((image, index) => ({
      src: resolveMediaUrl(image, 1800),
      alt: resolveMediaAlt(image, `${project.title} project image ${index + 1}`),
    }))
    .filter((image) => Boolean(image.src));

  return {
    id: canonicalProjectId(project.slug || project._id),
    title: project.title,
    client: project.client,
    classification: displayProject.classification,
    status: displayProject.status,
    category: project.category,
    date: project.date,
    description: project.description,
    tags: project.tags || [],
    heroImage: heroImage || gallery[0]?.src,
    heroImageAlt:
      resolveMediaAlt(project.thumbnail, `${project.title} project artwork`) ||
      gallery[0]?.alt ||
      `${project.title} project artwork`,
    gallery,
    testimonial: project.testimonial,
    testimonialAuthor: project.testimonialAuthor,
  };
}

function detailFromFallback(project: PortfolioProject): WorkDetail {
  return {
    id: project.id,
    title: project.title,
    client: project.client,
    classification: project.classification,
    status: project.status,
    category: project.category,
    date: project.year === 'TBA' ? undefined : project.year,
    description: project.summary,
    tags: project.discipline.split(' · '),
    heroImage: project.image,
    heroImageAlt: project.imageAlt || project.title,
    gallery: project.image
      ? [{ src: project.image, alt: project.imageAlt || `${project.title} project image` }]
      : [],
    testimonial: project.testimonial,
    testimonialAuthor: project.testimonialAuthor,
  };
}

function formatCategory(category: string) {
  return category
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatYear(date?: string) {
  if (!date) return undefined;
  if (/^\d{4}-\d{4}$/.test(date)) return date;
  const year = date.match(/^\d{4}/)?.[0];
  return year || date;
}

function ProjectHero({ project }: { project: WorkDetail }) {
  const reduceMotion = useReducedMotion();
  const isModernCosmos =
    project.id === 'modern-cosmos' || project.client?.trim().toLowerCase() === 'modern cosmos';
  const isBrandSystemRefresh =
    project.id === 'boc-brand-identity' ||
    project.id === 'boc-brand-system-refresh' ||
    project.title.trim().toLowerCase() === 'boc brand system refresh';
  return (
    <section className="relative mx-auto w-full max-w-7xl px-4 pt-28 md:px-10 md:pt-36">
      <Link
        to="/work"
        className="mb-8 inline-flex items-center gap-2 text-sm transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300"
        style={{ color: 'rgba(250,243,224,0.72)', fontFamily: FONTS.body }}
      >
        <ArrowLeft size={16} aria-hidden="true" />
        All work
      </Link>

      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.62 }}
        className="relative overflow-hidden rounded-2xl md:rounded-3xl"
        style={{
          minHeight: 'clamp(360px, 54vw, 650px)',
          background: 'linear-gradient(135deg, #222956 0%, #0F1530 100%)',
          border: '1px solid rgba(255,200,87,0.18)',
        }}
      >
        {project.heroImage && (
          <motion.div
            className="absolute inset-0 overflow-hidden"
            layoutId={reduceMotion ? undefined : `boc-work-image-${project.id}`}
            initial={reduceMotion ? false : { opacity: 0, scale: 1.015 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              duration: reduceMotion ? 0 : 0.8,
              ease: [0.22, 1, 0.36, 1],
              layout: { duration: reduceMotion ? 0 : 0.8, ease: [0.22, 1, 0.36, 1] },
            }}
          >
            <ImageWithFallback
              src={project.heroImage}
              alt={project.heroImageAlt}
              className="h-full w-full object-cover"
              style={{ transform: isBrandSystemRefresh ? 'scale(1.24)' : undefined }}
            />
          </motion.div>
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              isModernCosmos
                ? 'linear-gradient(90deg, rgba(9,14,37,0.58) 0%, rgba(9,14,37,0.35) 55%, rgba(9,14,37,0.10) 100%), linear-gradient(0deg, rgba(9,14,37,0.32), transparent 68%)'
                : 'linear-gradient(90deg, rgba(9,14,37,0.91) 0%, rgba(9,14,37,0.58) 55%, rgba(9,14,37,0.15) 100%), linear-gradient(0deg, rgba(9,14,37,0.68), transparent 68%)',
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.025] mix-blend-overlay"
          style={{ backgroundImage: GRAIN_SVG_PATTERN }}
          aria-hidden="true"
        />
        <div className="relative z-10 flex min-h-[360px] flex-col justify-end p-6 sm:p-10 md:min-h-[54vw] md:p-16 lg:min-h-[650px]">
          <p
            className="mb-5 text-[0.6875rem] font-semibold uppercase tracking-[0.28em]"
            style={{ color: COLORS.gold, fontFamily: FONTS.body }}
          >
            {project.classification} · {project.status}
          </p>
          <h1
            className="max-w-4xl break-words leading-[1.08]"
            style={{
              color: '#fff',
              fontFamily: FONTS.heading,
              fontSize: 'clamp(2.25rem, 8vw, 6.25rem)',
              fontWeight: 700,
              letterSpacing: '-0.045em',
            }}
          >
            {project.title}
          </h1>
        </div>
      </motion.div>
    </section>
  );
}

function ProjectMetadata({ project }: { project: WorkDetail }) {
  const year = formatYear(project.date);
  const items = [
    project.client ? { label: 'Client', value: project.client } : null,
    { label: 'Project status', value: project.status },
    project.category ? { label: 'Category', value: formatCategory(project.category) } : null,
    year ? { label: 'Year', value: year } : null,
  ].filter((item): item is { label: string; value: string } => Boolean(item));

  if (!items.length) return null;

  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-6 border-y py-6 sm:grid-cols-3 md:gap-10 md:py-8" style={{ borderColor: 'rgba(255,200,87,0.18)' }}>
      {items.map(({ label, value }) => (
        <div key={label} className="min-w-0">
          <dt className="mb-2 text-[0.625rem] font-semibold uppercase tracking-[0.2em]" style={{ color: 'rgba(255,200,87,0.65)', fontFamily: FONTS.body }}>
            {label}
          </dt>
          <dd className="break-words text-base md:text-lg" style={{ color: 'rgba(250,243,224,0.9)', fontFamily: FONTS.body }}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ProjectGallery({ project }: { project: WorkDetail }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (activeIndex === null) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActiveIndex(null);
      if (event.key === 'ArrowLeft') {
        setActiveIndex((current) => current === null ? null : (current - 1 + project.gallery.length) % project.gallery.length);
      }
      if (event.key === 'ArrowRight') {
        setActiveIndex((current) => current === null ? null : (current + 1) % project.gallery.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeIndex, project.gallery.length]);

  if (!project.gallery.length) return null;

  const activeImage = activeIndex === null ? null : project.gallery[activeIndex];
  const showPrevious = () => setActiveIndex((current) => current === null ? null : (current - 1 + project.gallery.length) % project.gallery.length);
  const showNext = () => setActiveIndex((current) => current === null ? null : (current + 1) % project.gallery.length);

  return (
    <section className="mt-16 md:mt-24" aria-labelledby="project-gallery-title">
      <div className="mb-7 flex items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-[0.625rem] font-semibold uppercase tracking-[0.22em]" style={{ color: 'rgba(255,200,87,0.65)', fontFamily: FONTS.body }}>
            Project imagery
          </p>
          <h2 id="project-gallery-title" className="text-2xl md:text-3xl" style={{ color: '#fff', fontFamily: FONTS.heading, fontWeight: 700 }}>
            In detail
          </h2>
        </div>
        <span className="text-xs" style={{ color: 'rgba(250,243,224,0.42)', fontFamily: FONTS.body }}>
          {project.gallery.length} {project.gallery.length === 1 ? 'image' : 'images'}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6">
        {project.gallery.map((image, index) => (
          <motion.figure
            key={`${image.src}-${index}`}
            className="overflow-hidden rounded-xl"
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-32px' }}
            transition={{ duration: reduceMotion ? 0 : 0.55, delay: reduceMotion ? 0 : Math.min(index * 0.06, 0.24) }}
            style={{ border: '1px solid rgba(255,200,87,0.14)', background: 'rgba(255,255,255,0.025)' }}
          >
            <button
              type="button"
              onClick={() => setActiveIndex(index)}
              className="group block w-full cursor-zoom-in text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300"
              aria-label={`View image ${index + 1} of ${project.gallery.length}: ${image.alt}`}
            >
              <ImageWithFallback
                src={image.src}
                alt={image.alt}
                loading="lazy"
                className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </button>
          </motion.figure>
        ))}
      </div>

      {activeImage && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#070a18]/95 p-4 backdrop-blur-sm sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={`${project.title} image gallery`}
          onClick={(event) => {
            if (event.target === event.currentTarget) setActiveIndex(null);
          }}
        >
          <button
            type="button"
            onClick={() => setActiveIndex(null)}
            className="fixed z-10 flex h-12 w-12 items-center justify-center rounded-full border transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
            style={{
              top: 'max(1rem, env(safe-area-inset-top))',
              right: 'max(1rem, env(safe-area-inset-right))',
              color: '#fff',
              borderColor: 'rgba(255,255,255,0.22)',
            }}
            aria-label="Close image viewer"
            title="Return to gallery"
          >
            <X size={21} aria-hidden="true" />
          </button>

          {project.gallery.length > 1 && (
            <button
              type="button"
              onClick={showPrevious}
              className="absolute left-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 sm:left-7 sm:h-12 sm:w-12"
              style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.22)' }}
              aria-label="Previous image"
            >
              <ChevronLeft size={23} aria-hidden="true" />
            </button>
          )}

          <figure className="flex max-h-full max-w-6xl flex-col items-center gap-4">
            <ImageWithFallback
              src={activeImage.src}
              alt={activeImage.alt}
              className="max-h-[78vh] max-w-full rounded-lg object-contain"
              style={{ width: 'auto', height: 'auto' }}
            />
            <figcaption className="text-center text-sm" style={{ color: 'rgba(250,243,224,0.76)', fontFamily: FONTS.body }}>
              {activeImage.alt}
              {project.gallery.length > 1 && (
                <span className="ml-3 tabular-nums" style={{ color: 'rgba(250,243,224,0.5)' }}>
                  {activeIndex! + 1} / {project.gallery.length}
                </span>
              )}
            </figcaption>
          </figure>

          {project.gallery.length > 1 && (
            <button
              type="button"
              onClick={showNext}
              className="absolute right-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 sm:right-7 sm:h-12 sm:w-12"
              style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.22)' }}
              aria-label="Next image"
            >
              <ChevronRight size={23} aria-hidden="true" />
            </button>
          )}
        </div>,
        document.body,
      )}
    </section>
  );
}

function ProjectDetail({ project }: { project: WorkDetail }) {
  const description = project.description?.trim();
  const seoDescription = description || `Explore ${project.title}, selected work from Based on Creativity.`;
  const reduceMotion = useReducedMotion();

  return (
    <>
      <SEO
        title={`${project.title} | Work | Based on Creativity`}
        description={toMetaDescription(seoDescription)}
        path={`/work/${encodeURIComponent(project.id)}`}
        image={project.heroImage}
      />
      <motion.div
        className="relative overflow-hidden"
        style={{ background: '#1A1F4B' }}
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.35 }}
      >
        <div className="pointer-events-none absolute inset-0" aria-hidden="true" style={{ background: 'radial-gradient(ellipse 70% 38% at 50% 0%, rgba(255,200,87,0.08), transparent)' }} />
        <ProjectHero project={project} />

        <div className="relative mx-auto max-w-5xl px-4 pb-24 pt-12 md:px-10 md:pb-32 md:pt-16">
          <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(220px,0.62fr)] md:gap-16">
            <section aria-labelledby="project-overview-title">
              <p className="mb-3 text-[0.625rem] font-semibold uppercase tracking-[0.22em]" style={{ color: 'rgba(255,200,87,0.65)', fontFamily: FONTS.body }}>
                Overview
              </p>
              <h2 id="project-overview-title" className="mb-5 text-2xl md:text-3xl" style={{ color: '#fff', fontFamily: FONTS.heading, fontWeight: 700 }}>
                The project
              </h2>
              {description ? (
                <p className="max-w-2xl whitespace-pre-line text-base leading-8 md:text-lg" style={{ color: 'rgba(250,243,224,0.72)', fontFamily: FONTS.body }}>
                  {description}
                </p>
              ) : (
                <p className="max-w-2xl text-base leading-8 md:text-lg" style={{ color: 'rgba(250,243,224,0.58)', fontFamily: FONTS.body }}>
                  Project details will be shared here when they are available.
                </p>
              )}
              {(project.id === 'modern-cosmos' || project.client?.trim().toLowerCase() === 'modern cosmos') && (
                <a
                  href="https://modern-cosmos.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex items-center gap-2 text-sm font-semibold underline decoration-amber-300/50 underline-offset-4 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300"
                  style={{ color: COLORS.gold, fontFamily: FONTS.body }}
                >
                  Visit Modern Cosmos website
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              )}
            </section>

            {project.tags.length > 0 && (
              <aside aria-label="Project disciplines">
                <p className="mb-4 text-[0.625rem] font-semibold uppercase tracking-[0.22em]" style={{ color: 'rgba(255,200,87,0.65)', fontFamily: FONTS.body }}>
                  Disciplines
                </p>
                <ul className="flex flex-wrap gap-2">
                  {project.tags.map((tag) => (
                    <li key={tag} className="rounded-full px-3 py-2 text-xs" style={{ color: 'rgba(250,243,224,0.78)', background: 'rgba(255,255,255,0.055)', border: '1px solid rgba(255,200,87,0.18)', fontFamily: FONTS.body }}>
                      {tag}
                    </li>
                  ))}
                </ul>
              </aside>
            )}
          </div>

          <div className="mt-12 md:mt-16">
            <ProjectMetadata project={project} />
          </div>

          {(project.id === 'modern-cosmos' || project.client?.trim().toLowerCase() === 'modern cosmos') && (
            <ModernCosmosGallery />
          )}

          <ProjectGallery project={project} />

          {project.testimonial && (
            <figure
              className="mt-16 rounded-2xl border p-7 md:p-10"
              style={{
                borderColor: 'rgba(255,200,87,0.24)',
                background: 'linear-gradient(145deg, rgba(255,200,87,0.08), rgba(255,255,255,0.025))',
              }}
            >
              <blockquote>
                <p className="mb-4 text-[0.625rem] font-semibold uppercase tracking-[0.22em]" style={{ color: 'rgba(255,200,87,0.72)', fontFamily: FONTS.body }}>
                  Client note
                </p>
                <p className="max-w-3xl text-lg leading-8 md:text-2xl md:leading-10" style={{ color: 'rgba(250,243,224,0.9)', fontFamily: FONTS.accent, fontStyle: 'italic' }}>
                  “{project.testimonial}”
                </p>
              </blockquote>
              {project.testimonialAuthor && (
                <figcaption className="mt-6 text-sm font-semibold tracking-[0.08em]" style={{ color: COLORS.gold, fontFamily: FONTS.body }}>
                  — {project.testimonialAuthor}
                </figcaption>
              )}
            </figure>
          )}

          <div className="mt-16 flex flex-col items-start justify-between gap-5 border-t pt-8 sm:flex-row sm:items-center" style={{ borderColor: 'rgba(255,200,87,0.18)' }}>
            <Link
              to="/work"
              className="inline-flex items-center gap-2 text-sm transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300"
              style={{ color: COLORS.gold, fontFamily: FONTS.body }}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Back to all work
            </Link>
            <Link
              to="/contact"
              className="inline-flex min-h-12 items-center justify-center gap-3 rounded-lg px-6 py-3 text-xs font-bold uppercase tracking-[0.08em] transition-colors hover:bg-amber-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300"
              style={{ color: '#0A1628', background: COLORS.gold, fontFamily: FONTS.heading }}
            >
              Start a conversation
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </motion.div>
    </>
  );
}

export function WorkDetailPage() {
  const { projectId } = useParams();
  const location = useLocation();
  const navigationProject = (location.state as { workTransition?: PortfolioProject } | null)
    ?.workTransition;
  const matchingNavigationProject = navigationProject && projectId &&
    canonicalProjectId(navigationProject.id) === canonicalProjectId(projectId)
    ? navigationProject
    : undefined;
  const initialFallback = projectId
    ? FALLBACK_PROJECTS.find((item) => item.id === projectId || item.aliases?.includes(projectId))
    : undefined;
  const [project, setProject] = useState<WorkDetail | null>(() =>
    initialFallback
      ? detailFromFallback(initialFallback)
      : matchingNavigationProject
        ? detailFromFallback(matchingNavigationProject)
        : null,
  );
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const fallback = projectId
      ? FALLBACK_PROJECTS.find((item) => item.id === projectId || item.aliases?.includes(projectId))
      : undefined;
    const routeProject = navigationProject && projectId &&
      canonicalProjectId(navigationProject.id) === canonicalProjectId(projectId)
      ? navigationProject
      : undefined;

    setProject(
      fallback
        ? detailFromFallback(fallback)
        : routeProject
          ? detailFromFallback(routeProject)
          : null,
    );
    setIsLoading(true);

    if (!projectId) {
      setIsLoading(false);
      return () => {
        cancelled = true;
      };
    }

    retryWithBackoff(() => fetchPortfolioProjects(), {
      maxRetries: 2,
      initialDelay: 700,
    })
      .then((projects) => {
        if (cancelled) return;
        const match = projects?.find(
          (item) =>
            canonicalProjectId(item.slug || item._id) === canonicalProjectId(projectId) ||
            item._id === projectId,
        );
        if (match) {
          setProject(detailFromSanity(match));
        } else if (!fallback) {
          setProject(null);
        }
      })
      .catch((error) => {
        if (import.meta.env.DEV) {
          console.error('Error fetching portfolio project:', projectId, error);
        }
        if (!cancelled && !fallback) setProject(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [projectId, navigationProject]);

  if (project) return <ProjectDetail project={project} />;
  if (isLoading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4" style={{ background: '#1A1F4B' }} aria-live="polite" aria-busy="true">
        <p style={{ color: 'rgba(250,243,224,0.68)', fontFamily: FONTS.body }}>Loading project…</p>
      </div>
    );
  }
  return <NotFoundPage />;
}
