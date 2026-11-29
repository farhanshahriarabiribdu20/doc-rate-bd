// Farmers read Bengali: turn the English names in the rate sheet into Bengali for display only
// (the stored data and the admin sheet are not changed).
const WORDS = [
  ['Marek’s Vaccine', 'মারেক্স ভ্যাকসিন'], ['Indian River', 'ইন্ডিয়ান রিভার'], ['Super Color', 'সুপার কালার'],
  ['Hubbard', 'হাবার্ড'], ['Premium', 'প্রিমিয়াম'], ['Hyline', 'হাইলাইন'], ['Lohmann', 'লোহম্যান'], ['Novogen', 'নোভোজেন'],
  ['Shaver', 'শেভার'], ['Sasso', 'সাসো'], ['Cobb', 'কব'], ['Ross', 'রস'], ['Broiler', 'ব্রয়লার'], ['Female', 'ফিমেল'],
  ['White', 'হোয়াইট'], ['Brown', 'ব্রাউন'], ['Color', 'কালার'], ['ISA', 'আইসা'], ['EP', 'ইপি'], ['MRP', 'এমআরপি'],
  ['JA57', 'জেএ৫৭'], ['JA75', 'জেএ৭৫'], ['T.', 'টি'],
];
const BN = '০১২৩৪৫৬৭৮৯';
const digits = (s) => s.replace(/\d/g, (d) => BN[d]);

export function bnText(v) {
  if (typeof v !== 'string' || !v) return v;
  let s = v;
  // "কাজী ফার্মস (Kazi Farms)" -> "কাজী ফার্মস"
  s = s.replace(/(\p{Script=Bengali}[^()]*?)\s*\([A-Za-z0-9 .,'’\/&-]+\)/gu, '$1');
  for (const [en, bn] of WORDS) s = s.split(en).join(bn);
  return digits(s).replace(/\s{2,}/g, ' ').trim();
}

export const bnRate = (r) => ({ ...r, company: bnText(r.company), breed: bnText(r.breed), regionBn: bnText(r.regionBn), notes: bnText(r.notes) });
