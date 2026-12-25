import React, { useState, useMemo, useEffect, useRef } from 'react';
import './LoginPage.css';

const clean = (v) => (v === null || v === undefined ? '' : String(v).trim());

const getPhotoUrl = (p) => {
  const u = p?.image_url || p?.photo_url || p?.avatar_url || p?.photo || p?.image;
  return typeof u === 'string' && u.trim() !== '' ? u.trim() : null;
};

const getHouseKey = (house) => {
  const h = clean(house).toLowerCase();
  if (h.includes('aravali') || h.includes('aravalli')) return 'aravali';
  if (h.includes('nilgiri')) return 'nilgiri';
  if (h.includes('shivalik')) return 'shivalik';
  if (h.includes('udaygiri') || h.includes('udaigiri')) return 'udaygiri';
  return '';
};

const rollOf = (p) => clean(p?.roll_no).replace(/\.0$/, '');

const initialsOf = (name) =>
  clean(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('');

const HOUSES = ['All', 'Aravali', 'Nilgiri', 'Shivalik', 'Udaygiri'];

function PassAvatar({ person, role, photoUrl, broken, onMarkBroken }) {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setLoaded(false);
  }, [photoUrl]);

  const fallback =
    clean(person?.['pfp emoji']) ||
    clean(person?.qt_emoji) ||
    initialsOf(person?.name) ||
    (role === 'teacher' ? '👩‍🏫' : '✦');

  return (
    <span className="lp-av-stack">
      <span className="lp-av-fallback" aria-hidden="true">
        {fallback}
      </span>
      {photoUrl && !broken && (
        <img
          src={photoUrl}
          alt=""
          className={`lp-av-img ${loaded ? 'is-loaded' : ''}`}
          onLoad={(e) => {
            if (e.currentTarget.naturalWidth > 0) setLoaded(true);
            else onMarkBroken?.();
          }}
          onError={() => onMarkBroken?.()}
        />
      )}
    </span>
  );
}

export default function LoginPage({
  students = [],
  teachers = [],
  loading = false,
  studentsOnly = false,
  restoringSession = false,
  theme = 'dark',
  onToggleTheme,
  onLoginSuccess,
  onBack,
}) {
  const [role, setRole] = useState('student'); // 'student' | 'teacher'
  const [search, setSearch] = useState('');
  const [houseFilter, setHouseFilter] = useState('All');
  const [selectedId, setSelectedId] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [brokenAvatars, setBrokenAvatars] = useState({});

  const passRef = useRef(null);
  const searchRef = useRef(null);

  const isTeacher = role === 'teacher';

  const activeRoster = useMemo(() => {
    const list = (isTeacher ? teachers : students) || [];
    return [...list].sort((a, b) =>
      clean(a.name).localeCompare(clean(b.name), undefined, { sensitivity: 'base' })
    );
  }, [isTeacher, students, teachers]);

  const availableHouses = useMemo(() => {
    if (isTeacher) return [];
    const present = new Set(activeRoster.map((s) => getHouseKey(s.house)).filter(Boolean));
    return HOUSES.filter((h) => h === 'All' || present.has(getHouseKey(h)));
  }, [isTeacher, activeRoster]);

  const filterMatches = (qText, house) => {
    const q = qText.trim().toLowerCase();
    return activeRoster.filter((s) => {
      if (!isTeacher && house !== 'All') {
        if (getHouseKey(s.house) !== getHouseKey(house)) return false;
      }
      if (!q) return true;
      return [s.name, s.roll_no, s.house, s.section, s.subject, s.designation].some((v) =>
        clean(v).toLowerCase().includes(q)
      );
    });
  };

  const matches = useMemo(
    () => filterMatches(search, houseFilter),
    [activeRoster, search, isTeacher, houseFilter]
  );

  const selectedPerson = useMemo(
    () => activeRoster.find((s) => String(s.id) === String(selectedId)) || null,
    [activeRoster, selectedId]
  );

  // Once a name is picked, jump straight to the password field.
  useEffect(() => {
    if (!selectedId) return undefined;
    const t = window.setTimeout(() => passRef.current?.focus(), 40);
    return () => window.clearTimeout(t);
  }, [selectedId]);

  // Allow Escape while ID card is shown to switch person quickly
  useEffect(() => {
    if (!selectedPerson) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') handleChangePerson();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedPerson]);

  const switchRole = (nextRole) => {
    if (nextRole === role || studentsOnly) return;
    setRole(nextRole);
    setSearch('');
    setHouseFilter('All');
    setSelectedId('');
    setPassword('');
    setShowPass(false);
    setCapsLockOn(false);
    setError('');
  };

  const pickPerson = (p) => {
    setSelectedId(String(p.id));
    setPassword('');
    setShowPass(false);
    setCapsLockOn(false);
    setError('');
  };

  // Preserve typed search & house filter on "Not you? Change" so picking a sibling name is instant
  const handleChangePerson = () => {
    setSelectedId('');
    setPassword('');
    setShowPass(false);
    setCapsLockOn(false);
    setError('');
    window.setTimeout(() => searchRef.current?.focus(), 40);
  };

  const handleClearSearchText = () => {
    setSearch('');
    setError('');
    searchRef.current?.focus();
  };

  const handleResetFilters = () => {
    setSearch('');
    setHouseFilter('All');
    setError('');
    searchRef.current?.focus();
  };

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearch(val);
    setError('');
    const q = val.trim().toLowerCase();
    if (q) {
      const nextMatches = filterMatches(val, houseFilter);
      if (nextMatches.length === 1 && clean(nextMatches[0].name).toLowerCase() === q) {
        pickPerson(nextMatches[0]);
      }
    }
  };

  const handlePassKeyEvent = (e) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const target =
      selectedPerson ||
      (matches.length === 1 ? matches[0] : null) ||
      activeRoster.find((s) => clean(s.name).toLowerCase() === search.trim().toLowerCase());

    if (!target) {
      setError(
        isTeacher
          ? 'Please select your name from the teachers list first.'
          : 'Please select your name from the batch list first.'
      );
      searchRef.current?.focus();
      return;
    }
    if (!password.trim()) {
      setError('Please enter your assigned password.');
      passRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await onLoginSuccess(target, password.trim(), role);
    } catch (err) {
      setError(err?.message || 'Incorrect password. Check spelling & capitalization.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderAvatar = (p) => {
    const key = `${role}-${p.id}`;
    return (
      <PassAvatar
        person={p}
        role={role}
        photoUrl={getPhotoUrl(p)}
        broken={Boolean(brokenAvatars[key])}
        onMarkBroken={() => setBrokenAvatars((prev) => ({ ...prev, [key]: true }))}
      />
    );
  };

  const hasActiveFilter = Boolean(search.trim()) || (!isTeacher && houseFilter !== 'All');
  const houseTheme = isTeacher
    ? 'faculty'
    : selectedPerson
      ? getHouseKey(selectedPerson.house) || undefined
      : houseFilter !== 'All'
        ? getHouseKey(houseFilter) || undefined
        : undefined;

  const idFields = selectedPerson
    ? (isTeacher
        ? [['Subject', selectedPerson.subject], ['Designation', selectedPerson.designation]]
        : [
            ['House', selectedPerson.house],
            ['Class', selectedPerson.section && `XII ${selectedPerson.section}`],
            ['Roll no.', rollOf(selectedPerson)],
          ]
      ).filter(([, v]) => v)
    : [];

  return (
    <main
      className="wrap login-page"
      data-house={houseTheme}
      style={studentsOnly ? { paddingTop: 28 } : undefined}
    >
      <div className="lp-topbar">
        {!studentsOnly ? (
          <button type="button" className="lp-back" onClick={onBack}>
            ← Back to magazine
          </button>
        ) : (
          <span className="lp-brand-tag">✦ The Chronicle · JNV Varanasi</span>
        )}

        {studentsOnly && onToggleTheme && (
          <button
            type="button"
            className="lp-back lp-theme-btn"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? '☀ Light' : '☾ Dark'}
          </button>
        )}
      </div>

      <div className="lp-card">
        <header className="lp-head">
          <span className="lp-badge">
            {isTeacher
              ? 'Faculty · JNV Varanasi'
              : studentsOnly
                ? 'Batch 2025–27 · Students Only'
                : 'Batch 2025–27 · Members Only'}
          </span>
          <p className="note">{isTeacher ? 'welcome, respected mentor' : 'welcome back, navodayan'}</p>
          <h2>{restoringSession ? 'Loading Pass…' : isTeacher ? 'Teacher Login' : 'Student Login'}</h2>
          <p className="sub">
            {restoringSession
              ? 'Checking your saved student session…'
              : isTeacher
                ? 'Sign in to customize your mentor card, share a farewell message with the batch, and read student tributes.'
                : studentsOnly
                  ? 'This website is currently open only to logged-in students. Sign in with your name and secret batch password to enter.'
                  : 'Sign in with your name and secret science keyword to unlock the Batch Vault, confessions, and profile editing.'}
          </p>
        </header>

        <div className="lp-body">
          {restoringSession ? (
            <div className="lp-restoring">
              <span className="lp-spin lp-spin-lg" aria-hidden="true" />
              <p>Restoring your batch pass…</p>
            </div>
          ) : (
            <>
              {!studentsOnly && (
                <div
                  className={`lp-seg ${isTeacher ? 'teacher' : ''}`}
                  role="tablist"
                  aria-label="Choose Student or Teacher login"
                >
                  {[
                    ['student', `🎓 Student (${students?.length || 0})`],
                    ['teacher', `👩‍🏫 Teacher (${teachers.length})`],
                  ].map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={role === key}
                      onClick={() => switchRole(key)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate>
                {selectedPerson ? (
                  <>
                    <div className="lp-step">
                      <span className="lp-num done">✓</span>
                      <span>That’s you</span>
                      <button type="button" className="lp-link" onClick={handleChangePerson}>
                        Not you? Change
                      </button>
                    </div>
                    <div className="lp-id" key={`${role}-${selectedPerson.id}`} aria-live="polite">
                      <div className="lp-id-top">
                        <span>JNV Varanasi</span>
                        <span>{isTeacher ? 'Faculty' : 'Student Pass'}</span>
                      </div>
                      <div className="lp-id-main">
                        <div className="lp-photo">{renderAvatar(selectedPerson)}</div>
                        <div className="lp-id-info">
                          <h3>{selectedPerson.name}</h3>
                          <dl>
                            {idFields.map(([label, value]) => (
                              <div key={label}>
                                <dt>{label}</dt>
                                <dd>{value}</dd>
                              </div>
                            ))}
                          </dl>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <label className="lp-step" htmlFor="student-search">
                      <span className="lp-num">1</span>
                      <span>Find your name</span>
                    </label>
                    <div className="lp-field">
                      <input
                        ref={searchRef}
                        id="student-search"
                        type="text"
                        className="lp-input"
                        placeholder={
                          loading
                            ? 'Loading roster…'
                            : isTeacher
                              ? 'Type your name or subject…'
                              : 'Name, roll no. or house…'
                        }
                        value={search}
                        onChange={handleSearchChange}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && matches.length === 1) {
                            e.preventDefault();
                            pickPerson(matches[0]);
                          }
                        }}
                        autoComplete="off"
                      />
                      {search && (
                        <button
                          type="button"
                          className="lp-side"
                          onClick={handleClearSearchText}
                          aria-label="Clear search"
                        >
                          ×
                        </button>
                      )}
                    </div>

                    {!isTeacher && availableHouses.length > 1 && (
                      <div className="lp-chips" role="group" aria-label="Filter by house">
                        {availableHouses.map((h) => {
                          const hk = h === 'All' ? 'all' : getHouseKey(h);
                          return (
                            <button
                              key={h}
                              type="button"
                              data-house={hk}
                              aria-pressed={houseFilter === h}
                              className={`lp-chip ${houseFilter === h ? 'on' : ''}`}
                              onClick={() => {
                                setHouseFilter(h);
                                setError('');
                              }}
                            >
                              {h !== 'All' && <i aria-hidden="true" />}
                              <span>{h === 'All' ? 'All houses' : h}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <p className="lp-count">
                      {loading
                        ? 'Fetching roster…'
                        : hasActiveFilter
                          ? `Showing ${matches.length} of ${activeRoster.length}`
                          : `All ${activeRoster.length} ${isTeacher ? 'mentors' : 'students'}, A to Z`}
                    </p>

                    <div className="lp-list" role="listbox" aria-label="Select your name">
                      {loading ? (
                        [0, 1, 2, 3].map((i) => <div key={i} className="lp-skel" aria-hidden="true" />)
                      ) : matches.length === 0 ? (
                        <div className="lp-empty">
                          <p>No match found{search ? ` for “${search}”` : ''}.</p>
                          {hasActiveFilter && (
                            <button type="button" className="lp-link" onClick={handleResetFilters}>
                              Show all {activeRoster.length} names
                            </button>
                          )}
                        </div>
                      ) : (
                        matches.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            role="option"
                            aria-selected={false}
                            className="lp-row"
                            data-house={isTeacher ? 'faculty' : getHouseKey(s.house) || undefined}
                            onClick={() => pickPerson(s)}
                          >
                            <span className="lp-av">{renderAvatar(s)}</span>
                            <span className="lp-meta">
                              <strong>{s.name}</strong>
                              <small>
                                {(isTeacher
                                  ? [s.subject, s.designation]
                                  : [
                                      s.section && `XII ${s.section}`,
                                      s.house,
                                      rollOf(s) && `Roll ${rollOf(s)}`,
                                    ]
                                )
                                  .filter(Boolean)
                                  .join(', ') || 'JNV Varanasi'}
                              </small>
                            </span>
                            <span className="lp-arrow" aria-hidden="true">›</span>
                          </button>
                        ))
                      )}
                    </div>
                  </>
                )}

                <div className="lp-tear" aria-hidden="true" />

                <div className="lp-step">
                  <span className="lp-num">2</span>
                  <label htmlFor="student-pass">
                    {isTeacher ? 'Teacher password' : 'Secret batch password'}
                  </label>
                  {capsLockOn && (
                    <span className="lp-caps" role="status">
                      ⇪ Caps Lock ON
                    </span>
                  )}
                </div>

                <div className="lp-field">
                  <input
                    ref={passRef}
                    id="student-pass"
                    type={showPass ? 'text' : 'password'}
                    className="lp-input"
                    placeholder="Your assigned password…"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError('');
                    }}
                    onKeyUp={handlePassKeyEvent}
                    onKeyDown={handlePassKeyEvent}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="lp-side"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                  >
                    {showPass ? 'Hide' : 'Show'}
                  </button>
                </div>

                {error && (
                  <p className="login-err" role="alert">
                    {error}
                  </p>
                )}

                <button type="submit" className="lp-submit" disabled={submitting || loading}>
                  {submitting && <span className="lp-spin" aria-hidden="true" />}
                  {submitting
                    ? 'Verifying…'
                    : isTeacher
                      ? 'Open Mentor Dashboard'
                      : studentsOnly
                        ? 'Sign in & enter website'
                        : 'Unlock Batch Vault'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
