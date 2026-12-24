import React, { useState, useEffect, useRef, useMemo } from 'react';
import { flushSync } from 'react-dom';
import ReadMoreText from '../ReadMoreText.jsx';
import './PratyushProfile.css';

const PRATYUSH_FONTS =
  'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Caveat:wght@500..700&family=Fraunces:ital,opsz,wght@0,9..144,600..800;1,9..144,500..700&family=JetBrains+Mono:wght@400;600&family=Playfair+Display:ital,wght@0,600;1,500&family=Poppins:wght@400;500;600&display=swap';

const NICK_REASON_MAX = 200;
const SAMEER_FALLBACK_PHOTO = 'https://imgh.in/host/jjsjdv';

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

const clean = (v) => (v === null || v === undefined ? '' : String(v).trim());
const capFirst = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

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
  if (!parts.length) return 'PR';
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

const classifyAchievement = (text) => {
  const t = text.toLowerCase();
  if (/badminton|shuttle/.test(t)) {
    return {
      kind: 'badminton',
      icon: '🏸',
      kicker: '1st Place · Court',
      accent: 'gold',
      isFirst: /\b1st\b/i.test(text),
      title: capFirst(text),
    };
  }
  if (/calligraphy|handwriting|ink|pen/.test(t)) {
    return {
      kind: 'calligraphy',
      icon: '✒️',
      kicker: '1st Place · Ink & Nib',
      accent: 'emerald',
      isFirst: /\b1st\b/i.test(text),
      title: capFirst(text),
    };
  }
  if (/yoga|asan|state/.test(t)) {
    return {
      kind: 'yoga',
      icon: '🧘',
      kicker: 'State Level · Balance',
      accent: 'sky',
      isFirst: false,
      title: capFirst(text),
    };
  }
  if (/topper|academic|rank|class 1/.test(t)) {
    return {
      kind: 'topper',
      icon: '🎓',
      kicker: 'Class 1–10 · Scholar',
      accent: 'crimson',
      isFirst: true,
      hasStreak: /1\s*to\s*10/i.test(text),
      title: capFirst(text),
    };
  }
  return {
    kind: 'other',
    icon: '🏆',
    kicker: 'Achievement',
    accent: 'gold',
    isFirst: /\b1st\b/i.test(text),
    title: capFirst(text),
  };
};

const pickHobbyEmoji = (label, fallback) => {
  const l = label.toLowerCase();
  if (/anime|manga|otaku/.test(l)) return '⛩️';
  if (/music|song|rap|track/.test(l)) return '🎧';
  if (/novel|book|read/.test(l)) return '📖';
  if (/badminton|shuttle/.test(l)) return '🏸';
  if (/movie|film|cinema/.test(l)) return '🎬';
  if (/chess/.test(l)) return '♟️';
  if (/yoga/.test(l)) return '🧘';
  if (/basketball/.test(l)) return '🏀';
  return fallback;
};

const parseTeachers = (raw, teachersList = []) => {
  const s = clean(raw);
  if (!s) return [];
  return s
    .split(/\s*(?:&|,|\band\b)\s*/i)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((name) => {
      const bare = name.replace(/\b(sir|ma'am|mam|madam|mr|ms|mrs|dr)\b\.?/gi, '').trim();
      const words = bare.split(/\s+/).filter(Boolean);
      const badge =
        words.length >= 2
          ? (words[0][0] + words[words.length - 1][0]).toUpperCase()
          : (words[0] || name).slice(0, 2).toUpperCase();

      const matched = teachersList.find((tc) => {
        const tn = clean(tc?.name).toLowerCase();
        return words.length > 0 && words.every((w) => tn.includes(w.toLowerCase()));
      });

      const isSameer = /\bsameer\b/i.test(name);
      const photo = (matched && getPhotoUrl(matched)) || (isSameer ? SAMEER_FALLBACK_PHOTO : null);
      const subject =
        matched?.subject || (isSameer ? 'Chemistry · Faculty · JNV Varanasi' : 'Faculty · JNV Varanasi');
      return {
        name: matched?.name
          ? `${matched.name}${/\bsir\b/i.test(name) && !/\bsir\b/i.test(matched.name) ? ' Sir' : ''}`
          : name,
        rawName: name,
        badge,
        photo,
        subject,
        teacher: matched || null,
      };
    });
};

const highlightByPattern = (raw, regex) => {
  const s = clean(raw);
  if (!s || !regex) return s;
  const tokens = s.split(regex);
  if (tokens.length === 1) return s;
  return tokens.map((part, idx) =>
    regex.test(part) ? <mark key={idx}>{part}</mark> : part
  );
};

const renderHighlightedNavodaya = (raw) => {
  const s = clean(raw);
  if (!s) return null;
  if (/sanskari/i.test(s) && /bigade/i.test(s)) {
    return highlightByPattern(s, /(sanskari ghar ke ladke|navodaya ne hi bigade hai)/i);
  }
  return s;
};

const buildVibeMessages = (firstName, futureGoal) => {
  const g = clean(futureGoal).toLowerCase();
  let rocketLead = `Keep soaring on & off court, ${firstName} 🚀`;
  if (/engineer|iit|jee|software|coding/.test(g)) rocketLead = 'Aim high, future engineer 🚀';
  else if (/doctor|mbbs|neet/.test(g)) rocketLead = 'Aim high, future doctor 🚀';
  else if (/ias|ips|upsc|officer/.test(g)) rocketLead = 'Aim high, future officer 🚀';

  return [
    [
      'heart',
      '💙',
      [
        `Always cheering for you, ${firstName} 💙`,
        'Pure Nilgiri brotherhood 💙',
        'Whatever you are, keep being a great one 💙',
      ],
    ],
    [
      'sparkle',
      '✨',
      [
        'Topper, calligrapher & court champ ✨',
        'May every chapter in your Midnight Library shine ✨',
        'Class 1–10 streak energy forever ✨',
      ],
    ],
    [
      'rocket',
      '🚀',
      [
        rocketLead,
        'Next stop: beyond the boundary wall 🚀',
        'Keep smashing every goal 🚀',
      ],
    ],
    [
      'noodle',
      '🍜',
      [
        'Diwar kud ke Maggi mission successful 🍜',
        '2 AM basketball court & Maggi forever 🍜',
        'Extra masala Maggi for the legend 🍜',
      ],
    ],
  ];
};

const burstAt = (rect, symbols, count) => {
  if (!rect) return;
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  for (let i = 0; i < count; i += 1) {
    const p = document.createElement('span');
    p.className = 'pt-pf';
    p.textContent = symbols[i % symbols.length];
    const a = (i / count) * 6.283 + Math.random() * 0.5;
    const d = 52 + Math.random() * 94;
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    document.body.appendChild(p);
    p.animate(
      [
        { transform: 'translate(-50%,-50%) scale(.4)', opacity: 1 },
        {
          transform: `translate(calc(-50% + ${Math.cos(a) * d}px),calc(-50% + ${Math.sin(a) * d - 24}px)) scale(1.22)`,
          opacity: 0,
        },
      ],
      { duration: 820 + Math.random() * 300, easing: 'ease-out' }
    ).onfinish = () => p.remove();
  }
};

export default function PratyushProfile({
  person,
  teachers = [],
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
  onOpenTeacher,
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
  const [badTeacherPhotos, setBadTeacherPhotos] = useState({});
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [bigHeartKey, setBigHeartKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const [likeHint, setLikeHint] = useState('');
  const [dualityMode, setDualityMode] = useState('hostel');
  const [talentFlipped, setTalentFlipped] = useState(false);
  const [sealNoteIdx, setSealNoteIdx] = useState(0);

  const fullName = clean(person?.name) || 'Pratyush';
  const firstName = fullName.split(/\s+/)[0] || 'Pratyush';

  const [vibeMsg, setVibeMsg] = useState(`Always cheering for you, ${firstName} 💙`);

  // YouTube inline player state
  const ytVideoId = useMemo(() => extractYouTubeId(person?.yt_link), [person?.yt_link]);
  const startSec = useMemo(() => {
    const parsed = parseYtTime(person?.yt_time);
    return parsed > 0 ? parsed : ytVideoId ? 0 : 25;
  }, [person?.yt_time, ytVideoId]);
  const defaultDur = Math.max(195, startSec + 60);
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

  // Composer state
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

  const studentKey = clean(person?.id ?? person?.name ?? 'pratyush');
  const isViewingSelf = Boolean(currentUser && String(currentUser.id) === String(person?.id));
  const vibeOptions = useMemo(
    () => buildVibeMessages(firstName, person?.future_goal),
    [firstName, person?.future_goal]
  );

  useEffect(() => {
    if (!document.querySelector(`link[href="${PRATYUSH_FONTS}"]`)) {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = PRATYUSH_FONTS;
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
    setDualityMode('hostel');
    setTalentFlipped(false);
    setSealNoteIdx(0);
    setVibeMsg(`Always cheering for you, ${firstName} 💙`);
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
  }, [studentKey, firstName, songLabel, startSec, defaultDur]);

  useEffect(() => {
    document.body.style.overflow = lightboxOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [lightboxOpen]);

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
      const mountEl = document.getElementById('pt-yt-player');
      if (!window.YT || !window.YT.Player || !mountEl) return;

      ytPlayerRef.current = new window.YT.Player('pt-yt-player', {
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

  const seekToSeconds = (targetSec) => {
    const clamped = Math.min(songDur, Math.max(0, targetSec));
    setSongPos(clamped);
    if (ytVideoId && ytReadyRef.current && ytPlayerRef.current) {
      startedOnceRef.current = true;
      ytPlayerRef.current.seekTo(clamped, true);
      ytPlayerRef.current.playVideo();
    } else {
      setIsPlaying(true);
      setSongStatus(`Playing • ${songLabel}`);
    }
  };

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
    seekToSeconds(ratio * songDur);
  };

  const handleTrackKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      seekToSeconds(songPos + 5);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      seekToSeconds(songPos - 5);
    } else if (e.key === 'Home') {
      e.preventDefault();
      seekToSeconds(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      seekToSeconds(songDur);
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

  const photoUrl = getPhotoUrl(person);
  const topUserPfp = currentUser && !topPfpBad ? getPhotoUrl(currentUser) : null;

  const cls = clean(person?.class) || '12';
  const section = clean(person?.section) || 'Maths';
  const roll = getRoll(person) || '23';
  const house = clean(person?.house) || 'Nilgiri';
  const pfpEmoji = clean(person?.['pfp emoji']) || '🌕';
  const qtEmoji = clean(person?.qt_emoji) || '♟';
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
    if (!raw) return '13 Dec 2026';
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return '13 Dec 2026';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }, [person?.updated_at]);

  const bioText = clean(person?.bio);
  const futureGoal = clean(person?.future_goal);
  const achievements = splitItems(person?.achievements).map(classifyAchievement);
  const hobbies = splitItems(person?.hobbies).map((h) => capFirst(h));
  const interests = splitItems(person?.interests).map((it) => capFirst(it));
  const favSubject = clean(person?.favourite_subject);
  const favMovie = clean(person?.favourite_movie);
  const favBook = clean(person?.favourite_book);
  const favQuote = clean(person?.favourite_quote).replace(/^[“"]|[”"]$/g, '');
  const hiddenTalent = clean(person?.hidden_talent);

  const navMeans = clean(person?.navodaya_means);
  const jnvMemory = clean(person?.favourite_jnv_memory);
  const willMiss = clean(person?.what_i_will_miss);
  const teacherCards = useMemo(
    () => parseTeachers(person?.favourite_teacher, teachers),
    [person?.favourite_teacher, teachers]
  );
  const teacherReason = clean(person?.favourite_teacher_reason);
  const jnvChanged = clean(person?.how_jnv_changed_me);

  const extraTitle = clean(person?.anything_else);
  const extraBrief = clean(person?.anything_else_brief);

  const isDualityStory = Boolean(
    (/sanskari/i.test(navMeans) && /bigade/i.test(navMeans)) || /bigad/i.test(jnvChanged)
  );
  const isCourtMaggiMemory = /basketball/i.test(jnvMemory) || /maggi/i.test(jnvMemory);
  const isWallMaggiMiss = /diwar|wall|maggi/i.test(willMiss);

  const sealNotes = useMemo(() => {
    const items = [];
    if (favSubject) items.push(`${pfpEmoji} Late-night thoughts & ${favSubject}`);
    if (favBook) items.push(`📖 Midnight reader · ${favBook}`);
    if (achievements.length > 0) items.push(`${qtEmoji} ${achievements.length} milestones unlocked`);
    if (isWallMaggiMiss) items.push('🍜 Boundary-wall Maggi runner');
    if (items.length === 0) items.push(`${pfpEmoji} ${house} House · Batch 2025–27`);
    return items;
  }, [favSubject, favBook, achievements.length, isWallMaggiMiss, pfpEmoji, qtEmoji, house]);

  const directYtUrl =
    clean(person?.yt_link) ||
    `https://www.youtube.com/results?search_query=${encodeURIComponent(`${songLabel || 'XYZ'} song`)}`;

  const catalogId = `NIL-XII-${roll || person?.id || '23'} · 2025–27`;

  const spawnAvatarPop = () => {
    const av = avatarRef.current;
    if (!av) return;
    const sym = [pfpEmoji || '🌕', qtEmoji || '♟', '🏸', '✒️'];
    for (let i = 0; i < 10; i += 1) {
      const s = document.createElement('span');
      const a = (i / 10) * 6.283 + Math.random() * 0.5;
      const d = 70 + Math.random() * 58;
      s.className = 'pt-pop';
      s.textContent = sym[i % sym.length];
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
        burstAt(likeBtnRef.current?.getBoundingClientRect(), ['❤️', '💚', '🌕', '✨'], 12);
      } else {
        setLikeHint('Log in to like this profile');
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
      burstAt(likeBtnRef.current?.getBoundingClientRect(), ['❤️', '💚', '🌕', '✨'], 12);
    }
  };

  const handleCopyId = () => {
    try {
      navigator.clipboard?.writeText(catalogId).then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1400);
      });
    } catch {}
  };

  const handleVibe = (e, v) => {
    burstAt(e.currentTarget.getBoundingClientRect(), [v[1], '🌕', '✨', '♟'], 14);
    const s = (vibeStepRef.current[v[0]] = (vibeStepRef.current[v[0]] || 0) + 1);
    setVibeMsg(v[2][(s - 1) % v[2].length]);
    onSendVibe?.(person.id, v[0]);
  };

  const handleSelectComposerMode = (mode) => {
    setComposerFeedback(null);
    flushSync(() => {
      setComposerMode(mode);
    });
    if (mode === 'note') noteInputRef.current?.focus();
    else if (mode === 'nickname') nickInputRef.current?.focus();
    else if (mode === 'message') msgInputRef.current?.focus();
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

  const hasDuality = Boolean(navMeans || jnvChanged);
  const hasTrophies = Boolean(achievements.length || futureGoal);
  const hasShelf = Boolean(
    hobbies.length ||
      interests.length ||
      favBook ||
      favMovie ||
      favSubject ||
      favSong ||
      ytVideoId ||
      favQuote ||
      hiddenTalent
  );
  const hasHostelChronicle = Boolean(jnvMemory || willMiss || teacherCards.length || teacherReason);

  const sanskariPct = dualityMode === 'home' ? 92 : 14;
  const mischiefPct = 100 - sanskariPct;

  return (
    <div className="pt-pratyush" data-pt-theme={theme}>
      <div className="pt-bg" aria-hidden="true">
        <div className="pt-stars" />
        <i className="pt-glow pt-g1" />
        <i className="pt-glow pt-g2" />
        <i className="pt-glow pt-g3" />
      </div>

      {lightboxOpen && photoUrl && !imgFailed && (
        <div
          className="pt-lb"
          role="dialog"
          aria-modal="true"
          aria-label={`Full size photo of ${fullName}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxOpen(false);
          }}
        >
          <button type="button" aria-label="Close" onClick={() => setLightboxOpen(false)}>
            ✕
          </button>
          <div className="pt-lb-frame">
            <img src={photoUrl} alt={fullName} />
            <p>
              {fullName}
              {insta ? ` · ${insta.handle}` : ` · ${house} House`}
            </p>
          </div>
        </div>
      )}

      <div className="pt-bar" style={{ transform: `scaleX(${scrollScale})` }} />

      {/* Top Floating Navigation Bar */}
      <div className="pt-top-bar">
        <button type="button" className="pt-pill-btn" onClick={onBack} aria-label="Back to magazine">
          ← Back
        </button>

        {total > 1 && (
          <div className="pt-switcher">
            <button
              type="button"
              className="pt-step-btn"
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
              className="pt-step-btn"
              onClick={() => onStep?.(1)}
              aria-label="Next student"
            >
              ›
            </button>
          </div>
        )}

        <div className="pt-right-actions">
          <button
            type="button"
            className="pt-tg"
            onClick={onToggleTheme}
            aria-label="Switch day and night theme"
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            <span>{theme === 'dark' ? '☀️' : '🌙'}</span>
          </button>

          {currentUser ? (
            <div className="pt-user-wrap" ref={userMenuRef}>
              <button
                type="button"
                className="pt-pfp-btn"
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
                <div className="pt-dropdown" role="menu">
                  <div className="pt-dd-head">
                    <div className="pt-dd-av">
                      {topUserPfp ? (
                        <img src={topUserPfp} alt="" />
                      ) : (
                        <span>{currentUser.name.charAt(0).toUpperCase()}</span>
                      )}
                    </div>
                    <div className="pt-dd-info">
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

                  <div className="pt-dd-list">
                    <button
                      type="button"
                      role="menuitem"
                      className="pt-dd-item"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onOpenMyProfile?.();
                      }}
                    >
                      <span className="pt-dd-ico">✨</span>
                      <span className="pt-dd-txt">
                        <b>{currentUser.isTeacher ? 'My Mentor Page' : 'My Profile'}</b>
                        <small>Open your yearbook page</small>
                      </span>
                      <span className="pt-dd-arr">›</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      className="pt-dd-item"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onOpenVault?.('edit');
                      }}
                    >
                      <span className="pt-dd-ico">✍️</span>
                      <span className="pt-dd-txt">
                        <b>Write &amp; Edit Studio</b>
                        <small>Edit card, theme, stories &amp; confessions</small>
                      </span>
                      <span className="pt-dd-arr">›</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      className="pt-dd-item"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onOpenExclusive?.();
                      }}
                    >
                      <span className="pt-dd-ico">✨</span>
                      <span className="pt-dd-txt">
                        <b>Exclusive Insights</b>
                        <small>Batch Wrapped, Maggi index &amp; similarity</small>
                      </span>
                      <span className="pt-dd-arr">›</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      className="pt-dd-item"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onOpenInbox?.();
                      }}
                    >
                      <span className="pt-dd-ico">📩</span>
                      <span className="pt-dd-txt">
                        <b>Inbox{unreadInboxCount > 0 ? ` (${unreadInboxCount})` : ''}</b>
                        <small>Messages, likes, birthdays &amp; news</small>
                      </span>
                      <span className="pt-dd-arr">›</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      className="pt-dd-item"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onOpenPeople?.();
                      }}
                    >
                      <span className="pt-dd-ico">🎓</span>
                      <span className="pt-dd-txt">
                        <b>All Classmates</b>
                        <small>Browse the whole batch</small>
                      </span>
                      <span className="pt-dd-arr">›</span>
                    </button>
                  </div>

                  <div className="pt-dd-foot">
                    <button
                      type="button"
                      role="menuitem"
                      className="pt-dd-item pt-dd-out"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onLogout?.();
                      }}
                    >
                      <span className="pt-dd-ico">🚪</span>
                      <span className="pt-dd-txt">
                        <b>Log Out</b>
                        <small>Sign out of {currentUser.name.split(' ')[0]}</small>
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button type="button" className="pt-pill-btn" onClick={onOpenLogin}>
              Login
            </button>
          )}
        </div>
      </div>

      <main className="pt-main">
        {/* HERO: Midnight Archive & Nilgiri Hostel Pass */}
        <section className="pt-hero-wrap">
          <article className="pt-pass">
            <div className="pt-pass-moon" aria-hidden="true">
              <svg viewBox="0 0 80 80" fill="none">
                <circle
                  cx="40"
                  cy="40"
                  r="28"
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeDasharray="3 4"
                  opacity="0.35"
                />
                <circle cx="40" cy="40" r="18" fill="currentColor" opacity="0.12" />
              </svg>
            </div>

            <div className="pt-pass-top">
              <span className="pt-exlibris">
                <i className="pt-house-dot" aria-hidden="true" />
                EX LIBRIS · {house.toUpperCase()} ARCHIVE
              </span>
              <span className="pt-edition-tag">
                CLASS {cls} · {section.toUpperCase()}
              </span>
            </div>

            <div className="pt-pass-identity">
              <div className="pt-av-frame">
                <button
                  ref={avatarRef}
                  type="button"
                  className="pt-av"
                  aria-label={`${firstName}'s photo. Tap to view or double-tap to like`}
                  onClick={handleAvatarTap}
                >
                  {photoUrl && !imgFailed ? (
                    <img
                      className="pt-pim"
                      src={photoUrl}
                      alt={fullName}
                      onError={() => setImgFailed(true)}
                    />
                  ) : (
                    <span className="pt-av-init">{getInitials(fullName)}</span>
                  )}
                  {bigHeartKey > 0 && (
                    <div key={bigHeartKey} className="pt-bh" aria-hidden="true">
                      ❤️
                    </div>
                  )}
                </button>
                <button
                  type="button"
                  className="pt-moon-badge"
                  aria-label="Cycle Midnight Archive note"
                  title="Tap for a Midnight note"
                  onClick={() => setSealNoteIdx((n) => (n + 1) % sealNotes.length)}
                >
                  {pfpEmoji}
                </button>
                <button
                  type="button"
                  className="pt-pawn-seal"
                  aria-label="Cycle Chess Seal note"
                  title="Tap Chess Seal"
                  onClick={() => setSealNoteIdx((n) => (n + 1) % sealNotes.length)}
                >
                  {qtEmoji}
                </button>
              </div>

              <div className="pt-name-col">
                <p className="pt-kicker">JNV VARANASI · EDITION 2025–27</p>
                <h1 className="pt-nm">{fullName}</h1>
                <button
                  key={sealNoteIdx}
                  type="button"
                  className="pt-seal-ticker"
                  onClick={() => setSealNoteIdx((n) => (n + 1) % sealNotes.length)}
                  title="Tap to cycle highlights"
                >
                  <span>{sealNotes[sealNoteIdx % sealNotes.length]}</span>
                  <i aria-hidden="true">↻</i>
                </button>
              </div>
            </div>

            <div className="pt-meta-grid">
              <div className="pt-meta-cell">
                <span>Class</span>
                <b>{cls}</b>
              </div>
              <div className="pt-meta-cell">
                <span>Stream</span>
                <b>{section}</b>
              </div>
              <div className="pt-meta-cell">
                <span>Roll No.</span>
                <b>#{roll}</b>
              </div>
              <div className="pt-meta-cell">
                <span>House</span>
                <b className="pt-emerald-pass">{house}</b>
              </div>
              {birthdayLabel && (
                <div className="pt-meta-cell pt-meta-wide">
                  <span>Birthday</span>
                  <b>🎂 {birthdayLabel}</b>
                </div>
              )}
            </div>

            <div className="pt-pass-foot">
              <div className="pt-barcode" aria-hidden="true" />
              <button
                type="button"
                className="pt-cat-id"
                onClick={handleCopyId}
                title="Tap to copy catalog ID"
              >
                {copied ? 'COPIED TO CLIPBOARD ✓' : catalogId}
              </button>
            </div>
          </article>

          <div className="pt-acts">
            <button
              ref={likeBtnRef}
              className={`pt-like ${isLiked ? 'on' : ''}`}
              type="button"
              aria-label={`Like ${firstName}'s profile`}
              aria-pressed={isLiked}
              onClick={handleLikeClick}
            >
              <span>{isLiked ? '❤️' : '🤍'}</span>
              <b>{likeCount}</b>
            </button>

            {insta ? (
              <a className="pt-ig" href={insta.url} target="_blank" rel="noopener noreferrer">
                📸 {insta.handle}
              </a>
            ) : (
              <span className="pt-chip-mut">Instagram not linked</span>
            )}
          </div>

          {likeHint && (
            <p className="pt-hint">
              {likeHint}{' '}
              <button type="button" className="pt-inline-login" onClick={onOpenLogin}>
                Login
              </button>
            </p>
          )}

          {bioText && (
            <div className="pt-bio-card">
              <span className="pt-label">NOTE IN THE MARGIN</span>
              <ReadMoreText text={bioText} maxWords={60} className="pt-bio-txt" />
            </div>
          )}
        </section>

        {/* SECTION 01: The Sanskari vs Navodaya Bigda Duality File */}
        {hasDuality && (
          <section className="pt-sec pt-rv">
            <div className="pt-sec-head">
              <span className="pt-sec-num">01</span>
              <div>
                <h2>The Navodaya Effect</h2>
                <p className="pt-sec-sub">Before &amp; after hostel life — filed for the record</p>
              </div>
            </div>

            {isDualityStory ? (
              <div className="pt-card pt-duality-card">
                <div className="pt-duality-top">
                  <span className="pt-case-tag">CASE FILE · NIL-{roll}</span>
                  <div className="pt-duality-switch" role="tablist" aria-label="Toggle persona view">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={dualityMode === 'home'}
                      className={dualityMode === 'home' ? 'on' : ''}
                      onClick={() => setDualityMode('home')}
                    >
                      At Home
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={dualityMode === 'hostel'}
                      className={dualityMode === 'hostel' ? 'on' : ''}
                      onClick={() => setDualityMode('hostel')}
                    >
                      At JNV 2 AM
                    </button>
                  </div>
                </div>

                <div className="pt-meter-wrap">
                  <div className="pt-meter-labels">
                    <span className="pt-ml-em">😇 Sanskari {sanskariPct}%</span>
                    <span className="pt-ml-cr">🔥 Bigda {mischiefPct}%</span>
                  </div>
                  <div className="pt-meter-track">
                    <div className="pt-meter-fill-em" style={{ width: `${sanskariPct}%` }} />
                    <div className="pt-meter-fill-cr" style={{ width: `${mischiefPct}%` }} />
                  </div>
                  <p className="pt-meter-caption">
                    {dualityMode === 'home'
                      ? 'Mode: Model Student · Topper (Class 1–10) · Calligrapher'
                      : 'Mode: 2 AM Basketball Court & Boundary-Wall Maggi'}
                  </p>
                </div>

                {jnvChanged && (
                  <div className="pt-stamp-box">
                    <span className="pt-label">HOW JNV CHANGED ME</span>
                    <div className="pt-stamp-row">
                      <p className="pt-hw-quote">“{jnvChanged}”</p>
                      <span className="pt-rubber-stamp" aria-hidden="true">
                        JNV CERTIFIED
                      </span>
                    </div>
                  </div>
                )}

                {navMeans && (
                  <div className="pt-ruled-note">
                    <span className="pt-label">WHAT NAVODAYA MEANS TO ME</span>
                    <p className="pt-ruled-txt">{renderHighlightedNavodaya(navMeans)}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="pt-stack">
                {navMeans && (
                  <div className="pt-card pt-ruled-note">
                    <span className="pt-label">WHAT NAVODAYA MEANS TO ME</span>
                    <ReadMoreText text={navMeans} maxWords={60} className="pt-ruled-txt" />
                  </div>
                )}
                {jnvChanged && (
                  <div className="pt-card">
                    <span className="pt-label">HOW JNV CHANGED ME</span>
                    <ReadMoreText text={jnvChanged} maxWords={60} className="pt-body-txt" />
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* SECTION 02: Hall of Fame (Achievements & Future Goal) */}
        {hasTrophies && (
          <section className="pt-sec pt-rv">
            <div className="pt-sec-head">
              <span className="pt-sec-num">02</span>
              <div>
                <h2>Hall of Fame</h2>
                <p className="pt-sec-sub">Badminton court, ink nibs, yoga mat &amp; exam sheets</p>
              </div>
            </div>

            {achievements.length > 0 && (
              <div className="pt-trophy-grid">
                {achievements.map((item, idx) => (
                  <article className={`pt-card pt-trophy pt-tr-${item.accent}`} key={idx}>
                    {item.kind === 'calligraphy' && (
                      <svg className="pt-trophy-wm" viewBox="0 0 60 60" fill="none" aria-hidden="true">
                        <path
                          d="M42 8 L50 16 L24 42 L12 46 L16 34 Z"
                          stroke="currentColor"
                          strokeWidth="1.5"
                        />
                        <line x1="20" y1="38" x2="26" y2="32" stroke="currentColor" strokeWidth="1.3" />
                      </svg>
                    )}
                    {item.kind === 'badminton' && (
                      <svg className="pt-trophy-wm" viewBox="0 0 60 60" fill="none" aria-hidden="true">
                        <path d="M16 14 L28 38 L38 28 L16 14 Z" stroke="currentColor" strokeWidth="1.5" />
                        <circle cx="38" cy="38" r="5" stroke="currentColor" strokeWidth="1.5" />
                      </svg>
                    )}
                    <div className="pt-trophy-top">
                      <span className="pt-trophy-ico">{item.icon}</span>
                      <span className={`pt-trophy-kicker ${item.isFirst ? 'gold' : ''}`}>
                        {item.kicker}
                      </span>
                    </div>
                    <p className="pt-trophy-title">{item.title}</p>
                    {item.hasStreak && (
                      <div className="pt-streak" aria-label="Classes 1 through 10 topper streak">
                        {Array.from({ length: 10 }, (_, c) => (
                          <span key={c} title={`Class ${c + 1}`}>
                            {c + 1}
                          </span>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}

            {futureGoal && (
              <div className="pt-card pt-goal-card">
                <span className="pt-label">NEXT CHAPTER · FUTURE GOAL</span>
                <p className="pt-goal-txt">{futureGoal}</p>
              </div>
            )}
          </section>
        )}

        {/* SECTION 03: Midnight Library, Bloodhounds, Physics, Song Deck & Calligraphy Quote */}
        {hasShelf && (
          <section className="pt-sec pt-rv">
            <div className="pt-sec-head">
              <span className="pt-sec-num">03</span>
              <div>
                <h2>Midnight Library &amp; Vibes</h2>
                <p className="pt-sec-sub">Books, late-night streams, ink quotes &amp; playlist</p>
              </div>
            </div>

            {(hobbies.length > 0 || interests.length > 0) && (
              <div className="pt-card pt-chips-card">
                {hobbies.length > 0 && (
                  <div className="pt-chip-group">
                    <span className="pt-label">OFF-DUTY HOBBIES</span>
                    <div className="pt-chips">
                      {hobbies.map((h, i) => (
                        <span className="pt-chip" key={i}>
                          {pickHobbyEmoji(h, '✦')} {h}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {interests.length > 0 && (
                  <div
                    className="pt-chip-group"
                    style={hobbies.length > 0 ? { marginTop: 14 } : undefined}
                  >
                    <span className="pt-label">INTERESTS</span>
                    <div className="pt-chips">
                      {interests.map((it, i) => (
                        <span className="pt-chip" key={i}>
                          {pickHobbyEmoji(it, '🎬')} {it}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {(favBook || favMovie || favSubject) && (
              <div className="pt-shelf-grid">
                {favBook && (
                  <article className="pt-card pt-shelf-book">
                    <span className="pt-bookmark" aria-hidden="true" />
                    <span className="pt-shelf-ico">📖</span>
                    <span className="pt-label">FAVOURITE BOOK</span>
                    <h3>{favBook}</h3>
                    <small>Ex Libris · Shelf No. {roll}</small>
                  </article>
                )}

                {favMovie && (
                  <article className="pt-card pt-shelf-movie">
                    <div className="pt-film-holes" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                      <i />
                    </div>
                    <span className="pt-ticket-tag">NOW STREAMING</span>
                    <span className="pt-shelf-ico">🥊</span>
                    <span className="pt-label">FAVOURITE SHOW / MOVIE</span>
                    <h3>{favMovie}</h3>
                    <small>Grit, loyalty &amp; late-night watch</small>
                  </article>
                )}

                {favSubject && (
                  <article
                    className="pt-card pt-shelf-subject"
                    style={{ gridColumn: favBook && favMovie ? '1 / -1' : undefined }}
                  >
                    <svg className="pt-prism-bg" viewBox="0 0 120 70" fill="none" aria-hidden="true">
                      <polygon
                        points="48,12 22,58 74,58"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        opacity="0.34"
                      />
                      <line
                        x1="4"
                        y1="34"
                        x2="36"
                        y2="34"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        opacity="0.38"
                      />
                      <line x1="60" y1="34" x2="112" y2="22" stroke="#26c48c" strokeWidth="1.5" opacity="0.6" />
                      <line x1="60" y1="36" x2="112" y2="38" stroke="#f5bf4f" strokeWidth="1.5" opacity="0.6" />
                      <line x1="60" y1="38" x2="112" y2="54" stroke="#fb5f77" strokeWidth="1.5" opacity="0.6" />
                    </svg>
                    <span className="pt-shelf-ico">⚛️</span>
                    <span className="pt-label">FAVOURITE SUBJECT</span>
                    <h3>{favSubject}</h3>
                    <small>Optics, laws of motion &amp; curious questions</small>
                  </article>
                )}
              </div>
            )}

            {/* Vinyl / Hip-Hop Deck */}
            {(favSong || ytVideoId) && (
              <div className={`pt-card pt-deck ${isPlaying ? 'playing' : ''}`}>
                <div className="pt-deck-top">
                  <div className="pt-vinyl" aria-hidden="true">
                    <span className="pt-vinyl-core">{pfpEmoji}</span>
                  </div>
                  <div className="pt-deck-info">
                    <span className="pt-deck-eyebrow">ON REPEAT · SOUNDTRACK</span>
                    <p className="pt-deck-title">{songLabel}</p>
                    <div className="pt-deck-sub">
                      <span>{songStatus || `Paused • ${songLabel}`}</span>
                      <span> · </span>
                      <a href={directYtUrl} target="_blank" rel="noopener noreferrer">
                        YouTube ↗
                      </a>
                    </div>
                  </div>
                  <div className="pt-deck-ctrl">
                    <div className="pt-eq" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                      <span />
                    </div>
                    <button
                      type="button"
                      className="pt-play-btn"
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

                <div className="pt-deck-bar-row">
                  <span className="pt-deck-time">{fmtTime(songPos)}</span>
                  <div
                    className="pt-deck-track"
                    role="slider"
                    aria-label="Song progress"
                    aria-valuemin={0}
                    aria-valuemax={Math.round(songDur)}
                    aria-valuenow={Math.round(songPos)}
                    aria-valuetext={`${fmtTime(songPos)} of ${fmtTime(songDur)}`}
                    tabIndex={0}
                    onClick={handleTrackSeek}
                    onKeyDown={handleTrackKeyDown}
                  >
                    <div
                      className="pt-deck-fill"
                      style={{
                        width: `${Math.min(100, Math.max(0, (songPos / Math.max(1, songDur)) * 100))}%`,
                      }}
                    />
                  </div>
                  <span className="pt-deck-time tot">{fmtTime(songDur)}</span>
                </div>

                {ytVideoId && (
                  <div className="pt-yt-hidden">
                    <div id="pt-yt-player" />
                  </div>
                )}
              </div>
            )}

            {/* Calligraphy & Chess Quote Plaque */}
            {favQuote && (
              <div className="pt-card pt-epigraph">
                <div className="pt-epi-crest" aria-hidden="true">
                  <span>{qtEmoji}</span>
                </div>
                <span className="pt-label">FAVOURITE QUOTE</span>
                <blockquote>“{favQuote}”</blockquote>
                <svg className="pt-flourish" viewBox="0 0 180 18" fill="none" aria-hidden="true">
                  <path
                    d="M10 9 C45 2, 65 16, 90 9 C115 2, 135 16, 170 9"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                  <circle cx="90" cy="9" r="2.6" fill="currentColor" />
                </svg>
              </div>
            )}

            {/* Hidden Talent Flip Card (if added in Edit Studio) */}
            {hiddenTalent && (
              <div
                className={`pt-flip ${talentFlipped ? 'on' : ''}`}
                role="button"
                tabIndex={0}
                aria-label="Tap to reveal hidden talent"
                onClick={() => setTalentFlipped((v) => !v)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setTalentFlipped((v) => !v);
                  }
                }}
              >
                <div className="pt-flip-in">
                  <div className="pt-flip-front">
                    <span>🤫 Hidden talent?</span>
                    <small>Tap to uncover</small>
                  </div>
                  <div className="pt-flip-back">“{hiddenTalent}”</div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* SECTION 04: The 2:00 AM Hostel Chronicle */}
        {hasHostelChronicle && (
          <section className="pt-sec pt-rv">
            <div className="pt-sec-head">
              <span className="pt-sec-num">04</span>
              <div>
                <h2>The 2:00 AM Hostel Chronicle</h2>
                <p className="pt-sec-sub">Court lights, boundary walls, Maggi &amp; mentors</p>
              </div>
            </div>

            {jnvMemory && (
              <article className="pt-card pt-court-card">
                <svg className="pt-court-art" viewBox="0 0 130 96" fill="none" aria-hidden="true">
                  <rect
                    x="8"
                    y="10"
                    width="114"
                    height="76"
                    rx="8"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    opacity="0.26"
                  />
                  <circle cx="65" cy="48" r="14" stroke="currentColor" strokeWidth="1.3" opacity="0.28" />
                  <line x1="65" y1="10" x2="65" y2="86" stroke="currentColor" strokeWidth="1.2" opacity="0.22" />
                  <circle cx="104" cy="24" r="7" fill="#f5bf4f" opacity="0.45" />
                </svg>
                <div className="pt-log-head">
                  <span className="pt-time-pill">🌙 02:00 AM · COURT &amp; MESS</span>
                  {isCourtMaggiMemory && <span className="pt-emoji-pair">🏀 🍜</span>}
                </div>
                <span className="pt-label">FAVOURITE JNV MEMORY</span>
                {jnvMemory.split(/\s+/).length <= 60 ? (
                  <p className="pt-chronicle-txt">
                    {highlightByPattern(jnvMemory, /(basketball court|late night maggi)/i)}
                  </p>
                ) : (
                  <ReadMoreText text={jnvMemory} maxWords={60} className="pt-chronicle-txt" />
                )}
              </article>
            )}

            {willMiss && (
              <article className="pt-card pt-wall-card">
                {isWallMaggiMiss && (
                  <svg className="pt-wall-art" viewBox="0 0 120 82" fill="none" aria-hidden="true">
                    <rect x="12" y="42" width="96" height="32" rx="3" stroke="currentColor" strokeWidth="1.2" opacity="0.26" />
                    <line x1="12" y1="53" x2="108" y2="53" stroke="currentColor" strokeWidth="1" opacity="0.2" />
                    <line x1="12" y1="64" x2="108" y2="64" stroke="currentColor" strokeWidth="1" opacity="0.2" />
                    <line x1="40" y1="42" x2="40" y2="53" stroke="currentColor" strokeWidth="1" opacity="0.2" />
                    <line x1="76" y1="42" x2="76" y2="53" stroke="currentColor" strokeWidth="1" opacity="0.2" />
                    <line x1="58" y1="53" x2="58" y2="64" stroke="currentColor" strokeWidth="1" opacity="0.2" />
                    <path
                      d="M36 38 Q56 12 78 36"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeDasharray="3 3"
                      opacity="0.45"
                    />
                    <circle cx="84" cy="20" r="6" fill="#fb5f77" opacity="0.25" />
                  </svg>
                )}
                <div className="pt-log-head">
                  <span className="pt-wall-pill">
                    {isWallMaggiMiss ? '🧱 BOUNDARY WALL MISSION' : '🎒 WHAT I WILL MISS'}
                  </span>
                  {isWallMaggiMiss && <span className="pt-emoji-pair">🧱 🏃 🍜</span>}
                </div>
                <span className="pt-label">WHAT I WILL MISS MOST</span>
                {willMiss.split(/\s+/).length <= 60 ? (
                  <p className="pt-chronicle-txt">
                    {highlightByPattern(willMiss, /(maggi|diwar kudne)/i)}
                  </p>
                ) : (
                  <ReadMoreText text={willMiss} maxWords={60} className="pt-chronicle-txt" />
                )}
              </article>
            )}

            {(teacherCards.length > 0 || teacherReason) && (
              <div className="pt-card pt-mentor-card">
                <span className="pt-label">FAVOURITE TEACHER</span>
                <div className="pt-mentor-list">
                  {teacherCards.map((t, i) => {
                    const showPhoto = Boolean(t.photo && !badTeacherPhotos[t.rawName]);
                    const clickable = Boolean(t.teacher && onOpenTeacher);
                    return (
                      <button
                        key={i}
                        type="button"
                        className={`pt-mentor-row ${clickable ? 'clickable' : ''}`}
                        disabled={!clickable}
                        onClick={() => clickable && onOpenTeacher?.(t.teacher)}
                        title={clickable ? `Open ${t.teacher.name}'s mentor profile` : t.name}
                      >
                        <span className="pt-mentor-av">
                          {showPhoto ? (
                            <img
                              src={t.photo}
                              alt={t.name}
                              onError={() =>
                                setBadTeacherPhotos((prev) => ({ ...prev, [t.rawName]: true }))
                              }
                            />
                          ) : (
                            t.badge
                          )}
                        </span>
                        <span className="pt-mentor-info">
                          <strong>{t.name}</strong>
                          <small>{t.subject}</small>
                        </span>
                        {clickable && <span className="pt-mentor-arr">↗</span>}
                      </button>
                    );
                  })}
                </div>
                {teacherReason && <p className="pt-mentor-why">“{teacherReason}”</p>}
              </div>
            )}
          </section>
        )}

        {/* Published in The Chronicle (if Pratyush posts works later) */}
        {studentWorks.length > 0 && (
          <section className="pt-sec pt-rv">
            <div className="pt-sec-head">
              <span className="pt-sec-num">05</span>
              <div>
                <h2>Published in The Chronicle</h2>
                <p className="pt-sec-sub">Stories, frames &amp; creations from the batch archive</p>
              </div>
            </div>
            {studentWorks.map((work) => (
              <article className="pt-card pt-work-card" key={work.id}>
                <span className="pt-label">
                  {[work.section, work.category].filter(Boolean).join(' · ')}
                </span>
                {work.title && <h3 className="pt-work-title">{work.title}</h3>}
                {work.image_url && (
                  <img
                    className="pt-work-img"
                    src={work.image_url}
                    alt={work.title || 'Submission'}
                  />
                )}
                {(work.content || work.excerpt) && (
                  <ReadMoreText
                    text={work.content || work.excerpt}
                    maxWords={60}
                    className="pt-body-txt"
                  />
                )}
              </article>
            ))}
          </section>
        )}

        {/* One More Thing (if filled later) */}
        {(extraTitle || extraBrief) && (
          <section className="pt-sec pt-rv">
            <div className="pt-card pt-last-card">
              <span className="pt-label">ONE MORE THING…</span>
              {extraTitle && <p className="pt-last-title">{extraTitle}</p>}
              {extraBrief && <ReadMoreText text={extraBrief} maxWords={60} className="pt-body-txt" />}
            </div>
          </section>
        )}

        {/* Nicknames Section */}
        {studentNicknames.length > 0 && (
          <section className="pt-sec pt-rv">
            <div className="pt-sec-head">
              <span className="pt-sec-num">🏷️</span>
              <div>
                <h2>Nicknames</h2>
                <p className="pt-sec-sub">What the batch calls {firstName}, and why.</p>
              </div>
            </div>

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
        <section className="pt-sec pt-rv">
          <div className="pt-sec-head">
            <span className="pt-sec-num">✦</span>
            <div>
              <h2>Send Vibes</h2>
              <p className="pt-sec-sub">
                Tap to shower {firstName} with starlight &amp; late-night Maggi
              </p>
            </div>
          </div>

          <div className="pt-card">
            <div className="pt-vg">
              {vibeOptions.map((v) => (
                <button key={v[0]} type="button" onClick={(e) => handleVibe(e, v)}>
                  <span>{v[1]}</span>
                  <b>{vibeCounts[v[0]] || 0}</b>
                </button>
              ))}
            </div>
            <p className="pt-vm">{vibeMsg}</p>
          </div>
        </section>

        {/* Classmate Notes Wall & Composer */}
        <section className="pt-sec pt-rv">
          <div className="pt-sec-head">
            <span className="pt-sec-num">✍️</span>
            <div>
              <h2>Classmate Notes</h2>
              <p className="pt-sec-sub">Leave a yearbook memory, nickname, or direct message</p>
            </div>
          </div>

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
                      <label className="sp-field-lb" htmlFor="pt-nick-name">
                        Nickname
                      </label>
                    </div>
                    <input
                      id="pt-nick-name"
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
                      <label className="sp-field-lb" htmlFor="pt-nick-reason">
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
                      id="pt-nick-reason"
                      rows={4}
                      maxLength={NICK_REASON_MAX}
                      className="sp-note-input sp-nick-reason-input"
                      placeholder="Tell the story behind it: a court memory, a Maggi mission, an inside joke…"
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
                    Private message — delivered straight to {firstName}'s Inbox (only they can read it)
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
                    {sendingMessage ? 'Sending…' : `Send to ${firstName}'s Inbox 📩`}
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
                Log in with your batch password to sign {firstName}'s wall or give a nickname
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

        {/* Footer */}
        <footer className="pt-footer">
          {insta && (
            <div>
              <a
                className="pt-ig pt-fi"
                href={insta.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                📸 {insta.handle}
              </a>
            </div>
          )}
          <p>
            Crafted with 🌕 for {fullName} · {house} House
          </p>
          <p>Profile last updated on {updatedLabel}</p>

          <div className="pt-foot-nav">
            {total > 1 && (
              <button type="button" className="pt-pill-btn" onClick={() => onStep?.(-1)}>
                ← Prev
              </button>
            )}
            <button type="button" className="pt-pill-btn" onClick={onBack}>
              All Students
            </button>
            {total > 1 && (
              <button type="button" className="pt-pill-btn" onClick={() => onStep?.(1)}>
                Next →
              </button>
            )}
          </div>
        </footer>
      </main>
    </div>
  );
}
