// "আমার জেলা": remembered per browser (the district of the last rate this visitor sent counts too).
const KEY = 'fn_my_district';
const SENT = 'fn_report_district';
export const getMyDistrict = () => { try { return localStorage.getItem(KEY) || localStorage.getItem(SENT) || ''; } catch { return ''; } };
export const setMyDistrict = (d) => {
  try {
    if (d) { localStorage.setItem(KEY, d); localStorage.setItem(SENT, d); } // the "send a rate" form then starts with this district
    else localStorage.removeItem(KEY);
  } catch { /* private mode: it just will not be remembered */ }
  window.dispatchEvent(new Event('fn-district-changed'));
};
