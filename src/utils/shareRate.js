// "হোয়াটসঅ্যাপে পাঠান" for a rate picture: the picture itself goes through the phone's share sheet when the browser
// allows it (WhatsApp is in that list), otherwise a WhatsApp message with the text and the site link opens.
const SITE = 'https://fosholnexa.com';

export const shareTextFor = (img, tab, dateText = '') => [
  `📸 ${img.caption || 'আজকের রেট চার্ট'}`,
  dateText ? `📅 ${dateText}` : '',
  '',
  `👉 আজকের সব রেট দেখুন: ${SITE}/?tab=${tab === 'ready' ? 'ready' : 'doc'}`,
  'ফসলনেক্সা (FosholNexa BD)'
].filter((l, i, a) => l !== '' || (i > 0 && a[i - 1] !== '')).join('\n');

export async function shareRatePicture(img, tab, dateText) {
  const text = shareTextFor(img, tab, dateText);
  try {
    const res = await fetch(img.url, { mode: 'cors' });
    const blob = await res.blob();
    const file = new File([blob], `fosholnexa-${img.id}.${/png/.test(blob.type) ? 'png' : /webp/.test(blob.type) ? 'webp' : 'jpg'}`, { type: blob.type || 'image/jpeg' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], text });
      return 'shared';
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return 'cancelled'; // the person closed the share sheet
    /* any other problem: fall back to the plain WhatsApp message below */
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  return 'link';
}
