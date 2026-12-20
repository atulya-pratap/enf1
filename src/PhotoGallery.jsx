import React, { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import { PHOTO_FOLDERS, getPhotoFolderKey } from './photoFolders.js';
import './PhotoGallery.css';

/* ------------------------------------------------------------------ *
 *  Helpers
 * ------------------------------------------------------------------ */

const PAGE_SIZE = 18;
const RATIO_MIN = 0.72; // tallest print we show before cropping (≈ 4:5.5)
const RATIO_MAX = 1.78; // widest print we show before cropping (16:9)
const RATIO_GUESS = [0.8, 1, 0.75, 1.25, 0.9, 0.8]; // used until an image reports its real shape

const HOUSE_COLORS = { aravali: '#2338D0', nilgiri: '#16875A', shivalik: '#D92D3A', udaygiri: '#FFE14D' };

// Swap this for your image host's resize URL (e.g. a CDN transform) to make every grid lighter.
const sized = (u, w) => (u && u.includes('unsplash.com') ? u.replace(/([?&])w=\d+/, `$1w=${w}`) : u);
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

const folderOf = (photo) =>
  PHOTO_FOLDERS.find((f) => f.key === getPhotoFolderKey(photo.category)) || PHOTO_FOLDERS[0];

const rawCaption = (photo) => String(photo.excerpt || photo.title || '').trim();
const captionOf = (photo, folder) => rawCaption(photo) || `${folder.label} moment`;

const avatarOf = (a) => {
  const u = a?.image_url || a?.photo_url || a?.avatar_url || a?.photo || a?.image;
  return typeof u === 'string' && u.trim() !== '' ? u.trim() : null;
};

const houseColor = (house) => {
  const h = String(house || '').toLowerCase();
  const hit = Object.keys(HOUSE_COLORS).find((k) => h.includes(k));
  return hit ? HOUSE_COLORS[hit] : null;
};

const firstName = (n) =>
  String(n || '')
    .trim()
    .split(/\s+/)[0] || '';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dateOf = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getDate()} ${MONTHS[d.getMonth()]} \u2019${String(d.getFullYear()).slice(-2)}`;
};

const metaRatio = (p) => {
  const w = Number(p.image_width ?? p.width);
  const h = Number(p.image_height ?? p.height);
  return w > 0 && h > 0 ? w / h : null;
};

const countLabel = (n) => `${n} ${n === 1 ? 'photo' : 'photos'}`;
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const folderCount = (n) => `${WORDS[n] || n} ${n === 1 ? 'folder' : 'folders'}`;

/* ------------------------------------------------------------------ *
 *  Hooks
 * ------------------------------------------------------------------ */

function useColumns() {
  const q = '(min-width: 560px)';
  const read = () =>
    typeof window !== 'undefined' && window.matchMedia && window.matchMedia(q).matches ? 3 : 2;
  const [cols, setCols] = useState(read);
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia(q);
    const on = () => setCols(mq.matches ? 3 : 2);
    on();
    if (mq.addEventListener) mq.addEventListener('change', on);
    else mq.addListener(on);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', on);
      else mq.removeListener(on);
    };
  }, []);
  return cols;
}

/* ------------------------------------------------------------------ *
 *  Icons (same stroke language as the dock icons in App.jsx)
 * ------------------------------------------------------------------ */

function Icon({ name, size = 18 }) {
  const p = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    focusable: 'false',
  };
  switch (name) {
    case 'campus':
      return (
        <svg {...p}>
          <path d="M3 21h18" />
          <path d="M5 21V10.5L12 5l7 5.5V21" />
          <path d="M9.5 21v-5a2.5 2.5 0 0 1 5 0v5" />
          <path d="M12 5V2.5" />
        </svg>
      );
    case 'memories':
      return (
        <svg {...p}>
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <path d="M12 16.2s-3.2-1.9-3.2-4.1a1.8 1.8 0 0 1 3.2-1.1 1.8 1.8 0 0 1 3.2 1.1c0 2.2-3.2 4.1-3.2 4.1z" />
        </svg>
      );
    case 'memes':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="9" />
          <path d="M7.8 13.2c.5 2.4 2.2 3.8 4.2 3.8s3.7-1.4 4.2-3.8z" />
          <path d="M9 9.4h.01M15 9.4h.01" strokeWidth="2.8" />
        </svg>
      );
    case 'others':
      return (
        <svg {...p}>
          <rect x="3" y="4" width="18" height="5" rx="1.5" />
          <path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9" />
          <path d="M10 13h4" />
        </svg>
      );
    case 'search':
      return (
        <svg {...p}>
          <circle cx="11" cy="11" r="6.5" />
          <path d="m20 20-4.2-4.2" />
        </svg>
      );
    case 'camera':
      return (
        <svg {...p}>
          <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.2-2h5.6L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
          <circle cx="12" cy="13" r="3.4" />
        </svg>
      );
    case 'plus':
      return (
        <svg {...p}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case 'left':
      return (
        <svg {...p}>
          <path d="m14.5 5.5-6.5 6.5 6.5 6.5" />
        </svg>
      );
    case 'right':
      return (
        <svg {...p}>
          <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />
        </svg>
      );
    case 'arrow':
      return (
        <svg {...p}>
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      );
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ *
 *  Photo surface: shimmer → fade-in, reports its real shape, and falls
 *  back to a designed placeholder if there is no image or it breaks.
 * ------------------------------------------------------------------ */

function Shot({ photo, folder, ratio, width = 640, eager = false, hold = false, onRatio, children }) {
  const url =
    photo.image_url && String(photo.image_url).trim() ? sized(String(photo.image_url).trim(), width) : null;
  const [status, setStatus] = useState(url ? 'loading' : 'none');
  const imgRef = useRef(null);

  const markReady = useCallback(
    (el) => {
      if (!el) return;
      // SVGs without an intrinsic size report 0, so only learn the shape when there is one
      if (el.naturalWidth && el.naturalHeight && onRatio) onRatio(el.naturalWidth / el.naturalHeight);
      setStatus('ready');
    },
    [onRatio]
  );

  // Decide the status in one place: cached images can finish before React attaches onLoad.
  useLayoutEffect(() => {
    if (!url) {
      setStatus('none');
      return;
    }
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth) markReady(el);
    else setStatus('loading');
  }, [url, markReady]);

  const showArt = status === 'none' || status === 'failed';

  return (
    <div
      className={`gal-shot ${photo.color_class || folder.color} is-${status}`}
      style={{ aspectRatio: ratio }}
    >
      {url && !hold && status !== 'failed' && (
        <img
          ref={imgRef}
          src={url}
          alt=""
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          draggable="false"
          onLoad={(e) => markReady(e.currentTarget)}
          onError={() => setStatus('failed')}
        />
      )}
      {showArt && (
        <span className="gal-art" aria-hidden="true">
          <Icon name={folder.key} size={34} />
        </span>
      )}
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 *  Who took it
 * ------------------------------------------------------------------ */

function Credit({ photo, returnTo, onOpenProfile, hold = false }) {
  const [bad, setBad] = useState(false);
  const author = photo.author || null;
  const name = author?.name || photo.authorName || '';
  if (!name) return <span />;

  const pfp = author && !bad && !hold ? avatarOf(author) : null;
  const ring = author ? houseColor(author.house) : null;
  const body = (
    <>
      <span className="gal-av" style={ring ? { '--ring': ring } : undefined}>
        {pfp ? (
          <img src={pfp} alt="" loading="lazy" decoding="async" onError={() => setBad(true)} />
        ) : (
          name.charAt(0).toUpperCase()
        )}
      </span>
      <span className="gal-credit-name">{firstName(name)}</span>
    </>
  );

  if (!author) return <span className="gal-credit is-static">{body}</span>;
  return (
    <button
      type="button"
      className="gal-credit"
      title={`${author.name}${author.house ? `, ${author.house}` : ''}`}
      aria-label={`Open ${author.name}'s profile`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onOpenProfile(author, returnTo);
      }}
    >
      {body}
    </button>
  );
}

/* ------------------------------------------------------------------ *
 *  A print on the wall (#all-photos)
 * ------------------------------------------------------------------ */

function Print({ photo, index, showFolder, href, returnTo, onOpenPhoto, onOpenProfile, onShape }) {
  const folder = folderOf(photo);
  const caption = captionOf(photo, folder);
  const [real, setReal] = useState(null);
  const onRatio = useCallback(
    (r) => {
      setReal(r);
      if (onShape) onShape(photo.id, r);
    },
    [onShape, photo.id]
  );
  const ratio = clamp(
    real || metaRatio(photo) || RATIO_GUESS[index % RATIO_GUESS.length],
    RATIO_MIN,
    RATIO_MAX
  );
  const when = dateOf(photo.created_at);

  return (
    <figure className="gal-tile" style={{ '--tilt': index % 2 ? '.5deg' : '-.5deg' }}>
      <a className="gal-open" href={href} onClick={onOpenPhoto(photo)} aria-label={`Open photo: ${caption}`}>
        <Shot photo={photo} folder={folder} ratio={ratio} width={640} onRatio={onRatio}>
          {showFolder && (
            <span className={`gal-chip ${folder.color}`} title={folder.label}>
              <Icon name={folder.key} size={14} />
            </span>
          )}
        </Shot>
        <p className={`gal-cap${rawCaption(photo) ? '' : ' is-auto'}`}>{caption}</p>
      </a>
      <div className="gal-foot">
        <Credit photo={photo} returnTo={returnTo} onOpenProfile={onOpenProfile} />
        {when && <time dateTime={photo.created_at}>{when}</time>}
      </div>
    </figure>
  );
}

function Wall({ photos, showFolder, href, returnTo, onOpenPhoto, onOpenProfile, endCap }) {
  const cols = useColumns();
  const shapes = useRef(new Map()); // photo id -> real width/height, learned as images load
  const placed = useRef({ cols: 0, at: new Map() }); // photo id -> column; never moves once set
  const [tick, bump] = useReducer((n) => n + 1, 0);
  const onShape = useCallback((id, r) => {
    if (shapes.current.get(id) !== r) {
      shapes.current.set(id, r);
      bump();
    }
  }, []);

  // New photos go to the currently shortest column (using real shapes where known);
  // existing ones never jump columns, so nothing shuffles while you scroll.
  const { columns, capCol, capMode } = useMemo(() => {
    if (placed.current.cols !== cols) placed.current = { cols, at: new Map() };
    const at = placed.current.at;
    const height = (p, i) =>
      1 /
        clamp(
          shapes.current.get(p.id) || metaRatio(p) || RATIO_GUESS[i % RATIO_GUESS.length],
          RATIO_MIN,
          RATIO_MAX
        ) +
      0.62;
    const sums = Array(cols).fill(0);
    photos.forEach((p, i) => {
      if (at.has(p.id)) sums[at.get(p.id)] += height(p, i);
    });
    photos.forEach((p, i) => {
      if (at.has(p.id)) return;
      const c = sums.indexOf(Math.min(...sums));
      at.set(p.id, c);
      sums[c] += height(p, i);
    });
    const out = Array.from({ length: cols }, () => []);
    photos.forEach((p, i) => out[at.get(p.id)].push([p, i]));
    const low = Math.min(...sums);
    const gap = Math.max(...sums) - low;
    return {
      columns: out,
      capCol: endCap ? sums.indexOf(low) : -1,
      capMode: endCap ? (gap >= 0.72 ? 'slot' : 'bar') : null,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photos, cols, tick, !!endCap]);

  return (
    <>
      <div className="gal-wall" style={{ '--cols': cols }}>
        {columns.map((col, ci) => (
          <div className="gal-col" key={ci}>
            {col.map(([p, i]) => (
              <Print
                key={p.id || `photo-${i}`}
                photo={p}
                index={i}
                showFolder={showFolder}
                href={href}
                returnTo={returnTo}
                onOpenPhoto={onOpenPhoto}
                onOpenProfile={onOpenProfile}
                onShape={onShape}
              />
            ))}
            {ci === capCol && capMode === 'slot' && endCap.slot}
          </div>
        ))}
      </div>
      {capMode === 'bar' && endCap.bar}
    </>
  );
}

function ShareCta({ variant, folder, href, loggedIn }) {
  return (
    <div className={variant === 'slot' ? 'gal-slot' : 'gal-bar-cta'}>
      <Icon name="camera" size={26} />
      <b>Something missing?</b>
      <span>Add your photo to {folder ? folder.label : 'the roll'}.</span>
      <a className="btn solid small" href={href}>
        {loggedIn ? 'Share a photo' : 'Log in to share 🔒'}
      </a>
    </div>
  );
}

function WallSkeleton() {
  const cols = useColumns();
  const items = [1.25, 0.8, 1, 1.3, 0.85, 1.1];
  const columns = Array.from({ length: cols }, (_, c) => items.filter((_, i) => i % cols === c));
  return (
    <div className="gal-wall" style={{ '--cols': cols }} aria-hidden="true">
      {columns.map((col, ci) => (
        <div className="gal-col" key={ci}>
          {col.map((h, i) => (
            <div className="gal-tile is-skel" key={i}>
              <div className="gal-shot is-loading" style={{ aspectRatio: 1 / h }} />
              <div className="gal-skel-line" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 *  Folder shelf: each folder is a little stack of its own prints.
 *  Doubles as the filter on #all-photos.
 * ------------------------------------------------------------------ */

function PileImg({ src, i }) {
  const [ok, setOk] = useState(false);
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && el.complete && el.naturalWidth) setOk(true);
  }, [src]);
  return (
    <span className={`gal-pile-i gal-p${i}`}>
      {src && (
        <img
          ref={ref}
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          draggable="false"
          className={ok ? 'is-in' : ''}
          onLoad={() => setOk(true)}
        />
      )}
    </span>
  );
}

export function FolderShelf({ folders, activeKey = null, linkFor, loading = false, shelfRef }) {
  const local = useRef(null);
  const [near, setNear] = useState(typeof IntersectionObserver === 'undefined');
  const setRefs = useCallback(
    (node) => {
      local.current = node;
      if (shelfRef) shelfRef.current = node;
    },
    [shelfRef]
  );

  // Cover photos are only fetched once the shelf is about to come into view.
  useEffect(() => {
    if (near) return undefined;
    const el = local.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: '300px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  return (
    <nav className="gal-shelf" aria-label="Photo folders" ref={setRefs}>
      {folders.map((f) => {
        const on = activeKey === f.key;
        const covers = loading
          ? []
          : (f.items || []).filter((p) => p.image_url && String(p.image_url).trim()).slice(0, 3);
        return (
          <a
            key={f.key}
            href={linkFor(f, on)}
            className={`gal-folder ${f.color}${on ? ' is-on' : ''}`}
            aria-current={on ? 'true' : undefined}
          >
            <span className={`gal-pile gal-n${covers.length}`} aria-hidden="true">
              {covers.length === 0 ? (
                <span className={`gal-pile-empty${loading ? ' is-skel' : ''}`}>
                  {!loading && <Icon name={f.key} size={26} />}
                </span>
              ) : (
                covers.map((p, i) => (
                  <PileImg key={p.id || i} i={i} src={near ? sized(String(p.image_url).trim(), 240) : null} />
                ))
              )}
            </span>
            <span className="gal-folder-row">
              <span className="gal-folder-ico">
                <Icon name={f.key} size={17} />
              </span>
              <span className="gal-folder-txt">
                <strong>{f.label}</strong>
                {loading ? <small className="gal-count-skel" /> : <small>{countLabel(f.count)}</small>}
              </span>
            </span>
          </a>
        );
      })}
    </nav>
  );
}

/* ------------------------------------------------------------------ *
 *  Slim folder switcher: appears once the shelf has scrolled out of view
 * ------------------------------------------------------------------ */

function FolderBar({ folders, activeKey, total, show }) {
  const rail = useRef(null);

  // keep the active pill in view inside the rail
  useEffect(() => {
    const el = rail.current;
    const on = el && el.querySelector('.is-on');
    if (!el || !on) return;
    el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: 'auto' });
  }, [activeKey, show]);

  return (
    <div className={`gal-bar${show ? ' is-on' : ''}`}>
      <nav className="gal-bar-in" ref={rail} aria-label="Switch folder" aria-hidden={!show}>
        <a
          href="#all-photos"
          tabIndex={show ? 0 : -1}
          className={`gal-pill gal-pill-all${activeKey ? '' : ' is-on'}`}
        >
          All <b>{total}</b>
        </a>
        {folders.map((f) => (
          <a
            key={f.key}
            href={activeKey === f.key ? '#all-photos' : `#all-photos/${f.key}`}
            tabIndex={show ? 0 : -1}
            className={`gal-pill ${f.color}${activeKey === f.key ? ' is-on' : ''}`}
          >
            <Icon name={f.key} size={15} />
            {f.label} <b>{f.count}</b>
          </a>
        ))}
      </nav>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 *  Home: a strip of film you can swipe
 * ------------------------------------------------------------------ */

function FilmStrip({ frames, numbers, total, onOpenPhoto, onOpenProfile }) {
  const wrap = useRef(null);
  const [near, setNear] = useState(typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (near) return undefined;
    const el = wrap.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: '500px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  const scroller = useRef(null);
  const raf = useRef(0);
  const [m, setM] = useState({ pos: 0, vis: 1, prev: false, next: false });

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setM({
      pos: max > 0 ? el.scrollLeft / max : 0,
      vis: el.scrollWidth ? Math.min(1, el.clientWidth / el.scrollWidth) : 1,
      prev: el.scrollLeft > 6,
      next: el.scrollLeft < max - 6,
    });
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return undefined;
    const onScroll = () => {
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(measure);
    };
    measure();
    el.addEventListener('scroll', onScroll, { passive: true });
    let ro = null;
    if ('ResizeObserver' in window) {
      ro = new ResizeObserver(measure);
      ro.observe(el);
    } else {
      window.addEventListener('resize', measure);
    }
    return () => {
      cancelAnimationFrame(raf.current);
      el.removeEventListener('scroll', onScroll);
      if (ro) ro.disconnect();
      else window.removeEventListener('resize', measure);
    };
  }, [measure, frames.length]);

  const nudge = (dir) => {
    const el = scroller.current;
    if (!el) return;
    const cell = el.querySelector('.gal-cell');
    const step = (cell ? cell.getBoundingClientRect().width : 230) + 14;
    el.scrollBy({ left: dir * step * (el.clientWidth > 560 ? 2 : 1), behavior: 'smooth' });
  };

  return (
    <div className="gal-filmwrap" ref={wrap}>
      <div className="gal-film">
        <div
          className="gal-film-scroll"
          ref={scroller}
          tabIndex={0}
          role="region"
          aria-label="Latest photos, scroll sideways"
        >
          <ol className="gal-film-track">
            {frames.map((p, i) => {
              const folder = folderOf(p);
              const caption = captionOf(p, folder);
              const n = numbers.get(p.id);
              const when = dateOf(p.created_at);
              return (
                <li className="gal-cell" key={p.id || `frame-${i}`}>
                  <a
                    className="gal-frame"
                    href="#photos"
                    onClick={onOpenPhoto(p)}
                    aria-label={`Open photo: ${caption}`}
                  >
                    <span className="gal-edge" aria-hidden="true">
                      <b>{n}</b>
                      <i>{n}A</i>
                    </span>
                    <Shot photo={p} folder={folder} ratio={0.8} width={520} eager={i < 2} hold={!near} />
                    <p className={`gal-cap${rawCaption(p) ? '' : ' is-auto'}`}>{caption}</p>
                  </a>
                  <div className="gal-foot">
                    <Credit photo={p} returnTo="photos" onOpenProfile={onOpenProfile} hold={!near} />
                    {when && <time dateTime={p.created_at}>{when}</time>}
                  </div>
                </li>
              );
            })}
            <li className="gal-cell gal-cell-end">
              <a className="gal-end" href="#all-photos">
                <span className="gal-end-title">The whole roll</span>
                <span className="gal-end-count">{countLabel(total)}</span>
                <span className="gal-end-go" aria-hidden="true">
                  <Icon name="arrow" size={20} />
                </span>
              </a>
            </li>
          </ol>
        </div>
      </div>

      <div className="gal-film-ui">
        <div className="gal-prog" aria-hidden="true">
          <i style={{ width: `${m.vis * 100}%`, left: `${m.pos * (1 - m.vis) * 100}%` }} />
        </div>
        <div className="gal-arrows">
          <button
            type="button"
            className="gal-arrow"
            onClick={() => nudge(-1)}
            disabled={!m.prev}
            aria-label="Previous photos"
          >
            <Icon name="left" size={18} />
          </button>
          <button
            type="button"
            className="gal-arrow"
            onClick={() => nudge(1)}
            disabled={!m.next}
            aria-label="Next photos"
          >
            <Icon name="right" size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

function FilmSkeleton() {
  return (
    <div className="gal-filmwrap" aria-hidden="true">
      <div className="gal-film">
        <div className="gal-film-scroll">
          <ol className="gal-film-track">
            {[0, 1, 2].map((i) => (
              <li className="gal-cell" key={i}>
                <span className="gal-edge" />
                <div className="gal-shot is-loading" style={{ aspectRatio: 0.8 }} />
                <div className="gal-skel-line" />
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 *  Home section (replaces <section id="photos"> in App.jsx)
 * ------------------------------------------------------------------ */

export function HomePhotos({ photos, folders, loading, currentUser, onOpenPhoto, onOpenProfile }) {
  const total = photos.length;
  const numbers = useMemo(() => new Map(photos.map((p, i) => [p.id, total - i])), [photos, total]);
  const frames = useMemo(() => {
    const withImg = photos.filter((p) => p.image_url && String(p.image_url).trim());
    return (withImg.length >= 4 ? withImg : photos).slice(0, 8);
  }, [photos]);
  const canShare = !currentUser?.isTeacher;

  return (
    <section id="photos" className="sec gal">
      <div className="wrap">
        <h2>Photos</h2>
        <p className="sub">
          Campus corners, memories, memes and everything in between, kept in {folderCount(folders.length)}.
          {!currentUser && ' Log in to open them full size.'}
        </p>

        {loading ? (
          <FilmSkeleton />
        ) : (
          <FilmStrip
            frames={frames}
            numbers={numbers}
            total={total}
            onOpenPhoto={onOpenPhoto}
            onOpenProfile={onOpenProfile}
          />
        )}

        <FolderShelf folders={folders} loading={loading} linkFor={(f) => `#all-photos/${f.key}`} />

        <div className="more gal-actions">
          <a className="btn" href="#all-photos">
            View all photos{loading ? '' : ` (${total})`}
          </a>
          {canShare && (
            <a className="btn solid" href={currentUser ? '#vault/submit/photo/campus' : '#login'}>
              {currentUser ? 'Share a photo' : 'Log in to share 🔒'}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ *
 *  #all-photos page (replaces the whole all-photos <main> in App.jsx)
 * ------------------------------------------------------------------ */

export function AllPhotosPage({
  photos,
  total,
  folders,
  activeFolder,
  query,
  onQuery,
  loading,
  currentUser,
  onOpenPhoto,
  onOpenProfile,
}) {
  const activeKey = activeFolder ? activeFolder.key : null;
  const q = query.trim();
  const [shown, setShown] = useState(PAGE_SIZE);
  const sentinel = useRef(null);
  const shelfRef = useRef(null);
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    const el = shelfRef.current;
    if (!el || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(
      ([e]) => setPinned(!e.isIntersecting && e.boundingClientRect.top < 0),
      { rootMargin: '-72px 0px 0px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    setShown(PAGE_SIZE);
  }, [activeKey, q]);

  const visible = useMemo(() => photos.slice(0, shown), [photos, shown]);
  const left = photos.length - visible.length;

  useEffect(() => {
    const el = sentinel.current;
    if (!el || left <= 0 || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setShown((n) => n + PAGE_SIZE);
      },
      { rootMargin: '700px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [left, shown]);

  const canShare = !currentUser?.isTeacher;
  const shareHref = currentUser ? `#vault/submit/photo/${activeKey || 'campus'}` : '#login';
  const here = activeKey ? `#all-photos/${activeKey}` : '#all-photos';
  const returnTo = activeKey ? `all-photos/${activeKey}` : 'all-photos';

  return (
    <main className="wrap page gal gal-page">
      <div className="gal-top">
        <a href="#photos" className="btn small">
          ← Back to magazine
        </a>
        {activeFolder && (
          <a href="#all-photos" className="btn small">
            All folders{loading ? '' : ` (${total})`}
          </a>
        )}
      </div>

      <p className="note">
        {loading
          ? 'developing the roll'
          : activeFolder
            ? `${countLabel(activeFolder.count)} in this folder`
            : `${countLabel(total)} in ${folderCount(folders.length)}`}
      </p>
      <h2>{activeFolder ? activeFolder.label : 'Photos'}</h2>
      <p className="sub">
        {activeFolder
          ? activeFolder.desc
          : 'The batch camera roll, sorted into Campus, Memories, Memes and Others.'}
        {!currentUser && ' Log in to open photos full size.'}
      </p>

      <FolderShelf
        shelfRef={shelfRef}
        folders={folders}
        activeKey={activeKey}
        loading={loading}
        linkFor={(f, on) => (on ? '#all-photos' : `#all-photos/${f.key}`)}
      />

      <FolderBar folders={folders} activeKey={activeKey} total={total} show={pinned && !loading} />

      <div className="gal-tools">
        <div className="gal-search">
          <Icon name="search" size={18} />
          <input
            type="search"
            className="search-bar"
            placeholder={
              activeFolder ? `Search ${activeFolder.label} photos` : 'Search captions or photographers'
            }
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            aria-label="Search photos"
          />
        </div>
        {q && !loading && photos.length > 0 && (
          <p className="gal-status">
            <span>
              {photos.length} {photos.length === 1 ? 'match' : 'matches'} for “{q}”
            </span>
            <button type="button" className="gal-clear" onClick={() => onQuery('')}>
              Clear search
            </button>
          </p>
        )}
      </div>

      {loading ? (
        <WallSkeleton />
      ) : photos.length === 0 ? (
        <div className="gal-empty">
          <Icon name="camera" size={30} />
          <b>
            {q
              ? `Nothing matches “${q}”`
              : `No photos in ${activeFolder ? activeFolder.label : 'the roll'} yet`}
          </b>
          <span>
            {q ? 'Try a word from the caption or a photographer’s name.' : 'Be the first to add one.'}
          </span>
          {q ? (
            <button type="button" className="btn small" onClick={() => onQuery('')}>
              Clear search
            </button>
          ) : (
            canShare && (
              <a className="btn solid small" href={shareHref}>
                {currentUser ? 'Share a photo' : 'Log in to share 🔒'}
              </a>
            )
          )}
        </div>
      ) : (
        <>
          <Wall
            key={`${activeKey || 'all'}|${q}`}
            endCap={
              canShare && left === 0
                ? {
                    slot: (
                      <ShareCta
                        variant="slot"
                        folder={activeFolder}
                        href={shareHref}
                        loggedIn={Boolean(currentUser)}
                      />
                    ),
                    bar: (
                      <ShareCta
                        variant="bar"
                        folder={activeFolder}
                        href={shareHref}
                        loggedIn={Boolean(currentUser)}
                      />
                    ),
                  }
                : null
            }
            photos={visible}
            showFolder={!activeKey}
            href={here}
            returnTo={returnTo}
            onOpenPhoto={onOpenPhoto}
            onOpenProfile={onOpenProfile}
          />
          {left > 0 && (
            <div className="more gal-loadmore" ref={sentinel}>
              <button type="button" className="btn" onClick={() => setShown((n) => n + PAGE_SIZE)}>
                Show more ({left} left)
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
