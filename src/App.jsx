import React, { useState, useEffect, useMemo, useRef, useCallback, lazy, Suspense } from 'react';
import { createClient } from '@supabase/supabase-js';
import StudentProfile from './StudentProfile.jsx';
import TeacherProfile from './TeacherProfile.jsx';
import LoginPage from './LoginPage.jsx';
import { formatTeacherHonorific } from './teacherFormat.js';
import './App.css';

const EditStudio = lazy(() => import('./EditStudio.jsx'));
const ExclusiveInsights = lazy(() => import('./ExclusiveInsights.jsx'));
const InboxPage = lazy(() => import('./InboxPage.jsx'));

// Publishable key: safe to ship, but keep Row Level Security ON (public = read-only) for the student table.
const supabase = createClient('https://pzplzdgdlnjfwbklxbfd.supabase.co', 'sb_publishable_N3pli21Nl9PtLXeFkiuizg_W5Aw5MpM');

const FONTS =
  'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Caveat:wght@600;700&display=swap';
const IMG = (src, w = 800) => {
  if (!src) return '';
  if (/^(https?:)?\/\/|^\/|^data:|^blob:/i.test(src.trim())) return src.trim();
  return `https://images.unsplash.com/${src.trim()}?q=75&w=${w}&auto=format&fit=crop`;
};
const sized = (u, w) => (u && u.includes('unsplash.com') ? u.replace(/([?&])w=\d+/, `$1w=${w}`) : u);
const hide = (e) => { e.currentTarget.style.display = 'none'; e.currentTarget.parentElement.classList.add('noimg'); };

const siteData = {
  meta: {
    brand: 'The Chronicle',
    note: 'JNV Varanasi, 2025-27, with love',
    sticker: 'Edition 2025-27',
    headline: ['Two years', 'worth', 'keeping.'],
    lede: 'A magazine of the people, places, and quiet spaces between the bells that made our school days ours.',
    cover: 'https://imgh.in/host/tgk9hx',
    footerBye: 'The batch ends.',
    footerSign: 'The memories don’t.',
    finePrint: 'Made with love by JNV Varanasi, Edition 2025-27.',
    submitUrl: '',
  },
  contents: [
    { p: '02', t: 'A note from us', to: 'note' },
    { p: '04', t: 'People & Mentors of the batch', to: 'people-preview' },
    { p: '08', t: 'Stories between the bells', to: 'stories' },
    { p: '12', t: 'Campus in frames', to: 'photos' },
    { p: '16', t: 'Creative margins', to: 'creative' },
  ],
  wallScribbles: [
    { text: 'Mane marna h!!', color: '#E8384F', rotate: '-4deg', size: '2.1rem' },
    { text: 'aaj 2 bje class nhi h ', color: '#12A150', rotate: '3deg' },
    { text: 'Ajay sir’s Amplitude ', color: '#8A4DFF', rotate: '-2deg' },
    { text: '1:30 PM mess whistle', color: '#E5780A', rotate: '4deg', size: '1.95rem' },
    { text: 'Gazab haal h yr!!', color: '#3B6CFF', rotate: '-3deg' },
    { text: 'Gandhi ji', color: '#D6338A', rotate: '2deg' },
    { text: 'Spot the difference: Raju Sir’s Monday vs Tuesday outfit.', color: '#0E8FA6', rotate: '-3deg', size: '1.9rem' },
    { text: 'don’t forget us', color: '#E8384F', rotate: '3deg' },
    { text: 'see you at the reunion', color: '#12A150', rotate: '-2deg' },
  ],
  intro: {
    greeting: 'Dear Batch of 2025–27,',
    paragraphs: [
      'This wasn’t just another year at JNV. It was morning assemblies, familiar faces in every corridor, teachers whose words became our inside jokes, long-hours classes, last-minute practical files, and laughter that somehow never stopped..',
      'Two years of studying, making memories, finding our people, and turning this campus into a part of ourselves are slowly becoming stories we’ll tell someday.',
      'So we made this: a little piece of our Navodaya. Our people, our teachers, our chaos, our memories, and everything that made JNV Varanasi home..',
    ],
    signOff: 'Forever Navodayans — Batch 2025–27',
  },
  peopleFallback: [
    { id: '1', name: 'Ananya S.', class: 'XII', section: 'A', house: 'Aravali', roll_no: 1, quote: 'batch of 2025-27' },
    { id: '2', name: 'Rahul M.', class: 'XII', section: 'A', house: 'Nilgiri', roll_no: 2, quote: 'mess duty survivor' },
    { id: '3', name: 'Priya V.', class: 'XII', section: 'B', house: 'Shivalik', roll_no: 3, quote: 'midnight study circle' },
    { id: '4', name: 'Aarav K.', class: 'XII', section: 'B', house: 'Udaygiri', roll_no: 4, quote: 'evening games captain' },
  ],
  teachersFallback: [
    { id: '1', name: 'Sameer Mishra', designation: 'Faculty · JNV Varanasi', subject: 'Senior Mentor', instagram: 'sameermishraji.1112', bio: 'Making complex concepts feel effortless.' },
    { id: '2', name: 'Satyendra', designation: 'Faculty · JNV Varanasi', subject: 'Senior Mentor', instagram: 'satyendra.1801', bio: 'Teaching with clarity, values, and heart.' },
    { id: '3', name: 'Raju Kumar Patel', designation: 'Faculty · JNV Varanasi', subject: 'Senior Mentor', instagram: 'rajukumarpatel62', bio: 'Discipline, dedication, and timeless JNV memories.' },
    { id: '4', name: 'Waseem Sir', designation: 'Faculty · JNV Varanasi', subject: 'Senior Mentor', instagram: 'wasim_786_10', bio: 'Never giving up on a single student’s dream.' },
    { id: '5', name: 'Dinesh Kumar Yadav', designation: 'Faculty · JNV Varanasi', subject: 'Senior Mentor', bio: 'Guiding minds with steadiness and wisdom.' },
    { id: '6', name: 'Pooja Pal', designation: 'Faculty · JNV Varanasi', subject: 'Faculty Mentor', bio: 'Inspiring confidence and curiosity every day.' },
    { id: '7', name: 'Mahesh Tiwari', designation: 'Faculty · JNV Varanasi', subject: 'Senior Mentor', bio: 'Rooted in values, focused on excellence.' },
    { id: '8', name: 'Ajay', designation: 'Faculty · JNV Varanasi', subject: 'Senior Mentor', bio: 'High energy, unforgettable classes, and pure JNV spirit.', signature_dialogue: 'Amplitude!' },
    { id: '9', name: 'T. Singh', designation: 'Faculty · JNV Varanasi', subject: 'Senior Mentor', bio: 'Precision, focus, and unwavering guidance.' },
    { id: '10', name: 'Arvind Yadav', designation: 'Faculty · JNV Varanasi', subject: 'Senior Mentor', bio: 'Nurturing potential and character at JNV.' },
    { id: '11', name: 'Harshvardhan Sir', designation: 'Faculty · JNV Varanasi', subject: 'Senior Mentor', instagram: 'hss_hv', bio: 'Making every concept simple, logical, and unforgettable.' },
    { id: '12', name: 'Manish Sir', designation: 'Faculty · JNV Varanasi', subject: 'Senior Mentor', bio: 'Dedicated mentorship that stays with you long after school.' },
    { id: '13', name: 'Sanjay Mishra Sir', designation: 'Faculty · JNV Varanasi', subject: 'Senior Mentor', bio: 'Inspiring discipline, curiosity, and pride in being a Navodayan.' },
  ],
  storiesFallback: [
    {
      id: 'f-1',
      title: 'The Quiet Before the Bell',
      category: 'Campus Life',
      authorName: 'Ananya S., Class XI',
      excerpt: 'At 5:30 AM, before the PT whistle blows, the campus belongs to the fog and the early risers.',
      content:
        'At 5:30 AM, before the PT whistle blows across the ground, JNV Varanasi belongs entirely to the winter fog and the early risers. The corridors still hold the echo of last night’s whispered exam prep, the mess chimney sends up its first curl of smoke, and for fifteen quiet minutes, five hundred teenagers share the same stillness before the morning bell sets everything in motion.',
      image_url: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?q=75&w=800&auto=format&fit=crop',
      color_class: 'c6',
    },
    {
      id: 'f-2',
      title: 'Mess Duty Memoirs',
      category: 'Hostel Stories',
      authorName: 'Rahul M., Class XII',
      excerpt: 'Serving hundreds of students teaches you more about management than any textbook ever could.',
      content:
        'From counting steel plates at 6:45 AM to negotiating extra gulab jamuns on Sunday afternoon, mess duty is a rite of passage every Navodayan remembers. You learn logistics, diplomacy, and how to spot a friend trying to sneak back into the line twice.',
      image_url: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=75&w=800&auto=format&fit=crop',
      color_class: 'c5',
    },
    {
      id: 'f-3',
      title: 'Beyond the Whiteboard',
      category: 'Academics',
      authorName: 'Priya V., Class X',
      excerpt: 'When the syllabus ends, the real learning begins. A look at our late-night study circles.',
      content:
        'Long after night prep officially ends, the real peer-teaching happens in hostel rooms with half-charged emergency lamps, borrowed NCERT margins, and someone insisting that one quick cup of Maggi will solve organic chemistry.',
      image_url: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?q=75&w=800&auto=format&fit=crop',
      color_class: 'c2',
    },
  ],
  photosFallback: [
    { id: 'p-1', excerpt: 'the last assembly', image_url: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?q=75&w=800&auto=format&fit=crop', color_class: 'c6' },
    { id: 'p-2', excerpt: 'mess, 7:15 sharp', image_url: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=75&w=800&auto=format&fit=crop', color_class: 'c5' },
    { id: 'p-3', excerpt: 'evening games', image_url: '', color_class: 'c3' },
    { id: 'p-4', excerpt: 'hostel corridor', image_url: '', color_class: 'c4' },
    { id: 'p-5', excerpt: 'the back bench', image_url: '', color_class: 'c2' },
  ],
  creativeFallback: [
    {
      id: 'c-1',
      title: 'Last Bell Echoes',
      category: 'Poem',
      authorName: 'Kavya R.',
      excerpt: 'Seven years folded into one final signature on a white shirt.',
      content:
        'Seven years folded into one final signature on a white shirt, and a gate we never thought we would walk out of without looking back.',
      color_class: 'c5',
    },
    {
      id: 'c-2',
      title: 'Notes From the Back Bench',
      category: 'Sketch & Prose',
      authorName: 'Devansh T.',
      excerpt: 'Every margin holds a doodle, a countdown to vacation, and a joke only our row understood.',
      content:
        'Every margin holds a doodle, a countdown to vacation, and a joke only our row understood while the chalk kept tapping on the board.',
      color_class: 'c3',
    },
  ],
};

const badgeColors = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'];
const links = [['Home', '#top', 'home'], ['People', '#people', 'people'], ['Stories', '#stories'], ['Photos', '#photos'], ['Creative', '#creative']];

function DockIcon({ name }) {
  const common = {
    width: 17,
    height: 17,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  if (name === 'Home') {
    return (
      <svg {...common}>
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
      </svg>
    );
  }
  if (name === 'People') {
    return (
      <svg {...common}>
        <circle cx="9" cy="8" r="3.5" />
        <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
        <circle cx="17.5" cy="9.5" r="2.5" />
        <path d="M16.5 20h5a4.5 4.5 0 0 0-4.5-4.5" />
      </svg>
    );
  }
  if (name === 'Stories') {
    return (
      <svg {...common}>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z" />
        <path d="M4 5.5V21" />
        <path d="M8 8h8M8 12h6" />
      </svg>
    );
  }
  if (name === 'Photos') {
    return (
      <svg {...common}>
        <rect x="3" y="5" width="18" height="14" rx="2.5" />
        <circle cx="9" cy="10.5" r="1.5" />
        <path d="m21 16-4.8-4.8a1.5 1.5 0 0 0-2.1 0L7 18.5" />
      </svg>
    );
  }
  if (name === 'Creative') {
    return (
      <svg {...common}>
        <path d="M12 3l1.7 4.3L18 9l-4.3 1.7L12 15l-1.7-4.3L6 9l4.3-1.7z" />
        <path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect x="4" y="11" width="16" height="10" rx="2.5" />
      <path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
    </svg>
  );
}

// Put your own student ID here (visible in Batch Vault as "Verified · ID #...") to see nickname senders on profile pages
const ADMIN_STUDENT_ID = '';

const SESSION_KEY = 'chronicle_student_session_id';
const SESSION_ROLE_KEY = 'chronicle_session_role';
const DEVICE_ID_KEY = 'chronicle_device_id';
const TAB_SESSION_KEY = 'chronicle_tab_session_id';

const makeUid = (prefix) =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;

const getDeviceId = () => {
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id = makeUid('dev');
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    return 'dev_unknown';
  }
};

const getTabSessionId = () => {
  try {
    let id = sessionStorage.getItem(TAB_SESSION_KEY);
    if (!id) {
      id = makeUid('ses');
      sessionStorage.setItem(TAB_SESSION_KEY, id);
    }
    return id;
  } catch {
    return 'ses_unknown';
  }
};

const getDeviceInfo = () => {
  const w = typeof window !== 'undefined' ? window.innerWidth : 0;
  const h = typeof window !== 'undefined' ? window.innerHeight : 0;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const deviceType = /Mobi|Android|iPhone/i.test(ua) || (w > 0 && w < 600)
    ? 'mobile'
    : /iPad|Tablet/i.test(ua) || (w >= 600 && w < 1024)
      ? 'tablet'
      : 'desktop';
  return {
    device_type: deviceType,
    viewport: `${w}x${h}`,
    referrer: typeof document !== 'undefined' && document.referrer ? document.referrer : null,
  };
};

const getPhotoUrl = (p) => {
  const u = p?.image_url || p?.photo_url || p?.avatar_url || p?.photo || p?.image;
  return typeof u === 'string' && u.trim() !== '' ? u.trim() : null;
};

const getRollNumber = (p) => {
  const r = p?.roll_no ?? p?.roll ?? p?.rollNo ?? p?.roll_number ?? p?.rollnumber;
  if (r === null || r === undefined || String(r).trim() === '') return null;
  const n = Number(r);
  return Number.isFinite(n) ? String(Math.trunc(n)) : String(r).trim();
};

const getHouseClass = (house) => {
  const h = String(house || '').trim().toLowerCase();
  if (h.includes('aravali')) return 'house-aravali';
  if (h.includes('nilgiri')) return 'house-nilgiri';
  if (h.includes('shivalik')) return 'house-shivalik';
  if (h.includes('udaygiri')) return 'house-udaygiri';
  return '';
};

const getStudentSlug = (p) => String(p?.id ?? p?.name ?? '').trim();

const stripSecret = (record) => {
  if (!record) return null;
  const { password: _pw, ...safe } = record;
  return safe;
};

const sortStudents = (list) =>
  [...list].sort((a, b) => {
    const pa = getPhotoUrl(a) ? 1 : 0;
    const pb = getPhotoUrl(b) ? 1 : 0;
    if (pa !== pb) return pb - pa;
    return (a?.name || '').trim().localeCompare((b?.name || '').trim(), undefined, { sensitivity: 'base' });
  });

const tagline = (p) => p.quote || p.favourite_quote || 'batch of 2025-27';

function Photo({ person, w }) {
  const [bad, setBad] = useState(false);
  useEffect(() => { setBad(false); }, [person?.id, person?.photo_url]);
  const url = bad ? null : getPhotoUrl(person);
  return url ? (
    <img src={sized(url, w)} alt={person.name} loading="lazy" decoding="async" onError={() => setBad(true)} />
  ) : (
    <b>{(person.name || '?').charAt(0).toUpperCase()}</b>
  );
}

function StudentCard({ person, index, onSelect }) {
  const roll = getRollNumber(person);
  const sub =
    [person.role || (person.class ? `Class ${person.class}` : ''), roll ? `Roll ${roll}` : ''].filter(Boolean).join(', ') ||
    'JNV Varanasi';
  const slug = encodeURIComponent(getStudentSlug(person));
  return (
    <a
      className="id"
      href={`#profile/${slug}`}
      onClick={(e) => {
        e.preventDefault();
        onSelect(person);
      }}
    >
      <i className="slot" />
      <div className={`ph ${badgeColors[index % badgeColors.length]}`}><Photo person={person} w={400} /></div>
      <strong>{person.name}</strong>
      <small>{sub}</small>
      <em>{tagline(person)}</em>
    </a>
  );
}

function TeacherCard({ teacher, index, onSelect }) {
  const sub =
    [teacher.subject, teacher.designation].filter(Boolean).join(' · ') || 'Faculty · JNV Varanasi';
  const slug = encodeURIComponent(getStudentSlug(teacher));
  const { shortName } = formatTeacherHonorific(teacher);
  return (
    <a
      className="id teacher-id"
      href={`#teacher/${slug}`}
      onClick={(e) => {
        e.preventDefault();
        onSelect(teacher);
      }}
    >
      <span className="mentor-tag">★ Mentor</span>
      <div className={`ph ${badgeColors[(index + 4) % badgeColors.length]}`}>
        <Photo person={teacher} w={400} />
      </div>
      <strong>{shortName}</strong>
      <small>{sub}</small>
      <em>{teacher.bio || 'Guiding Batch 2025–27'}</em>
    </a>
  );
}

function AuthorBadge({ author, onOpenProfile, compact = false }) {
  const [bad, setBad] = useState(false);
  if (!author) return null;
  const pfp = !bad ? getPhotoUrl(author) : null;

  return (
    <button
      type="button"
      className={`author-pill ${compact ? 'compact' : ''}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onOpenProfile(author);
      }}
      title={`View ${author.name}'s profile`}
    >
      <span className="author-av">
        {pfp ? (
          <img src={pfp} alt="" onError={() => setBad(true)} />
        ) : (
          author.name.charAt(0).toUpperCase()
        )}
      </span>
      <span className="author-meta">
        <b>{author.name}</b>
        {!compact && author.house && <small>{author.house}</small>}
      </span>
      <span aria-hidden="true">↗</span>
    </button>
  );
}

/** Compact creative-work card reused in the home horizontal strip and #all-creative grid. */
function CreativeCard({ work, href, returnTo, onOpen, onOpenProfile }) {
  return (
    <a className="creative-card" href={href} onClick={onOpen(work)}>
      <div className={`ph creative-thumb ${work.color_class || 'c5'}`}>
        {work.image_url && (
          <img src={sized(work.image_url, 600)} alt={work.title || ''} loading="lazy" onError={hide} />
        )}
        <span className="tab creative-tab">{work.category || 'Creative'}</span>
      </div>
      <div className="creative-body">
        <h3>{work.title}</h3>
        {work.excerpt && <p>{work.excerpt}</p>}
        <div className="creative-foot">
          {work.author ? (
            <AuthorBadge
              author={work.author}
              compact
              onOpenProfile={(st) => onOpenProfile(st, returnTo)}
            />
          ) : (
            <span className="hand creative-by">by {work.authorName || 'JNV Student'}</span>
          )}
        </div>
      </div>
    </a>
  );
}

const Skeletons = ({ n }) =>
  Array.from({ length: n }, (_, i) => (
    <div className="id sk" key={i} aria-hidden="true">
      <i className="slot" /><div className="blk" /><i className="l" /><i className="l s" />
    </div>
  ));

export default function App() {
  const m = siteData.meta;
  const [peopleData, setPeopleData] = useState([]);
  const [teachersData, setTeachersData] = useState([]);
  const [submissionsData, setSubmissionsData] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [confessionsData, setConfessionsData] = useState([]);
  const [nicknamesData, setNicknamesData] = useState([]);
  const [profileNotesData, setProfileNotesData] = useState([]);
  const [profileLikesData, setProfileLikesData] = useState([]);
  const [profileVibesData, setProfileVibesData] = useState([]);
  const [directMessagesData, setDirectMessagesData] = useState([]);
  const [announcementsData, setAnnouncementsData] = useState([]);
  const [seenNotifIds, setSeenNotifIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [peopleTab, setPeopleTab] = useState('students'); // 'students' (default) | 'all' | 'teachers'
  const [toast, setToast] = useState('');
  const [toastOn, setToastOn] = useState(false);
  const [returnHash, setReturnHash] = useState('people');

  const [currentUserId, setCurrentUserId] = useState(() => {
    try { return localStorage.getItem(SESSION_KEY) || ''; } catch { return ''; }
  });
  const [currentUserRole, setCurrentUserRole] = useState(() => {
    try { return localStorage.getItem(SESSION_ROLE_KEY) || 'student'; } catch { return 'student'; }
  });
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [topPfpBad, setTopPfpBad] = useState(false);
  const [readerItem, setReaderItem] = useState(null);
  const [activeHomeSection, setActiveHomeSection] = useState('top');

  const wallRef = useRef(null);
  const userMenuRef = useRef(null);

  // Analytics deduplication & dwell-time refs
  const deviceIdRef = useRef(getDeviceId());
  const sessionIdRef = useRef(getTabSessionId());
  const sessionStartedRef = useRef(false);
  const lastPageTrackedRef = useRef('');
  const lastProfileTrackedRef = useRef('');
  const profileSourceRef = useRef('direct_link');
  const activeProfileVisitRef = useRef(null);
  const lastSearchTrackedRef = useRef('');

  const [theme, setTheme] = useState(() => {
    try { const s = localStorage.getItem('theme'); if (s) return s; } catch {}
    return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('theme', theme); } catch {}
  }, [theme]);

  // Silent analytics tracker for user_activity table
  const trackActivity = useCallback(
    async (eventType, { targetStudentId = null, meta = {}, viewerOverrideId = undefined } = {}) => {
      try {
        const rawViewer = viewerOverrideId !== undefined ? viewerOverrideId : currentUserId;
        const viewerId = rawViewer && Number.isFinite(Number(rawViewer)) ? Number(rawViewer) : null;
        const targetId =
          targetStudentId !== null && targetStudentId !== undefined && Number.isFinite(Number(targetStudentId))
            ? Number(targetStudentId)
            : null;

        await supabase.from('user_activity').insert([
          {
            event_type: eventType,
            viewer_id: viewerId,
            target_student_id: targetId,
            meta: {
              session_id: sessionIdRef.current,
              device_id: deviceIdRef.current,
              viewer_role: currentUserRole,
              ...(rawViewer && !Number.isFinite(Number(rawViewer)) ? { viewer_actor_id: String(rawViewer) } : {}),
              ...(targetStudentId && !Number.isFinite(Number(targetStudentId))
                ? { target_actor_id: String(targetStudentId) }
                : {}),
              ...meta,
            },
          },
        ]);
      } catch {
        // Never interrupt user experience if analytics fails
      }
    },
    [currentUserId, currentUserRole]
  );

  // Hash router
  const readHash = () => window.location.hash.replace(/^#\/?/, '');
  const [hash, setHash] = useState(readHash);
  useEffect(() => {
    const f = () => {
      const next = readHash();
      setHash(next);
      setUserMenuOpen(false);
      setQuery('');
      if (next === 'people') {
        setPeopleTab('students');
      }
    };
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);

  const isProfile = hash.startsWith('profile/');
  const isTeacherProfile = hash.startsWith('teacher/');
  const isExclusive = hash === 'exclusive' || hash === 'vault/wrapped';
  const isInbox = hash === 'inbox';
  const isVault = !isExclusive && !isInbox && (hash === 'vault' || hash.startsWith('vault/'));
  const vaultTab = hash.startsWith('vault/') ? hash.slice('vault/'.length) : 'confessions';
  const profileSlug = isProfile ? decodeURIComponent(hash.slice('profile/'.length)) : null;
  const teacherSlug = isTeacherProfile ? decodeURIComponent(hash.slice('teacher/'.length)) : null;
  const page = isProfile
    ? 'profile'
    : isTeacherProfile
      ? 'teacher-profile'
      : hash === 'login'
        ? 'login'
        : isInbox
          ? 'inbox'
          : isExclusive
            ? 'exclusive'
            : isVault
              ? 'vault'
              : hash === 'people'
                ? 'people'
                : hash === 'all-stories'
                  ? 'all-stories'
                  : hash === 'all-photos'
                    ? 'all-photos'
                    : hash === 'all-creative'
                      ? 'all-creative'
                      : 'home';

  useEffect(() => {
    if (page === 'profile' || page === 'teacher-profile') return undefined;
    if (
      page === 'people' ||
      page === 'all-stories' ||
      page === 'all-photos' ||
      page === 'all-creative' ||
      page === 'login' ||
      page === 'vault' ||
      page === 'exclusive' ||
      page === 'inbox' ||
      !hash ||
      hash === 'top'
    ) {
      window.scrollTo({ top: 0 });
      return undefined;
    }
    const t = setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' }), 30);
    return () => clearTimeout(t);
  }, [hash, page]);

  useEffect(() => {
    if (page !== 'home') return undefined;
    const sectionIds = ['stories', 'photos', 'creative'];
    const onScroll = () => {
      const y = window.scrollY + window.innerHeight * 0.35;
      let current = 'top';
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= y) current = id;
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40) {
        current = 'creative';
      }
      setActiveHomeSection(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [page]);

  useEffect(() => {
    if (!userMenuOpen) return undefined;
    const onPointerDown = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setUserMenuOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [userMenuOpen]);

  const currentUser = useMemo(() => {
    if (!currentUserId) return null;
    if (currentUserRole === 'teacher' || String(currentUserId).startsWith('teacher-')) {
      const rawId = String(currentUserId).replace(/^teacher-/, '');
      const found = teachersData.find((t) => String(t.id) === rawId);
      if (!found) return null;
      return {
        ...stripSecret(found),
        id: `teacher-${found.id}`,
        rawId: found.id,
        isTeacher: true,
      };
    }
    const found = peopleData.find((p) => String(p.id) === String(currentUserId));
    return stripSecret(found);
  }, [peopleData, teachersData, currentUserId, currentUserRole]);

  const isAdmin = useMemo(() => {
    if (!currentUser || currentUser.isTeacher) return false;
    if (ADMIN_STUDENT_ID && String(currentUser.id) === String(ADMIN_STUDENT_ID)) return true;
    return currentUser.is_admin === true || String(currentUser.role || '').toLowerCase() === 'admin';
  }, [currentUser]);

  // Fetch students, teachers AND submissions from Supabase
  useEffect(() => {
    (async () => {
      try {
        const [studentRes, teacherRes, subRes] = await Promise.all([
          supabase.from('student').select('*'),
          supabase.from('teacher').select('*').order('id', { ascending: true }),
          supabase
            .from('submissions')
            .select('*')
            .eq('approved', true)
            .order('created_at', { ascending: false }),
        ]);

        if (studentRes.error) throw studentRes.error;
        setPeopleData(studentRes.data && studentRes.data.length ? studentRes.data : siteData.peopleFallback);

        if (!teacherRes.error && Array.isArray(teacherRes.data) && teacherRes.data.length) {
          setTeachersData(teacherRes.data);
        } else {
          setTeachersData(siteData.teachersFallback);
        }

        if (subRes.error) {
          console.error('Could not load submissions:', subRes.error.message);
        } else if (Array.isArray(subRes.data)) {
          setSubmissionsData(subRes.data);
        }
      } catch (err) {
        console.error('Could not load data:', err);
        setPeopleData(siteData.peopleFallback);
        setTeachersData(siteData.teachersFallback);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Supabase PostgREST caps responses at 1,000 rows per request regardless of .limit();
  // paginate in 1,000-row chunks ordered by primary key so all rows are loaded.
  const fetchAllRows = useCallback(async (buildQuery, pageSize = 1000) => {
    const all = [];
    for (let from = 0; from < 100000; from += pageSize) {
      const { data, error } = await buildQuery().range(from, from + pageSize - 1);
      if (error) return { data: all.length ? all : null, error };
      if (!Array.isArray(data) || data.length === 0) break;
      all.push(...data);
      if (data.length < pageSize) break;
    }
    return { data: all, error: null };
  }, []);

  // Fetch real profile likes & real vibe counts from Supabase
  const loadEngagement = useCallback(async () => {
    try {
      const [likesRes, vibesRes] = await Promise.all([
        fetchAllRows(() =>
          supabase
            .from('profile_likes')
            .select('id, target_student_id, liker_student_id, created_at')
            .order('id', { ascending: true })
        ),
        fetchAllRows(() =>
          supabase
            .from('profile_vibes')
            .select('id, target_student_id, vibe_key')
            .order('id', { ascending: true })
        ),
      ]);

      if (!likesRes.error && Array.isArray(likesRes.data)) {
        setProfileLikesData(likesRes.data);
      }
      if (!vibesRes.error && Array.isArray(vibesRes.data)) {
        setProfileVibesData(vibesRes.data);
      }
    } catch (err) {
      console.error('Could not load profile engagement:', err);
    }
  }, [fetchAllRows]);

  useEffect(() => {
    loadEngagement();
  }, [loadEngagement]);

  // Fetch anonymous nicknames / titles (including optional "reason" story)
  const loadNicknames = useCallback(async () => {
    try {
      const baseCols = isAdmin
        ? 'id, target_student_id, author_student_id, nickname, created_at'
        : 'id, target_student_id, nickname, created_at';

      let { data, error } = await fetchAllRows(() =>
        supabase
          .from('nicknames')
          .select(`${baseCols}, reason`)
          .order('created_at', { ascending: true })
          .order('id', { ascending: true })
      );

      if (error && /reason/i.test(error.message || '')) {
        const fallbackRes = await fetchAllRows(() =>
          supabase
            .from('nicknames')
            .select(baseCols)
            .order('created_at', { ascending: true })
            .order('id', { ascending: true })
        );
        data = fallbackRes.data;
        error = fallbackRes.error;
      }

      if (!error && Array.isArray(data)) {
        setNicknamesData(data);
      }
    } catch (err) {
      console.error('Could not load nicknames:', err);
    }
  }, [isAdmin, fetchAllRows]);

  useEffect(() => {
    loadNicknames();
  }, [loadNicknames]);

  // Fetch public Classmate Notes & Teacher Tarifs from Supabase
  const loadProfileNotes = useCallback(async () => {
    try {
      const { data, error } = await fetchAllRows(() =>
        supabase
          .from('profile_notes')
          .select('id, target_student_id, author_student_id, note_text, created_at')
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
      );

      if (!error && Array.isArray(data)) {
        setProfileNotesData(data);
      }
    } catch (err) {
      console.error('Could not load profile notes:', err);
    }
  }, [fetchAllRows]);

  useEffect(() => {
    loadProfileNotes();
  }, [loadProfileNotes]);

  // Fetch activity logs & anonymous confessions ONLY when logged in as a student
  useEffect(() => {
    if (!currentUserId || currentUserRole === 'teacher') {
      setActivityLogs([]);
      setConfessionsData([]);
      return;
    }
    (async () => {
      try {
        const [logsRes, confRes] = await Promise.all([
          supabase
            .from('activity_logs')
            .select('*')
            .order('updated_at', { ascending: false })
            .limit(25),
          supabase
            .from('confessions')
            .select('id, title, message, created_at')
            .order('created_at', { ascending: false }),
        ]);
        if (!logsRes.error && logsRes.data) setActivityLogs(logsRes.data);
        if (!confRes.error && confRes.data) setConfessionsData(confRes.data);
      } catch (err) {
        console.error('Could not load vault data:', err);
      }
    })();
  }, [currentUserId, currentUserRole]);

  // Load seen notification IDs + Direct Messages & Announcements when logged in
  useEffect(() => {
    if (!currentUserId) {
      setDirectMessagesData([]);
      setAnnouncementsData([]);
      setSeenNotifIds([]);
      return;
    }

    try {
      const saved = JSON.parse(localStorage.getItem(`chronicle_seen_${currentUserId}`) || '[]');
      if (Array.isArray(saved)) setSeenNotifIds(saved);
    } catch {
      setSeenNotifIds([]);
    }

    const myIdStr = String(currentUserId);
    (async () => {
      try {
        const [dmRes, annRes] = await Promise.all([
          supabase
            .from('direct_messages')
            .select('id, sender_id, recipient_id, message, is_read, created_at')
            .or(`recipient_id.eq.${myIdStr},sender_id.eq.${myIdStr}`)
            .order('created_at', { ascending: false }),
          supabase
            .from('announcements')
            .select('id, title, body, author_id, author_name, pinned, created_at')
            .order('created_at', { ascending: false }),
        ]);
        if (!dmRes.error && Array.isArray(dmRes.data)) {
          setDirectMessagesData(dmRes.data);
        }
        if (!annRes.error && Array.isArray(annRes.data)) {
          setAnnouncementsData(annRes.data);
        }
      } catch (err) {
        console.error('Could not load inbox data:', err);
      }
    })();
  }, [currentUserId]);

  // Resolve sender names for nicknames ONLY when isAdmin is true
  const resolvedNicknames = useMemo(() => {
    const byId = new Map();
    peopleData.forEach((s) => byId.set(String(s.id), s.name));
    teachersData.forEach((t) => byId.set(`teacher-${t.id}`, t.name));

    return nicknamesData.map((item) => ({
      ...item,
      authorName:
        isAdmin && item.author_student_id != null
          ? byId.get(String(item.author_student_id)) || `ID #${item.author_student_id}`
          : null,
    }));
  }, [nicknamesData, peopleData, teachersData, isAdmin]);

  // Resolve author name & emoji for Classmate Notes & Teacher Tarifs
  const resolvedProfileNotes = useMemo(() => {
    const byId = new Map();
    peopleData.forEach((s) => byId.set(String(s.id), stripSecret(s)));
    teachersData.forEach((t) =>
      byId.set(`teacher-${t.id}`, { ...stripSecret(t), qt_emoji: t['pfp emoji'] || '🎓' })
    );

    return profileNotesData.map((item) => {
      const author = byId.get(String(item.author_student_id)) || null;
      return {
        id: item.id,
        target_student_id: item.target_student_id,
        authorId: item.author_student_id,
        author: author?.name || `Navodayan #${item.author_student_id}`,
        emoji: author?.qt_emoji || '✨',
        text: item.note_text,
        created_at: item.created_at,
      };
    });
  }, [profileNotesData, peopleData, teachersData]);

  // Resolve each submission's author
  const resolvedSubmissions = useMemo(() => {
    const byId = new Map(peopleData.map((s) => [String(s.id), stripSecret(s)]));
    return submissionsData.map((sub) => {
      const joined = Array.isArray(sub.author) ? sub.author[0] : sub.author;
      const author = stripSecret(joined) || byId.get(String(sub.student_id)) || null;
      return { ...sub, author };
    });
  }, [submissionsData, peopleData]);

  const storiesList = useMemo(() => {
    const db = resolvedSubmissions.filter((s) => s.section === 'story');
    return db.length > 0 ? db : siteData.storiesFallback;
  }, [resolvedSubmissions]);

  const photosList = useMemo(() => {
    const db = resolvedSubmissions.filter((s) => s.section === 'photo');
    return db.length > 0 ? db : siteData.photosFallback;
  }, [resolvedSubmissions]);

  const creativeList = useMemo(() => {
    const db = resolvedSubmissions.filter((s) => s.section === 'creative');
    return db.length > 0 ? db : siteData.creativeFallback;
  }, [resolvedSubmissions]);

  useEffect(() => { setTopPfpBad(false); }, [currentUser?.id, currentUser?.photo_url]);

  const people = useMemo(() => sortStudents(peopleData.map(stripSecret)), [peopleData]);
  const teachers = useMemo(() => teachersData.map(stripSecret), [teachersData]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return people;
    return people.filter((p) =>
      [p.name, p.role, p.class, p.section, p.house, getRollNumber(p)].some((v) =>
        String(v || '').toLowerCase().includes(q)
      )
    );
  }, [people, query]);

  const filteredTeachers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter((t) =>
      [t.name, t.subject, t.designation, t.house, t.signature_dialogue, t.bio, t.about_brief].some((v) =>
        String(v || '').toLowerCase().includes(q)
      )
    );
  }, [teachers, query]);

  // Combined alphabetical list of all teachers + students for the "All" tab
  const allPeopleAlphabetical = useMemo(() => {
    const combined = [
      ...filteredTeachers.map((t) => ({ ...t, _kind: 'teacher' })),
      ...filtered.map((s) => ({ ...s, _kind: 'student' })),
    ];
    return combined.sort((a, b) =>
      String(a?.name || '').trim().localeCompare(String(b?.name || '').trim(), undefined, {
        sensitivity: 'base',
      })
    );
  }, [filteredTeachers, filtered]);

  const filteredStories = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return storiesList;
    return storiesList.filter((s) =>
      [s.title, s.category, s.excerpt, s.content, s.author?.name, s.authorName].some((v) =>
        String(v || '').toLowerCase().includes(q)
      )
    );
  }, [storiesList, query]);

  const filteredPhotos = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return photosList;
    return photosList.filter((p) =>
      [p.excerpt, p.title, p.category, p.author?.name].some((v) =>
        String(v || '').toLowerCase().includes(q)
      )
    );
  }, [photosList, query]);

  const filteredCreative = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return creativeList;
    return creativeList.filter((w) =>
      [w.title, w.category, w.excerpt, w.content, w.author?.name, w.authorName].some((v) =>
        String(v || '').toLowerCase().includes(q)
      )
    );
  }, [creativeList, query]);

  const activeList = returnHash === 'people' && query.trim() ? filtered : people;
  const activeProfileIndex = useMemo(() => {
    if (!profileSlug) return -1;
    const idx = activeList.findIndex((p) => getStudentSlug(p) === profileSlug);
    if (idx !== -1) return idx;
    return people.findIndex((p) => getStudentSlug(p) === profileSlug);
  }, [profileSlug, activeList, people]);

  const activeProfileList =
    profileSlug && activeList.some((p) => getStudentSlug(p) === profileSlug) ? activeList : people;
  const activePerson = activeProfileIndex >= 0 ? activeProfileList[activeProfileIndex] : null;

  // Active Teacher resolution
  const activeTeacherList = returnHash === 'people' && query.trim() ? filteredTeachers : teachers;
  const activeTeacherIndex = useMemo(() => {
    if (!teacherSlug) return -1;
    const idx = activeTeacherList.findIndex((t) => getStudentSlug(t) === teacherSlug);
    if (idx !== -1) return idx;
    return teachers.findIndex((t) => getStudentSlug(t) === teacherSlug);
  }, [teacherSlug, activeTeacherList, teachers]);

  const resolvedTeacherList =
    teacherSlug && activeTeacherList.some((t) => getStudentSlug(t) === teacherSlug)
      ? activeTeacherList
      : teachers;
  const activeTeacher = activeTeacherIndex >= 0 ? resolvedTeacherList[activeTeacherIndex] : null;

  // Engagement counts for currently viewed Student OR Teacher
  const activeTargetId = activePerson
    ? String(activePerson.id)
    : activeTeacher
      ? `teacher-${activeTeacher.id}`
      : '';

  const activeLikeStats = useMemo(() => {
    if (!activeTargetId) return { count: 0, liked: false };
    const matching = profileLikesData.filter((row) => String(row.target_student_id) === activeTargetId);
    const liked = Boolean(
      currentUser && matching.some((row) => String(row.liker_student_id) === String(currentUser.id))
    );
    return { count: matching.length, liked };
  }, [activeTargetId, profileLikesData, currentUser]);

  const activeVibeCounts = useMemo(() => {
    const counts = { heart: 0, sparkle: 0, rocket: 0, noodle: 0 };
    if (!activeTargetId) return counts;
    for (const row of profileVibesData) {
      if (String(row.target_student_id) === activeTargetId && row.vibe_key in counts) {
        counts[row.vibe_key] += 1;
      }
    }
    return counts;
  }, [activeTargetId, profileVibesData]);

  // 1. Track initial session start
  useEffect(() => {
    if (sessionStartedRef.current) return;
    sessionStartedRef.current = true;
    trackActivity('session_start', {
      meta: {
        ...getDeviceInfo(),
        theme,
        initial_hash: readHash() || 'top',
        is_logged_in: Boolean(currentUserId),
      },
    });
  }, [trackActivity, theme, currentUserId]);

  // 2. Track page & vault tab views
  useEffect(() => {
    if (page === 'profile' || page === 'teacher-profile') return;
    const key = `${currentUserId || 'guest'}:${page}:${hash || 'top'}`;
    if (lastPageTrackedRef.current === key) return;
    lastPageTrackedRef.current = key;

    trackActivity('page_view', {
      meta: {
        page,
        hash: hash || 'top',
        ...(page === 'vault' ? { vault_tab: vaultTab } : {}),
      },
    });
  }, [page, hash, vaultTab, currentUserId, trackActivity]);

  // 3. Track profile views & dwell duration
  const flushProfileDwell = useCallback(() => {
    const visit = activeProfileVisitRef.current;
    if (!visit) return;
    activeProfileVisitRef.current = null;
    const durationSec = Math.round((Date.now() - visit.enteredAt) / 1000);
    if (durationSec >= 1) {
      trackActivity('profile_dwell', {
        targetStudentId: visit.targetId,
        viewerOverrideId: visit.viewerId,
        meta: {
          target_name: visit.targetName,
          duration_sec: Math.min(durationSec, 3600),
          source: visit.source,
        },
      });
    }
  }, [trackActivity]);

  useEffect(() => {
    const viewedEntity = activePerson || activeTeacher;
    const viewedId = activePerson
      ? activePerson.id
      : activeTeacher
        ? `teacher-${activeTeacher.id}`
        : null;

    if ((page !== 'profile' && page !== 'teacher-profile') || !viewedId) {
      flushProfileDwell();
      lastProfileTrackedRef.current = '';
      return undefined;
    }

    const isSelf = currentUserId && String(currentUserId) === String(viewedId);
    const viewKey = `${currentUserId || 'guest'}->${viewedId}`;
    if (lastProfileTrackedRef.current === viewKey) return undefined;

    flushProfileDwell();
    lastProfileTrackedRef.current = viewKey;

    const source = profileSourceRef.current || 'direct_link';
    profileSourceRef.current = 'direct_link';

    if (!isSelf) {
      trackActivity('profile_view', {
        targetStudentId: viewedId,
        meta: {
          target_name: viewedEntity.name,
          target_house: viewedEntity.house || null,
          target_section: viewedEntity.section || viewedEntity.subject || null,
          source,
        },
      });

      activeProfileVisitRef.current = {
        targetId: viewedId,
        targetName: viewedEntity.name,
        viewerId: currentUserId || null,
        enteredAt: Date.now(),
        source,
      };
    }

    return undefined;
  }, [page, activePerson, activeTeacher, currentUserId, trackActivity, flushProfileDwell]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushProfileDwell();
    };
    const onPageHide = () => flushProfileDwell();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [flushProfileDwell]);

  // 4. Track People directory searches (debounced 900ms)
  useEffect(() => {
    if (page !== 'people') return undefined;
    const trimmed = query.trim();
    if (trimmed.length < 2) return undefined;
    const timer = setTimeout(() => {
      const key = `${currentUserId || 'guest'}:${trimmed.toLowerCase()}`;
      if (lastSearchTrackedRef.current === key) return;
      lastSearchTrackedRef.current = key;
      trackActivity('search_query', {
        meta: {
          query: trimmed,
          results_count: filtered.length + filteredTeachers.length,
        },
      });
    }, 900);
    return () => clearTimeout(timer);
  }, [page, query, filtered.length, filteredTeachers.length, currentUserId, trackActivity]);

  useEffect(() => {
    if (page === 'profile' && activePerson) {
      document.title = `${activePerson.name} · Navodaya Profile`;
    } else if (page === 'teacher-profile' && activeTeacher) {
      document.title = `${activeTeacher.name} · Faculty Mentor · JNV Varanasi`;
    } else if (page === 'login') {
      document.title = `Login · ${m.brand}`;
    } else if (page === 'vault') {
      document.title = `Write & Edit · ${m.brand}`;
    } else if (page === 'exclusive') {
      document.title = `Exclusive Insights · ${m.brand}`;
    } else if (page === 'inbox') {
      document.title = `Inbox · ${m.brand}`;
    } else if (page === 'all-stories') {
      document.title = `All Stories · ${m.brand}`;
    } else if (page === 'all-photos') {
      document.title = `All Photos · ${m.brand}`;
    } else if (page === 'all-creative') {
      document.title = `Creative Work · ${m.brand}`;
    } else {
      document.title = `${m.brand}: JNV Varanasi, Edition 2025-27`;
    }
    if (!document.querySelector(`link[href="${FONTS}"]`)) {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = FONTS;
      document.head.appendChild(l);
    }
  }, [page, activePerson, activeTeacher, m.brand]);

  const say = useCallback((msg) => {
    setToast(msg);
    setToastOn(true);
  }, []);

  useEffect(() => {
    if (!toastOn) return undefined;
    const t = setTimeout(() => setToastOn(false), 2600);
    return () => clearTimeout(t);
  }, [toastOn, toast]);

  const handleLoginSuccess = async (candidate, enteredPassword, role = 'student') => {
    if (role === 'teacher') {
      let validTeacher = null;
      try {
        const { data, error } = await supabase
          .from('teacher')
          .select('*')
          .eq('id', candidate.id)
          .single();
        if (!error && data) validTeacher = data;
      } catch {}

      if (!validTeacher) {
        validTeacher = teachersData.find((t) => String(t.id) === String(candidate.id));
      }

      const dbPassword = String(validTeacher?.password || '').trim();
      if (!dbPassword || dbPassword !== enteredPassword) {
        trackActivity('login_failed', {
          targetStudentId: `teacher-${candidate.id}`,
          meta: { attempted_name: candidate.name, role: 'teacher' },
        });
        throw new Error('Wrong password. Please enter your exact assigned password.');
      }

      const sessionId = `teacher-${validTeacher.id}`;
      setCurrentUserId(sessionId);
      setCurrentUserRole('teacher');
      try {
        localStorage.setItem(SESSION_KEY, sessionId);
        localStorage.setItem(SESSION_ROLE_KEY, 'teacher');
      } catch {}
      trackActivity('login_success', {
        viewerOverrideId: sessionId,
        meta: { teacher_name: validTeacher.name, role: 'teacher' },
      });
      say(`Welcome, ${validTeacher.name}! 🎓`);
      window.location.hash = isInbox ? 'inbox' : isExclusive ? 'exclusive' : 'vault/edit';
      return;
    }

    let validRecord = null;
    try {
      const { data, error } = await supabase
        .from('student')
        .select('*')
        .eq('id', candidate.id)
        .single();
      if (!error && data) validRecord = data;
    } catch {}

    if (!validRecord) {
      validRecord = peopleData.find((p) => String(p.id) === String(candidate.id));
    }

    const dbPassword = String(validRecord?.password || '').trim();
    if (!dbPassword || dbPassword !== enteredPassword) {
      trackActivity('login_failed', {
        targetStudentId: candidate.id,
        meta: {
          attempted_name: candidate.name,
        },
      });
      throw new Error('Wrong password. Please enter your exact assigned keyword.');
    }

    const idStr = String(validRecord.id);
    setCurrentUserId(idStr);
    setCurrentUserRole('student');
    try {
      localStorage.setItem(SESSION_KEY, idStr);
      localStorage.setItem(SESSION_ROLE_KEY, 'student');
    } catch {}
    trackActivity('login_success', {
      viewerOverrideId: validRecord.id,
      meta: {
        student_name: validRecord.name,
        house: validRecord.house || null,
        section: validRecord.section || null,
      },
    });
    say(`Welcome back, ${validRecord.name.split(' ')[0]}! ✨`);
    window.location.hash = isInbox ? 'inbox' : isExclusive ? 'exclusive' : 'vault';
  };

  const handleLogout = useCallback(() => {
    flushProfileDwell();
    trackActivity('logout');
    setCurrentUserId('');
    setCurrentUserRole('student');
    setConfessionsData([]);
    setDirectMessagesData([]);
    setUserMenuOpen(false);
    try {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(SESSION_ROLE_KEY);
    } catch {}
    say('Signed out');
    if (
      window.location.hash.startsWith('#vault') ||
      window.location.hash.startsWith('#exclusive') ||
      window.location.hash.startsWith('#inbox')
    ) {
      window.location.hash = 'top';
    }
  }, [say, trackActivity, flushProfileDwell]);

  const handleUpdateOwnProfile = async (updates) => {
    if (!currentUser) {
      throw new Error('Please log in first to save changes.');
    }

    if (currentUser.isTeacher) {
      const rawId = currentUser.rawId;
      try {
        const { data, error } = await supabase
          .from('teacher')
          .update({ ...updates, updated_at: new Date().toISOString() })
          .eq('id', rawId)
          .select('id');
        if (error) throw error;
        if (!Array.isArray(data) || data.length === 0) {
          throw new Error('Changes were not saved by the database. Please check permissions or try signing in again.');
        }
        setTeachersData((prev) =>
          prev.map((row) => (String(row.id) === String(rawId) ? { ...row, ...updates } : row))
        );
        trackActivity('teacher_profile_updated', {
          targetStudentId: `teacher-${rawId}`,
          meta: { teacher_name: currentUser.name, persisted: true },
        });
        say('Mentor profile updated! ✨');
      } catch (err) {
        console.error('Teacher update failed:', err);
        trackActivity('teacher_profile_update_failed', {
          targetStudentId: `teacher-${rawId}`,
          meta: { teacher_name: currentUser.name, error: err?.message || 'unknown' },
        });
        const msg = err?.message || 'Could not save mentor changes to the database.';
        say('Save failed — your edits were not lost.');
        throw new Error(msg);
      }
      return;
    }

    const changedKeys = Object.keys(updates).filter(
      (k) => String(updates[k] ?? '').trim() !== String(currentUser[k] ?? '').trim()
    );
    try {
      const { data, error } = await supabase
        .from('student')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', currentUser.id)
        .select('id');
      if (error) throw error;
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error('Changes were not saved by the database. Please check permissions or try signing in again.');
      }
      setPeopleData((prev) =>
        prev.map((row) => (String(row.id) === String(currentUser.id) ? { ...row, ...updates } : row))
      );
      trackActivity('profile_updated', {
        targetStudentId: currentUser.id,
        meta: { updated_fields: changedKeys, persisted: true },
      });
      say('Yearbook profile updated! ✨');
    } catch (err) {
      console.error('Student update failed:', err);
      trackActivity('profile_update_failed', {
        targetStudentId: currentUser.id,
        meta: { updated_fields: changedKeys, error: err?.message || 'unknown' },
      });
      const msg = err?.message || 'Could not save profile changes to the database.';
      say('Save failed — your edits were not lost.');
      throw new Error(msg);
    }
  };

  const handleCreateSubmission = async (payload) => {
    if (!currentUser || currentUser.isTeacher) return;
    const studentIdValue = Number.isFinite(Number(currentUser.id))
      ? Number(currentUser.id)
      : currentUser.id;

    const rowToInsert = {
      student_id: studentIdValue,
      section: payload.section,
      category: payload.category || null,
      title: payload.title || null,
      excerpt: payload.excerpt || null,
      content: payload.content || null,
      image_url: payload.image_url || null,
      color_class: payload.color_class || 'c1',
      approved: true,
    };

    const { data, error } = await supabase
      .from('submissions')
      .insert([rowToInsert])
      .select('*')
      .single();

    if (error) {
      console.error('Supabase insert error:', error);
      say(`Could not save: ${error.message}`);
      throw error;
    }

    if (data) {
      setSubmissionsData((prev) => [data, ...prev]);
      trackActivity('submission_published', {
        targetStudentId: currentUser.id,
        meta: {
          submission_id: data.id,
          section: data.section,
          category: data.category,
          title: data.title || data.excerpt,
        },
      });
      say('Published permanently to The Chronicle! ✨');
    }
  };

  const handleCreateConfession = async ({ title, message }) => {
    if (!currentUser || currentUser.isTeacher) return;
    const studentIdValue = Number.isFinite(Number(currentUser.id))
      ? Number(currentUser.id)
      : currentUser.id;

    const rowToInsert = {
      student_id: studentIdValue,
      title: title || null,
      message,
    };

    const { data, error } = await supabase
      .from('confessions')
      .insert([rowToInsert])
      .select('id, title, message, created_at')
      .single();

    if (error) {
      console.error('Supabase confession insert error:', error);
      say(`Could not post confession: ${error.message}`);
      throw error;
    }

    if (data) {
      setConfessionsData((prev) => [data, ...prev]);
      trackActivity('confession_posted', {
        meta: { confession_id: data.id, has_title: Boolean(data.title) },
      });
      say('Anonymous confession posted! 🤫');
    }
  };

  const handleCreateNickname = async (targetStudentId, rawNickname, rawReason = '') => {
    if (!currentUser) {
      throw new Error('Please log in first.');
    }
    const cleanNick = String(rawNickname || '').trim();
    const cleanReason = String(rawReason || '').replace(/\s+/g, ' ').trim().slice(0, 200);
    if (!cleanNick) return;

    const duplicate = nicknamesData.some(
      (n) =>
        String(n.target_student_id) === String(targetStudentId) &&
        String(n.nickname || '').trim().toLowerCase() === cleanNick.toLowerCase()
    );
    if (duplicate) {
      throw new Error('That nickname or title is already on their wall!');
    }

    const rowToInsert = {
      target_student_id: String(targetStudentId),
      author_student_id: String(currentUser.id),
      nickname: cleanNick,
      ...(cleanReason ? { reason: cleanReason } : {}),
    };

    const { error } = await supabase.from('nicknames').insert([rowToInsert]);

    if (error) {
      console.error('Supabase nickname insert error:', error);
      if (cleanReason && /reason/i.test(error.message || '')) {
        throw new Error(
          "Could not save the story because the 'reason' column is not set up on the nicknames table yet."
        );
      }
      throw new Error(error.message || 'Could not save.');
    }

    setNicknamesData((prev) => [
      ...prev,
      {
        id: `temp-${Date.now()}`,
        target_student_id: String(targetStudentId),
        ...(isAdmin ? { author_student_id: String(currentUser.id) } : {}),
        nickname: cleanNick,
        reason: cleanReason || null,
        created_at: new Date().toISOString(),
      },
    ]);
    await loadNicknames();

    trackActivity('nickname_added', {
      targetStudentId,
      meta: { nickname: cleanNick, has_reason: Boolean(cleanReason) },
    });
    say(cleanReason ? 'Added with its story! ✦' : 'Added to wall! 🏷️');
  };

  const handleDeleteNickname = async (nicknameId) => {
    if (!isAdmin) return;
    const { error } = await supabase.from('nicknames').delete().eq('id', nicknameId);
    if (error) {
      say(`Could not delete: ${error.message}`);
      return;
    }
    setNicknamesData((prev) => prev.filter((n) => String(n.id) !== String(nicknameId)));
    say('Removed');
  };

  const handleCreateProfileNote = async (targetStudentId, rawNoteText) => {
    if (!currentUser) {
      throw new Error('Please log in first.');
    }
    const cleanText = String(rawNoteText || '').trim();
    if (!cleanText) return;

    const rowToInsert = {
      target_student_id: String(targetStudentId),
      author_student_id: String(currentUser.id),
      note_text: cleanText,
    };

    const { data, error } = await supabase
      .from('profile_notes')
      .insert([rowToInsert])
      .select('id, target_student_id, author_student_id, note_text, created_at')
      .single();

    if (error) {
      console.error('Supabase profile note insert error:', error);
      throw new Error(error.message || 'Could not post note.');
    }

    if (data) {
      setProfileNotesData((prev) => [data, ...prev]);
    } else {
      await loadProfileNotes();
    }

    trackActivity('note_added', {
      targetStudentId,
      meta: { length: cleanText.length },
    });
    say('Posted to wall! ✨');
  };

  const handleDeleteProfileNote = async (noteId) => {
    if (!currentUser) return;
    const { error } = await supabase.from('profile_notes').delete().eq('id', noteId);
    if (error) {
      say(`Could not delete: ${error.message}`);
      return;
    }
    setProfileNotesData((prev) => prev.filter((n) => String(n.id) !== String(noteId)));
    say('Deleted');
  };

  const handleSendDirectMessage = async (recipientId, rawText) => {
    if (!currentUser) throw new Error('Please log in first.');
    const cleanMsg = String(rawText || '').trim().slice(0, 1000);
    if (!cleanMsg) return;

    const rowToInsert = {
      sender_id: String(currentUser.id),
      recipient_id: String(recipientId),
      message: cleanMsg,
    };

    const { data, error } = await supabase
      .from('direct_messages')
      .insert([rowToInsert])
      .select('id, sender_id, recipient_id, message, is_read, created_at')
      .single();

    if (error) {
      console.error('Supabase direct message error:', error);
      throw new Error(error.message || 'Could not send message.');
    }

    if (data) {
      setDirectMessagesData((prev) => [data, ...prev]);
    }
    trackActivity('direct_message_sent', {
      targetStudentId: recipientId,
      meta: { length: cleanMsg.length },
    });
    say('Message sent to Inbox! 📩');
  };

  const handleMarkMessageRead = async (messageId) => {
    if (!currentUser) return;
    setDirectMessagesData((prev) =>
      prev.map((m) => (String(m.id) === String(messageId) ? { ...m, is_read: true } : m))
    );
    await supabase.from('direct_messages').update({ is_read: true }).eq('id', messageId);
  };

  const handleDeleteDirectMessage = async (messageId) => {
    if (!currentUser) return;
    const { error } = await supabase.from('direct_messages').delete().eq('id', messageId);
    if (error) {
      say(`Could not delete: ${error.message}`);
      return;
    }
    setDirectMessagesData((prev) => prev.filter((m) => String(m.id) !== String(messageId)));
    say('Message deleted');
  };

  const markNotifsSeen = useCallback(
    (ids = []) => {
      if (!currentUserId || !ids.length) return;
      setSeenNotifIds((prev) => {
        const merged = [...new Set([...prev, ...ids])];
        try {
          localStorage.setItem(`chronicle_seen_${currentUserId}`, JSON.stringify(merged));
        } catch {}
        return merged;
      });
    },
    [currentUserId]
  );

  const handleMarkAllInboxRead = async (seenIdsToMark = []) => {
    if (!currentUser) return;
    markNotifsSeen(seenIdsToMark);
    const unreadIds = directMessagesData
      .filter((m) => String(m.recipient_id) === String(currentUser.id) && !m.is_read)
      .map((m) => m.id);
    if (unreadIds.length > 0) {
      setDirectMessagesData((prev) =>
        prev.map((m) =>
          unreadIds.includes(m.id) ? { ...m, is_read: true } : m
        )
      );
      await supabase.from('direct_messages').update({ is_read: true }).in('id', unreadIds);
    }
    say('All caught up! ✓');
  };

  const handleCreateAnnouncement = async ({ title, body, pinned }) => {
    if (!isAdmin || !currentUser) return;
    const { data, error } = await supabase
      .from('announcements')
      .insert([
        {
          title,
          body,
          pinned: Boolean(pinned),
          author_id: String(currentUser.id),
          author_name: currentUser.name,
        },
      ])
      .select('id, title, body, author_id, author_name, pinned, created_at')
      .single();

    if (error) {
      say(`Could not post announcement: ${error.message}`);
      throw error;
    }
    if (data) {
      setAnnouncementsData((prev) => [data, ...prev]);
      say('Announcement sent to everyone’s Inbox! 📢');
    }
  };

  const unreadInboxCount = useMemo(() => {
    if (!currentUser) return 0;
    const myId = String(currentUser.id);
    const seenSet = new Set(seenNotifIds);

    const unreadDms = directMessagesData.filter(
      (m) => String(m.recipient_id) === myId && !m.is_read
    ).length;

    const unreadLikes = profileLikesData.filter(
      (l) =>
        String(l.target_student_id) === myId &&
        String(l.liker_student_id) !== myId &&
        !seenSet.has(`like-${l.id}`)
    ).length;

    const unreadNotes = profileNotesData.filter(
      (n) =>
        String(n.target_student_id) === myId &&
        String(n.author_student_id) !== myId &&
        !seenSet.has(`note-${n.id}`)
    ).length;

    const unreadNicks = nicknamesData.filter(
      (nk) => String(nk.target_student_id) === myId && !seenSet.has(`nick-${nk.id}`)
    ).length;

    const unreadAnns = announcementsData.filter((a) => !seenSet.has(`ann-${a.id}`)).length;

    // Upcoming birthdays within 30 days for liked profiles
    const byId = new Map();
    peopleData.forEach((s) => byId.set(String(s.id), s));
    teachersData.forEach((t) => byId.set(`teacher-${t.id}`, t));

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const likedTargets = new Set(
      profileLikesData
        .filter((l) => String(l.liker_student_id) === myId && String(l.target_student_id) !== myId)
        .map((l) => String(l.target_student_id))
    );
    let unreadBdays = 0;
    likedTargets.forEach((tid) => {
      const p = byId.get(tid);
      const raw = String(p?.birthday || '').trim();
      const parts = raw.split('-');
      if (parts.length < 3) return;
      const month = Number(parts[1]);
      const day = Number(parts[2].slice(0, 2));
      if (!month || !day) return;
      let next = new Date(now.getFullYear(), month - 1, day);
      if (next < today) next = new Date(now.getFullYear() + 1, month - 1, day);
      const days = Math.round((next - today) / (1000 * 60 * 60 * 24));
      const lbl = next.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      if (days <= 30 && !seenSet.has(`bday-${tid}-${lbl}`)) {
        unreadBdays += 1;
      }
    });

    return unreadDms + unreadLikes + unreadNotes + unreadNicks + unreadAnns + unreadBdays;
  }, [
    currentUser,
    seenNotifIds,
    directMessagesData,
    profileLikesData,
    profileNotesData,
    nicknamesData,
    announcementsData,
    peopleData,
    teachersData,
  ]);

  const handleToggleProfileLike = async (targetStudentId, forceLikeOnly = false) => {
    if (!currentUser) return;
    const targetId = String(targetStudentId);
    const likerId = String(currentUser.id);
    const alreadyLiked = profileLikesData.some(
      (row) => String(row.target_student_id) === targetId && String(row.liker_student_id) === likerId
    );

    if (alreadyLiked) {
      if (forceLikeOnly) return;
      setProfileLikesData((prev) =>
        prev.filter(
          (row) => !(String(row.target_student_id) === targetId && String(row.liker_student_id) === likerId)
        )
      );
      const { error } = await supabase
        .from('profile_likes')
        .delete()
        .match({ target_student_id: targetId, liker_student_id: likerId });
      if (error) {
        console.error('Could not unlike profile:', error);
        loadEngagement();
        return;
      }
      trackActivity('profile_unlike', { targetStudentId });
    } else {
      setProfileLikesData((prev) => [
        ...prev,
        {
          id: `temp-${Date.now()}`,
          target_student_id: targetId,
          liker_student_id: likerId,
          created_at: new Date().toISOString(),
        },
      ]);
      const { error } = await supabase
        .from('profile_likes')
        .insert([{ target_student_id: targetId, liker_student_id: likerId }]);
      if (error) {
        console.error('Could not like profile:', error);
        loadEngagement();
        return;
      }
      trackActivity('profile_like', { targetStudentId });
    }
  };

  const handleSendProfileVibe = async (targetStudentId, vibeKey) => {
    const targetId = String(targetStudentId);
    const senderId = currentUser ? String(currentUser.id) : null;

    setProfileVibesData((prev) => [
      ...prev,
      {
        id: `temp-${Date.now()}-${Math.random()}`,
        target_student_id: targetId,
        sender_student_id: senderId,
        vibe_key: vibeKey,
        created_at: new Date().toISOString(),
      },
    ]);

    const { error } = await supabase.from('profile_vibes').insert([
      {
        target_student_id: targetId,
        sender_student_id: senderId,
        vibe_key: vibeKey,
      },
    ]);

    if (error) {
      console.error('Could not save vibe:', error);
      loadEngagement();
      return;
    }

    trackActivity('vibe_sent', {
      targetStudentId,
      meta: { vibe_key: vibeKey },
    });
  };

  const openProfile = useCallback((person, fromSection) => {
    setUserMenuOpen(false);
    setReaderItem(null);
    setReturnHash(fromSection);
    profileSourceRef.current = fromSection || 'card';
    if (person?.isTeacher) {
      const slug = person.rawId ?? String(person.id).replace(/^teacher-/, '');
      window.location.hash = `teacher/${encodeURIComponent(slug)}`;
    } else {
      window.location.hash = `profile/${encodeURIComponent(getStudentSlug(person))}`;
    }
  }, []);

  const openTeacherProfile = useCallback((teacher, fromSection) => {
    setUserMenuOpen(false);
    setReaderItem(null);
    setReturnHash(fromSection);
    profileSourceRef.current = fromSection || 'teacher_card';
    window.location.hash = `teacher/${encodeURIComponent(getStudentSlug(teacher))}`;
  }, []);

  const closeProfile = useCallback(() => {
    flushProfileDwell();
    window.location.hash = returnHash || 'top';
  }, [returnHash, flushProfileDwell]);

  const stepProfile = useCallback(
    (dir) => {
      if (!activeProfileList.length || activeProfileIndex < 0) return;
      const nextIdx = (activeProfileIndex + dir + activeProfileList.length) % activeProfileList.length;
      const nextPerson = activeProfileList[nextIdx];
      profileSourceRef.current = dir > 0 ? 'step_next' : 'step_prev';
      window.location.hash = `profile/${encodeURIComponent(getStudentSlug(nextPerson))}`;
    },
    [activeProfileList, activeProfileIndex]
  );

  const stepTeacher = useCallback(
    (dir) => {
      if (!resolvedTeacherList.length || activeTeacherIndex < 0) return;
      const nextIdx = (activeTeacherIndex + dir + resolvedTeacherList.length) % resolvedTeacherList.length;
      const nextTeacher = resolvedTeacherList[nextIdx];
      profileSourceRef.current = dir > 0 ? 'step_next' : 'step_prev';
      window.location.hash = `teacher/${encodeURIComponent(getStudentSlug(nextTeacher))}`;
    },
    [resolvedTeacherList, activeTeacherIndex]
  );

  useEffect(() => {
    const el = wallRef.current;
    if (!el) return undefined;
    if (!('IntersectionObserver' in window)) { el.classList.add('in'); return undefined; }
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { el.classList.add('in'); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, [page]);

  const toggleTheme = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    trackActivity('theme_toggle', { meta: { theme: next } });
  }, [theme, trackActivity]);

  const openStory = (story) => (e) => {
    e.preventDefault();
    if (!currentUser) {
      trackActivity('locked_content_attempt', {
        targetStudentId: story.student_id || null,
        meta: { type: 'story', item_id: story.id, title: story.title },
      });
      say('Log in with your batch password to read full stories 🔒');
      return;
    }
    trackActivity('story_read', {
      targetStudentId: story.student_id || null,
      meta: { item_id: story.id, title: story.title, category: story.category },
    });
    setReaderItem({ type: 'story', ...story });
  };

  const openPhoto = (photo) => (e) => {
    e.preventDefault();
    if (!currentUser) {
      trackActivity('locked_content_attempt', {
        targetStudentId: photo.student_id || null,
        meta: { type: 'photo', item_id: photo.id, caption: photo.excerpt || photo.title },
      });
      say('Log in with your batch password to view full gallery photos 🔒');
      return;
    }
    trackActivity('photo_view', {
      targetStudentId: photo.student_id || null,
      meta: { item_id: photo.id, caption: photo.excerpt || photo.title },
    });
    setReaderItem({ type: 'photo', ...photo });
  };

  const openCreative = (w) => (e) => {
    e.preventDefault();
    if (!currentUser) {
      trackActivity('locked_content_attempt', {
        targetStudentId: w.student_id || null,
        meta: { type: 'creative', item_id: w.id, title: w.title },
      });
      say('Log in to read full creative works 🔒');
      return;
    }
    trackActivity('creative_read', {
      targetStudentId: w.student_id || null,
      meta: { item_id: w.id, title: w.title, category: w.category },
    });
    setReaderItem({ type: 'story', ...w });
  };

  // Full-screen Cosmic Teacher / Mentor Profile Page
  if (page === 'teacher-profile' && activeTeacher) {
    return (
      <TeacherProfile
        teacher={activeTeacher}
        index={activeTeacherIndex}
        total={resolvedTeacherList.length}
        theme={theme}
        currentUser={currentUser}
        isAdmin={isAdmin}
        students={people}
        likeCount={activeLikeStats.count}
        isLiked={activeLikeStats.liked}
        vibeCounts={activeVibeCounts}
        nicknames={resolvedNicknames}
        notes={resolvedProfileNotes}
        onToggleLike={handleToggleProfileLike}
        onSendVibe={handleSendProfileVibe}
        onAddNickname={handleCreateNickname}
        onDeleteNickname={handleDeleteNickname}
        onAddNote={handleCreateProfileNote}
        onDeleteNote={handleDeleteProfileNote}
        onSendMessage={handleSendDirectMessage}
        onToggleTheme={toggleTheme}
        onOpenMyProfile={() => currentUser && openProfile(currentUser, 'my_profile_menu')}
        onOpenVault={(tabName) => {
          window.location.hash = tabName ? `vault/${tabName}` : 'vault';
        }}
        onOpenExclusive={() => {
          window.location.hash = 'exclusive';
        }}
        onOpenInbox={() => {
          window.location.hash = 'inbox';
        }}
        unreadInboxCount={unreadInboxCount}
        onOpenPeople={() => {
          window.location.hash = 'people';
        }}
        onOpenLogin={() => {
          window.location.hash = 'login';
        }}
        onLogout={handleLogout}
        onBack={closeProfile}
        onStep={stepTeacher}
      />
    );
  }

  // Full-screen Cosmic Student Profile Page
  if (page === 'profile' && activePerson) {
    return (
      <StudentProfile
        person={activePerson}
        students={people}
        index={activeProfileIndex}
        total={activeProfileList.length}
        theme={theme}
        currentUser={currentUser}
        isAdmin={isAdmin}
        likeCount={activeLikeStats.count}
        isLiked={activeLikeStats.liked}
        vibeCounts={activeVibeCounts}
        nicknames={resolvedNicknames}
        notes={resolvedProfileNotes}
        submissions={resolvedSubmissions}
        onToggleLike={handleToggleProfileLike}
        onSendVibe={handleSendProfileVibe}
        onAddNickname={handleCreateNickname}
        onDeleteNickname={handleDeleteNickname}
        onAddNote={handleCreateProfileNote}
        onDeleteNote={handleDeleteProfileNote}
        onSendMessage={handleSendDirectMessage}
        onTrackActivity={trackActivity}
        onToggleTheme={toggleTheme}
        onOpenMyProfile={() => currentUser && openProfile(currentUser, 'my_profile_menu')}
        onOpenStudent={(student) => openProfile(student, 'profile_friend')}
        onOpenVault={(tabName) => {
          window.location.hash = tabName ? `vault/${tabName}` : 'vault';
        }}
        onOpenExclusive={() => {
          window.location.hash = 'exclusive';
        }}
        onOpenInbox={() => {
          window.location.hash = 'inbox';
        }}
        unreadInboxCount={unreadInboxCount}
        onOpenPeople={() => {
          window.location.hash = 'people';
        }}
        onOpenLogin={() => {
          window.location.hash = 'login';
        }}
        onLogout={handleLogout}
        onBack={closeProfile}
        onStep={stepProfile}
      />
    );
  }

  const [feature, ...minis] = storiesList;
  const isNavActive = (label, href, pg) => {
    if (page === 'home') {
      if (label === 'Home') return activeHomeSection === 'top';
      if (href.startsWith('#') && href.slice(1) === activeHomeSection) return true;
      return false;
    }
    if (pg && pg === page) return true;
    if (label === 'Stories' && page === 'all-stories') return true;
    if (label === 'Photos' && page === 'all-photos') return true;
    if (label === 'Creative' && page === 'all-creative') return true;
    return false;
  };
  const navLink = ([label, href, pg]) => (
    <a key={label} href={href} className={isNavActive(label, href, pg) ? 'on' : ''}>{label}</a>
  );
  const handleHomeNavClick = (href) => (e) => {
    if (href === '#top' && page === 'home') {
      e.preventDefault();
      if (window.location.hash !== '#top') window.location.hash = 'top';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (page === 'home' && ['#stories', '#photos', '#creative'].includes(href)) {
      const id = href.slice(1);
      const el = document.getElementById(id);
      if (el) {
        e.preventDefault();
        if (window.location.hash !== href) window.history.replaceState(null, '', href);
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };
  const topPfpUrl = currentUser && !topPfpBad ? getPhotoUrl(currentUser) : null;
  const currentUserRoll = currentUser && !currentUser.isTeacher ? getRollNumber(currentUser) : null;

  return (
    <div id="top" className="app">
      <header className="bar">
        <div className="wrap">
          <a className="brand" href="#top">{m.brand}</a>
          <nav aria-label="Main">
            {links.slice(1).map(navLink)}
            <a href={currentUser ? '#vault' : '#login'} className={page === 'vault' ? 'on' : ''}>
              {currentUser ? 'Write & Edit' : 'Write 🔒'}
            </a>
            <a href={currentUser ? '#exclusive' : '#login'} className={page === 'exclusive' ? 'on' : ''}>
              {currentUser ? 'Exclusive ✨' : 'Exclusive 🔒'}
            </a>
            {currentUser && (
              <a href="#inbox" className={page === 'inbox' ? 'on' : ''}>
                Inbox{unreadInboxCount > 0 ? ` (${unreadInboxCount})` : ''}
              </a>
            )}
          </nav>

          {/* Theme Button on Left, PFP / Login on Right */}
          <div className="bar-actions">
            <button
              type="button"
              className="theme"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              <span>{theme === 'dark' ? '☀' : '☾'}</span>
            </button>

            {currentUser ? (
              <div className="user-menu-wrap" ref={userMenuRef}>
                <button
                  type="button"
                  className={`pfp-btn ${userMenuOpen ? 'open' : ''}`}
                  onClick={() => setUserMenuOpen((o) => !o)}
                  aria-expanded={userMenuOpen}
                  aria-haspopup="menu"
                  aria-label={`${currentUser.name} account menu`}
                  title={currentUser.name}
                >
                  {topPfpUrl ? (
                    <img
                      src={topPfpUrl}
                      alt={currentUser.name}
                      onError={() => setTopPfpBad(true)}
                    />
                  ) : (
                    <span>{currentUser.name.charAt(0).toUpperCase()}</span>
                  )}
                  {unreadInboxCount > 0 ? (
                    <span className="pfp-unread-badge" aria-label={`${unreadInboxCount} unread notifications`}>
                      {unreadInboxCount > 9 ? '9+' : unreadInboxCount}
                    </span>
                  ) : (
                    <i className="pfp-dot" aria-hidden="true" />
                  )}
                </button>

                {userMenuOpen && (
                  <div className="user-dropdown" role="menu">
                    <div className="ud-head">
                      <div className="ud-av">
                        {topPfpUrl ? (
                          <img src={topPfpUrl} alt="" />
                        ) : (
                          <span>{currentUser.name.charAt(0).toUpperCase()}</span>
                        )}
                      </div>
                      <div className="ud-info">
                        <strong>{currentUser.name}</strong>
                        <div className="ud-badges">
                          {currentUser.isTeacher ? (
                            <span className={`ud-pill ${getHouseClass(currentUser.house) || 'house-aravali'}`}>
                              🎓 {currentUser.subject || 'Faculty'}
                            </span>
                          ) : (
                            <>
                              {currentUser.house && (
                                <span className={`ud-pill ${getHouseClass(currentUser.house)}`}>
                                  {currentUser.house}
                                </span>
                              )}
                              <span className="ud-pill">
                                XII {currentUser.section || ''}{currentUserRoll ? ` · #${currentUserRoll}` : ''}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="ud-list">
                      <button
                        type="button"
                        role="menuitem"
                        className="ud-item"
                        onClick={() => openProfile(currentUser, 'my_profile_menu')}
                      >
                        <span className="ud-ico">✨</span>
                        <span className="ud-txt">
                          <b>{currentUser.isTeacher ? 'My Mentor Page' : 'My Cosmic Profile'}</b>
                          <small>View your full yearbook page</small>
                        </span>
                        <span className="ud-arr">›</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        className="ud-item"
                        onClick={() => {
                          setUserMenuOpen(false);
                          window.location.hash = currentUser.isTeacher ? 'vault/edit' : 'vault';
                        }}
                      >
                        <span className="ud-ico">✍️</span>
                        <span className="ud-txt">
                          <b>Write &amp; Edit Studio</b>
                          <small>
                            {currentUser.isTeacher
                              ? 'Edit your mentor card'
                              : 'Edit card, post story/art, confessions & feed'}
                          </small>
                        </span>
                        <span className="ud-arr">›</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        className="ud-item"
                        onClick={() => {
                          setUserMenuOpen(false);
                          window.location.hash = 'exclusive';
                        }}
                      >
                        <span className="ud-ico">✨</span>
                        <span className="ud-txt">
                          <b>Exclusive Insights</b>
                          <small>Top profiles, Maggi index &amp; similarity</small>
                        </span>
                        <span className="ud-arr">›</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        className="ud-item"
                        onClick={() => {
                          setUserMenuOpen(false);
                          window.location.hash = 'inbox';
                        }}
                      >
                        <span className="ud-ico">📩</span>
                        <span className="ud-txt">
                          <b>
                            Inbox{unreadInboxCount > 0 ? ` (${unreadInboxCount})` : ''}
                          </b>
                          <small>Messages, likes, birthdays &amp; news</small>
                        </span>
                        <span className="ud-arr">›</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        className="ud-item"
                        onClick={() => {
                          setUserMenuOpen(false);
                          window.location.hash = 'people';
                        }}
                      >
                        <span className="ud-ico">🎓</span>
                        <span className="ud-txt">
                          <b>Teachers &amp; Classmates</b>
                          <small>Browse all {teachers.length + people.length} profiles</small>
                        </span>
                        <span className="ud-arr">›</span>
                      </button>
                    </div>

                    <div className="ud-foot">
                      <button type="button" role="menuitem" className="ud-item ud-out" onClick={handleLogout}>
                        <span className="ud-ico">🚪</span>
                        <span className="ud-txt">
                          <b>Log Out</b>
                          <small>Sign out of {currentUser.name.split(' ')[0]}</small>
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <a
                href="#login"
                className={`login-btn ${page === 'login' ? 'on' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  window.location.hash = 'login';
                }}
              >
                Login
              </a>
            )}
          </div>
        </div>
      </header>

      {page === 'login' ? (
        <LoginPage
          students={peopleData}
          teachers={teachersData}
          loading={loading}
          onLoginSuccess={handleLoginSuccess}
          onBack={() => { window.location.hash = 'top'; }}
        />
      ) : page === 'inbox' ? (
        currentUser ? (
          <Suspense fallback={<main className="wrap page"><p className="sub">Loading Inbox…</p></main>}>
            <InboxPage
              currentUser={currentUser}
              isAdmin={isAdmin}
              students={people}
              teachers={teachers}
              directMessages={directMessagesData}
              announcements={announcementsData}
              likes={profileLikesData}
              vibes={profileVibesData}
              notes={resolvedProfileNotes}
              nicknames={resolvedNicknames}
              seenIds={seenNotifIds}
              onMarkSeen={markNotifsSeen}
              onMarkMessageRead={handleMarkMessageRead}
              onMarkAllRead={handleMarkAllInboxRead}
              onSendMessage={handleSendDirectMessage}
              onDeleteMessage={handleDeleteDirectMessage}
              onCreateAnnouncement={handleCreateAnnouncement}
              onOpenProfile={(student) => openProfile(student, 'inbox')}
              onOpenTeacherProfile={(mentor) => openTeacherProfile(mentor, 'inbox')}
              onOpenWriteStudio={(tabName) => {
                window.location.hash = tabName ? `vault/${tabName}` : currentUser.isTeacher ? 'vault/edit' : 'vault';
              }}
              onOpenExclusive={() => { window.location.hash = 'exclusive'; }}
              onLogout={handleLogout}
              onBack={() => { window.location.hash = 'top'; }}
            />
          </Suspense>
        ) : (
          <LoginPage
            students={peopleData}
            teachers={teachersData}
            loading={loading}
            onLoginSuccess={handleLoginSuccess}
            onBack={() => { window.location.hash = 'top'; }}
          />
        )
      ) : page === 'exclusive' ? (
        currentUser ? (
          <Suspense fallback={<main className="wrap page"><p className="sub">Loading Exclusive Insights…</p></main>}>
            <ExclusiveInsights
              currentUser={currentUser}
              students={people}
              teachers={teachers}
              submissions={resolvedSubmissions}
              likes={profileLikesData}
              vibes={profileVibesData}
              nicknames={resolvedNicknames}
              notes={resolvedProfileNotes}
              confessions={confessionsData}
              unreadInboxCount={unreadInboxCount}
              onOpenProfile={(student) => openProfile(student, 'exclusive')}
              onOpenTeacherProfile={(mentor) => openTeacherProfile(mentor, 'exclusive')}
              onOpenWriteStudio={(tabName) => {
                window.location.hash = tabName ? `vault/${tabName}` : currentUser.isTeacher ? 'vault/edit' : 'vault';
              }}
              onOpenInbox={() => { window.location.hash = 'inbox'; }}
              onBack={() => { window.location.hash = 'top'; }}
            />
          </Suspense>
        ) : (
          <LoginPage
            students={peopleData}
            teachers={teachersData}
            loading={loading}
            onLoginSuccess={handleLoginSuccess}
            onBack={() => { window.location.hash = 'top'; }}
          />
        )
      ) : page === 'vault' ? (
        currentUser ? (
          <Suspense fallback={<main className="wrap page"><p className="sub">Loading Edit Studio…</p></main>}>
            <EditStudio
              currentUser={currentUser}
              students={people}
              submissions={resolvedSubmissions}
              confessions={confessionsData}
              activityLogs={activityLogs}
              initialTab={vaultTab}
              unreadInboxCount={unreadInboxCount}
              onOpenProfile={(student) => openProfile(student, 'vault')}
              onOpenExclusive={() => { window.location.hash = 'exclusive'; }}
              onOpenInbox={() => { window.location.hash = 'inbox'; }}
              onUpdateProfile={handleUpdateOwnProfile}
              onCreateSubmission={handleCreateSubmission}
              onCreateConfession={handleCreateConfession}
              onLogout={handleLogout}
              onBack={() => { window.location.hash = 'top'; }}
            />
          </Suspense>
        ) : (
          <LoginPage
            students={peopleData}
            teachers={teachersData}
            loading={loading}
            onLoginSuccess={handleLoginSuccess}
            onBack={() => { window.location.hash = 'top'; }}
          />
        )
      ) : page === 'people' ? (
        <main className="wrap page">
          <a href="#top" className="btn small">← Back to magazine</a>
          <p className="note">
            {loading
              ? 'our batch & mentors'
              : peopleTab === 'teachers'
                ? `${teachers.length} guiding mentors`
                : peopleTab === 'all'
                  ? `${teachers.length + people.length} people, A to Z`
                  : `${people.length} faces, A to Z`}
          </p>
          <h2>People</h2>
          <p className="sub">Everyone who made these years. Tap any picture to open their full profile.</p>
          <input
            type="search"
            className="search-bar"
            placeholder="Search by name, subject, roll number, house or class…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search people"
          />

          <div className="people-filter-bar" role="tablist" aria-label="Filter people">
            <button
              type="button"
              role="tab"
              aria-selected={peopleTab === 'students'}
              className={`hpill ${peopleTab === 'students' ? 'on' : ''}`}
              onClick={() => setPeopleTab('students')}
            >
              🎓 Students ({people.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={peopleTab === 'all'}
              className={`hpill ${peopleTab === 'all' ? 'on' : ''}`}
              onClick={() => setPeopleTab('all')}
            >
              All ({teachers.length + people.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={peopleTab === 'teachers'}
              className={`hpill ${peopleTab === 'teachers' ? 'on' : ''}`}
              onClick={() => setPeopleTab('teachers')}
            >
              👩‍🏫 Teachers ({teachers.length})
            </button>
          </div>

          {loading ? (
            <div className="people"><Skeletons n={6} /></div>
          ) : peopleTab === 'students' ? (
            filtered.length === 0 ? (
              <p className="sub">No student matched "{query}". Try a first name or roll number.</p>
            ) : (
              <div className="people">
                {filtered.map((p, i) => (
                  <StudentCard
                    key={p.id || `${p.name}-${i}`}
                    person={p}
                    index={i}
                    onSelect={(student) => openProfile(student, 'people')}
                  />
                ))}
              </div>
            )
          ) : peopleTab === 'teachers' ? (
            filteredTeachers.length === 0 ? (
              <p className="sub">No teacher matched "{query}".</p>
            ) : (
              <div className="people">
                {filteredTeachers.map((t, i) => (
                  <TeacherCard
                    key={t.id || `${t.name}-${i}`}
                    teacher={t}
                    index={i}
                    onSelect={(mentor) => openTeacherProfile(mentor, 'people')}
                  />
                ))}
              </div>
            )
          ) : allPeopleAlphabetical.length === 0 ? (
            <p className="sub">No one matched "{query}".</p>
          ) : (
            <div className="people">
              {allPeopleAlphabetical.map((item, i) =>
                item._kind === 'teacher' ? (
                  <TeacherCard
                    key={`teacher-${item.id || `${item.name}-${i}`}`}
                    teacher={item}
                    index={i}
                    onSelect={(mentor) => openTeacherProfile(mentor, 'people')}
                  />
                ) : (
                  <StudentCard
                    key={`student-${item.id || `${item.name}-${i}`}`}
                    person={item}
                    index={i}
                    onSelect={(student) => openProfile(student, 'people')}
                  />
                )
              )}
            </div>
          )}
        </main>
      ) : page === 'all-stories' ? (
        <main className="wrap page">
          <a href="#stories" className="btn small">← Back to magazine</a>
          <p className="note">{`${storiesList.length} stories from the batch`}</p>
          <h2>Stories</h2>
          <p className="sub">
            Every essay and memory from between the bells.
            {!currentUser && ' (Log in to read full stories)'}
          </p>
          <input
            type="search"
            className="search-bar"
            placeholder="Search stories by title, category, or writer…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search stories"
          />
          {filteredStories.length === 0 ? (
            <p className="sub">No stories matched "{query}".</p>
          ) : (
            <>
              {filteredStories[0] && (
                <a className="feature" href="#all-stories" onClick={openStory(filteredStories[0])}>
                  <div className={`ph ${filteredStories[0].color_class || 'c6'}`}>
                    {filteredStories[0].image_url && (
                      <img src={sized(filteredStories[0].image_url, 800)} alt="" loading="lazy" onError={hide} />
                    )}
                  </div>
                  <div className="fb">
                    <span className="chip">
                      {filteredStories[0].category || 'Story'} {currentUser ? '· Unlocked ✨' : '· 🔒'}
                    </span>
                    <h3>{filteredStories[0].title}</h3>
                    <p>{filteredStories[0].excerpt}</p>
                    {filteredStories[0].author ? (
                      <AuthorBadge
                        author={filteredStories[0].author}
                        onOpenProfile={(st) => openProfile(st, 'all-stories')}
                      />
                    ) : (
                      <span className="by">{filteredStories[0].authorName}</span>
                    )}
                  </div>
                </a>
              )}

              {filteredStories.length > 1 && (
                <div className="minis">
                  {filteredStories.slice(1).map((s) => (
                    <a className="mini" key={s.id} href="#all-stories" onClick={openStory(s)}>
                      <div className={`ph ${s.color_class || 'c2'}`}>
                        {s.image_url && (
                          <img src={sized(s.image_url, 300)} alt="" loading="lazy" onError={hide} />
                        )}
                      </div>
                      <div>
                        <span className="chip">{s.category || 'Story'}</span>
                        <h3>{s.title}</h3>
                        {s.author ? (
                          <AuthorBadge
                            author={s.author}
                            compact
                            onOpenProfile={(st) => openProfile(st, 'all-stories')}
                          />
                        ) : (
                          <span className="by">{s.authorName}</span>
                        )}
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </>
          )}
          <div className="more">
            <a className="btn solid" href={currentUser ? '#vault/submit' : '#login'}>
              {currentUser ? '+ Write a Story' : 'Login to Write a Story 🔒'}
            </a>
          </div>
        </main>
      ) : page === 'all-photos' ? (
        <main className="wrap page">
          <a href="#photos" className="btn small">← Back to magazine</a>
          <p className="note">{`${photosList.length} campus frames`}</p>
          <h2>Photos</h2>
          <p className="sub">All campus corners and candid snapshots shared by the batch.</p>
          <input
            type="search"
            className="search-bar"
            placeholder="Search photos by caption or photographer…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search photos"
          />
          {filteredPhotos.length === 0 ? (
            <p className="sub">No photos matched "{query}".</p>
          ) : (
            <div className="snaps">
              {filteredPhotos.map((p, idx) => {
                const caption = p.excerpt || p.title || 'campus moment';
                return (
                  <a className="snap" key={p.id || `${caption}-${idx}`} href="#all-photos" onClick={openPhoto(p)}>
                    <div className={`ph ${p.color_class || 'c6'}`}>
                      {p.image_url && (
                        <img src={sized(p.image_url, 600)} alt={caption} loading="lazy" onError={hide} />
                      )}
                    </div>
                    <span>{caption}</span>
                    {p.author && (
                      <div className="snap-author">
                        <AuthorBadge
                          author={p.author}
                          compact
                          onOpenProfile={(st) => openProfile(st, 'all-photos')}
                        />
                      </div>
                    )}
                  </a>
                );
              })}
            </div>
          )}
          <div className="more">
            <a className="btn solid" href={currentUser ? '#vault/submit' : '#login'}>
              {currentUser ? '+ Share a Campus Photo' : 'Login to Share Photos 🔒'}
            </a>
          </div>
        </main>
      ) : page === 'all-creative' ? (
        <main className="wrap page">
          <a href="#creative" className="btn small">← Back to magazine</a>
          <p className="note">{`${creativeList.length} works from the margins`}</p>
          <h2>Creative work</h2>
          <p className="sub">All poems, paintings, sketches, and prose from our notebooks.</p>
          <input
            type="search"
            className="search-bar"
            placeholder="Search by title, art type, or creator…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search creative work"
          />
          {filteredCreative.length === 0 ? (
            <p className="sub">No creative works matched "{query}".</p>
          ) : (
            <>
              <div className="people creative-grid">
                {filteredCreative.map((w, idx) => (
                  <CreativeCard
                    key={w.id || `${w.title}-${idx}`}
                    work={w}
                    href="#all-creative"
                    returnTo="all-creative"
                    onOpen={openCreative}
                    onOpenProfile={openProfile}
                  />
                ))}
              </div>

              <div className="submit" style={{ marginTop: 32 }}>
                <b>Wrote, drew or made something?</b>
                <span>Publish it directly under your student profile in The Chronicle.</span>
                <a
                  className="btn solid small"
                  href={currentUser ? '#vault/submit' : '#login'}
                  onClick={(e) => {
                    e.preventDefault();
                    if (currentUser) {
                      window.location.hash = 'vault/submit';
                    } else {
                      say('Log in first so your work links to your profile 🔒');
                      window.location.hash = 'login';
                    }
                  }}
                >
                  {currentUser ? 'Publish Your Piece ✨' : 'Login & Send Your Piece'}
                </a>
              </div>
            </>
          )}
        </main>
      ) : (
        <main>
          <section className="hero">
            <div className="cover ph c1">
              {m.cover && <img src={sized(m.cover, 1400)} alt="" onError={hide} />}
              <span className="sticker">{m.sticker}</span>
              <div className="in">
                <p className="note">{m.note}</p>
                <h1>
                  {m.headline.map((line, i) => (
                    <React.Fragment key={line}>{line}{i < m.headline.length - 1 && <br />}</React.Fragment>
                  ))}
                </h1>
              </div>
            </div>
            <div className="wrap">
              <p className="lede">{m.lede}</p>
              <div className="cta">
                <a className="btn solid" href="#people">Meet the batch &amp; mentors</a>
                {currentUser ? (
                  <a className="btn" href={currentUser.isTeacher ? '#vault/edit' : '#vault'}>
                    Write &amp; Edit ✍️
                  </a>
                ) : (
                  <a className="btn" href="#login">Login 🔒</a>
                )}
              </div>

              {currentUser ? (
                <div className="vip-banner unlocked">
                  <div>
                    <span className="vip-tag">✨ Members Mode Unlocked</span>
                    <strong>Welcome back, {currentUser.name}!</strong>
                    <p>
                      {currentUser.isTeacher
                        ? 'Update your mentor card in Write & Edit, or explore Batch Insights in Exclusive.'
                        : 'Edit your card, post work & confessions in Write & Edit, or explore batch insights in Exclusive.'}
                    </p>
                  </div>
                  <div className="vip-actions">
                    <a className="btn small" href={currentUser.isTeacher ? '#vault/edit' : '#vault'}>
                      Write &amp; Edit →
                    </a>
                    <a className="btn solid small" href="#exclusive">
                      Exclusive ✨
                    </a>
                    <a className="btn small" href="#inbox">
                      📩 Inbox{unreadInboxCount > 0 ? ` (${unreadInboxCount})` : ''}
                    </a>
                  </div>
                </div>
              ) : (
                <div className="vip-banner locked">
                  <div>
                    <span className="vip-tag">🔒 Batch 2025-27 Exclusive</span>
                    <strong>Student or Faculty at JNV Varanasi?</strong>
                    <p>Log in with your assigned keyword to unlock Write &amp; Edit, Exclusive Insights, and your Inbox.</p>
                  </div>
                  <a className="btn small" href="#login">Login →</a>
                </div>
              )}

              <ul className="toc" aria-label="Inside this issue">
                {siteData.contents.map((c) => (
                  <li key={c.to}><a href={`#${c.to}`}><b>{c.p}</b>{c.t}</a></li>
                ))}
                <li>
                  <a href={currentUser ? (currentUser.isTeacher ? '#vault/edit' : '#vault') : '#login'}>
                    <b>19</b>{currentUser ? 'Write & Edit Studio (Unlocked ✍️)' : 'Write & Edit Studio (Members Only 🔒)'}
                  </a>
                </li>
                <li>
                  <a href={currentUser ? '#exclusive' : '#login'}>
                    <b>20</b>{currentUser ? 'Exclusive Insights — Top Profiles, Maggi & Matches ✨' : 'Exclusive Insights (Members Only 🔒)'}
                  </a>
                </li>
                <li>
                  <a href={currentUser ? '#inbox' : '#login'}>
                    <b>21</b>{currentUser ? `Your Inbox & Birthdays${unreadInboxCount > 0 ? ` (${unreadInboxCount} new)` : ''} 📩` : 'Inbox & Notifications (Members Only 🔒)'}
                  </a>
                </li>
              </ul>

              <div className="wall" ref={wallRef} aria-label="Last-day messages and Navodayan memories">
                {siteData.wallScribbles.map((s, i) => (
                  <span key={s.text} style={{ '--c': s.color, '--r': s.rotate, '--i': i, ...(s.size ? { fontSize: s.size } : {}) }}>
                    {s.text}
                  </span>
                ))}
              </div>
            </div>
          </section>

          <section id="note" className="band">
            <div className="wrap">
              <h2>A note from us</h2>
              <p className="sub">Written by all of us, on the last page of the year.</p>
              <article className="paper">
                <p className="hand">{siteData.intro.greeting}</p>
                {siteData.intro.paragraphs.map((t) => <p key={t}>{t}</p>)}
                <p className="hand">{siteData.intro.signOff}</p>
              </article>
            </div>
          </section>

          <section id="people-preview" className="sec">
            <div className="wrap">
              <h2>People</h2>
              <p className="sub">The faces &amp; mentors behind the batch. Swipe, then tap any photo to open their profile.</p>
              <div className="row">
                {loading ? (
                  <Skeletons n={4} />
                ) : (
                  people.slice(0, 8).map((p, i) => (
                    <StudentCard
                      key={p.id || `${p.name}-${i}`}
                      person={p}
                      index={i}
                      onSelect={(student) => openProfile(student, 'people-preview')}
                    />
                  ))
                )}
              </div>
              <div className="more">
                <a className="btn" href="#people">
                  View all people
                </a>
              </div>
            </div>
          </section>

          {/* Stories Section */}
          <section id="stories" className="sec">
            <div className="wrap">
              <h2>Stories</h2>
              <p className="sub">
                Moments from between the bells, told by us.
                {!currentUser && ' (Log in to read full essays)'}
              </p>

              {feature && (
                <a className="feature" href="#stories" onClick={openStory(feature)}>
                  <div className={`ph ${feature.color_class || 'c6'}`}>
                    {feature.image_url && (
                      <img src={sized(feature.image_url, 800)} alt="" loading="lazy" onError={hide} />
                    )}
                  </div>
                  <div className="fb">
                    <span className="chip">
                      {feature.category || 'Story'} {currentUser ? '· Unlocked ✨' : '· 🔒'}
                    </span>
                    <h3>{feature.title}</h3>
                    <p>{feature.excerpt}</p>
                    {feature.author ? (
                      <AuthorBadge
                        author={feature.author}
                        onOpenProfile={(st) => openProfile(st, 'stories')}
                      />
                    ) : (
                      <span className="by">{feature.authorName}</span>
                    )}
                  </div>
                </a>
              )}

              {minis.length > 0 && (
                <div className="minis">
                  {minis.slice(0, 2).map((s) => (
                    <a className="mini" key={s.id} href="#stories" onClick={openStory(s)}>
                      <div className={`ph ${s.color_class || 'c2'}`}>
                        {s.image_url && (
                          <img src={sized(s.image_url, 300)} alt="" loading="lazy" onError={hide} />
                        )}
                      </div>
                      <div>
                        <span className="chip">{s.category || 'Story'}</span>
                        <h3>{s.title}</h3>
                        {s.author ? (
                          <AuthorBadge
                            author={s.author}
                            compact
                            onOpenProfile={(st) => openProfile(st, 'stories')}
                          />
                        ) : (
                          <span className="by">{s.authorName}</span>
                        )}
                      </div>
                    </a>
                  ))}
                </div>
              )}

              <div className="more">
                <a className="btn" href="#all-stories">
                  View all stories ({storiesList.length})
                </a>
              </div>
            </div>
          </section>

          {/* Photos Section */}
          <section id="photos" className="sec">
            <div className="wrap">
              <h2>Photos</h2>
              <p className="sub">Campus corners and small moments we want to keep.</p>
              <div className="snaps">
                {photosList.slice(0, 5).map((p, idx) => {
                  const caption = p.excerpt || p.title || 'campus moment';
                  return (
                    <a className="snap" key={p.id || `${caption}-${idx}`} href="#photos" onClick={openPhoto(p)}>
                      <div className={`ph ${p.color_class || 'c6'}`}>
                        {p.image_url && (
                          <img src={sized(p.image_url, 600)} alt={caption} loading="lazy" onError={hide} />
                        )}
                      </div>
                      <span>{caption}</span>
                      {p.author && (
                        <div className="snap-author">
                          <AuthorBadge
                            author={p.author}
                            compact
                            onOpenProfile={(st) => openProfile(st, 'photos')}
                          />
                        </div>
                      )}
                    </a>
                  );
                })}
              </div>
              <div className="more" style={{ gap: 12, flexWrap: 'wrap' }}>
                <a className="btn" href="#all-photos">
                  View all photos ({photosList.length})
                </a>
                {!currentUser?.isTeacher && (
                  <a className="btn solid" href={currentUser ? '#vault/submit' : '#login'}>
                    {currentUser ? '+ Share a Photo' : 'Login to Share 🔒'}
                  </a>
                )}
              </div>
            </div>
          </section>

          {/* Creative Work Section */}
          <section id="creative" className="sec">
            <div className="wrap">
              <h2>Creative work</h2>
              <p className="sub">Poems, stories and sketches from the margins of our notebooks. Swipe, then tap any piece to open it.</p>
              <div className="row creative-row">
                {creativeList.slice(0, 8).map((w, idx) => (
                  <CreativeCard
                    key={w.id || `${w.title}-${idx}`}
                    work={w}
                    href="#creative"
                    returnTo="creative"
                    onOpen={openCreative}
                    onOpenProfile={openProfile}
                  />
                ))}
              </div>
              <div className="more">
                <a className="btn" href="#all-creative">
                  View all creative work ({creativeList.length})
                </a>
              </div>
            </div>
          </section>
        </main>
      )}

      <footer className="foot">
        <div className="wrap">
          <p className="bye">{m.footerBye}</p>
          <p className="sign">{m.footerSign}</p>
          <nav aria-label="Footer">
            {links.slice(1).map(navLink)}
            <a href={currentUser ? '#vault' : '#login'}>{currentUser ? 'Write & Edit' : 'Login'}</a>
            {currentUser && <a href="#exclusive">Exclusive</a>}
            {currentUser && <a href="#inbox">Inbox</a>}
          </nav>
          <p className="fine">{m.finePrint}</p>
        </div>
      </footer>

      <nav className="dock" aria-label="Quick navigation">
        {links.map(([label, href, pg]) => {
          const on = isNavActive(label, href, pg);
          return (
            <a
              key={label}
              href={href}
              className={on ? 'on' : ''}
              onClick={handleHomeNavClick(href)}
              aria-current={on ? 'page' : undefined}
            >
              <DockIcon name={label} />
              <span>{label}</span>
            </a>
          );
        })}
        <a
          href={currentUser ? '#vault' : '#login'}
          className={page === 'vault' || page === 'exclusive' || page === 'inbox' || page === 'login' ? 'on' : ''}
          aria-current={page === 'vault' || page === 'exclusive' || page === 'inbox' || page === 'login' ? 'page' : undefined}
        >
          <DockIcon name="Vault" />
          <span>{currentUser ? 'Studio' : 'Login'}</span>
        </a>
      </nav>

      {/* Unlocked Story / Photo / Creative Reader Modal */}
      {readerItem && (
        <>
          <div className="scrim" onClick={() => setReaderItem(null)} />
          <div className="reader-modal" role="dialog" aria-modal="true" aria-label={readerItem.title || readerItem.excerpt}>
            <button type="button" className="x" onClick={() => setReaderItem(null)} aria-label="Close">×</button>
            {readerItem.image_url && (
              <div className={`ph reader-img ${readerItem.color_class || 'c1'}`}>
                <img src={sized(readerItem.image_url, 1200)} alt="" />
              </div>
            )}
            <div className="reader-body">
              {readerItem.category && <span className="chip">{readerItem.category}</span>}
              {readerItem.title && <h3>{readerItem.title}</h3>}
              {readerItem.author ? (
                <AuthorBadge
                  author={readerItem.author}
                  onOpenProfile={(st) => openProfile(st, 'top')}
                />
              ) : (
                readerItem.authorName && <p className="by">{readerItem.authorName}</p>
              )}
              <p className="reader-text">{readerItem.content || readerItem.excerpt}</p>
            </div>
          </div>
        </>
      )}

      <div className={`toast ${toastOn ? 'on' : ''}`} role="status" aria-live="polite">{toast}</div>
    </div>
  );
}
