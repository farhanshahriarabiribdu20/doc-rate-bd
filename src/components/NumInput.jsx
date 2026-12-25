import React, { useEffect, useRef, useState } from 'react';
import { bnNum } from '../utils/contributor';

/** Text the user typed -> plain English digits with at most one dot ("১২.৫" -> "12.5"). */
export const cleanNum = (v) => {
  const s = String(v ?? '').replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/[^\d.]/g, '');
  const i = s.indexOf('.');
  return i < 0 ? s : s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, '');
};

/**
 * Number box that also accepts Bengali digits. <input type="number"> silently drops them, so a farmer with a
 * Bengali keyboard could not type anything. onChange gets { target: { value } } with English digits, like a normal input.
 */
export default function NumInput({ value, onChange, min, step, max, inputMode = 'decimal', ...rest }) {
  const [text, setText] = useState(String(value ?? ''));
  const ref = useRef(null);
  useEffect(() => {
    // keep "12." or "" while typing; take over only a really different value from outside (preset, slider, reset)
    setText((t) => (String(value ?? '') === t || (t !== '' && value !== '' && value != null && Number(t) === Number(value)) || (t === '' && Number(value) === 0 && document.activeElement === ref.current) ? t : String(value ?? '')));
  }, [value]);
  useEffect(() => {
    const low = min !== undefined && text !== '' && Number(text) < Number(min);
    ref.current?.setCustomValidity(low ? `কমপক্ষে ${bnNum(min)} লিখুন` : '');
  }, [text, min]);
  return (
    <input
      {...rest}
      ref={ref}
      type="text"
      inputMode={inputMode}
      autoComplete="off"
      value={text}
      onChange={(e) => { const v = cleanNum(e.target.value); setText(v); onChange({ target: { value: v } }); }}
    />
  );
}
