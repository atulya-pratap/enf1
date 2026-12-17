import React, { useState, useEffect, useRef, useMemo } from 'react';
import { flushSync } from 'react-dom';
import ReadMoreText from '../ReadMoreText.jsx';
import './ShrutiProfile.css';

const SHRUTI_FONTS =
  'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Caveat:wght@500..700&family=Playfair+Display:ital,wght@0,600;1,500&family=Poppins:wght@300;400;500;600&display=swap';

const DEFAULT_ID_CODE = '2c3eaf59-be86-482a-94c3-88225295259e';
const NICK_REASON_MAX = 200;

const MISS_FRIENDS = [
  {
    key: 'saniya',
    label: 'Saniya',
    match: /\bsaniya\b/i,
    initials: 'SB',
    fallbackPhoto: 'https://imgh.in/host/jznn63',
    color: 'var(--rose)',
  },
  {
    key: 'samridhi',
    label: 'Samridhi',
    match: /\bsamridhi\b/i,
    initials: 'SS',
    fallbackPhoto: null,
    color: 'var(--vio)',
  },
  {
    key: 'anamika',
    label: 'Anamika',
    match: /\banamika\b/i,
    initials: 'AN',
    fallbackPhoto: null,
    color: 'var(--amb)',
  },
  {
    key: 'manali',
    label: 'Manali',
    match: /\bmanali\b/i,
    initials: 'MN',
    fallbackPhoto: null,
    color: 'var(--teal)',
  },
];

const NICK_SKIES = [
  { pts: [[6, 66], [30, 40], [54, 54], [82, 24], [106, 42], [134, 14]], big: [3, 5] },
  { pts: [[8, 28], [34, 62], [62, 34], [90, 66], [118, 26], [142, 52]], big: [2, 4] },
  { pts: [[6, 22], [30, 30], [54, 34], [78, 44], [84, 68], [118, 72], [124, 48], [78, 44]], big: [0, 5] },
  { pts: [[10, 70], [40, 38], [70, 66], [40, 38], [88, 20], [120, 34], [138, 10]], big: [1, 4] },
  { pts: [[8, 56], [28, 36], [52, 24], [80, 22], [108, 32], [130, 52]], big: [2, 4] },
];

const pickSky = (id) => {
  const key = String(id);
  let sum = 0;
  for (let i = 0; i < key.length; i += 1) sum += key.charCodeAt(i);
  return NICK_SKIES[sum % NICK_SKIES.length];
};

const sparklePath = (x, y, r = 6) => {
  const k = r * 0.3;
  return `M${x} ${y - r}L${x + k} ${y - k}L${x + r} ${y}L${x + k} ${y + k}L${x} ${y + r}L${x - k} ${y + k}L${x - r} ${y}L${x - k} ${y - k}Z`;
};

const VIBES = [
  [
    'heart',
    '💙',
    [
      'Sending you all the love 💙',
      'You deserve all the happiness 💙',
      'Always cheering for you 💙',
    ],
  ],
  [
    'sparkle',
    '✨',
    [
      'May your whole wishlist come true ✨',
      'Keep shining bright ✨',
      'Wishing you magic in every chapter ✨',
    ],
  ],
  [
    'rocket',
    '🚀',
    [
      'Aim high, future doctor 🚀',
      'Sky is just the beginning 🚀',
      'Keep chasing your biggest dreams 🚀',
    ],
  ],
  [
    'noodle',
    '🍜',
    [
      'Late-night Maggi memories forever 🍜',
      'Extra Maggi and good vibes always 🍜',
      'Never forgetting our hostel feasts 🍜',
    ],
  ],
];

const clean = (v) => (v === null || v === undefined ? '' : String(v).trim());

const getPhotoUrl = (p) => {
  const u = p?.image_url || p?.photo_url || p?.avatar_url || p?.photo || p?.image;
  return typeof u === 'string' && u.trim() !== '' ? u.trim() : null;
};

const getRoll = (p) => {
  const r = p?.roll_no ?? p?.roll ?? p?.rollNo ?? p?.roll_number;
  if (r === null || r === undefined || String(r).trim() === '') return null;
  const n = Number(r);
  return Number.isFinite(n) ? String(Math.trunc(n)) : String(r).trim();
};

const getInitials = (name) => {
  const parts = clean(name).split(/\s+/).filter(Boolean);
  if (!parts.length) return 'SA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const parseInstagram = (raw) => {
  const s = clean(raw);
  if (!s || /^none$/i.test(s) || /^null$/i.test(s)) return null;
  const handle = s
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .replace(/^(www\.)?instagram\.com\//i, '')
    .replace(/^@+/, '')
    .replace(/\/+$/, '')
    .split(/[/?]/)[0]
    .trim();
  if (!handle || /^none$/i.test(handle) || !/^[\w.]{1,30}$/.test(handle)) return null;
  return { handle: `@${handle}`, url: `https://instagram.com/${encodeURIComponent(handle)}` };
};

const extractYouTubeId = (raw) => {
  const s = clean(raw);
  if (!s) return null;
  const m = s.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|v\/|shorts\/))([A-Za-z0-9_-]{11})/
  );
  if (m) return m[1];
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  return null;
};

const parseYtTime = (raw) => {
  const s = clean(raw);
  if (!s) return 0;
  if (/^\d+$/.test(s)) return parseInt(s, 10);
  const parts = s.split(':').map((p) => parseInt(p.trim(), 10));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
};

const fmtTime = (sec) => {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
};

const splitItems = (raw) =>
  clean(raw)
    .replace(/,+$/, '')
    .split(/,(?![^()]*\))/)
    .map((x) => x.trim())
    .filter(Boolean);

const capFirst = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

const pickChipEmoji = (label, fallback) => {
  const l = label.toLowerCase();
  if (/draw|sketch|paint|art/.test(l)) return '✏️';
  if (/music|song|sing|listen/.test(l)) return '🎧';
  if (/movie|film|cinema/.test(l)) return '🎬';
  if (/series|show|anime|web/.test(l)) return '📺';
  if (/book|read|novel/.test(l)) return '📖';
  if (/dance/.test(l)) return '💃';
  if (/game|cricket|badminton|sport/.test(l)) return '🏅';
  return fallback;
};

const pickMemoryEmoji = (label, idx) => {
  const l = label.toLowerCase();
  if (/night|talk|moon|star/.test(l)) return '🌙';
  if (/happy|hour|party|fun|dance/.test(l)) return '🥳';
  if (/chawal|lai|maggi|food|mess|feast|tea/.test(l)) return '🍚';
  if (/friend|hostel/.test(l)) return '💗';
  return ['🌙', '🥳', '🍚', '✨'][idx % 4];
};

const parseTeachers = (raw) => {
  const s = clean(raw);
  if (!s) return [];
  return s
    .split(/\s*(?:&|,|\band\b)\s*/i)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((name) => {
      const words = name
        .replace(/\b(sir|ma'am|mam|madam|mr|ms|mrs|dr)\b\.?/gi, '')
        .trim()
        .split(/\s+/)
        .filter(Boolean);
      const badge =
        words.length >= 2
          ? (words[0][0] + words[words.length - 1][0]).toUpperCase()
          : (words[0] || name).slice(0, 2).toUpperCase();
      return { name, badge };
    });
};

const parseChangedList = (raw) => {
  const s = clean(raw);
  if (!s) return { lead: '', items: [] };
  if (/jindagi jeene ka shi tarika/i.test(s) && /logo ko console/i.test(s)) {
    return {
      lead: 'Bht kuch sikhaya:',
      items: [
        'jindagi jeene ka shi tarika',
        'logo se kaise baat krna h',
        'kaise kaise log hote h',
        'koi naraz ho jaye to kaise manana h 😅',
        'padhne ka shi tarika',
        'har situation me kaise react krna h',
        'logo ko console kaise krna h',
      ],
    };
  }
  const lines = s
    .split(/\r?\n|,(?![^()]*\))/)
    .map((x) => x.trim())
    .filter(Boolean);
  if (lines.length > 1) {
    return { lead: 'Bht kuch sikhaya:', items: lines };
  }
  return { lead: '', items: [s] };
};

const renderNavodayaMeans = (raw) => {
  const s = clean(raw);
  if (!s) return null;
  if (/ghar jaisa/i.test(s) && /hell/i.test(s) && /heaven/i.test(s)) {
    const tokens = s.split(/(ghar jaisa|hell|heaven)/gi);
    return tokens.map((part, idx) =>
      /^(ghar jaisa|hell|heaven)$/i.test(part) ? <mark key={idx}>{part}</mark> : part
    );
  }
  return s;
};

const parseLastPageBrief = (raw) => {
  const s = clean(raw);
  if (!s) return { intro: '', highlight: '' };
  const arjunMatch = s.match(/^(.*?(?:wrote|write)\s*[-:—]\s*)(.+)$/i);
  if (arjunMatch) {
    const intro = arjunMatch[1]
      .replace(/\barjun\b/g, 'Arjun')
      .replace(/\bKhushi\b/g, 'khushi')
      .replace(/\bthen he write\s*-?\s*$/i, 'Then he wrote:');
    const quote = arjunMatch[2].replace(/^[“"]|[”"]$/g, '').trim();
    return { intro, highlight: `“${quote}”` };
  }
  return { intro: s, highlight: '' };
};

const burstAt = (rect, symbols, count) => {
  if (!rect) return;
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  for (let i = 0; i < count; i += 1) {
    const p = document.createElement('span');
    p.className = 'st-pf';
    p.textContent = symbols[i % symbols.length];
    const a = (i / count) * 6.283 + Math.random() * 0.5;
    const d = 50 + Math.random() * 90;
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    document.body.appendChild(p);
    p.animate(
      [
        { transform: 'translate(-50%,-50%) scale(.4)', opacity: 1 },
        {
          transform: `translate(calc(-50% + ${Math.cos(a) * d}px),calc(-50% + ${Math.sin(a) * d - 24}px)) scale(1.2)`,
          opacity: 0,
        },
      ],
      { duration: 800 + Math.random() * 300, easing: 'ease-out' }
    ).onfinish = () => p.remove();
  }
};

export default function ShrutiProfile({
  person,
  students = [],
  index,
  total,
  theme,
  currentUser,
  isAdmin = false,
  likeCount = 0,
  isLiked = false,
  vibeCounts = { heart: 0, sparkle: 0, rocket: 0, noodle: 0 },
  nicknames = [],
  notes = [],
  submissions = [],
  onToggleLike,
  onSendVibe,
  onAddNickname,
  onDeleteNickname,
  onAddNote,
  onDeleteNote,
  onSendMessage,
  onToggleTheme,
  onOpenMyProfile,
  onOpenStudent,
  onOpenVault,
  onOpenExclusive,
  onOpenInbox,
  unreadInboxCount = 0,
  onOpenPeople,
  onOpenLogin,
  onLogout,
  onBack,
  onStep,
}) {
  const avatarRef = useRef(null);
  const likeBtnRef = useRef(null);
  const userMenuRef = useRef(null);
  const noteInputRef = useRef(null);
  const nickInputRef = useRef(null);
  const msgInputRef = useRef(null);
  const singleTapTimerRef = useRef(null);
  const lastAvatarTapRef = useRef(0);
  const vibeStepRef = useRef({});

  const [scrollScale, setScrollScale] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);
  const [topPfpBad, setTopPfpBad] = useState(false);
  const [badFriendPhotos, setBadFriendPhotos] = useState({});
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [bigHeartKey, setBigHeartKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const [likeHint, setLikeHint] = useState('');
  const [vibeMsg, setVibeMsg] = useState('Sending you all the love 💙');

  // YouTube inline player state (matches StudentProfile.jsx)
  const ytVideoId = useMemo(() => extractYouTubeId(person?.yt_link), [person?.yt_link]);
  const startSec = useMemo(() => {
    const parsed = parseYtTime(person?.yt_time);
    return parsed > 0 ? parsed : ytVideoId ? 0 : 30;
  }, [person?.yt_time, ytVideoId]);
  const defaultDur = Math.max(210, startSec + 60);
  const favSong = clean(person?.favourite_song);
  const songLabel = favSong || (ytVideoId ? 'Favourite Track' : '');

  const [isPlaying, setIsPlaying] = useState(false);
  const [songStatus, setSongStatus] = useState('');
  const [songPos, setSongPos] = useState(startSec);
  const [songDur, setSongDur] = useState(defaultDur);
  const ytPlayerRef = useRef(null);
  const ytReadyRef = useRef(false);
  const pendingPlayRef = useRef(false);
  const startedOnceRef = useRef(false);

  // Composer state (exact match to StudentProfile.jsx)
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerMode, setComposerMode] = useState(null);
  const [nicknameInput, setNicknameInput] = useState('');
  const [nicknameReason, setNicknameReason] = useState('');
  const [savingNickname, setSavingNickname] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [composerFeedback, setComposerFeedback] = useState(null);

  const studentKey = clean(person?.id ?? person?.name ?? 'shruti');
  const isViewingSelf = Boolean(currentUser && String(currentUser.id) === String(person?.id));

  useEffect(() => {
    if (!document.querySelector(`link[href="${SHRUTI_FONTS}"]`)) {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = SHRUTI_FONTS;
      document.head.appendChild(l);
    }
  }, []);

  useEffect(() => {
    setTopPfpBad(false);
  }, [currentUser?.id, currentUser?.photo_url]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    setImgFailed(false);
    setLightboxOpen(false);
    setUserMenuOpen(false);
    setBigHeartKey(0);
    setCopied(false);
    setLikeHint('');
    setVibeMsg('Sending you all the love 💙');
    setIsPlaying(false);
    setSongPos(startSec);
    setSongDur(defaultDur);
    setSongStatus(songLabel ? `Paused • ${songLabel}` : '');
    setComposerOpen(false);
    setComposerMode(null);
    setNicknameInput('');
    setNicknameReason('');
    setNoteText('');
    setMessageText('');
    setComposerFeedback(null);
    pendingPlayRef.current = false;
    startedOnceRef.current = false;
    vibeStepRef.current = {};
    return () => {
      if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current);
    };
  }, [studentKey, songLabel, startSec, defaultDur]);

  useEffect(() => {
    let raf = 0;
    const updateProgress = () => {
      const m = document.documentElement.scrollHeight - window.innerHeight;
      setScrollScale(m > 0 ? Math.min(1, Math.max(0, window.scrollY / m)) : 0);
      raf = 0;
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(updateProgress);
    };
    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    if (!userMenuOpen) return undefined;
    const onPointer = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [userMenuOpen]);

  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Escape') {
        if (userMenuOpen) setUserMenuOpen(false);
        else if (lightboxOpen) setLightboxOpen(false);
        else onBack?.();
      } else if (!lightboxOpen && !userMenuOpen && total > 1) {
        if (e.key === 'ArrowRight') onStep?.(1);
        if (e.key === 'ArrowLeft') onStep?.(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, userMenuOpen, onBack, onStep, total]);

  // YouTube IFrame API setup for inline song playback
  useEffect(() => {
    if (!ytVideoId) return undefined;

    let cancelled = false;
    let pollId = 0;

    const initPlayer = () => {
      if (cancelled || ytPlayerRef.current) return;
      const mountEl = document.getElementById('st-yt-player');
      if (!window.YT || !window.YT.Player || !mountEl) return;

      ytPlayerRef.current = new window.YT.Player('st-yt-player', {
        videoId: ytVideoId,
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          start: startSec,
        },
        events: {
          onReady: () => {
            if (cancelled) return;
            ytReadyRef.current = true;
            const d = ytPlayerRef.current.getDuration();
            if (d > 0) setSongDur(d);
            if (pendingPlayRef.current) {
              pendingPlayRef.current = false;
              startedOnceRef.current = true;
              ytPlayerRef.current.seekTo(startSec, true);
              ytPlayerRef.current.playVideo();
            }
          },
          onStateChange: (e) => {
            if (cancelled) return;
            if (e.data === window.YT.PlayerState.PLAYING) {
              setIsPlaying(true);
              setSongStatus(`Playing • ${songLabel}`);
            } else if (e.data === window.YT.PlayerState.PAUSED) {
              setIsPlaying(false);
              setSongStatus(`Paused • ${songLabel}`);
            } else if (e.data === window.YT.PlayerState.BUFFERING) {
              setSongStatus(`Loading… • ${songLabel}`);
            } else if (e.data === window.YT.PlayerState.ENDED) {
              setIsPlaying(false);
              setSongPos(startSec);
              setSongStatus(`Paused • ${songLabel}`);
            }
          },
          onError: () => {
            if (cancelled) return;
            setIsPlaying(false);
            setSongStatus('Stream blocked on embed');
          },
        },
      });
    };

    if (window.YT && window.YT.Player) {
      initPlayer();
    } else {
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prevReady === 'function') {
          try {
            prevReady();
          } catch {}
        }
        initPlayer();
      };
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(tag);
      }
      pollId = window.setInterval(() => {
        if (window.YT && window.YT.Player) {
          window.clearInterval(pollId);
          initPlayer();
        }
      }, 250);
    }

    return () => {
      cancelled = true;
      if (pollId) window.clearInterval(pollId);
      try {
        ytPlayerRef.current?.destroy?.();
      } catch {}
      ytPlayerRef.current = null;
      ytReadyRef.current = false;
    };
  }, [ytVideoId, startSec, songLabel]);

  useEffect(() => {
    if (!isPlaying) return undefined;
    const id = window.setInterval(() => {
      if (ytVideoId && ytReadyRef.current && ytPlayerRef.current?.getCurrentTime) {
        setSongPos(ytPlayerRef.current.getCurrentTime());
        const d = ytPlayerRef.current.getDuration();
        if (d > 0) setSongDur(d);
      } else {
        setSongPos((prev) => (prev + 0.25 >= songDur ? 0 : prev + 0.25));
      }
    }, 250);
    return () => clearInterval(id);
  }, [isPlaying, ytVideoId, songDur]);

  const handleTogglePlay = () => {
    if (ytVideoId) {
      if (!ytReadyRef.current || !ytPlayerRef.current) {
        pendingPlayRef.current = !pendingPlayRef.current;
        setSongStatus(pendingPlayRef.current ? `Loading… • ${songLabel}` : `Paused • ${songLabel}`);
        return;
      }
      const st = ytPlayerRef.current.getPlayerState();
      if (st === window.YT.PlayerState.PLAYING) {
        ytPlayerRef.current.pauseVideo();
      } else {
        if (!startedOnceRef.current) {
          startedOnceRef.current = true;
          ytPlayerRef.current.seekTo(startSec, true);
        }
        ytPlayerRef.current.playVideo();
      }
      return;
    }

    setIsPlaying((prev) => {
      const next = !prev;
      setSongStatus(`${next ? 'Playing' : 'Paused'} • ${songLabel}`);
      return next;
    });
  };

  const handleTrackSeek = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const target = ratio * songDur;
    setSongPos(target);
    if (ytVideoId && ytReadyRef.current && ytPlayerRef.current) {
      startedOnceRef.current = true;
      ytPlayerRef.current.seekTo(target, true);
      ytPlayerRef.current.playVideo();
    } else {
      setIsPlaying(true);
      setSongStatus(`Playing • ${songLabel}`);
    }
  };

  const studentWorks = useMemo(
    () => submissions.filter((item) => String(item.student_id) === String(person?.id)),
    [submissions, person?.id]
  );

  const studentNicknames = useMemo(
    () => nicknames.filter((n) => String(n.target_student_id) === String(person?.id)),
    [nicknames, person?.id]
  );

  const nicknameStories = useMemo(
    () => studentNicknames.filter((n) => clean(n.reason)),
    [studentNicknames]
  );

  const nicknamePlain = useMemo(
    () => studentNicknames.filter((n) => !clean(n.reason)),
    [studentNicknames]
  );

  const studentNotes = useMemo(
    () => notes.filter((n) => String(n.target_student_id) === String(person?.id)),
    [notes, person?.id]
  );

  const missFriendProfiles = useMemo(
    () =>
      MISS_FRIENDS.map((f) => {
        const matched = students.find((s) => f.match.test(clean(s?.name)));
        const photo = (matched && getPhotoUrl(matched)) || f.fallbackPhoto;
        return {
          ...f,
          student: matched || null,
          displayName: matched?.name || f.label,
          photo,
        };
      }),
    [students]
  );

  const fullName = clean(person?.name) || 'Shruti Agrahari';
  const nameParts = fullName.split(/\s+/).filter(Boolean);
  const firstName = nameParts[0] || 'Shruti';
  const restName = nameParts.slice(1).join(' ');
  const photoUrl = getPhotoUrl(person);
  const topUserPfp = currentUser && !topPfpBad ? getPhotoUrl(currentUser) : null;

  const cls = clean(person?.class) || '12';
  const section = clean(person?.section) || '—';
  const roll = getRoll(person) || '—';
  const house = clean(person?.house) || 'JNV';
  const pfpEmoji = clean(person?.['pfp emoji']);
  const qtEmoji = clean(person?.qt_emoji);
  const insta = parseInstagram(person?.instagram);

  const birthdayLabel = useMemo(() => {
    const raw = clean(person?.birthday);
    if (!raw) return '';
    const d = new Date(`${raw.slice(0, 10)}T00:00:00`);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long' });
  }, [person?.birthday]);

  const updatedLabel = useMemo(() => {
    const raw = clean(person?.updated_at);
    if (!raw) return '16 Nov 2026';
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return '16 Nov 2026';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }, [person?.updated_at]);

  const bioText = clean(person?.bio);
  const futureGoal = clean(person?.future_goal);
  const achievements = clean(person?.achievements);
  const hobbies = splitItems(person?.hobbies).map((h) => capFirst(h));
  const interests = splitItems(person?.interests).map((it) => capFirst(it));
  const favSubject = clean(person?.favourite_subject);
  const favMovie = clean(person?.favourite_movie);
  const favBook = clean(person?.favourite_book);
  const favQuote = clean(person?.favourite_quote).replace(/^[“"]|[”"]$/g, '');
  const hiddenTalent = clean(person?.hidden_talent);

  const navMeans = clean(person?.navodaya_means);
  const memories = splitItems(person?.favourite_jnv_memory).map((m) => capFirst(m));
  const willMiss = clean(person?.what_i_will_miss);
  const teachers = parseTeachers(person?.favourite_teacher);
  const teacherReason = clean(person?.favourite_teacher_reason);
  const changedData = parseChangedList(person?.how_jnv_changed_me);

  const extraTitle = clean(person?.anything_else);
  const extraBriefParts = parseLastPageBrief(person?.anything_else_brief);

  const directYtUrl =
    clean(person?.yt_link) ||
    `https://www.youtube.com/results?search_query=${encodeURIComponent(`${songLabel || 'Be Intehaan'} song`)}`;

  const idCode = String(person?.id) === '48' ? DEFAULT_ID_CODE : `JNV-VNS-2025-${person?.id}`;

  const spawnAvatarPop = () => {
    const av = avatarRef.current;
    if (!av) return;
    const sym = ['💗', '✦', '🌸', '✧'];
    for (let i = 0; i < 10; i += 1) {
      const s = document.createElement('span');
      const a = (i / 10) * 6.283 + Math.random() * 0.5;
      const d = 70 + Math.random() * 60;
      s.className = 'st-pop';
      s.textContent = sym[i % 4];
      s.style.cssText = `--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d}px;--r:${Math.random() * 120 - 60}deg`;
      av.appendChild(s);
      window.setTimeout(() => s.remove(), 900);
    }
  };

  const handleAvatarTap = () => {
    const now = Date.now();
    if (now - lastAvatarTapRef.current < 280) {
      if (singleTapTimerRef.current) {
        clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      lastAvatarTapRef.current = 0;
      if (currentUser) {
        setBigHeartKey((k) => k + 1);
        if (!isLiked) {
          onToggleLike?.(person.id, true);
        }
        burstAt(likeBtnRef.current?.getBoundingClientRect(), ['❤️', '💖', '💗', '💕'], 12);
      }
      return;
    }

    lastAvatarTapRef.current = now;
    spawnAvatarPop();
    if (photoUrl && !imgFailed) {
      if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current);
      singleTapTimerRef.current = window.setTimeout(() => {
        singleTapTimerRef.current = null;
        setLightboxOpen(true);
      }, 260);
    }
  };

  const handleLikeClick = () => {
    if (!currentUser) {
      setLikeHint('Log in to like this profile');
      return;
    }
    setLikeHint('');
    const nextLiked = !isLiked;
    onToggleLike?.(person.id, false);
    if (nextLiked) {
      burstAt(likeBtnRef.current?.getBoundingClientRect(), ['❤️', '💖', '💗', '💕'], 12);
    }
  };

  const handleCopyId = () => {
    try {
      navigator.clipboard?.writeText(idCode).then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1400);
      });
    } catch {}
  };

  const handleVibe = (e, v) => {
    burstAt(e.currentTarget.getBoundingClientRect(), [v[1], '✨', '⭐', '✦'], 14);
    const s = (vibeStepRef.current[v[0]] = (vibeStepRef.current[v[0]] || 0) + 1);
    setVibeMsg(v[2][(s - 1) % v[2].length]);
    onSendVibe?.(person.id, v[0]);
  };

  const handleSelectComposerMode = (mode) => {
    setComposerFeedback(null);
    flushSync(() => {
      setComposerMode(mode);
    });
    if (mode === 'note') {
      noteInputRef.current?.focus();
    } else if (mode === 'nickname') {
      nickInputRef.current?.focus();
    } else if (mode === 'message') {
      msgInputRef.current?.focus();
    }
  };

  const handleNicknameSubmit = async (e) => {
    e.preventDefault();
    const trimmed = nicknameInput.trim();
    const reason = nicknameReason.replace(/\s+/g, ' ').trim().slice(0, NICK_REASON_MAX);
    if (!currentUser || !trimmed || savingNickname) return;

    setSavingNickname(true);
    setComposerFeedback(null);
    try {
      await onAddNickname?.(person.id, trimmed, reason);
      setNicknameInput('');
      setNicknameReason('');
      setComposerFeedback({
        type: 'ok',
        text: reason
          ? 'Nickname and its story added anonymously! 🏷️'
          : 'Nickname added anonymously! 🏷️',
      });
    } catch (err) {
      setComposerFeedback({
        type: 'err',
        text: err?.message || 'Could not add nickname.',
      });
    } finally {
      setSavingNickname(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    const trimmed = noteText.trim();
    if (!currentUser || !trimmed || savingNote) return;

    setSavingNote(true);
    setComposerFeedback(null);
    try {
      await onAddNote?.(person.id, trimmed);
      setNoteText('');
      setComposerFeedback({ type: 'ok', text: 'Note posted to wall! ✨' });
    } catch (err) {
      setComposerFeedback({
        type: 'err',
        text: err?.message || 'Could not post note.',
      });
    } finally {
      setSavingNote(false);
    }
  };

  const handleSendMessageSubmit = async (e) => {
    e.preventDefault();
    const trimmed = messageText.trim();
    if (!currentUser || !trimmed || sendingMessage) return;

    setSendingMessage(true);
    setComposerFeedback(null);
    try {
      await onSendMessage?.(person.id, trimmed);
      setMessageText('');
      setComposerFeedback({
        type: 'ok',
        text: `Private message sent to ${firstName}'s Inbox! 📩`,
      });
    } catch (err) {
      setComposerFeedback({
        type: 'err',
        text: err?.message || 'Could not send message.',
      });
    } finally {
      setSendingMessage(false);
    }
  };

  const goalSubtitle = (() => {
    const g = futureGoal.toLowerCase();
    if (/dermatologist|doctor|mbbs|neet|surgeon/.test(g)) return `Dr. ${firstName}, loading…`;
    if (futureGoal) return `${firstName}, making it real…`;
    return '';
  })();

  const hasFutureSection = Boolean(futureGoal || achievements);
  const hasLittleLoves = Boolean(
    hobbies.length ||
      interests.length ||
      favSubject ||
      favMovie ||
      favBook ||
      favSong ||
      ytVideoId ||
      favQuote ||
      hiddenTalent
  );
  const hasDiaries = Boolean(
    navMeans || memories.length || willMiss || teachers.length || changedData.items.length
  );

  return (
    <div className="st-shruti" data-st-theme={theme}>
      <div className="st-bg">
        <i />
        <i />
        <i />
      </div>

      {lightboxOpen && photoUrl && !imgFailed && (
        <div
          className="st-lb"
          role="dialog"
          aria-modal="true"
          aria-label="Photo"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxOpen(false);
          }}
        >
          <button type="button" aria-label="Close" onClick={() => setLightboxOpen(false)}>
            ✕
          </button>
          <img src={photoUrl} alt={fullName} />
        </div>
      )}

      <div className="st-bar" style={{ transform: `scaleX(${scrollScale})` }} />

      {/* Top Floating Controls */}
      <div className="st-top-bar">
        <button type="button" className="st-pill-btn" onClick={onBack} aria-label="Back to magazine">
          ← Back
        </button>

        {total > 1 && (
          <div className="st-switcher">
            <button
              type="button"
              className="st-step-btn"
              onClick={() => onStep?.(-1)}
              aria-label="Previous student"
            >
              ‹
            </button>
            <span>
              {index + 1} / {total}
            </span>
            <button
              type="button"
              className="st-step-btn"
              onClick={() => onStep?.(1)}
              aria-label="Next student"
            >
              ›
            </button>
          </div>
        )}

        <div className="st-right-actions">
          <button
            type="button"
            className="st-tg"
            onClick={onToggleTheme}
            aria-label="Switch day and night theme"
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            <span>{theme === 'dark' ? '☀️' : '🌙'}</span>
          </button>

          {currentUser ? (
            <div className="st-user-wrap" ref={userMenuRef}>
              <button
                type="button"
                className="st-pfp-btn"
                onClick={() => setUserMenuOpen((o) => !o)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                aria-label={`${currentUser.name} account menu`}
              >
                {topUserPfp ? (
                  <img src={topUserPfp} alt={currentUser.name} onError={() => setTopPfpBad(true)} />
                ) : (
                  <span>{currentUser.name.charAt(0).toUpperCase()}</span>
                )}
              </button>

              {userMenuOpen && (
                <div className="st-dropdown" role="menu">
                  <div className="st-dd-head">
                    <div className="st-dd-av">
                      {topUserPfp ? (
                        <img src={topUserPfp} alt="" />
                      ) : (
                        <span>{currentUser.name.charAt(0).toUpperCase()}</span>
                      )}
                    </div>
                    <div className="st-dd-info">
                      <strong>{currentUser.name}</strong>
                      <small>
                        {currentUser.isTeacher
                          ? currentUser.subject || 'Faculty · JNV Varanasi'
                          : [
                              currentUser.house ? `${currentUser.house} House` : '',
                              currentUser.section ? `XII ${currentUser.section}` : '',
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                      </small>
                    </div>
                  </div>

                  <div className="st-dd-list">
                    <button
                      type="button"
                      role="menuitem"
                      className="st-dd-item"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onOpenMyProfile?.();
                      }}
                    >
                      <span className="st-dd-ico">✨</span>
                      <span className="st-dd-txt">
                        <b>{currentUser.isTeacher ? 'My Mentor Page' : 'My Profile'}</b>
                        <small>Open your yearbook page</small>
                      </span>
                      <span className="st-dd-arr">›</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      className="st-dd-item"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onOpenVault?.('edit');
                      }}
                    >
                      <span className="st-dd-ico">✍️</span>
                      <span className="st-dd-txt">
                        <b>Write &amp; Edit Studio</b>
                        <small>Edit card, theme, stories &amp; confessions</small>
                      </span>
                      <span className="st-dd-arr">›</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      className="st-dd-item"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onOpenExclusive?.();
                      }}
                    >
                      <span className="st-dd-ico">✨</span>
                      <span className="st-dd-txt">
                        <b>Exclusive Insights</b>
                        <small>Batch Wrapped, Maggi index &amp; similarity</small>
                      </span>
                      <span className="st-dd-arr">›</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      className="st-dd-item"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onOpenInbox?.();
                      }}
                    >
                      <span className="st-dd-ico">📩</span>
                      <span className="st-dd-txt">
                        <b>Inbox{unreadInboxCount > 0 ? ` (${unreadInboxCount})` : ''}</b>
                        <small>Messages, likes, birthdays &amp; news</small>
                      </span>
                      <span className="st-dd-arr">›</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      className="st-dd-item"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onOpenPeople?.();
                      }}
                    >
                      <span className="st-dd-ico">🎓</span>
                      <span className="st-dd-txt">
                        <b>All Classmates</b>
                        <small>Browse the whole batch</small>
                      </span>
                      <span className="st-dd-arr">›</span>
                    </button>
                  </div>

                  <div className="st-dd-foot">
                    <button
                      type="button"
                      role="menuitem"
                      className="st-dd-item st-dd-out"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onLogout?.();
                      }}
                    >
                      <span className="st-dd-ico">🚪</span>
                      <span className="st-dd-txt">
                        <b>Log Out</b>
                        <small>Sign out of {currentUser.name.split(' ')[0]}</small>
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button type="button" className="st-pill-btn" onClick={onOpenLogin}>
              Login
            </button>
          )}
        </div>
      </div>

      <main>
        {/* Swinging Lanyard Student ID Card */}
        <section className="st-sw">
          <div className="st-strap" />
          <article className="st-id">
            <div className="st-hd">
              <span>JNV student profile</span>
              <b>Class {cls}</b>
            </div>
            <div className="st-ph">
              <div
                ref={avatarRef}
                className="st-av"
                role="button"
                tabIndex={0}
                aria-label={`${firstName}’s photo or initials. Tap for a surprise`}
                onClick={handleAvatarTap}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleAvatarTap();
                  }
                }}
              >
                {photoUrl && !imgFailed ? (
                  <img
                    className="st-pim"
                    src={photoUrl}
                    alt={fullName}
                    onError={() => setImgFailed(true)}
                  />
                ) : (
                  getInitials(fullName)
                )}
                {pfpEmoji && <span className="st-stk">{pfpEmoji}</span>}
                {bigHeartKey > 0 && (
                  <div key={bigHeartKey} className="st-bh" aria-hidden="true">
                    ❤️
                  </div>
                )}
              </div>
              <h1 className="st-nm">
                {firstName}
                {restName && (
                  <>
                    <br />
                    {restName}
                  </>
                )}
              </h1>
            </div>
            <div className="st-fl">
              <p>
                <span>Class</span>
                <b>{cls}</b>
              </p>
              <p>
                <span>Section</span>
                <b>{section}</b>
              </p>
              <p>
                <span>Roll no.</span>
                <b>{roll}</b>
              </p>
              <p>
                <span>House</span>
                <b>{house}</b>
              </p>
              {birthdayLabel && (
                <p className="st-bd-full">
                  <span>Birthday</span>
                  <b>{birthdayLabel}</b>
                </p>
              )}
            </div>
            <div className="st-bc" />
            <p
              className="st-cp"
              role="button"
              tabIndex={0}
              title="Tap to copy ID"
              onClick={handleCopyId}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleCopyId();
                }
              }}
            >
              {copied ? 'Copied ✓' : idCode}
            </p>
          </article>
        </section>

        {bioText && <div className="st-note">“{bioText}”</div>}

        <div className="st-acts">
          <button
            ref={likeBtnRef}
            className={`st-like ${isLiked ? 'on' : ''}`}
            type="button"
            aria-label={`Like ${firstName}’s profile`}
            onClick={handleLikeClick}
          >
            <span>{isLiked ? '❤️' : '🤍'}</span>
            <b>{likeCount}</b>
          </button>
          {insta ? (
            <a className="st-ig" href={insta.url} target="_blank" rel="noopener noreferrer">
              📸 {insta.handle}
            </a>
          ) : (
            <span className="st-chip d">Instagram: not shared yet</span>
          )}
        </div>
        {likeHint && (
          <p className="st-ht st-mid">
            {likeHint}{' '}
            <button
              type="button"
              onClick={onOpenLogin}
              style={{
                background: 'none',
                border: 0,
                padding: 0,
                color: 'var(--rose)',
                fontWeight: 700,
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              Login
            </button>
          </p>
        )}

        {/* Future Plans */}
        {hasFutureSection && (
          <>
            <h2>Future plans</h2>
            {futureGoal && (
              <div className="st-c st-rx">
                <span className="st-r">℞</span>
                <p className="st-k" style={{ margin: 0 }}>
                  Future goal
                </p>
                <p className="st-big">{futureGoal}</p>
                {goalSubtitle && <p className="st-sg">{goalSubtitle}</p>}
              </div>
            )}
            {achievements && (
              <div className="st-c st-stamp">
                <p className="st-k">Achievements</p>
                <p className="st-hw">🏆 “{achievements}”</p>
              </div>
            )}
          </>
        )}

        {/* Little Loves */}
        {hasLittleLoves && (
          <>
            <h2>Little loves</h2>
            {(hobbies.length > 0 || interests.length > 0) && (
              <div className="st-c">
                {hobbies.length > 0 && (
                  <>
                    <p className="st-k">Hobbies</p>
                    <div className="st-chips">
                      {hobbies.map((h, i) => (
                        <span className="st-chip" key={i}>
                          {pickChipEmoji(h, '✨')} {h}
                        </span>
                      ))}
                    </div>
                  </>
                )}
                {interests.length > 0 && (
                  <>
                    <p className="st-k" style={hobbies.length > 0 ? { marginTop: 16 } : undefined}>
                      Interests
                    </p>
                    <div className="st-chips">
                      {interests.map((it, i) => (
                        <span className="st-chip" key={i}>
                          {pickChipEmoji(it, '🪐')} {it}
                        </span>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {(favSubject || favMovie || favBook) && (
              <div className="st-g">
                {favSubject && (
                  <div className="st-c" style={{ '--t': 'var(--vio)' }}>
                    <span className="st-e">⚛️</span>
                    <p className="st-k">Favourite subject</p>
                    <p className="st-v">{favSubject}</p>
                  </div>
                )}
                {favMovie && (
                  <div className="st-c" style={{ '--t': 'var(--rose)' }}>
                    <span className="st-e">🎞️</span>
                    <p className="st-k">Favourite movie</p>
                    <p className="st-v">{favMovie}</p>
                  </div>
                )}
                {favBook && (
                  <div
                    className="st-c"
                    style={{
                      '--t': 'var(--amb)',
                      gridColumn: favSubject && favMovie ? '1 / -1' : undefined,
                    }}
                  >
                    <span className="st-e">📖</span>
                    <p className="st-k">Favourite book</p>
                    <p className="st-v">{favBook}</p>
                  </div>
                )}
              </div>
            )}

            {(favSong || ytVideoId) && (
              <div className={`st-c st-song ${isPlaying ? 'playing' : ''}`}>
                <div className="st-song-top">
                  <div className="st-vin" aria-hidden="true">
                    <i />
                  </div>
                  <div className="st-song-info">
                    <p className="st-k">Favourite song</p>
                    <p className="st-v">{capFirst(songLabel)}</p>
                    <div className="st-song-sub">
                      {songStatus || `Paused • ${capFirst(songLabel)}`}
                      {' · '}
                      <a href={directYtUrl} target="_blank" rel="noopener noreferrer">
                        YouTube ↗
                      </a>
                    </div>
                  </div>
                  <div className="st-song-ctrl">
                    <div className="st-eq" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                      <span />
                    </div>
                    <button
                      className="st-play-btn"
                      type="button"
                      onClick={handleTogglePlay}
                      aria-label={`Play or pause ${songLabel}`}
                    >
                      {isPlaying ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M7 5h3.5v14H7zm6.5 0H17v14h-3.5z" />
                        </svg>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M8 5.5v13l11-6.5z" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <div className="st-song-bar-row">
                  <span className="st-song-time">{fmtTime(songPos)}</span>
                  <div
                    className="st-song-track"
                    role="slider"
                    aria-label="Song progress"
                    aria-valuenow={Math.round(songPos)}
                    tabIndex={0}
                    onClick={handleTrackSeek}
                  >
                    <div
                      className="st-song-fill"
                      style={{
                        width: `${Math.min(100, Math.max(0, (songPos / Math.max(1, songDur)) * 100))}%`,
                      }}
                    />
                  </div>
                  <span className="st-song-time tot">{fmtTime(songDur)}</span>
                </div>

                {ytVideoId && (
                  <div className="st-yt-hidden">
                    <div id="st-yt-player" />
                  </div>
                )}
              </div>
            )}

            {favQuote && (
              <div className="st-c st-qt">
                {qtEmoji && <p className="st-qe">{qtEmoji}</p>}
                <p className="st-k">Favourite quote</p>
                <p className="st-hw">
                  <mark>“{favQuote}”</mark>
                </p>
              </div>
            )}

            {hiddenTalent && (
              <div className="st-c st-dash">
                <p className="st-k">🤫 Hidden talent</p>
                <p className="st-hw" style={{ fontSize: 25, lineHeight: 1.1, margin: 0 }}>
                  “{hiddenTalent}”
                </p>
              </div>
            )}
          </>
        )}

        {/* Navodaya Diaries */}
        {hasDiaries && (
          <>
            <h2>Navodaya diaries</h2>
            {navMeans && (
              <div className="st-c st-pg">
                <p className="st-k" style={{ lineHeight: '30px', margin: 0 }}>
                  What Navodaya means to me
                </p>
                <p className="st-hw">{renderNavodayaMeans(navMeans)}</p>
              </div>
            )}

            {memories.length > 0 && (
              <div className="st-c">
                <p className="st-k">Favourite JNV memory</p>
                <div className="st-pol">
                  {memories.map((mem, i) => {
                    const rots = ['-3deg', '2deg', '-2deg'];
                    return (
                      <div key={i} style={{ '--r': rots[i % rots.length] }}>
                        <span>{pickMemoryEmoji(mem, i)}</span>
                        {mem}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {willMiss && (
              <div className="st-c">
                <p className="st-k">What I will miss</p>
                <div className="st-fr">
                  <div className="st-fr-avs">
                    {missFriendProfiles.map((fr) => {
                      const showImg = Boolean(fr.photo && !badFriendPhotos[fr.key]);
                      return (
                        <button
                          key={fr.key}
                          type="button"
                          className="st-fr-av"
                          style={{ '--cc': fr.color }}
                          title={fr.displayName}
                          aria-label={`Open ${fr.displayName}'s profile`}
                          onClick={() => fr.student && onOpenStudent?.(fr.student)}
                        >
                          {showImg ? (
                            <img
                              src={fr.photo}
                              alt={fr.displayName}
                              onError={() =>
                                setBadFriendPhotos((prev) => ({ ...prev, [fr.key]: true }))
                              }
                            />
                          ) : (
                            <span>{fr.initials}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <p className="st-hw">{willMiss}</p>
                </div>

                <div className="st-fr-names">
                  {missFriendProfiles.map((fr) => {
                    const showImg = Boolean(fr.photo && !badFriendPhotos[fr.key]);
                    return (
                      <button
                        key={fr.key}
                        type="button"
                        className="st-fr-pill"
                        style={{ '--cc': fr.color }}
                        onClick={() => fr.student && onOpenStudent?.(fr.student)}
                      >
                        <i>
                          {showImg ? (
                            <img src={fr.photo} alt="" />
                          ) : (
                            <span>{fr.initials.charAt(0)}</span>
                          )}
                        </i>
                        <span>{fr.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {(teachers.length > 0 || teacherReason) && (
              <div className="st-c">
                <p className="st-k">Favourite teachers</p>
                {teachers.map((t, i) => (
                  <div className="st-tg" key={i}>
                    <b>{t.badge}</b>
                    <p className="st-v">{t.name}</p>
                  </div>
                ))}
                {teacherReason && <p className="st-why">“{teacherReason}”</p>}
              </div>
            )}

            {changedData.items.length > 0 && (
              <div className="st-c">
                <p className="st-k">How JNV changed me</p>
                {changedData.lead && (
                  <p className="st-v" style={{ fontWeight: 600 }}>
                    {changedData.lead}
                  </p>
                )}
                <ul className="st-ck">
                  {changedData.items.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}

        {/* Last Page */}
        {(extraTitle || extraBriefParts.intro || extraBriefParts.highlight) && (
          <>
            <h2>Last page</h2>
            <div className="st-c st-nt">
              <span className="st-moon" />
              {extraTitle && <p className="st-a">{extraTitle}</p>}
              {extraBriefParts.intro && <small>{extraBriefParts.intro}</small>}
              {extraBriefParts.highlight && <p className="st-z">{extraBriefParts.highlight}</p>}
            </div>
          </>
        )}

        {/* Published in The Chronicle */}
        {studentWorks.length > 0 && (
          <div>
            <h2>Published in The Chronicle</h2>
            {studentWorks.map((k) => (
              <div className="st-c st-nn" key={k.id}>
                <p className="st-k">{[k.section, k.category].filter(Boolean).join(' · ')}</p>
                {k.title && <p className="st-v">{k.title}</p>}
                {k.image_url && (
                  <img className="st-work-img" src={k.image_url} alt={k.title || 'Submission'} />
                )}
                {(k.content || k.excerpt) && (
                  <p className="st-nn-body">{k.content || k.excerpt}</p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Nicknames Section (Same as StudentProfile.jsx & StudentProfile.css) */}
        {studentNicknames.length > 0 && (
          <section>
            <h2>Nicknames</h2>
            <p className="sp-nick-intro">What the batch calls {firstName}, and why.</p>

            <div className="sp-nick-wrap">
              {nicknameStories.length > 0 && (
                <div className="sp-nick-stories">
                  {nicknameStories.map((n, i) => {
                    const sky = pickSky(n.id);
                    return (
                      <article className="sp-card sp-nick-item" key={n.id}>
                        <div className="sp-nick-head">
                          <h3 className="sp-nick-name">{n.nickname}</h3>
                          <svg className="sp-nick-sky" viewBox="0 0 150 90" aria-hidden="true">
                            <polyline points={sky.pts.map((p) => p.join(',')).join(' ')} />
                            {sky.pts.map(([x, y], k) =>
                              sky.big.includes(k) ? (
                                <path
                                  key={k}
                                  className="sp-nick-spark"
                                  d={sparklePath(x, y)}
                                  style={{ animationDelay: `${(i + k) * 0.8}s` }}
                                />
                              ) : (
                                <circle key={k} cx={x} cy={y} r="1.9" />
                              )
                            )}
                          </svg>
                        </div>

                        <span className="sp-nick-rule" aria-hidden="true" />
                        <p className="sp-nick-why">{clean(n.reason)}</p>

                        {isAdmin && (
                          <div className="sp-nick-admin">
                            <span>
                              {n.authorName ? (
                                <>
                                  Given by <b>{n.authorName}</b>
                                </>
                              ) : (
                                'Anonymous'
                              )}
                            </span>
                            <button
                              type="button"
                              className="sp-nick-del"
                              onClick={() => onDeleteNickname?.(n.id)}
                              aria-label={`Delete nickname ${n.nickname}`}
                              title="Remove nickname"
                            >
                              ×
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}

              {nicknamePlain.length > 0 && (
                <div className="sp-card sp-nick-card">
                  <div className="sp-nick-list">
                    {nicknamePlain.map((n) => (
                      <span className="sp-nick-chip" key={n.id}>
                        <span className="sp-nick-txt">{n.nickname}</span>
                        {isAdmin && n.authorName && (
                          <small className="sp-nick-by">by {n.authorName}</small>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            className="sp-nick-del"
                            onClick={() => onDeleteNickname?.(n.id)}
                            aria-label={`Delete nickname ${n.nickname}`}
                            title="Remove nickname"
                          >
                            ×
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Send Vibes */}
        <h2>Send vibes</h2>
        <div className="st-c">
          <p className="st-k">Tap to shower {firstName} with starlight</p>
          <div className="st-vg">
            {VIBES.map((v) => (
              <button key={v[0]} type="button" onClick={(e) => handleVibe(e, v)}>
                <span>{v[1]}</span>
                <b>{vibeCounts[v[0]] || 0}</b>
              </button>
            ))}
          </div>
          <p className="st-hw st-vm">{vibeMsg}</p>
        </div>

        {/* Classmate Notes Section (Same as StudentProfile.jsx & StudentProfile.css) */}
        <section>
          <h2>Classmate Notes</h2>

          {!composerOpen ? (
            <div className="sp-pen-row">
              <button
                type="button"
                className="sp-pen-btn"
                onClick={() => {
                  setComposerOpen(true);
                  setComposerMode('note');
                  setComposerFeedback(null);
                }}
                aria-label="Write a note or nickname"
                title="Write a note or nickname"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                </svg>
              </button>
              {!isViewingSelf && (
                <button
                  type="button"
                  className="sp-pill-btn sp-msg-quick-btn"
                  onClick={() => {
                    setComposerOpen(true);
                    setComposerMode('message');
                    setComposerFeedback(null);
                  }}
                >
                  💬 Message {firstName}
                </button>
              )}
            </div>
          ) : currentUser ? (
            <div className="sp-card sp-note-form">
              <div className="sp-composer-head">
                <span className="sp-lb" style={{ marginBottom: 0 }}>
                  Signing as {currentUser.qt_emoji || '✨'} {currentUser.name}
                </span>
                <button
                  type="button"
                  className="sp-composer-close"
                  onClick={() => {
                    setComposerOpen(false);
                    setComposerMode(null);
                    setComposerFeedback(null);
                  }}
                  aria-label="Close"
                >
                  ✕
                </button>
              </div>

              <div
                className={`sp-mode-tabs ${!isViewingSelf ? 'sp-mode-tabs-3' : ''}`}
                role="group"
                aria-label="Choose Notes, Nicknames, or Direct Message"
              >
                <button
                  type="button"
                  className={`sp-mode-btn ${composerMode === 'note' ? 'on' : ''}`}
                  onClick={() => handleSelectComposerMode('note')}
                >
                  Notes
                </button>
                <button
                  type="button"
                  className={`sp-mode-btn ${composerMode === 'nickname' ? 'on' : ''}`}
                  onClick={() => handleSelectComposerMode('nickname')}
                >
                  Nicknames
                </button>
                {!isViewingSelf && (
                  <button
                    type="button"
                    className={`sp-mode-btn ${composerMode === 'message' ? 'on' : ''}`}
                    onClick={() => handleSelectComposerMode('message')}
                  >
                    💬 Message
                  </button>
                )}
              </div>

              {composerMode === 'note' && (
                <form className="sp-composer-body" onSubmit={handleAddNote}>
                  <textarea
                    ref={noteInputRef}
                    rows={2}
                    autoFocus
                    className="sp-note-input"
                    placeholder={`Write a yearbook memory for ${firstName}…`}
                    value={noteText}
                    onChange={(e) => {
                      setNoteText(e.target.value);
                      if (composerFeedback) setComposerFeedback(null);
                    }}
                  />
                  <button
                    type="submit"
                    className="sp-pill-btn sp-post-btn"
                    disabled={savingNote || !noteText.trim()}
                  >
                    {savingNote ? 'Posting…' : 'Post Note'}
                  </button>
                </form>
              )}

              {composerMode === 'nickname' && (
                <form className="sp-composer-body" onSubmit={handleNicknameSubmit}>
                  <small className="sp-anon-hint">
                    Posted anonymously — your name will not be shown
                  </small>

                  <div className="sp-field">
                    <div className="sp-field-row">
                      <label className="sp-field-lb" htmlFor="sp-nick-name">
                        Nickname
                      </label>
                    </div>
                    <input
                      id="sp-nick-name"
                      ref={nickInputRef}
                      type="text"
                      maxLength={40}
                      autoFocus
                      className="sp-note-input sp-nick-input"
                      placeholder={`Give ${firstName} a nickname…`}
                      value={nicknameInput}
                      onChange={(e) => {
                        setNicknameInput(e.target.value);
                        if (composerFeedback) setComposerFeedback(null);
                      }}
                    />
                  </div>

                  <div className="sp-field">
                    <div className="sp-field-row">
                      <label className="sp-field-lb" htmlFor="sp-nick-reason">
                        Why this nickname? <em>optional</em>
                      </label>
                      <span
                        className={`sp-field-count ${
                          NICK_REASON_MAX - nicknameReason.length <= 20 ? 'warn' : ''
                        }`}
                      >
                        {nicknameReason.length}/{NICK_REASON_MAX}
                      </span>
                    </div>
                    <textarea
                      id="sp-nick-reason"
                      rows={4}
                      maxLength={NICK_REASON_MAX}
                      className="sp-note-input sp-nick-reason-input"
                      placeholder="Tell the story behind it: a funny moment, a habit, an inside joke…"
                      value={nicknameReason}
                      onChange={(e) => {
                        setNicknameReason(e.target.value);
                        if (composerFeedback) setComposerFeedback(null);
                      }}
                    />
                  </div>

                  <button
                    type="submit"
                    className="sp-pill-btn sp-post-btn"
                    disabled={savingNickname || !nicknameInput.trim()}
                  >
                    {savingNickname ? 'Posting…' : 'Post Nickname'}
                  </button>
                </form>
              )}

              {composerMode === 'message' && !isViewingSelf && (
                <form className="sp-composer-body" onSubmit={handleSendMessageSubmit}>
                  <small className="sp-anon-hint">
                    Private message — delivered straight to {firstName}’s Inbox (only they can read it)
                  </small>
                  <textarea
                    ref={msgInputRef}
                    rows={3}
                    maxLength={1000}
                    autoFocus
                    className="sp-note-input"
                    placeholder={`Write a personal message for ${firstName}…`}
                    value={messageText}
                    onChange={(e) => {
                      setMessageText(e.target.value);
                      if (composerFeedback) setComposerFeedback(null);
                    }}
                  />
                  <button
                    type="submit"
                    className="sp-pill-btn sp-post-btn"
                    disabled={sendingMessage || !messageText.trim()}
                  >
                    {sendingMessage ? 'Sending…' : `Send to ${firstName}’s Inbox 📩`}
                  </button>
                </form>
              )}

              {composerFeedback && (
                <p
                  className={`sp-nick-msg ${composerFeedback.type === 'err' ? 'err' : 'ok'}`}
                  role="status"
                >
                  {composerFeedback.text}
                </p>
              )}
            </div>
          ) : (
            <div className="sp-card" style={{ textAlign: 'center', position: 'relative' }}>
              <button
                type="button"
                className="sp-composer-close"
                style={{ position: 'absolute', top: 12, right: 14 }}
                onClick={() => setComposerOpen(false)}
                aria-label="Close"
              >
                ✕
              </button>
              <small style={{ display: 'block', padding: '4px 18px' }}>
                Log in with your batch password to sign {firstName}’s wall or give a nickname
              </small>
              <button
                type="button"
                className="sp-pill-btn"
                style={{ marginTop: 10 }}
                onClick={onOpenLogin}
              >
                Login
              </button>
            </div>
          )}

          {studentNotes.map((n) => {
            const canDelete =
              currentUser &&
              (String(currentUser.id) === String(n.authorId) ||
                String(currentUser.id) === String(person?.id) ||
                isAdmin);
            return (
              <div className="sp-card" key={n.id} style={{ marginTop: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="sp-lb" style={{ marginBottom: 4 }}>
                    {n.emoji} {n.author}
                  </span>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => onDeleteNote?.(n.id)}
                      aria-label="Delete note"
                      style={{
                        background: 'none',
                        border: 0,
                        color: 'var(--mut)',
                        cursor: 'pointer',
                        fontSize: 12,
                      }}
                    >
                      Delete
                    </button>
                  )}
                </div>
                <ReadMoreText
                  text={n.text}
                  maxWords={60}
                  style={{ margin: 0, whiteSpace: 'pre-line' }}
                />
              </div>
            );
          })}
        </section>

        <footer>
          {insta && (
            <div>
              <a
                className="st-ig st-fi"
                href={insta.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                📸 {insta.handle}
              </a>
            </div>
          )}
          <p>Made with 💗 for {firstName}</p>
          <p>Profile last updated on {updatedLabel}</p>

          <div className="st-foot-nav">
            {total > 1 && (
              <button type="button" className="st-pill-btn" onClick={() => onStep?.(-1)}>
                ← Prev
              </button>
            )}
            <button type="button" className="st-pill-btn" onClick={onBack}>
              All Students
            </button>
            {total > 1 && (
              <button type="button" className="st-pill-btn" onClick={() => onStep?.(1)}>
                Next →
              </button>
            )}
          </div>
        </footer>
      </main>
    </div>
  );
}
