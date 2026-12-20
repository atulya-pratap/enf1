// Shared by App.jsx and PhotoGallery.jsx so the folder list lives in exactly one place.
export const PHOTO_FOLDERS = [
  {
    key: 'campus',
    label: 'Campus',
    icon: '🏫',
    desc: 'Campus buildings, grounds, hostels & morning bells',
    color: 'c1',
  },
  {
    key: 'memories',
    label: 'Memories',
    icon: '🎞️',
    desc: 'Batch hangouts, events, trips & golden-hour candid moments',
    color: 'c5',
  },
  {
    key: 'memes',
    label: 'Memes',
    icon: '😂',
    desc: 'Inside jokes, funny edits & Navodaya hostel chaos',
    color: 'c2',
  },
  {
    key: 'others',
    label: 'Others',
    icon: '🗂️',
    desc: 'Everything else from our batch camera roll',
    color: 'c3',
  },
];

export const getPhotoFolderKey = (category) => {
  const c = String(category || '')
    .trim()
    .toLowerCase();
  if (!c || c === 'campus' || c === 'campus corner') return 'campus';
  if (c.includes('memor')) return 'memories';
  if (c.includes('meme')) return 'memes';
  if (c === 'others' || c === 'other') return 'others';
  return 'others';
};
