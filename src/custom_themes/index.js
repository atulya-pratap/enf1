import { lazy } from 'react';

const ShrutiProfile = lazy(() => import('./ShrutiProfile.jsx'));
const PratyushProfile = lazy(() => import('./PratyushProfile.jsx'));

export const THEME_MODES = {
  COSMIC: 'cosmic',
  ATULYA: 'atulya',
};

const normalizeName = (name) =>
  String(name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

/**
 * Registry of students who have a bespoke Atulya Recommended Theme.
 * Add new entries here and drop their component into src/custom_themes/.
 */
export const CUSTOM_THEMES = [
  {
    key: 'shruti',
    studentIds: ['48'],
    studentNames: ['shruti agrahari'],
    label: 'Atulya Recommended Theme',
    themeTitle: 'Rose & Violet ID Edition',
    description:
      'Swinging lanyard ID card, taped sticky note, lined Navodaya diary & starry night page crafted for Shruti.',
    Component: ShrutiProfile,
  },
  {
    key: 'pratyush',
    studentIds: ['38'],
    studentNames: ['pratyush'],
    label: 'Atulya Recommended Theme',
    themeTitle: 'Midnight Ink & Courtlight Edition',
    description:
      'Nilgiri archive pass, Sanskari-to-Bigda dossier, trophy shelf, calligraphy quote, vinyl deck & 2 AM hostel Maggi chronicle crafted for Pratyush.',
    Component: PratyushProfile,
  },
];

export function getCustomThemeEntry(student) {
  if (!student || student.isTeacher) return null;
  const idStr = student.id !== undefined && student.id !== null ? String(student.id) : '';
  const normName = normalizeName(student.name);

  return (
    CUSTOM_THEMES.find(
      (entry) =>
        (idStr && entry.studentIds.includes(idStr)) ||
        (normName && entry.studentNames.includes(normName))
    ) || null
  );
}

export function hasCustomTheme(student) {
  return Boolean(getCustomThemeEntry(student));
}

export function resolveActiveProfileTheme(student) {
  if (!hasCustomTheme(student)) return THEME_MODES.COSMIC;
  return student?.profile_theme === THEME_MODES.ATULYA
    ? THEME_MODES.ATULYA
    : THEME_MODES.COSMIC;
}
