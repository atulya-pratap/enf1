import React, { useEffect, useMemo, useRef, useState } from 'react';
import './ExclusiveInsights.css';

/* =========================================================
   Pure Helpers & Data Intelligence Engine
   ========================================================= */

const clean = (v) => (v === null || v === undefined ? '' : String(v).trim());

const getPhotoUrl = (p) => {
  const u = p?.image_url || p?.photo_url || p?.avatar_url || p?.photo || p?.image;
  return typeof u === 'string' && u.trim() !== '' ? u.trim() : null;
};

const getInitials = (name) => {
  const parts = clean(name).split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const HOUSE_META = {
  Aravali: {
    name: 'Aravali',
    color: '#3B5BFF',
    pillClass: 'house-aravali',
    short: 'ARV',
  },
  Nilgiri: {
    name: 'Nilgiri',
    color: '#199E6A',
    pillClass: 'house-nilgiri',
    short: 'NIL',
  },
  Shivalik: {
    name: 'Shivalik',
    color: '#E53E4D',
    pillClass: 'house-shivalik',
    short: 'SHV',
  },
  Udaygiri: {
    name: 'Udaygiri',
    color: '#EAB308',
    pillClass: 'house-udaygiri',
    short: 'UDY',
  },
};

const HOUSE_NAMES = Object.keys(HOUSE_META);

const getHouseKey = (house) => {
  const h = clean(house).toLowerCase();
  if (h.includes('aravali')) return 'Aravali';
  if (h.includes('nilgiri')) return 'Nilgiri';
  if (h.includes('shivalik')) return 'Shivalik';
  if (h.includes('udaygiri')) return 'Udaygiri';
  return null;
};

const getHouseClass = (house) => {
  const key = getHouseKey(house);
  return key ? HOUSE_META[key].pillClass : '';
};

const getHouseColor = (house) => {
  const key = getHouseKey(house);
  return key ? HOUSE_META[key].color : '#8FA2FF';
};

const truncateWords = (text, maxWords = 44) => {
  const raw = clean(text);
  if (!raw) return { isLong: false, preview: '' };
  const words = raw.split(/\s+/);
  if (words.length <= maxWords) return { isLong: false, preview: raw };
  return { isLong: true, preview: `${words.slice(0, maxWords).join(' ')}…` };
};

const highlightTextSegments = (text, regex) => {
  const str = String(text || '');
  if (!str || !regex) return [{ text: str, matched: false }];
  const re = new RegExp(regex.source, 'gi');
  const out = [];
  let lastIndex = 0;
  let guard = 0;
  let match;
  while ((match = re.exec(str)) !== null && guard < 120) {
    guard += 1;
    if (match[0].length === 0) {
      re.lastIndex += 1;
      continue;
    }
    if (match.index > lastIndex) {
      out.push({ text: str.slice(lastIndex, match.index), matched: false });
    }
    out.push({ text: match[0], matched: true });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < str.length) {
    out.push({ text: str.slice(lastIndex), matched: false });
  }
  return out.length ? out : [{ text: str, matched: false }];
};

const IGNORE_VALUES = new Set([
  'none',
  'na',
  'n/a',
  'nil',
  'no',
  'nothing',
  'null',
  'idk',
  "i don't know",
  'dont know',
  'no one',
  'nobody',
  '-',
  '.',
]);

const isMeaningful = (val) => {
  const s = clean(val).toLowerCase();
  return Boolean(s) && s.length >= 2 && !IGNORE_VALUES.has(s);
};

const STOP_WORDS = new Set([
  'and',
  'the',
  'for',
  'with',
  'that',
  'this',
  'from',
  'into',
  'about',
  'like',
  'love',
  'more',
  'some',
  'only',
  'also',
  'make',
  'very',
  'much',
  'none',
  'good',
  'best',
  'life',
  'time',
  'have',
  'been',
  'will',
  'just',
  'things',
  'everything',
]);

const SUBJECT_CANONICAL = [
  { pattern: /^(math|maths|mathematics)$/i, label: 'Mathematics', token: 'mathematics' },
  { pattern: /^(bio|biology)$/i, label: 'Biology', token: 'biology' },
  { pattern: /^(phy|physics)$/i, label: 'Physics', token: 'physics' },
  { pattern: /^(chem|chemistry)$/i, label: 'Chemistry', token: 'chemistry' },
  { pattern: /^(cs|comp\s*sci|computer|computer\s*science)$/i, label: 'Computer Science', token: 'computer science' },
  { pattern: /^(eng|english)$/i, label: 'English', token: 'english' },
  { pattern: /^hindi$/i, label: 'Hindi', token: 'hindi' },
  { pattern: /^(ip|informatics\s*practices)$/i, label: 'Informatics Practices', token: 'informatics practices' },
  { pattern: /^(pe|phe|physical\s*ed|physical\s*education)$/i, label: 'Physical Ed.', token: 'physical education' },
  { pattern: /^pcm$/i, label: 'PCM', token: 'pcm' },
  { pattern: /^pcb$/i, label: 'PCB', token: 'pcb' },
  { pattern: /^(history|hist)$/i, label: 'History', token: 'history' },
  { pattern: /^(geo|geography)$/i, label: 'Geography', token: 'geography' },
  { pattern: /^(eco|economics)$/i, label: 'Economics', token: 'economics' },
];

const normalizeSubjectLabel = (raw) => {
  const s = clean(raw);
  if (!s) return '';
  for (const entry of SUBJECT_CANONICAL) {
    if (entry.pattern.test(s)) return entry.label;
  }
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
};

const normalizeSubjectToken = (raw) => {
  const s = clean(raw).toLowerCase();
  if (!s) return '';
  for (const entry of SUBJECT_CANONICAL) {
    if (entry.pattern.test(s)) return entry.token;
  }
  return s;
};

const tokenizeField = (val, { normalizeSubject = false } = {}) => {
  if (!isMeaningful(val)) return [];
  const raw = clean(val)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s,/&|+.-]/gu, ' ');

  const phrases = raw
    .split(/[,/&|+]+|\band\b/g)
    .map((p) => p.trim())
    .filter((p) => p.length >= 2 && !IGNORE_VALUES.has(p))
    .map((p) => (normalizeSubject ? normalizeSubjectToken(p) : p))
    .filter((p) => p.length >= 3 || (normalizeSubject && p.length >= 2));

  const words = raw
    .split(/[\s,/&|+.-]+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w) && !IGNORE_VALUES.has(w))
    .map((w) => (normalizeSubject ? normalizeSubjectToken(w) : w));

  return [...new Set([...phrases, ...words])];
};

const GOAL_CLUSTERS = [
  {
    key: 'Doctor / Medical',
    label: 'Doctor / Medical',
    emoji: '🩺',
    color: '#199E6A',
    regex: /doctor|mbbs|neet|dermatologist|neurosurgeon|surgeon|medical|physician|dentist/,
  },
  {
    key: 'Engineer / Tech',
    label: 'Engineer / Tech',
    emoji: '⚙️',
    color: '#3B5BFF',
    regex: /engineer|iit|jee|software|developer|cs\b|computer|tech|ai\b|aerospace|robotics/,
  },
  {
    key: 'Civil Services (UPSC)',
    label: 'Civil Services (UPSC)',
    emoji: '🏛️',
    color: '#EAB308',
    regex: /upsc|ias|ips|ifs|civil\s*service|collector|pcs/,
  },
  {
    key: 'Defence / NDA',
    label: 'Defence / NDA',
    emoji: '🎖️',
    color: '#E53E4D',
    regex: /nda|army|navy|air\s*force|defence|defense|officer/,
  },
  {
    key: 'Science & Research',
    label: 'Science & Research',
    emoji: '🔬',
    color: '#A78BFA',
    regex: /scientist|research|isro|nasa|physicist|biotech/,
  },
  {
    key: 'Teaching & Academia',
    label: 'Teaching & Academia',
    emoji: '📚',
    color: '#38BDF8',
    regex: /teacher|professor|lecturer|educator/,
  },
  {
    key: 'Business & Finance',
    label: 'Business & Finance',
    emoji: '💼',
    color: '#F97316',
    regex: /business|entrepreneur|startup|ca\b|finance|mba/,
  },
];

const normalizeGoalCluster = (val) => {
  if (!isMeaningful(val)) return null;
  const s = clean(val).toLowerCase();
  const hit = GOAL_CLUSTERS.find((c) => c.regex.test(s));
  return hit ? hit.key : null;
};

const TEACHER_ALIASES = {
  satyendra: ['sattu'],
  waseem: ['wasim'],
  harshvardhan: ['harsh', 'hv'],
  'sanjay mishra': ['sanjay'],
  'sameer mishra': ['sameer'],
  'raju kumar patel': ['raju'],
  'dinesh kumar yadav': ['dinesh'],
  'mahesh tiwari': ['mahesh'],
  'pooja pal': ['pooja'],
  'arvind yadav': ['arvind'],
  't. singh': ['t singh'],
};

const matchesTeacherName = (teacherName, rawFav) => {
  const fav = clean(rawFav).toLowerCase();
  if (!fav || IGNORE_VALUES.has(fav)) return false;
  const normFav = fav.replace(/\./g, ' ').replace(/\s+/g, ' ');
  const rawName = clean(teacherName).toLowerCase();
  const stripped = rawName.replace(/\b(sir|ma'am|mam|mr|mrs|ms)\b/gi, '').trim();

  const tokens = stripped
    .split(/[\s.]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !['kumar', 'yadav', 'singh', 'patel', 'tiwari', 'mishra'].includes(t));

  for (const [key, extras] of Object.entries(TEACHER_ALIASES)) {
    if (stripped.includes(key)) {
      tokens.push(...extras);
    }
  }

  if (stripped.length >= 3 && normFav.includes(stripped)) return true;
  return tokens.some((tok) => {
    const escaped = tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${escaped}\\b`, 'i').test(normFav);
  });
};

const PULSE_TOPICS = [
  {
    key: 'maggi',
    label: 'Maggi Mentions',
    shortLabel: 'Maggi',
    emoji: '🍜',
    regex: /magg?i|magg?ie/i,
    emptyText: 'No Maggi mentions found yet.',
  },
  {
    key: 'friends',
    label: 'Friends & Squad',
    shortLabel: 'Friends',
    emoji: '👯',
    regex: /\b(friends?|dost|yaar|brothers?|bhai|sisters?|apne|gang|squad)\b/i,
    emptyText: 'No friend mentions found yet.',
  },
  {
    key: 'latenight',
    label: 'Late Night & Prep',
    shortLabel: 'Late Night',
    emoji: '🌙',
    regex: /\b(late\s*night|midnight|night|raat|exam|prep)\b/i,
    emptyText: 'No late-night mentions found yet.',
  },
  {
    key: 'mess',
    label: 'Mess & Hostel Food',
    shortLabel: 'Mess Food',
    emoji: '🍽️',
    regex: /\b(mess|chawal|lai|gulab|jamun|chai|tea|canteen|khana|breakfast|dinner|lunch)\b/i,
    emptyText: 'No mess/food mentions found yet.',
  },
  {
    key: 'sports',
    label: 'Cricket & Games',
    shortLabel: 'Sports',
    emoji: '🏏',
    regex: /\b(cricket|football|badminton|volleyball|games?|sports?|ground|kabaddi)\b/i,
    emptyText: 'No sports mentions found yet.',
  },
  {
    key: 'music',
    label: 'Music & Songs',
    shortLabel: 'Music',
    emoji: '🎵',
    regex: /\b(music|songs?|singing|gaana|guitar|listening)\b/i,
    emptyText: 'No music mentions found yet.',
  },
];

const SQUADS = [
  {
    key: 'cricket',
    label: 'Sports & Cricket',
    emoji: '🏏',
    regex: /\b(cricket|football|badminton|volleyball|basketball|chess|kabaddi|games?|sports?|athletics|running)\b/i,
  },
  {
    key: 'music',
    label: 'Music & Vibes',
    emoji: '🎧',
    regex: /\b(music|songs?|singing|guitar|piano|listening|gaana|rap|concert)\b/i,
  },
  {
    key: 'books',
    label: 'Readers & Writers',
    emoji: '📖',
    regex: /\b(reading|books?|novels?|poetry|poem|writing|story|stories|literature)\b/i,
  },
  {
    key: 'art',
    label: 'Art & Sketching',
    emoji: '🎨',
    regex: /\b(drawing|sketch|sketching|painting|art|craft|design|photography)\b/i,
  },
  {
    key: 'gaming',
    label: 'Gaming & Tech',
    emoji: '🎮',
    regex: /\b(gaming|games|bgmi|pubg|free\s*fire|coding|programming|computer|software|space|aerospace)\b/i,
  },
  {
    key: 'movies',
    label: 'Movies & Series',
    emoji: '🎬',
    regex: /\b(movie|movies|cinema|web\s*series|anime|film|films|netflix)\b/i,
  },
  {
    key: 'medicos',
    label: 'Future Medicos',
    emoji: '🩺',
    regex: /\b(doctor|mbbs|neet|dermatologist|neurosurgeon|medicine|medical|biology)\b/i,
  },
  {
    key: 'engineers',
    label: 'Future Engineers',
    emoji: '⚙️',
    regex: /\b(engineer|iit|jee|software|aerospace|robotics|tech)\b/i,
  },
];

const computePairSimilarity = (a, b, teachers) => {
  const reasons = [];
  let score = 0;

  // 1. Hobbies & Interests overlap
  const aTraits = new Set([
    ...tokenizeField(a.hobbies),
    ...tokenizeField(a.interests),
    ...tokenizeField(a.hidden_talent),
  ]);
  const bTraits = new Set([
    ...tokenizeField(b.hobbies),
    ...tokenizeField(b.interests),
    ...tokenizeField(b.hidden_talent),
  ]);
  const sharedTraits = [...aTraits].filter((t) => bTraits.has(t));
  const cleanTraits = sharedTraits
    .filter((t, _, arr) => !arr.some((other) => other !== t && other.includes(t)))
    .slice(0, 3);

  if (cleanTraits.length > 0) {
    score += Math.min(36, cleanTraits.length * 16);
    cleanTraits.forEach((t) =>
      reasons.push({ type: 'interest', icon: '⚡', label: `Shared interest: ${t}` })
    );
  }

  // 2. Favourite Subject overlap (normalized)
  const aSubj = tokenizeField(a.favourite_subject, { normalizeSubject: true });
  const bSubj = tokenizeField(b.favourite_subject, { normalizeSubject: true });
  const sharedSubj = aSubj.find((s) => bSubj.includes(s));
  if (sharedSubj) {
    score += 18;
    reasons.push({
      type: 'subject',
      icon: '📚',
      label: `Both love ${normalizeSubjectLabel(sharedSubj)}`,
    });
  }

  // 3. Future Goal cluster or exact match
  const aGoalCluster = normalizeGoalCluster(a.future_goal);
  const bGoalCluster = normalizeGoalCluster(b.future_goal);
  if (aGoalCluster && aGoalCluster === bGoalCluster) {
    score += 20;
    reasons.push({ type: 'goal', icon: '🎯', label: `Goal: ${aGoalCluster}` });
  } else if (
    isMeaningful(a.future_goal) &&
    isMeaningful(b.future_goal) &&
    clean(a.future_goal).toLowerCase() === clean(b.future_goal).toLowerCase()
  ) {
    score += 20;
    reasons.push({ type: 'goal', icon: '🎯', label: `Same goal: ${clean(a.future_goal)}` });
  }

  // 4. Shared Favourite Teacher
  if (isMeaningful(a.favourite_teacher) && isMeaningful(b.favourite_teacher)) {
    const matchedTeacher = teachers.find(
      (t) =>
        matchesTeacherName(t.name, a.favourite_teacher) &&
        matchesTeacherName(t.name, b.favourite_teacher)
    );
    if (matchedTeacher) {
      score += 16;
      reasons.push({ type: 'mentor', icon: '🧑‍🏫', label: `Both admire ${matchedTeacher.name}` });
    }
  }

  // 5. Same Book / Movie / Song
  const mediaPairs = [
    ['favourite_movie', 'Same movie', '🎬'],
    ['favourite_book', 'Same book', '📖'],
    ['favourite_song', 'Same song', '🎧'],
  ];
  for (const [field, label, icon] of mediaPairs) {
    if (isMeaningful(a[field]) && isMeaningful(b[field])) {
      const av = clean(a[field]).toLowerCase();
      const bv = clean(b[field]).toLowerCase();
      if (av === bv || (av.length >= 5 && bv.length >= 5 && (av.includes(bv) || bv.includes(av)))) {
        score += 22;
        reasons.push({ type: 'media', icon, label: `${label}: ${clean(a[field])}` });
      }
    }
  }

  // Only add House & Stream context if they already share at least one real signal
  if (score > 0) {
    if (clean(a.house) && clean(a.house).toLowerCase() === clean(b.house).toLowerCase()) {
      score += 10;
      reasons.push({ type: 'house', icon: '🏠', label: `${clean(a.house)} House` });
    }
    if (clean(a.section) && clean(a.section).toLowerCase() === clean(b.section).toLowerCase()) {
      score += 8;
      reasons.push({ type: 'stream', icon: '📐', label: `XII ${clean(a.section)}` });
    }
  }

  const pct = Math.min(99, Math.max(0, Math.round(score)));
  return { score: pct, reasons };
};

const PROFILE_FIELDS = [
  ['bio', 'Bio'],
  ['hobbies', 'Hobbies'],
  ['interests', 'Interests'],
  ['favourite_subject', 'Favourite Subject'],
  ['favourite_book', 'Favourite Book'],
  ['favourite_movie', 'Favourite Movie'],
  ['favourite_song', 'Favourite Song'],
  ['future_goal', 'Future Goal'],
  ['favourite_teacher', 'Favourite Teacher'],
  ['favourite_jnv_memory', 'JNV Memory'],
  ['navodaya_means', 'Navodaya Means'],
];

const studentRichnessCount = (s) =>
  PROFILE_FIELDS.filter(([field]) => isMeaningful(s?.[field])).length;

const getCompatibilityVerdict = (score) => {
  if (score >= 72) return { title: 'Cosmic Twins', tone: 'gold' };
  if (score >= 48) return { title: 'Kindred Spirits', tone: 'mint' };
  if (score >= 25) return { title: 'Good Wavelength', tone: 'indigo' };
  if (score > 0) return { title: 'Distinct Paths', tone: 'muted' };
  return { title: 'Fresh Perspectives', tone: 'muted' };
};

const sharesFieldSignal = (a, b, field, teachers) => {
  const va = clean(a?.[field]);
  const vb = clean(b?.[field]);
  if (!isMeaningful(va) || !isMeaningful(vb)) return false;
  if (field === 'favourite_subject') {
    const sa = tokenizeField(va, { normalizeSubject: true });
    const sb = tokenizeField(vb, { normalizeSubject: true });
    return sa.some((t) => sb.includes(t));
  }
  if (field === 'future_goal') {
    const ga = normalizeGoalCluster(va);
    const gb = normalizeGoalCluster(vb);
    return Boolean((ga && ga === gb) || va.toLowerCase() === vb.toLowerCase());
  }
  if (field === 'favourite_teacher') {
    return teachers.some(
      (t) => matchesTeacherName(t.name, va) && matchesTeacherName(t.name, vb)
    );
  }
  if (field === 'hobbies') {
    const ha = new Set([...tokenizeField(a.hobbies), ...tokenizeField(a.interests)]);
    const hb = new Set([...tokenizeField(b.hobbies), ...tokenizeField(b.interests)]);
    return [...ha].some((t) => hb.has(t));
  }
  const la = va.toLowerCase();
  const lb = vb.toLowerCase();
  return la === lb || (la.length >= 5 && lb.length >= 5 && (la.includes(lb) || lb.includes(la)));
};

/* =========================================================
   Bespoke Visual Sub-Components
   ========================================================= */

function Avatar({ person, size = 'md', brokenAvatars, onMarkBroken, showHouseRing = true }) {
  const key = String(person?.id ?? person?.name ?? 'x');
  const pfp = !brokenAvatars[key] ? getPhotoUrl(person) : null;
  const houseColor = showHouseRing && person?.house ? getHouseColor(person.house) : null;
  const fallbackBadge = person?.['pfp emoji'] || person?.qt_emoji || getInitials(person?.name);

  return (
    <span
      className={`ins-av ins-av-${size} ${houseColor ? 'has-ring' : ''}`}
      style={houseColor ? { '--ring-color': houseColor } : undefined}
    >
      {pfp ? (
        <img
          src={pfp}
          alt=""
          loading="lazy"
          onError={() => onMarkBroken(key)}
        />
      ) : (
        <span>{fallbackBadge}</span>
      )}
    </span>
  );
}

function ScoreRing({ score, size = 50, strokeWidth = 4.5 }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;
  const tier = clamped >= 70 ? 'gold' : clamped >= 45 ? 'mint' : 'indigo';

  return (
    <div
      className={`ins-ring ins-ring-${tier}`}
      style={{ width: size, height: size }}
      aria-label={`${clamped}% similarity`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          className="ins-ring-bg"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
        />
        <circle
          className="ins-ring-fg"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="ins-ring-val">
        {clamped}
        <small>%</small>
      </span>
    </div>
  );
}

function HouseDonut({ houseCounts, total, activeHouse, onHoverHouse }) {
  const size = 164;
  const strokeWidth = 22;
  const center = size / 2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const activeData = activeHouse ? houseCounts.find((h) => h.name === activeHouse) : null;
  const activeShare =
    activeData && total ? Math.round((activeData.count / total) * 100) : null;

  let cumulativeFraction = 0;
  const nonZeroHouses = houseCounts.filter((h) => h.count > 0);
  const gapPx = nonZeroHouses.length > 1 ? 4 : 0;

  return (
    <div className="ins-donut-wrap">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="ins-donut-svg"
        role="img"
        aria-label="House distribution donut chart"
      >
        <circle
          className="ins-donut-track"
          cx={center}
          cy={center}
          r={radius}
          strokeWidth={strokeWidth}
        />
        {total > 0 &&
          houseCounts.map((h) => {
            if (h.count <= 0) return null;
            const fraction = h.count / total;
            const segLen = Math.max(2, fraction * circumference - gapPx);
            const dashOffset = -cumulativeFraction * circumference;
            cumulativeFraction += fraction;
            const isDimmed = activeHouse && activeHouse !== h.name;

            return (
              <circle
                key={h.name}
                className={`ins-donut-seg ${isDimmed ? 'is-dim' : ''}`}
                cx={center}
                cy={center}
                r={radius}
                strokeWidth={activeHouse === h.name ? strokeWidth + 3 : strokeWidth}
                stroke={h.color}
                strokeDasharray={`${segLen} ${circumference}`}
                strokeDashoffset={dashOffset}
                transform={`rotate(-90 ${center} ${center})`}
                onMouseEnter={() => onHoverHouse(h.name)}
                onMouseLeave={() => onHoverHouse(null)}
                onClick={() => onHoverHouse(activeHouse === h.name ? null : h.name)}
              />
            );
          })}
      </svg>
      <div className="ins-donut-center">
        {activeData ? (
          <>
            <strong style={{ color: activeData.color }}>{activeShare}%</strong>
            <span>{activeData.name}</span>
            <small>{activeData.count} students</small>
          </>
        ) : (
          <>
            <strong>{total}</strong>
            <span>Total Batch</span>
            <small>4 Houses</small>
          </>
        )}
      </div>
    </div>
  );
}

function HighlightedText({ text, regex }) {
  const segments = useMemo(() => highlightTextSegments(text, regex), [text, regex]);
  return (
    <>
      {segments.map((seg, i) =>
        seg.matched ? (
          <mark key={i} className="ins-mark">
            {seg.text}
          </mark>
        ) : (
          <React.Fragment key={i}>{seg.text}</React.Fragment>
        )
      )}
    </>
  );
}

/* =========================================================
   Main Exclusive Insights Page
   ========================================================= */

const CHAPTERS = [
  { id: 'ins-pulse', num: '01', label: 'Pulse' },
  { id: 'ins-similarity', num: '02', label: 'Kindred' },
  { id: 'ins-spotlight', num: '03', label: 'Spotlight' },
  { id: 'ins-wrapped', num: '04', label: 'Wrapped' },
];

export default function ExclusiveInsights({
  currentUser,
  students = [],
  teachers = [],
  submissions = [],
  likes = [],
  vibes = [],
  nicknames = [],
  notes = [],
  confessions = [],
  unreadInboxCount = 0,
  onOpenProfile,
  onOpenTeacherProfile,
  onOpenWriteStudio,
  onOpenInbox,
  onBack,
}) {
  const isTeacher = Boolean(currentUser?.isTeacher);

  const [activeChapter, setActiveChapter] = useState('ins-pulse');
  const [activeTopic, setActiveTopic] = useState('maggi');
  const [pulseHouseFilter, setPulseHouseFilter] = useState('all');
  const [showAllQuotes, setShowAllQuotes] = useState(false);
  const [expandedQuotes, setExpandedQuotes] = useState({});
  const [showConfessionsPeek, setShowConfessionsPeek] = useState(false);

  const [simMode, setSimMode] = useState(isTeacher ? 'pairs' : 'mine');
  const [activeSquad, setActiveSquad] = useState('cricket');
  const [squadHouseFilter, setSquadHouseFilter] = useState('all');
  const [showAllPairs, setShowAllPairs] = useState(false);
  const [compareAId, setCompareAId] = useState('');
  const [compareBId, setCompareBId] = useState('');

  const [topTab, setTopTab] = useState('overall');
  const [hoveredHouse, setHoveredHouse] = useState(null);
  const [brokenAvatars, setBrokenAvatars] = useState({});

  const sectionRefs = useRef({});

  const markAvatarBroken = (key) => {
    setBrokenAvatars((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  // Scroll-spy for the chapter jump bar
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveChapter(visible[0].target.id);
        }
      },
      { rootMargin: '-120px 0px -55% 0px', threshold: [0.05, 0.2, 0.4] }
    );
    CHAPTERS.forEach((ch) => {
      const el = sectionRefs.current[ch.id];
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const jumpToChapter = (id) => {
    setActiveChapter(id);
    const el = sectionRefs.current[id];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // 1. Batch Wrapped Core Stats & Ambition Clusters
  const wrapped = useMemo(() => {
    const total = students.length;
    const maths = students.filter((s) => clean(s.section).toLowerCase() === 'maths').length;
    const bio = students.filter((s) => clean(s.section).toLowerCase() === 'bio').length;
    const otherStream = Math.max(0, total - maths - bio);

    const houseCounts = HOUSE_NAMES.map((h) => ({
      name: h,
      color: HOUSE_META[h].color,
      count: students.filter((s) => clean(s.house).toLowerCase() === h.toLowerCase()).length,
    }));
    const maxHouse = Math.max(1, ...houseCounts.map((h) => h.count));

    const goalClusterMap = new Map();
    let otherGoalsCount = 0;
    students.forEach((s) => {
      if (!isMeaningful(s.future_goal)) return;
      const cluster = normalizeGoalCluster(s.future_goal);
      if (cluster) {
        goalClusterMap.set(cluster, (goalClusterMap.get(cluster) || 0) + 1);
      } else {
        otherGoalsCount += 1;
      }
    });

    const goalClusters = GOAL_CLUSTERS.map((c) => ({
      ...c,
      count: goalClusterMap.get(c.key) || 0,
    }))
      .filter((c) => c.count > 0)
      .sort((a, b) => b.count - a.count);

    if (otherGoalsCount > 0) {
      goalClusters.push({
        key: 'Other Dreams',
        label: 'Unique Paths',
        emoji: '🌟',
        color: '#9AA2C8',
        count: otherGoalsCount,
      });
    }

    const vibeCounts = { heart: 0, sparkle: 0, rocket: 0, noodle: 0 };
    const vibesByTarget = new Map();
    vibes.forEach((v) => {
      if (v.vibe_key in vibeCounts) vibeCounts[v.vibe_key] += 1;
      const k = String(v.target_student_id);
      vibesByTarget.set(k, (vibesByTarget.get(k) || 0) + 1);
    });

    const likesByTarget = new Map();
    likes.forEach((l) => {
      const k = String(l.target_student_id);
      likesByTarget.set(k, (likesByTarget.get(k) || 0) + 1);
    });

    const completedProfiles = students.filter((s) => studentRichnessCount(s) >= 5).length;
    const richPct = total ? Math.round((completedProfiles / total) * 100) : 0;

    return {
      total,
      maths,
      bio,
      otherStream,
      mathsPct: total ? Math.round((maths / total) * 100) : 0,
      bioPct: total ? Math.round((bio / total) * 100) : 0,
      houseCounts,
      maxHouse,
      goalClusters,
      maxGoalCount: Math.max(1, ...goalClusters.map((g) => g.count)),
      vibeCounts,
      totalVibes: vibes.length,
      totalInteractions: vibes.length + likes.length,
      vibesByTarget,
      likesByTarget,
      completedProfiles,
      richPct,
    };
  }, [students, vibes, likes]);

  // 2. Campus Pulse & Maggi Index
  const pulseData = useMemo(() => {
    const diaryFields = [
      ['favourite_jnv_memory', 'Memory'],
      ['navodaya_means', 'Navodaya means'],
      ['what_i_will_miss', 'Will miss'],
      ['how_jnv_changed_me', 'How JNV changed me'],
      ['hidden_talent', 'Hidden talent'],
      ['bio', 'Bio'],
    ];

    const byTopic = {};
    let maxMentions = 1;

    for (const topic of PULSE_TOPICS) {
      const hits = [];
      students.forEach((s) => {
        for (const [field, label] of diaryFields) {
          const text = clean(s[field]);
          if (text && topic.regex.test(text)) {
            hits.push({
              student: s,
              fieldLabel: label,
              text,
            });
            break;
          }
        }
      });

      const confessionMatches = confessions.filter(
        (c) => topic.regex.test(clean(c.title)) || topic.regex.test(clean(c.message))
      );

      const totalMentions = hits.length + confessionMatches.length;
      if (totalMentions > maxMentions) maxMentions = totalMentions;

      byTopic[topic.key] = {
        ...topic,
        hits,
        confessionMatches,
        confessionHits: confessionMatches.length,
        totalMentions,
      };
    }

    return { byTopic, maxMentions };
  }, [students, confessions]);

  const currentTopicData = pulseData.byTopic[activeTopic] || pulseData.byTopic.maggi;

  const filteredPulseHits = useMemo(() => {
    if (!currentTopicData) return [];
    if (pulseHouseFilter === 'all') return currentTopicData.hits;
    return currentTopicData.hits.filter(
      (h) => getHouseKey(h.student.house) === pulseHouseFilter
    );
  }, [currentTopicData, pulseHouseFilter]);

  // 3. Kindred Minds / Similarity Engine
  const similarityData = useMemo(() => {
    const richStudents = students.filter((s) => studentRichnessCount(s) >= 2);
    const me =
      !isTeacher && currentUser
        ? students.find((s) => String(s.id) === String(currentUser.id)) || currentUser
        : null;

    let myMatches = [];
    if (me) {
      myMatches = richStudents
        .filter((s) => String(s.id) !== String(me.id))
        .map((other) => {
          const { score, reasons } = computePairSimilarity(me, other, teachers);
          return { person: other, score, reasons };
        })
        .filter((m) => m.score >= 16 && m.reasons.length > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 8);
    }

    const pairs = [];
    for (let i = 0; i < richStudents.length; i += 1) {
      for (let j = i + 1; j < richStudents.length; j += 1) {
        const a = richStudents[i];
        const b = richStudents[j];
        const { score, reasons } = computePairSimilarity(a, b, teachers);
        if (score >= 28 && reasons.length >= 2) {
          pairs.push({ a, b, score, reasons });
        }
      }
    }
    pairs.sort((x, y) => y.score - x.score);

    const squads = SQUADS.map((sq) => {
      const members = students.filter((s) => {
        const hay = [
          s.hobbies,
          s.interests,
          s.future_goal,
          s.favourite_subject,
          s.hidden_talent,
        ]
          .map(clean)
          .join(' ');
        return hay && sq.regex.test(hay);
      });
      return { ...sq, members };
    });

    const missingFields = me
      ? PROFILE_FIELDS.filter(([f]) => !isMeaningful(me[f]))
          .slice(0, 5)
          .map(([, label]) => label)
      : [];

    return {
      me,
      myMatches,
      topPairs: pairs.slice(0, 12),
      squads,
      myRichness: me ? studentRichnessCount(me) : 0,
      missingFields,
    };
  }, [students, teachers, currentUser, isTeacher]);

  const effectiveSimMode = isTeacher && simMode === 'mine' ? 'pairs' : simMode;

  // Compare Two Lab resolved students
  const effectiveCompareAId = useMemo(() => {
    if (compareAId && students.some((s) => String(s.id) === String(compareAId))) {
      return compareAId;
    }
    if (!isTeacher && currentUser?.id && students.some((s) => String(s.id) === String(currentUser.id))) {
      return String(currentUser.id);
    }
    return students[0] ? String(students[0].id) : '';
  }, [compareAId, students, currentUser, isTeacher]);

  const effectiveCompareBId = useMemo(() => {
    if (
      compareBId &&
      compareBId !== effectiveCompareAId &&
      students.some((s) => String(s.id) === String(compareBId))
    ) {
      return compareBId;
    }
    if (!isTeacher && similarityData.myMatches[0]?.person?.id) {
      const topId = String(similarityData.myMatches[0].person.id);
      if (topId !== effectiveCompareAId) return topId;
    }
    const alt = students.find((s) => String(s.id) !== effectiveCompareAId);
    return alt ? String(alt.id) : effectiveCompareAId;
  }, [compareBId, effectiveCompareAId, students, isTeacher, similarityData.myMatches]);

  const compareResult = useMemo(() => {
    const a = students.find((s) => String(s.id) === String(effectiveCompareAId));
    const b = students.find((s) => String(s.id) === String(effectiveCompareBId));
    if (!a || !b || String(a.id) === String(b.id)) return null;
    const { score, reasons } = computePairSimilarity(a, b, teachers);
    return { a, b, score, reasons, verdict: getCompatibilityVerdict(score) };
  }, [students, effectiveCompareAId, effectiveCompareBId, teachers]);

  const pickRandomComparePair = () => {
    if (students.length < 2) return;
    const idxA = Math.floor(Math.random() * students.length);
    let idxB = Math.floor(Math.random() * (students.length - 1));
    if (idxB >= idxA) idxB += 1;
    setCompareAId(String(students[idxA].id));
    setCompareBId(String(students[idxB].id));
  };

  // 4. Mentor Shoutout Leaderboard & Top Subjects
  const leaderboards = useMemo(() => {
    const mentorCounts = teachers
      .map((t) => {
        const fans = students.filter((s) => matchesTeacherName(t.name, s.favourite_teacher));
        return { teacher: t, count: fans.length, fans };
      })
      .filter((m) => m.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const maxMentorCount = Math.max(1, ...mentorCounts.map((m) => m.count));

    const subjectCounts = new Map();
    students.forEach((s) => {
      const raw = clean(s.favourite_subject);
      if (!isMeaningful(raw)) return;
      const seenForStudent = new Set();
      raw
        .split(/[,/&]+|\band\b/i)
        .map((p) => p.trim())
        .filter((p) => p.length >= 2 && !IGNORE_VALUES.has(p.toLowerCase()))
        .forEach((sub) => {
          const norm = normalizeSubjectLabel(sub);
          if (norm && !seenForStudent.has(norm)) {
            seenForStudent.add(norm);
            subjectCounts.set(norm, (subjectCounts.get(norm) || 0) + 1);
          }
        });
    });

    const topSubjects = [...subjectCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, count]) => ({ name, count }));

    return { mentorCounts, maxMentorCount, topSubjects };
  }, [students, teachers]);

  // 5. Top Profiles Leaderboard
  const topProfiles = useMemo(() => {
    const nickCounts = new Map();
    nicknames.forEach((n) => {
      const k = String(n.target_student_id);
      nickCounts.set(k, (nickCounts.get(k) || 0) + 1);
    });

    const noteCounts = new Map();
    notes.forEach((n) => {
      const k = String(n.target_student_id);
      noteCounts.set(k, (noteCounts.get(k) || 0) + 1);
    });

    const enriched = students.map((s) => {
      const k = String(s.id);
      const likeCount = wrapped.likesByTarget.get(k) || 0;
      const vibeCount = wrapped.vibesByTarget.get(k) || 0;
      const nickCount = nickCounts.get(k) || 0;
      const noteCount = noteCounts.get(k) || 0;
      const score = likeCount * 4 + vibeCount + nickCount * 2 + noteCount * 2;
      return {
        person: s,
        likeCount,
        vibeCount,
        nickCount,
        noteCount,
        score,
      };
    });

    const makeBoard = (filterFn, sortFn) => {
      const sorted = [...enriched].filter(filterFn).sort(sortFn);
      const myRankIdx =
        !isTeacher && currentUser
          ? sorted.findIndex((x) => String(x.person.id) === String(currentUser.id))
          : -1;
      return {
        items: sorted.slice(0, 8),
        myStanding:
          myRankIdx >= 0
            ? { rank: myRankIdx + 1, totalRanked: sorted.length, entry: sorted[myRankIdx] }
            : null,
      };
    };

    return {
      overall: makeBoard(
        (x) => x.score > 0,
        (a, b) => b.score - a.score || b.likeCount - a.likeCount
      ),
      likes: makeBoard(
        (x) => x.likeCount > 0,
        (a, b) => b.likeCount - a.likeCount || b.vibeCount - a.vibeCount
      ),
      vibes: makeBoard(
        (x) => x.vibeCount > 0,
        (a, b) => b.vibeCount - a.vibeCount || b.likeCount - a.likeCount
      ),
      nicknames: makeBoard(
        (x) => x.nickCount > 0,
        (a, b) => b.nickCount - a.nickCount || b.likeCount - a.likeCount
      ),
      notes: makeBoard(
        (x) => x.noteCount > 0,
        (a, b) => b.noteCount - a.noteCount || b.likeCount - a.likeCount
      ),
    };
  }, [students, nicknames, notes, wrapped.likesByTarget, wrapped.vibesByTarget, isTeacher, currentUser]);

  const activeBoard = topProfiles[topTab] || topProfiles.overall;
  const activeTopList = activeBoard.items;
  const hasPodium = activeTopList.length >= 3;
  const podiumEntries = hasPodium ? activeTopList.slice(0, 3) : [];
  const runnerUpEntries = hasPodium ? activeTopList.slice(3) : activeTopList;

  const currentSquadData =
    similarityData.squads.find((s) => s.key === activeSquad) || similarityData.squads[0];

  const filteredSquadMembers = useMemo(() => {
    if (!currentSquadData) return [];
    if (squadHouseFilter === 'all') return currentSquadData.members;
    return currentSquadData.members.filter(
      (m) => getHouseKey(m.house) === squadHouseFilter
    );
  }, [currentSquadData, squadHouseFilter]);

  const getPrimaryTopMetric = (entry) => {
    if (topTab === 'likes') return `${entry.likeCount} likes`;
    if (topTab === 'vibes') return `${entry.vibeCount} vibes`;
    if (topTab === 'nicknames') return `${entry.nickCount} titles`;
    if (topTab === 'notes') return `${entry.noteCount} notes`;
    return `${entry.score} pts`;
  };

  return (
    <main className="wrap page exclusive-page">
      {/* Top Workspace Navigation */}
      <div className="ins-topbar">
        <a
          href="#top"
          className="ins-back-btn"
          onClick={(e) => {
            e.preventDefault();
            onBack();
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          <span>Back</span>
        </a>

        <div className="ins-mode-switch" role="navigation" aria-label="Switch workspace">
          <button
            type="button"
            className="ins-ms-pill"
            onClick={() => onOpenWriteStudio?.()}
          >
            ✍️ Write &amp; Edit
          </button>
          <span className="ins-ms-pill on" aria-current="page">
            ✨ Exclusive
          </span>
          <button
            type="button"
            className="ins-ms-pill"
            onClick={() => onOpenInbox?.()}
          >
            📩 Inbox
            {unreadInboxCount > 0 && <b className="ins-unread-count">{unreadInboxCount}</b>}
          </button>
        </div>
      </div>

      {/* Editorial Masthead Hero */}
      <section className="ins-masthead">
        <div className="ins-masthead-glow" aria-hidden="true" />
        <div className="ins-masthead-top">
          <span className="ins-live-badge">
            <i className="ins-live-dot" aria-hidden="true" />
            Batch Intelligence · 2025–27
          </span>
          <span className="ins-margin-hand">decoded live from the chronicle</span>
        </div>

        <h2 className="ins-hero-title">Inside The Chronicle</h2>
        <p className="ins-hero-sub">
          Patterns, obsessions, kindred spirits, and milestones decoded from{' '}
          <strong>{wrapped.total}</strong> classmates, <strong>{teachers.length}</strong> mentors,{' '}
          <strong>{submissions.length}</strong> published works, and{' '}
          <strong>{wrapped.totalInteractions}</strong> reactions.
        </p>

        <div className="ins-kpi-grid">
          {/* KPI 1: Roster & Stream Split */}
          <div className="ins-kpi-card">
            <div className="ins-kpi-head">
              <span className="ins-kpi-label">Batch Roster</span>
              <span className="ins-kpi-ico" aria-hidden="true">🎓</span>
            </div>
            <strong className="ins-kpi-num">{wrapped.total}</strong>
            <div className="ins-split-bar" aria-label={`Maths ${wrapped.maths}, Bio ${wrapped.bio}`}>
              <span
                className="ins-split-a"
                style={{ width: `${wrapped.total ? (wrapped.maths / wrapped.total) * 100 : 50}%` }}
              />
              <span
                className="ins-split-b"
                style={{ width: `${wrapped.total ? (wrapped.bio / wrapped.total) * 100 : 50}%` }}
              />
            </div>
            <div className="ins-kpi-foot">
              <span><i className="dot-a" /> Maths {wrapped.maths}</span>
              <span><i className="dot-b" /> Bio {wrapped.bio}</span>
            </div>
          </div>

          {/* KPI 2: Maggi Index */}
          <div className="ins-kpi-card">
            <div className="ins-kpi-head">
              <span className="ins-kpi-label">Maggi Index</span>
              <span className="ins-kpi-ico" aria-hidden="true">🍜</span>
            </div>
            <strong className="ins-kpi-num ins-gold-num">
              {pulseData.byTopic.maggi?.totalMentions || 0}×
            </strong>
            <p className="ins-kpi-desc">
              {pulseData.byTopic.maggi?.confessionHits > 0
                ? `${pulseData.byTopic.maggi.hits.length} diaries + ${pulseData.byTopic.maggi.confessionHits} confessions`
                : 'Confirmed midnight hostel fuel'}
            </p>
          </div>

          {/* KPI 3: Cosmic Reactions */}
          <div className="ins-kpi-card">
            <div className="ins-kpi-head">
              <span className="ins-kpi-label">Cosmic Reactions</span>
              <span className="ins-kpi-ico" aria-hidden="true">✨</span>
            </div>
            <strong className="ins-kpi-num">{wrapped.totalInteractions}</strong>
            <div className="ins-kpi-foot">
              <span>💙 {likes.length} hearts</span>
              <span>✨ {vibes.length} vibes</span>
            </div>
          </div>

          {/* KPI 4: Rich Profiles Ring */}
          <div className="ins-kpi-card ins-kpi-ring-card">
            <div className="ins-kpi-ring-copy">
              <span className="ins-kpi-label">Rich Cards</span>
              <strong className="ins-kpi-num">
                {wrapped.completedProfiles}
                <small>/{wrapped.total}</small>
              </strong>
              <span className="ins-kpi-desc">5+ sections filled</span>
            </div>
            <ScoreRing score={wrapped.richPct} size={54} strokeWidth={5} />
          </div>
        </div>
      </section>

      {/* Sticky Chapter Jump Bar */}
      <nav className="ins-jump-rail" aria-label="Insights sections">
        {CHAPTERS.map((ch) => (
          <button
            key={ch.id}
            type="button"
            className={`ins-jump-pill ${activeChapter === ch.id ? 'on' : ''}`}
            onClick={() => jumpToChapter(ch.id)}
          >
            <b>{ch.num}</b>
            <span>{ch.label}</span>
          </button>
        ))}
      </nav>

      {/* =========================================================
          SECTION 01: Batch Pulse & Campus Obsessions
         ========================================================= */}
      <section
        id="ins-pulse"
        ref={(el) => { sectionRefs.current['ins-pulse'] = el; }}
        className="ins-sec"
      >
        <div className="ins-sec-head">
          <div className="ins-sec-kicker">
            <span className="ins-badge">01 · Batch Pulse</span>
            <span className="ins-sec-meta">Memories &amp; Diaries Scanner</span>
          </div>
          <h3>Maggi Mentions &amp; Campus Obsessions</h3>
          <p className="sub">
            Scanning everyone’s Navodaya memories, diaries, and hostel confessions for what defined life here.
          </p>
        </div>

        {/* Visual Pulse Frequency Selector Grid */}
        <div className="ins-pulse-grid" role="tablist" aria-label="Campus pulse topics">
          {PULSE_TOPICS.map((t) => {
            const data = pulseData.byTopic[t.key];
            const count = data?.totalMentions || 0;
            const barPct = Math.max(8, Math.round((count / pulseData.maxMentions) * 100));
            const isSelected = activeTopic === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                className={`ins-pulse-tile ${isSelected ? 'on' : ''}`}
                onClick={() => {
                  setActiveTopic(t.key);
                  setShowAllQuotes(false);
                  setShowConfessionsPeek(false);
                }}
              >
                <div className="ins-pulse-tile-top">
                  <span className="ins-pulse-em" aria-hidden="true">{t.emoji}</span>
                  <strong className="ins-pulse-count">{count}</strong>
                </div>
                <span className="ins-pulse-lbl">{t.label}</span>
                <span className="ins-pulse-bar" aria-hidden="true">
                  <i style={{ width: `${count === 0 ? 0 : barPct}%` }} />
                </span>
              </button>
            );
          })}
        </div>

        <div className="ins-surface">
          <div className="ins-panel-head">
            <div className="ins-panel-title">
              <span className="ins-panel-em">{currentTopicData.emoji}</span>
              <div>
                <strong>{currentTopicData.label}</strong>
                <small>
                  {filteredPulseHits.length} diary excerpt{filteredPulseHits.length === 1 ? '' : 's'}
                  {pulseHouseFilter !== 'all' ? ` in ${pulseHouseFilter}` : ''}
                </small>
              </div>
            </div>

            <div className="ins-filter-chips" role="group" aria-label="Filter quotes by house">
              <button
                type="button"
                className={`ins-mini-pill ${pulseHouseFilter === 'all' ? 'on' : ''}`}
                onClick={() => setPulseHouseFilter('all')}
              >
                All
              </button>
              {HOUSE_NAMES.map((h) => (
                <button
                  key={h}
                  type="button"
                  className={`ins-mini-pill ${pulseHouseFilter === h ? 'on' : ''}`}
                  onClick={() => setPulseHouseFilter(h)}
                >
                  <i className="ins-dot" style={{ background: HOUSE_META[h].color }} />
                  {HOUSE_META[h].short}
                </button>
              ))}
            </div>
          </div>

          {/* Anonymous Confession Whispers Strip */}
          {currentTopicData.confessionHits > 0 && (
            <div className="ins-whispers-box">
              <button
                type="button"
                className="ins-whispers-toggle"
                aria-expanded={showConfessionsPeek}
                onClick={() => setShowConfessionsPeek((v) => !v)}
              >
                <span>
                  🤫 <strong>+{currentTopicData.confessionHits}</strong> anonymous confession
                  {currentTopicData.confessionHits === 1 ? '' : 's'} mention{' '}
                  <em>{currentTopicData.shortLabel.toLowerCase()}</em>
                </span>
                <span className="ins-whispers-cta">
                  {showConfessionsPeek ? 'Hide whispers ↑' : 'Peek whispers ↓'}
                </span>
              </button>
              {showConfessionsPeek && (
                <div className="ins-whispers-list">
                  {currentTopicData.confessionMatches.slice(0, 4).map((c, idx) => (
                    <div className="ins-whisper-item" key={c.id || idx}>
                      {clean(c.title) && (
                        <strong>
                          <HighlightedText text={c.title} regex={currentTopicData.regex} />
                        </strong>
                      )}
                      {clean(c.message) && (
                        <p>
                          “<HighlightedText text={truncateWords(c.message, 32).preview} regex={currentTopicData.regex} />”
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {filteredPulseHits.length === 0 ? (
            <div className="ins-empty-box">
              <span aria-hidden="true">{currentTopicData.emoji}</span>
              <p>
                {pulseHouseFilter === 'all'
                  ? currentTopicData.emptyText
                  : `No ${currentTopicData.shortLabel} mentions in ${pulseHouseFilter} House yet.`}
              </p>
            </div>
          ) : (
            <>
              <div className="ins-quote-grid">
                {(showAllQuotes ? filteredPulseHits : filteredPulseHits.slice(0, 6)).map(
                  (hit, idx) => {
                    const qKey = `${activeTopic}-${hit.student.id}-${idx}`;
                    const { isLong, preview } = truncateWords(hit.text, 44);
                    const isExpanded = Boolean(expandedQuotes[qKey]);
                    const displayText = isLong && !isExpanded ? preview : hit.text;
                    const houseColor = getHouseColor(hit.student.house);

                    return (
                      <article
                        className="ins-quote-card"
                        key={qKey}
                        style={{ '--q-accent': houseColor }}
                      >
                        <span className="ins-quote-mark-bg" aria-hidden="true">“</span>
                        <p className="ins-quote-body">
                          “<HighlightedText text={displayText} regex={currentTopicData.regex} />”
                        </p>
                        {isLong && (
                          <button
                            type="button"
                            className="ins-text-btn"
                            onClick={() =>
                              setExpandedQuotes((prev) => ({ ...prev, [qKey]: !prev[qKey] }))
                            }
                          >
                            {isExpanded ? 'Show less ↑' : 'Read full memory ↓'}
                          </button>
                        )}
                        <div className="ins-quote-foot">
                          <button
                            type="button"
                            className="ins-person-chip"
                            onClick={() => onOpenProfile(hit.student)}
                          >
                            <Avatar
                              person={hit.student}
                              size="sm"
                              brokenAvatars={brokenAvatars}
                              onMarkBroken={markAvatarBroken}
                            />
                            <span className="ins-person-meta">
                              <b>{hit.student.name}</b>
                              <small>
                                {[hit.student.house, hit.fieldLabel].filter(Boolean).join(' · ')}
                              </small>
                            </span>
                            <span className="ins-chip-arrow" aria-hidden="true">↗</span>
                          </button>
                        </div>
                      </article>
                    );
                  }
                )}
              </div>

              {filteredPulseHits.length > 6 && (
                <div className="ins-load-more">
                  <button
                    type="button"
                    className="ins-ghost-btn"
                    onClick={() => setShowAllQuotes((v) => !v)}
                  >
                    {showAllQuotes
                      ? 'Show fewer mentions'
                      : `Reveal all ${filteredPulseHits.length} mentions`}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* =========================================================
          SECTION 02: Kindred Minds & Compatibility Lab
         ========================================================= */}
      <section
        id="ins-similarity"
        ref={(el) => { sectionRefs.current['ins-similarity'] = el; }}
        className="ins-sec"
      >
        <div className="ins-sec-head">
          <div className="ins-sec-kicker">
            <span className="ins-badge">02 · Kindred Minds</span>
            <span className="ins-sec-meta">Compatibility Engine</span>
          </div>
          <h3>People With Similarity</h3>
          <p className="sub">
            Comparing hobbies, subjects, books, movies, songs, future goals, and favourite teachers across the batch.
          </p>
        </div>

        <div className="ins-subtabs" role="tablist" aria-label="Similarity views">
          {!isTeacher && (
            <button
              type="button"
              role="tab"
              aria-selected={effectiveSimMode === 'mine'}
              className={`ins-tab-pill ${effectiveSimMode === 'mine' ? 'on' : ''}`}
              onClick={() => setSimMode('mine')}
            >
              ✨ Your Matches <b>{similarityData.myMatches.length}</b>
            </button>
          )}
          <button
            type="button"
            role="tab"
            aria-selected={effectiveSimMode === 'pairs'}
            className={`ins-tab-pill ${effectiveSimMode === 'pairs' ? 'on' : ''}`}
            onClick={() => setSimMode('pairs')}
          >
            🤝 Batch Twins <b>{similarityData.topPairs.length}</b>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={effectiveSimMode === 'squads'}
            className={`ins-tab-pill ${effectiveSimMode === 'squads' ? 'on' : ''}`}
            onClick={() => setSimMode('squads')}
          >
            🧭 Interest Squads
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={effectiveSimMode === 'compare'}
            className={`ins-tab-pill ${effectiveSimMode === 'compare' ? 'on' : ''}`}
            onClick={() => setSimMode('compare')}
          >
            ⚗️ Compare Two
          </button>
        </div>

        {/* Mode 1: Personal Matches */}
        {effectiveSimMode === 'mine' && !isTeacher && (
          <div className="ins-surface">
            {similarityData.myRichness < 2 ? (
              <div className="ins-cta-card">
                <div className="ins-cta-copy">
                  <span className="ins-cta-eyebrow">Unlock Your Twins</span>
                  <strong>Fill out your profile to discover your closest batch matches</strong>
                  <p>
                    You have filled {similarityData.myRichness} of 11 chronicle fields. Add at least 2
                    details to activate personal matching.
                  </p>
                  {similarityData.missingFields.length > 0 && (
                    <div className="ins-missing-chips">
                      {similarityData.missingFields.map((lbl) => (
                        <span key={lbl}>+ {lbl}</span>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  className="ins-primary-btn"
                  onClick={() => onOpenWriteStudio?.('edit')}
                >
                  Complete My Card →
                </button>
              </div>
            ) : similarityData.myMatches.length === 0 ? (
              <div className="ins-empty-box">
                <span aria-hidden="true">✨</span>
                <p>
                  No strong matches yet — add a few more hobbies, movies, or favourite subjects in Write &amp; Edit!
                </p>
              </div>
            ) : (
              <div className="ins-match-grid">
                {similarityData.myMatches.map(({ person, score, reasons }) => (
                  <div className="ins-match-card" key={person.id}>
                    <div className="ins-match-head">
                      <button
                        type="button"
                        className="ins-person-clean"
                        onClick={() => onOpenProfile(person)}
                      >
                        <Avatar
                          person={person}
                          size="md"
                          brokenAvatars={brokenAvatars}
                          onMarkBroken={markAvatarBroken}
                        />
                        <span className="ins-person-clean-txt">
                          <b>{person.name}</b>
                          <small>
                            {[
                              person.section ? `XII ${person.section}` : '',
                              person.house || '',
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </small>
                        </span>
                      </button>
                      <ScoreRing score={score} size={50} />
                    </div>

                    <div className="ins-reason-list">
                      {reasons.map((r, i) => (
                        <span className={`ins-reason-tag type-${r.type}`} key={`${r.label}-${i}`}>
                          <i aria-hidden="true">{r.icon}</i>
                          {r.label}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Mode 2: Global Batch Twins */}
        {effectiveSimMode === 'pairs' && (
          <div className="ins-surface">
            {similarityData.topPairs.length === 0 ? (
              <div className="ins-empty-box">
                <span aria-hidden="true">🤝</span>
                <p>More classmates need to fill their profiles before top batch twins appear.</p>
              </div>
            ) : (
              <>
                <div className="ins-match-grid">
                  {(showAllPairs ? similarityData.topPairs : similarityData.topPairs.slice(0, 6)).map(
                    ({ a, b, score, reasons }) => (
                      <div className="ins-twin-card" key={`${a.id}-${b.id}`}>
                        <div className="ins-twin-bridge">
                          <button
                            type="button"
                            className="ins-twin-person"
                            onClick={() => onOpenProfile(a)}
                          >
                            <Avatar
                              person={a}
                              size="md"
                              brokenAvatars={brokenAvatars}
                              onMarkBroken={markAvatarBroken}
                            />
                            <b>{a.name}</b>
                            {a.house && <small>{a.house}</small>}
                          </button>

                          <div className="ins-twin-link" aria-label={`${score}% match`}>
                            <span className="ins-twin-line" aria-hidden="true" />
                            <ScoreRing score={score} size={46} strokeWidth={4} />
                            <span className="ins-twin-line" aria-hidden="true" />
                          </div>

                          <button
                            type="button"
                            className="ins-twin-person"
                            onClick={() => onOpenProfile(b)}
                          >
                            <Avatar
                              person={b}
                              size="md"
                              brokenAvatars={brokenAvatars}
                              onMarkBroken={markAvatarBroken}
                            />
                            <b>{b.name}</b>
                            {b.house && <small>{b.house}</small>}
                          </button>
                        </div>

                        <div className="ins-reason-list">
                          {reasons.map((r, i) => (
                            <span className={`ins-reason-tag type-${r.type}`} key={`${r.label}-${i}`}>
                              <i aria-hidden="true">{r.icon}</i>
                              {r.label}
                            </span>
                          ))}
                        </div>
                      </div>
                    )
                  )}
                </div>
                {similarityData.topPairs.length > 6 && (
                  <div className="ins-load-more">
                    <button
                      type="button"
                      className="ins-ghost-btn"
                      onClick={() => setShowAllPairs((v) => !v)}
                    >
                      {showAllPairs
                        ? 'Show top 6 pairs'
                        : `View all ${similarityData.topPairs.length} twin pairs`}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Mode 3: Interest Squads */}
        {effectiveSimMode === 'squads' && (
          <div className="ins-surface">
            <div className="ins-squad-grid">
              {similarityData.squads.map((sq) => {
                const isSelected = activeSquad === sq.key;
                return (
                  <button
                    key={sq.key}
                    type="button"
                    className={`ins-squad-tile ${isSelected ? 'on' : ''}`}
                    onClick={() => {
                      setActiveSquad(sq.key);
                      setSquadHouseFilter('all');
                    }}
                  >
                    <div className="ins-squad-tile-top">
                      <span className="ins-squad-em" aria-hidden="true">{sq.emoji}</span>
                      <span className="ins-squad-cnt">{sq.members.length}</span>
                    </div>
                    <strong className="ins-squad-name">{sq.label}</strong>
                    {sq.members.length > 0 && (
                      <div className="ins-avatar-stack" aria-hidden="true">
                        {sq.members.slice(0, 4).map((m) => (
                          <Avatar
                            key={m.id}
                            person={m}
                            size="xs"
                            showHouseRing={false}
                            brokenAvatars={brokenAvatars}
                            onMarkBroken={markAvatarBroken}
                          />
                        ))}
                        {sq.members.length > 4 && (
                          <span className="ins-stack-more">+{sq.members.length - 4}</span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {currentSquadData && (
              <div className="ins-squad-roster">
                <div className="ins-panel-head">
                  <div className="ins-panel-title">
                    <span className="ins-panel-em">{currentSquadData.emoji}</span>
                    <div>
                      <strong>{currentSquadData.label}</strong>
                      <small>{filteredSquadMembers.length} classmates</small>
                    </div>
                  </div>
                  <div className="ins-filter-chips">
                    <button
                      type="button"
                      className={`ins-mini-pill ${squadHouseFilter === 'all' ? 'on' : ''}`}
                      onClick={() => setSquadHouseFilter('all')}
                    >
                      All
                    </button>
                    {HOUSE_NAMES.map((h) => (
                      <button
                        key={h}
                        type="button"
                        className={`ins-mini-pill ${squadHouseFilter === h ? 'on' : ''}`}
                        onClick={() => setSquadHouseFilter(h)}
                      >
                        <i className="ins-dot" style={{ background: HOUSE_META[h].color }} />
                        {HOUSE_META[h].short}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredSquadMembers.length === 0 ? (
                  <div className="ins-empty-box">
                    <span aria-hidden="true">{currentSquadData.emoji}</span>
                    <p>No classmates found in this filter yet.</p>
                  </div>
                ) : (
                  <div className="ins-squad-members">
                    {filteredSquadMembers.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className="ins-member-chip"
                        onClick={() => onOpenProfile(m)}
                      >
                        <Avatar
                          person={m}
                          size="sm"
                          brokenAvatars={brokenAvatars}
                          onMarkBroken={markAvatarBroken}
                        />
                        <span>{m.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Mode 4: Interactive Compatibility Lab (Compare Any Two) */}
        {effectiveSimMode === 'compare' && (
          <div className="ins-surface">
            <div className="ins-compare-controls">
              <div className="ins-select-group">
                <label htmlFor="ins-cmp-a">First Classmate</label>
                <select
                  id="ins-cmp-a"
                  className="ins-select"
                  value={effectiveCompareAId}
                  onChange={(e) => setCompareAId(e.target.value)}
                >
                  {students.map((s) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.name} {s.house ? `(${s.house})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                className="ins-random-btn"
                onClick={pickRandomComparePair}
                title="Pick a random pair"
              >
                🎲 Surprise Pair
              </button>

              <div className="ins-select-group">
                <label htmlFor="ins-cmp-b">Second Classmate</label>
                <select
                  id="ins-cmp-b"
                  className="ins-select"
                  value={effectiveCompareBId}
                  onChange={(e) => setCompareBId(e.target.value)}
                >
                  {students.map((s) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.name} {s.house ? `(${s.house})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {compareResult ? (
              <div className="ins-compare-stage">
                <div className="ins-compare-hero">
                  <button
                    type="button"
                    className="ins-twin-person"
                    onClick={() => onOpenProfile(compareResult.a)}
                  >
                    <Avatar
                      person={compareResult.a}
                      size="lg"
                      brokenAvatars={brokenAvatars}
                      onMarkBroken={markAvatarBroken}
                    />
                    <b>{compareResult.a.name}</b>
                    <small>
                      {[compareResult.a.house, compareResult.a.section ? `XII ${compareResult.a.section}` : '']
                        .filter(Boolean)
                        .join(' · ')}
                    </small>
                  </button>

                  <div className="ins-compare-meter">
                    <ScoreRing score={compareResult.score} size={74} strokeWidth={5.5} />
                    <span className={`ins-verdict-pill tone-${compareResult.verdict.tone}`}>
                      {compareResult.verdict.title}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="ins-twin-person"
                    onClick={() => onOpenProfile(compareResult.b)}
                  >
                    <Avatar
                      person={compareResult.b}
                      size="lg"
                      brokenAvatars={brokenAvatars}
                      onMarkBroken={markAvatarBroken}
                    />
                    <b>{compareResult.b.name}</b>
                    <small>
                      {[compareResult.b.house, compareResult.b.section ? `XII ${compareResult.b.section}` : '']
                        .filter(Boolean)
                        .join(' · ')}
                    </small>
                  </button>
                </div>

                {compareResult.reasons.length > 0 ? (
                  <div className="ins-reason-list centered">
                    {compareResult.reasons.map((r, i) => (
                      <span className={`ins-reason-tag type-${r.type}`} key={`${r.label}-${i}`}>
                        <i aria-hidden="true">{r.icon}</i>
                        {r.label}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="ins-compare-note">
                    No direct overlaps detected yet — either they bring totally different energies to the batch, or one profile has more details left to fill!
                  </p>
                )}

                <div className="ins-compare-matrix">
                  {[
                    ['Subject', 'favourite_subject', compareResult.a.favourite_subject, compareResult.b.favourite_subject],
                    ['Goal', 'future_goal', compareResult.a.future_goal, compareResult.b.future_goal],
                    ['Hobbies', 'hobbies', compareResult.a.hobbies || compareResult.a.interests, compareResult.b.hobbies || compareResult.b.interests],
                    ['Movie', 'favourite_movie', compareResult.a.favourite_movie, compareResult.b.favourite_movie],
                    ['Song', 'favourite_song', compareResult.a.favourite_song, compareResult.b.favourite_song],
                    ['Mentor', 'favourite_teacher', compareResult.a.favourite_teacher, compareResult.b.favourite_teacher],
                  ].map(([lbl, fieldKey, valA, valB]) => {
                    const isMatch = sharesFieldSignal(compareResult.a, compareResult.b, fieldKey, teachers);
                    return (
                      <div className={`ins-cmp-row ${isMatch ? 'is-match' : ''}`} key={lbl}>
                        <span className="ins-cmp-val">{isMeaningful(valA) ? clean(valA) : '—'}</span>
                        <span className="ins-cmp-lbl">
                          {isMatch ? `✓ ${lbl}` : lbl}
                        </span>
                        <span className="ins-cmp-val right">{isMeaningful(valB) ? clean(valB) : '—'}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="ins-empty-box">
                <span aria-hidden="true">⚗️</span>
                <p>Select two different classmates above to test their chronicle compatibility.</p>
              </div>
            )}
          </div>
        )}
      </section>

      {/* =========================================================
          SECTION 03: Top Profiles Spotlight & Podium
         ========================================================= */}
      <section
        id="ins-spotlight"
        ref={(el) => { sectionRefs.current['ins-spotlight'] = el; }}
        className="ins-sec"
      >
        <div className="ins-sec-head">
          <div className="ins-sec-kicker">
            <span className="ins-badge">03 · Spotlight</span>
            <span className="ins-sec-meta">Batch Hall of Fame</span>
          </div>
          <h3>Top Profiles</h3>
          <p className="sub">
            Most loved &amp; celebrated Navodayans ranked by hearts, cosmic vibes, nicknames, and classmate notes.
          </p>
        </div>

        <div className="ins-subtabs" role="tablist" aria-label="Top profiles rankings">
          {[
            { k: 'overall', label: '🏆 Overall' },
            { k: 'likes', label: '💙 Most Liked' },
            { k: 'vibes', label: '✨ Most Vibes' },
            { k: 'nicknames', label: '🏷️ Most Nicknames' },
            { k: 'notes', label: '✍️ Most Notes' },
          ].map((item) => (
            <button
              key={item.k}
              type="button"
              role="tab"
              aria-selected={topTab === item.k}
              className={`ins-tab-pill ${topTab === item.k ? 'on' : ''}`}
              onClick={() => setTopTab(item.k)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="ins-surface">
          {activeBoard.myStanding && (
            <div className="ins-standing-bar">
              <span>
                Your standing: <strong>#{activeBoard.myStanding.rank}</strong> of{' '}
                {activeBoard.myStanding.totalRanked}
              </span>
              <span className="ins-standing-metric">
                {getPrimaryTopMetric(activeBoard.myStanding.entry)}
              </span>
            </div>
          )}

          {activeTopList.length === 0 ? (
            <div className="ins-empty-box">
              <span aria-hidden="true">🏆</span>
              <p>
                No engagement recorded in this category yet — drop hearts, vibes, or nicknames on profiles!
              </p>
            </div>
          ) : (
            <>
              {/* Podium for Top 3 when at least 3 ranked entries exist */}
              {hasPodium && (
                <div className="ins-podium">
                  {podiumEntries.map((entry, idx) => {
                    const rank = idx + 1;
                    const hClass = getHouseClass(entry.person.house);
                    const medal = rank === 1 ? '👑' : rank === 2 ? '🥈' : '🥉';
                    return (
                      <button
                        key={entry.person.id}
                        type="button"
                        className={`ins-podium-card podium-r${rank}`}
                        onClick={() => onOpenProfile(entry.person)}
                      >
                        <div className="ins-podium-rank">
                          <span>{medal}</span>
                          <b>#{rank}</b>
                        </div>

                        <Avatar
                          person={entry.person}
                          size={rank === 1 ? 'xl' : 'lg'}
                          brokenAvatars={brokenAvatars}
                          onMarkBroken={markAvatarBroken}
                        />

                        <strong className="ins-podium-name">{entry.person.name}</strong>
                        {entry.person.house && (
                          <span className={`ud-pill ${hClass}`}>{entry.person.house}</span>
                        )}

                        <div className="ins-podium-stat">
                          <strong>{getPrimaryTopMetric(entry)}</strong>
                          <small>
                            💙 {entry.likeCount} · ✨ {entry.vibeCount}
                            {entry.nickCount > 0 ? ` · 🏷️ ${entry.nickCount}` : ''}
                            {entry.noteCount > 0 ? ` · ✍️ ${entry.noteCount}` : ''}
                          </small>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Runners-Up List (#4+ or all if < 3) */}
              {runnerUpEntries.length > 0 && (
                <div className={`ins-rank-list ${hasPodium ? 'with-podium' : ''}`}>
                  {runnerUpEntries.map((entry, idx) => {
                    const rank = hasPodium ? idx + 4 : idx + 1;
                    const rankDisplay =
                      !hasPodium && rank <= 3
                        ? rank === 1
                          ? '👑'
                          : rank === 2
                            ? '🥈'
                            : '🥉'
                        : rank < 10
                          ? `0${rank}`
                          : rank;
                    const hClass = getHouseClass(entry.person.house);
                    const totalRaw = Math.max(
                      1,
                      entry.likeCount + entry.vibeCount + entry.nickCount + entry.noteCount
                    );
                    return (
                      <button
                        key={entry.person.id}
                        type="button"
                        className="ins-rank-row"
                        onClick={() => onOpenProfile(entry.person)}
                      >
                        <span className="ins-rank-num">{rankDisplay}</span>
                        <Avatar
                          person={entry.person}
                          size="md"
                          brokenAvatars={brokenAvatars}
                          onMarkBroken={markAvatarBroken}
                        />
                        <div className="ins-rank-meta">
                          <div className="ins-rank-name-line">
                            <strong>{entry.person.name}</strong>
                            {entry.person.house && (
                              <span className={`ud-pill ${hClass}`}>{entry.person.house}</span>
                            )}
                          </div>
                          <div className="ins-rank-sub">
                            <span>💙 {entry.likeCount}</span>
                            <span>✨ {entry.vibeCount}</span>
                            {entry.nickCount > 0 && <span>🏷️ {entry.nickCount}</span>}
                            {entry.noteCount > 0 && <span>✍️ {entry.noteCount}</span>}
                          </div>
                          <div className="ins-compose-bar" aria-hidden="true">
                            <i
                              className="seg-like"
                              style={{ width: `${(entry.likeCount / totalRaw) * 100}%` }}
                            />
                            <i
                              className="seg-vibe"
                              style={{ width: `${(entry.vibeCount / totalRaw) * 100}%` }}
                            />
                            <i
                              className="seg-nick"
                              style={{ width: `${((entry.nickCount + entry.noteCount) / totalRaw) * 100}%` }}
                            />
                          </div>
                        </div>
                        <span className="ins-rank-score">{getPrimaryTopMetric(entry)}</span>
                        <span className="ins-chip-arrow" aria-hidden="true">↗</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* =========================================================
          SECTION 04: Batch Wrapped · By the Numbers
         ========================================================= */}
      <section
        id="ins-wrapped"
        ref={(el) => { sectionRefs.current['ins-wrapped'] = el; }}
        className="ins-sec"
      >
        <div className="ins-sec-head">
          <div className="ins-sec-kicker">
            <span className="ins-badge">04 · Batch Wrapped</span>
            <span className="ins-sec-meta">Edition 2025–27 Archive</span>
          </div>
          <h3>Batch of 2025–27 · By the Numbers</h3>
          <p className="sub">
            House geometry, career dreams, cosmic vibe spectrum, cherished mentors, and favourite subjects.
          </p>
        </div>

        <div className="ins-wrapped-grid">
          {/* Card 1: House Roster + Interactive Donut */}
          <div className="ins-bento-card ins-bento-wide">
            <div className="ins-card-head">
              <h4>House Roster</h4>
              <span className="ins-card-hint">Tap or hover a house</span>
            </div>

            <div className="ins-house-layout">
              <HouseDonut
                houseCounts={wrapped.houseCounts}
                total={wrapped.total}
                activeHouse={hoveredHouse}
                onHoverHouse={setHoveredHouse}
              />

              <div className="ins-house-bars">
                {wrapped.houseCounts.map((h) => {
                  const share = wrapped.total ? Math.round((h.count / wrapped.total) * 100) : 0;
                  const width =
                    h.count === 0 ? 4 : Math.max(8, Math.round((h.count / wrapped.maxHouse) * 100));
                  const isActive = hoveredHouse === h.name;
                  return (
                    <button
                      type="button"
                      className={`ins-hbar-row ${isActive ? 'is-active' : ''}`}
                      key={h.name}
                      aria-pressed={isActive}
                      onMouseEnter={() => setHoveredHouse(h.name)}
                      onMouseLeave={() => setHoveredHouse(null)}
                      onClick={() => setHoveredHouse((prev) => (prev === h.name ? null : h.name))}
                    >
                      <div className="ins-hbar-lbl">
                        <strong className="ins-house-lbl">
                          <i className="ins-dot" style={{ background: h.color }} aria-hidden="true" />
                          {h.name}
                        </strong>
                        <span>
                          <b>{h.count}</b> <small>({share}%)</small>
                        </span>
                      </div>
                      <div className="ins-hbar-track">
                        <div
                          className="ins-hbar-fill"
                          style={{ width: `${width}%`, background: h.color }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Card 2: Cosmic Vibes Breakdown */}
          <div className="ins-bento-card">
            <div className="ins-card-head">
              <h4>Cosmic Vibes Spectrum</h4>
              <span className="ins-card-hint">{wrapped.totalVibes} total</span>
            </div>

            <div className="ins-vibe-spectrum" aria-hidden="true">
              {[
                { k: 'heart', color: '#3B5BFF' },
                { k: 'sparkle', color: '#EAB308' },
                { k: 'rocket', color: '#E53E4D' },
                { k: 'noodle', color: '#199E6A' },
              ].map((seg) => {
                const pct = wrapped.totalVibes
                  ? (wrapped.vibeCounts[seg.k] / wrapped.totalVibes) * 100
                  : 25;
                return (
                  <i
                    key={seg.k}
                    style={{ width: `${pct}%`, background: seg.color }}
                  />
                );
              })}
            </div>

            <div className="ins-vibe-grid">
              {[
                { k: 'heart', em: '💙', label: 'Hearts', color: '#3B5BFF' },
                { k: 'sparkle', em: '✨', label: 'Sparkles', color: '#EAB308' },
                { k: 'rocket', em: '🚀', label: 'Rockets', color: '#E53E4D' },
                { k: 'noodle', em: '🍜', label: 'Maggi / Chai', color: '#199E6A' },
              ].map((item) => {
                const count = wrapped.vibeCounts[item.k];
                const share = wrapped.totalVibes
                  ? Math.round((count / wrapped.totalVibes) * 100)
                  : 0;
                return (
                  <div
                    className="ins-vibe-tile"
                    key={item.k}
                    style={{ '--v-color': item.color }}
                  >
                    <div className="ins-vibe-top">
                      <span className="ins-vibe-em" aria-hidden="true">{item.em}</span>
                      <span className="ins-vibe-pct">{share}%</span>
                    </div>
                    <strong>{count}</strong>
                    <small>{item.label}</small>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Card 3: Ambition Radar (Dynamic Future Goal Clusters) */}
          <div className="ins-bento-card">
            <div className="ins-card-head">
              <h4>Ambition Radar</h4>
              <span className="ins-card-hint">From future goals</span>
            </div>

            {wrapped.goalClusters.length === 0 ? (
              <p className="ins-empty-inline">
                No career goals recorded yet — classmates can add theirs in Write &amp; Edit!
              </p>
            ) : (
              <div className="ins-goal-list">
                {wrapped.goalClusters.map((g) => {
                  const pct = Math.max(10, Math.round((g.count / wrapped.maxGoalCount) * 100));
                  return (
                    <div className="ins-goal-row" key={g.key}>
                      <div className="ins-goal-meta">
                        <span>
                          <i aria-hidden="true">{g.emoji}</i> {g.label}
                        </span>
                        <b>{g.count}</b>
                      </div>
                      <div className="ins-goal-track">
                        <div
                          className="ins-goal-fill"
                          style={{ width: `${pct}%`, background: g.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Card 4: Most Mentioned Mentors */}
          {leaderboards.mentorCounts.length > 0 && (
            <div
              className={`ins-bento-card ${
                leaderboards.topSubjects.length === 0 ? 'ins-bento-wide' : ''
              }`}
            >
              <div className="ins-card-head">
                <h4>Most Mentioned Mentors</h4>
                <span className="ins-card-hint">Student shoutouts</span>
              </div>
              <div className="ins-mentor-list">
                {leaderboards.mentorCounts.map(({ teacher, count }) => {
                  const pct = Math.max(14, Math.round((count / leaderboards.maxMentorCount) * 100));
                  return (
                    <button
                      key={teacher.id}
                      type="button"
                      className="ins-mentor-row"
                      onClick={() => onOpenTeacherProfile?.(teacher)}
                    >
                      <Avatar
                        person={teacher}
                        size="sm"
                        showHouseRing={false}
                        brokenAvatars={brokenAvatars}
                        onMarkBroken={markAvatarBroken}
                      />
                      <div className="ins-mentor-info">
                        <div className="ins-mentor-top">
                          <b>{teacher.name}</b>
                          <span className="ins-mentor-cnt">
                            {count} shoutout{count === 1 ? '' : 's'}
                          </span>
                        </div>
                        <small>{teacher.subject || 'Faculty · JNV Varanasi'}</small>
                        <span className="ins-mentor-bar" aria-hidden="true">
                          <i style={{ width: `${pct}%` }} />
                        </span>
                      </div>
                      <span className="ins-chip-arrow" aria-hidden="true">↗</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Card 5: Top Favourite Subjects */}
          {leaderboards.topSubjects.length > 0 && (
            <div
              className={`ins-bento-card ${
                leaderboards.mentorCounts.length === 0 ? 'ins-bento-wide' : ''
              }`}
            >
              <div className="ins-card-head">
                <h4>Top Favourite Subjects</h4>
                <span className="ins-card-hint">Normalized mentions</span>
              </div>
              <div className="ins-subject-grid">
                {leaderboards.topSubjects.map((sub, idx) => (
                  <div className={`ins-subj-card ${idx === 0 ? 'is-top' : ''}`} key={sub.name}>
                    <span className="ins-subj-name">{sub.name}</span>
                    <strong className="ins-subj-count">{sub.count}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Card 6: Chronicle Footprint Summary Ribbon */}
          <div className="ins-bento-card ins-bento-wide ins-footprint-card">
            <div className="ins-footprint-item">
              <strong>{wrapped.completedProfiles}/{wrapped.total}</strong>
              <span>Rich Profiles</span>
            </div>
            <div className="ins-footprint-item">
              <strong>{submissions.length}</strong>
              <span>Published Works</span>
            </div>
            <div className="ins-footprint-item">
              <strong>{nicknames.length}</strong>
              <span>Nicknames &amp; Titles</span>
            </div>
            <div className="ins-footprint-item">
              <strong>{notes.length}</strong>
              <span>Classmate Notes</span>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
