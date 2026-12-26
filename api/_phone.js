// One rule for a person's mobile number (profile, chat, community, "কিনতে চাই", directory, private messages):
//   Bangladesh -> 01XXXXXXXXX (as always), any other country -> +<country code><number>, 8-15 digits. '' = not valid.
// The app's twin is PH_ANY in app-src/net.js. Marketplace ads (api/market.js) stay Bangladesh only.
export const phoneAny = (v) => {
  const s = String(v || '').replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/[^\d+]/g, '');
  const bd = /^(?:\+?88)?(01[3-9]\d{8})$/.exec(s);
  if (bd) return bd[1];
  return /^\+(?!880)[1-9]\d{7,14}$/.test(s) ? s : '';
};
