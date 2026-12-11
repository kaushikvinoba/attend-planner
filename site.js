// The moving parts of the homepage. Nothing typed here is sent or saved.
const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)]
const calm = matchMedia('(prefers-reduced-motion:reduce)')
const pct = (a, h) => (h ? (Math.round(a / h * 1000) / 10) : 0) + '%'
// Same rules as the app: how many more can be missed, and how many must be attended to get back.
const canMiss = (a, h, m) => Math.max(0, Math.floor((100 * a - m * h) / m))
const mustGo = (a, h, m) => m >= 100 ? Infinity : Math.max(0, Math.ceil((m * h - 100 * a) / (100 - m)))

// A number that runs from its old value to the new one.
function run(el, to) {
  const from = parseFloat(el.dataset.v ?? to); el.dataset.v = to
  cancelAnimationFrame(el.raf); clearTimeout(el.end)
  const done = () => { cancelAnimationFrame(el.raf); el.textContent = to + '%' }
  if (calm.matches || from === to) return done()
  const t0 = performance.now(), step = t => { const p = Math.min(1, (t - t0) / 450), e = 1 - (1 - p) ** 3; if (p >= 1) return done(); el.textContent = (from + (to - from) * e).toFixed(1) + '%'; el.raf = requestAnimationFrame(step) }
  el.raf = requestAnimationFrame(step); el.end = setTimeout(done, 700)
}
const once = (el, fn, at = .35) => { const o = new IntersectionObserver(es => es.some(e => e.isIntersecting) && (o.disconnect(), fn()), { threshold: at }); o.observe(el) }

/* ---------- can I skip this class? ---------- */
const live = $('.live'), reg = $('.livereg'), yours = $('.yours'), held = $('#held'), att = $('#att'), min = $('#min')
const read = id => $$(`.reg.${id} i:not(.this)`).map(i => i.className || 'p')
const seqs = { maths: read('maths'), english: read('english'), physics: read('physics'), mine: [] }
const spread = (a, h) => { const out = Array(h).fill('p'), miss = h - a; for (let i = 0; i < miss; i++) out[Math.min(h - 1, Math.floor((i + .5) * h / miss))] = 'a'; return out }
const name = { maths: 'Maths', english: 'English', physics: 'Physics', mine: 'Your attendance' }
const num = (el, lo, hi) => { const v = Math.round(+el.value); return el.value === '' || !Number.isFinite(v) ? null : Math.min(hi, Math.max(lo, v)) }
let shown = ''

function words(s, a, h, m, skip) {
  const S = name[s], a2 = skip ? a : a + 1, h2 = h + 1, ok = 100 * a2 >= m * h2, was = 100 * a >= m * h, left = canMiss(a2, h2, m), need = mustGo(a2, h2, m), n = need === Infinity ? '' : need
  const back = need === Infinity ? '100% is out of reach after a missed class.' : null
  if (skip) return ok ? [left ? `Yes. ${S} stays above ${m}%.` : 'Yes, but only this one.', left ? `After this you could still miss ${left} more.` : 'No absences left to spare after this.']
    : [`Better not. ${S} ${was && h ? 'drops' : 'is'} below ${m}%.`, back ?? `Then attend the next ${n} to get back.`]
  if (!ok) return [s === 'mine' ? 'Yes, go. You need this one.' : `Yes, go. ${S} needs it.`, back ?? `Attend ${n} more and you are back at ${m}%.`]
  return [!was ? `Yes, go. You are back at ${m}%.` : a === h ? `${S} stays at 100%.` : `${S} goes up a little.`, left ? `You could still miss ${left} later.` : 'No absences to spare yet.']
}
function draw(fresh) {
  const s = $('input[name=subject]:checked').id, skip = $('#skip').checked, seq = seqs[s], m = s === 'mine' ? num(min, 1, 100) ?? 75 : 75, h = seq.length, a = seq.filter(c => c !== 'a').length
  yours.hidden = s !== 'mine'
  const over = s === 'mine' && (num(att, 0, 400) ?? 0) > (num(held, 1, 400) ?? h), [v, n] = over ? ['Check your numbers.', 'You can’t attend more classes than were held.'] : words(s, a, h, m, skip)
  $('.num', live).style.visibility = over ? 'hidden' : ''
  $('.verdict', live).textContent = v; $('.next', live).textContent = n; $('.num span', live).textContent = h ? `${pct(a, h)} now` : 'no classes yet'
  run($('.num b', live), parseFloat(pct(skip ? a : a + 1, h + 1)))
  const from = Math.max(0, seq.length - 65), key = s + seq.length
  if (fresh || key !== shown) {
    reg.replaceChildren(...seq.slice(from).map((c, i) => { const b = document.createElement('i'); b.className = c + ' in'; b.style.setProperty('--i', i); b.dataset.n = from + i; return b }), Object.assign(document.createElement('i'), { className: 'this' }))
    shown = key
  } else $$('i[data-n]', reg).forEach(b => { const c = seq[b.dataset.n]; if (!b.classList.contains(c)) b.className = c })
  const t = $('.this', reg); if (t.classList.contains('miss') !== skip) { const c = t.cloneNode(); c.className = skip ? 'this miss' : 'this'; t.replaceWith(c) }
  reg.setAttribute('aria-label', `${h} classes, ${a} attended, ${h - a} missed. The last box is this class.`)
}
function typed() {
  const h = num(held, 1, 400), a = num(att, 0, 400); if (h === null || a === null) return
  seqs.mine = spread(Math.min(a, h), h); draw()
}
// The page plays three answers by itself once, until someone touches it.
let demo = []
const stop = () => { demo.forEach(clearTimeout); demo = []; live.setAttribute('role', 'status') }
$$('.seg input').forEach(i => i.addEventListener('change', () => { stop(); draw() }))
;[held, att, min].forEach(i => { i.addEventListener('input', typed); i.addEventListener('focus', stop); i.addEventListener('change', () => { const seq = seqs.mine, v = { held: num(held, 1, 400) ?? seq.length, att: num(att, 0, 400) ?? seq.filter(c => c !== 'a').length, min: num(min, 1, 100) ?? 75 }[i.id]; if (i.value !== String(v)) i.value = v; typed() }) })
reg.addEventListener('click', e => {
  const n = e.target.dataset?.n; if (n === undefined) return
  stop(); const s = $('input[name=subject]:checked').id, seq = seqs[s]; seq[n] = seq[n] === 'a' ? 'p' : 'a'
  if (s === 'mine') att.value = seq.filter(c => c !== 'a').length
  draw()
})
$('.check').addEventListener('pointerdown', stop)
seqs.mine = spread(31, 40); live.hidden = reg.hidden = false; draw(true)
if (!calm.matches && scrollY < 200) demo = [['physics', 'skip', 2600], ['physics', 'go', 5000], ['maths', 'skip', 7400]].map(([s, c, t]) => setTimeout(() => { $('#' + s).checked = $('#' + c).checked = true; draw(); if (t === 7400) stop() }, t))
else stop()
if (matchMedia('(hover:hover)').matches && !calm.matches) { const hero = $('.hero'); hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); hero.style.setProperty('--lx', (20 + 60 * (e.clientX - r.left) / r.width) + '%'); hero.style.setProperty('--ly', (20 + 60 * (e.clientY - r.top) / r.height) + '%') }) }

/* ---------- the widget: it counts down and can be marked ---------- */
const widget = $('.widget'), ring = $('.ring .on'), rb = $('.ring b'), clock = $('.clock')
let left = 29 * 60 + 57
const tick = () => { clock.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left, ends 9:50`; left = left ? left - 1 : 50 * 60 }
tick(); setInterval(() => document.hidden || tick(), 1000)
const dial = v => { ring.style.setProperty('--v', v); run(rb, v) }
once(widget, () => { rb.dataset.v = 0; dial(85.7); setTimeout(() => $('.alert').classList.add('on'), 500) })
widget.addEventListener('click', e => {
  const b = e.target.closest('[data-mark]'); if (!b) return
  const on = b.getAttribute('aria-pressed') !== 'true'; $$('[data-mark]', widget).forEach(x => x.setAttribute('aria-pressed', on && x === b))
  const p = b.dataset.mark === 'p'; dial(!on ? 85.7 : p ? 86 : 83.7)
  $('.when').textContent = !on ? 'Now' : p ? 'Marked present' : 'Marked absent'; $('.skipit').textContent = !on ? 'Skip it: 83.7%' : p ? 'You can still miss 6' : 'You can still miss 5'
})

/* ---------- the rest of the semester ---------- */
const code = $('.view.code'), out = $('.typed span'), CODE = 'K7QM 4R2X'
let typing = 0
$$('li,.got', code).forEach((l, i) => l.style.setProperty('--i', i))
function join() {
  clearInterval(typing); if (calm.matches) { out.textContent = CODE; return code.classList.add('full') }
  code.classList.remove('full'); out.textContent = ''; let n = 0
  typing = setInterval(() => { out.textContent = CODE.slice(0, ++n); if (n >= CODE.length) { clearInterval(typing); typing = setTimeout(() => code.classList.add('full'), 280) } }, 90)
}
const show = part => { $$('[data-part]').forEach(b => b.setAttribute('aria-pressed', b.dataset.part === part)); $$('[data-view]').forEach(v => { v.loading = 'eager'; v.classList.toggle('on', v.dataset.view === part) }); clearInterval(typing); if (part === 'code') join() }
$$('[data-part]').forEach(b => b.addEventListener('click', () => { show(b.dataset.part); const r = $('.stage').getBoundingClientRect(); if (r.top > innerHeight * .8) $('.stage').scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }) }))
code.classList.add('on'); once($('.stage'), () => $('[data-part=code]').getAttribute('aria-pressed') === 'true' && join())

/* ---------- the Today card ---------- */
const say = $('.say'), tmut = $('#tmut'), SAY = { '': [say.textContent, tmut.textContent], p: ['Physics is going up.', 'You are at 74.4%. Attend 1 more class to get back to 75%.'], a: ['Physics would need you.', 'You are at 71.8%. Attend the next 5 classes to get back to 75%.'] }
$('.card').addEventListener('click', e => { const b = e.target.closest('[data-phy]'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true'; $$('[data-phy]').forEach(x => x.setAttribute('aria-pressed', on && x === b)); [say.textContent, tmut.textContent] = SAY[on ? b.dataset.phy : ''] })

/* ---------- the right button for this phone ---------- */
const ua = navigator.userAgent, android = /Android/i.test(ua), apple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), bottom = $('.bottom')
if (android && /Instagram|FBAN|FBAV/.test(ua)) $('.insta').hidden = false
if (apple) {
  const [get, web] = $$('.hero .acts .btn'); web.before(Object.assign(get, { href: 'app/', textContent: 'Open Attend' })); get.removeAttribute('download'); web.remove()
  const b = $('.btn', bottom); b.href = 'app/'; b.textContent = 'Open Attend'; b.removeAttribute('download')
}
if (android || apple) { bottom.hidden = false; const seen = new Map([[$('.hero'), true], [$('.install .btn'), false], [$('.foot'), false]]); const o = new IntersectionObserver(es => { es.forEach(e => seen.set(e.target, e.isIntersecting)); bottom.classList.toggle('on', ![...seen.values()].some(Boolean)) }); seen.forEach((_, e) => o.observe(e)) }
