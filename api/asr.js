/* POST /api/asr (multipart: file, lang) → { text }.
 * Provider 1: OpenAI Whisper (set OPENAI_API_KEY) — good for Arabic, French, English. NOT Tamazight/Kabyle.
 * Provider 2: your own server (set ASR_UPSTREAM_URL, e.g. a Mmeslay-style Kabyle backend) — used for lang=tzm when set.
 * Audio is forwarded and never stored or logged. */
'use strict';
const L = require('./_lib');
const MAX = 4 * 1024 * 1024;
const WHISPER_LANG = { ar: 'ar', arq: 'ar', fr: 'fr', en: 'en' };
function langFromBody(raw, ct) {
  const m = /name="lang"\r\n\r\n([a-z]{2,3})\r\n/.exec(raw.toString('latin1')); return m ? m[1] : '';
}
module.exports = async (req, res) => {
  if (!L.guard(req, res, 'POST')) return;
  try {
    const c = L.cfg();
    const ct = String(req.headers['content-type'] || '');
    if (!/^multipart\/form-data/i.test(ct)) return L.send(res, 400, { error: 'multipart_required' });
    const raw = await L.readRaw(req, MAX);
    if (c.mock) return L.send(res, 200, { text: 'mock transcript' });
    const lang = langFromBody(raw, ct);
    if ((lang === 'tzm' || !c.openaiKey) && c.asrUpstream) {
      const r = await fetch(c.asrUpstream, { method: 'POST', headers: { 'content-type': ct }, body: raw });
      if (!r.ok) return L.send(res, 502, { error: 'upstream_' + r.status });
      const j = await r.json().catch(() => ({}));
      return L.send(res, 200, { text: String(j.text || j.transcript || j.transcription || '') });
    }
    if (!c.openaiKey) return L.send(res, 503, { error: 'not_configured' });
    if (lang === 'tzm') return L.send(res, 501, { error: 'language_not_supported' });
    // Re-post the same multipart body to Whisper, adding the model field.
    const boundary = /boundary=(.+)$/i.exec(ct)[1].replace(/^"|"$/g, '');
    const extra = Buffer.from('--' + boundary + '\r\nContent-Disposition: form-data; name="model"\r\n\r\nwhisper-1\r\n' +
      (WHISPER_LANG[lang] ? '--' + boundary + '\r\nContent-Disposition: form-data; name="language"\r\n\r\n' + WHISPER_LANG[lang] + '\r\n' : ''), 'latin1');
    const body = Buffer.concat([extra, raw]);
    const r = await fetch('https://api.openai.com/v1/audio/transcriptions', { method: 'POST', headers: { authorization: 'Bearer ' + c.openaiKey, 'content-type': ct }, body });
    if (!r.ok) return L.send(res, 502, { error: 'upstream_' + r.status });
    const j = await r.json().catch(() => ({}));
    L.send(res, 200, { text: String(j.text || '') });
  } catch (e) { L.fail(res, e); }
};
