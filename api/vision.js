/* POST /api/vision  { task: read|describe|identify|ask, lang, image: <base64 JPEG>, kind?, question? }
 * Returns { spoken, ...structured }. The reply is written to be SPOKEN to a blind user: short, honest, hazards first. */
'use strict';
const L = require('./_lib');

const COMMON = [
  'You are BASIRA, an assistive companion for blind and low-vision people. Your answer will be read aloud by a speech engine.',
  'Be concise, concrete and honest. Say what you can see, and clearly separate what you are sure of from what you are guessing.',
  'Never claim something is safe (crossing a street, stairs, hot, medicine dose, fraud-free money). If unsure, say you are unsure.',
  'Mention hazards first (steps, vehicles, obstacles, wet floor, sharp objects). Use left / ahead / right and approximate distance in steps or metres.',
  'No markdown, no lists with symbols, no emoji.'
].join(' ');

function prompt(task, lang, kind, question) {
  const reply = `Write every spoken sentence in ${L.LANG_NAMES[lang]}.`;
  if (task === 'read') return {
    system: COMMON + ' Task: transcribe ALL readable text in the image exactly, in reading order, in its original language and script. Do not translate or summarise. If there is no readable text, output exactly NO_TEXT. If some words are unclear, write [unclear] in their place.',
    text: 'Transcribe the text in this image.', max: 900
  };
  if (task === 'describe') return {
    system: COMMON + ' ' + reply + ' Task: describe the scene for navigation and awareness. Reply with ONLY a JSON object: {"spoken": string (max 90 words, hazards first), "detected": [{"name": string, "position": "left|ahead|right", "distance": "close|near|far"}], "inferred": [string], "uncertain": [string]}. "detected" = clearly visible things; "inferred" = reasonable guesses from context; "uncertain" = what you cannot tell.',
    text: 'Describe this scene.', max: 700
  };
  if (task === 'identify') {
    const what = kind === 'money' ? 'an Algerian dinar banknote or coin: give the denomination if you can read it, otherwise say you cannot tell. Never guess an amount.'
      : kind === 'med' ? 'a medicine box or blister: give the name, strength and expiry date ONLY if clearly readable. Always add that the person must confirm the medicine and dose with a pharmacist.'
      : 'a product: give its name, brand and any clearly readable expiry date or key info.';
    return {
      system: COMMON + ' ' + reply + ' Task: identify ' + what + ' Reply with ONLY a JSON object: {"spoken": string (max 60 words), "certainty": "high|medium|low", "name": string}.',
      text: 'Identify the item in this image.', max: 400
    };
  }
  return {
    system: COMMON + ' ' + reply + ' Task: answer the person\'s question about this image in at most 60 words. If the image does not show the answer, say you cannot tell from this photo and suggest taking another photo or asking someone they trust.',
    text: 'Question: ' + question, max: 400
  };
}

function mock(task, lang) {
  const say = { en: { read: 'Mock reading: Pharmacy open from 8 to 10.', d: 'Mock scene: a table ahead, close. A glass on your right. I am not sure if it is full.', i: 'Mock result: a 500 dinar banknote, medium certainty.', a: 'Mock answer: the glass is on your right, near.' } }.en;
  if (task === 'read') return { text: say.read, spoken: say.read };
  if (task === 'describe') return { spoken: say.d, detected: [{ name: 'table', position: 'ahead', distance: 'close' }, { name: 'glass', position: 'right', distance: 'near' }], inferred: ['It may be mealtime.'], uncertain: ['Whether the glass is full.'] };
  if (task === 'identify') return { spoken: say.i, certainty: 'medium', name: '500 dinar banknote' };
  return { spoken: say.a };
}

module.exports = async (req, res) => {
  if (!L.guard(req, res, 'POST')) return;
  try {
    const c = L.cfg(), body = await L.readJson(req);
    const task = ['read', 'describe', 'identify', 'ask'].includes(body.task) ? body.task : null;
    if (!task) return L.send(res, 400, { error: 'bad_task' });
    const lang = L.langOf(body.lang), bad = L.checkImage(body.image);
    if (bad) return L.send(res, 400, { error: bad });
    if (task === 'ask' && !L.cleanText(body.question)) return L.send(res, 400, { error: 'question_missing' });
    if (c.mock) return L.send(res, 200, mock(task, lang));
    if (!c.anthropicKey) return L.send(res, 503, { error: 'not_configured' });
    const p = prompt(task, lang, body.kind, L.cleanText(body.question));
    const out = await L.claude({
      system: p.system, maxTokens: p.max,
      content: [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: body.image } }, { type: 'text', text: p.text }]
    });
    if (task === 'read') return L.send(res, 200, out.trim() === 'NO_TEXT' ? { text: '', spoken: '' } : { text: out, spoken: out });
    if (task === 'ask') return L.send(res, 200, { spoken: out });
    const j = L.extractJson(out);
    return L.send(res, 200, j && j.spoken ? j : { spoken: out });
  } catch (e) { L.fail(res, e); }
};
