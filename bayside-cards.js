// Bayside Cards — Home Assistant dashboard cards in the cast-panel style (Lexend, warm day / dark night / Halloween
// palettes, square corners, hard shadows). One bundle: each section below is its own block so names never clash.

// ════════════════════════════════════════ Cast panels: music, recipes, weather (cast-music-panel, cast-recipe-panel, cast-weather-panel)
{
class CastMusicPanel extends HTMLElement {
  setConfig(c) {
    if (!c.entities) throw new Error('entities required');
    this._c = c;
    if (!this.shadowRoot) {
      this.attachShadow({ mode: 'open' });
      this.shadowRoot.addEventListener('click', (e) => this._click(e));
      this.shadowRoot.addEventListener('pointerdown', (e) => this._down(e));
      this.shadowRoot.addEventListener('pointerup', (e) => { this._swipe(e); this._up(); });
      this.shadowRoot.addEventListener('pointercancel', () => this._up());
      this.shadowRoot.addEventListener('pointerleave', () => this._up());
      this.shadowRoot.addEventListener('input', (e) => this._input(e));
      this.shadowRoot.addEventListener('change', (e) => this._change(e));
    }
  }
  _probePh() {
    if (this._phTried) return; this._phTried = true;
    const c = this._c.placeholder ? [this._c.placeholder] : ['/local/covers/ALBUMS1.jpg', '/local/ALBUMS1.jpg', '/local/covers.png', '/local/covers.jpg', '/local/covers.jpeg', '/local/covers.webp', '/local/covers.gif', '/local/covers.svg', '/local/covers/cover.png', '/local/covers/cover.jpg', '/local/covers/covers.png', '/local/covers/covers.jpg'];
    const next = (i) => { if (i >= c.length) return; const im = new Image(); im.onload = () => { this._ph = c[i]; this._last = null; this._render(); }; im.onerror = () => next(i + 1); im.src = c[i]; };
    next(0);
  }
  connectedCallback() { this._tick = setInterval(() => this._progress(), 1000); }
  disconnectedCallback() { clearInterval(this._tick); }
  set hass(h) { this._h = h; if (!this._drag) this._render(); }
  getCardSize() { return 8; }
  _st(id) { return this._h && this._h.states[id]; }
  _main() {
    const s = this._st(this._c.main_sensor || 'sensor.main_sonos');
    const id = s && s.state;
    return this._c.entities.find((e) => e.entity === id) ? id : this._c.entities[0].entity;
  }
  _group() { const m = this._st(this._main()); return (m && m.attributes.group_members) || []; }
  _call(d, s, data) { this._h.callService(d, s, data); }
  _esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }
  _pal() {
    const n = this._st('binary_sensor.dashboard_night');
    const night = !n || n.state === 'on';
    return night
      ? { bg: '#303237', tile: '#45484f', text: '#f3efe7', muted: '#bab6ae', red: '#d26b5f', gold: '#e8b84f', sh: '#151618', line: 'rgba(255,255,255,0.18)' }
      : { bg: '#f6f3ec', tile: '#e4e1d9', text: '#1e1e1e', muted: '#5d5a54', red: '#b5483d', gold: '#c08f22', sh: '#1e1e1e', line: 'rgba(0,0,0,0.15)' };
  }
  _fmt(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  _pos(a, playing) {
    let p = a.media_position || 0;
    if (playing && a.media_position_updated_at) p += (Date.now() - new Date(a.media_position_updated_at).getTime()) / 1000;
    return Math.min(p, a.media_duration || p);
  }
  _progress() {
    const r = this.shadowRoot; if (!r || !this._h) return;
    const s = this._st(this._main()); if (!s) return;
    const a = s.attributes; const bar = r.querySelector('.bar'); const t = r.querySelector('.ptime');
    if (!bar || !a.media_duration) return;
    const p = this._pos(a, s.state === 'playing');
    bar.style.width = (100 * p / a.media_duration) + '%';
    if (t) t.textContent = this._fmt(p) + ' / ' + this._fmt(a.media_duration);
  }
  _tvish(s) { return s.attributes.media_title === 'TV' || s.attributes.source === 'TV'; }
  _render() {
    if (!this._h || !this._c) return;
    this._probePh();
    const P = this._pal();
    const full = (this._c.mode || 'full') === 'full';
    const mainId = this._main();
    const main = this._st(mainId) || { state: 'unavailable', attributes: {} };
    const ma = main.attributes;
    const mname = (this._c.entities.find((e) => e.entity === mainId) || {}).name || ma.friendly_name;
    const playing = main.state === 'playing';
    const hasMedia = (playing || main.state === 'paused') && ma.media_title && !this._tvish(main);
    const pic = hasMedia && ma.entity_picture ? ma.entity_picture : '';
    const grp = this._group();
    const vol = Math.round((ma.volume_level || 0) * 100);
    const status = playing ? 'Now playing' : main.state === 'paused' ? 'Paused' : 'Ready';
    const others = grp.filter((g) => g !== mainId).map((g) => (this._c.entities.find((e) => e.entity === g) || {}).name).filter(Boolean);
    const where = mname + (others.length ? ' + ' + others.join(', ') : '');
    const art = pic
      ? `<div class="art" data-act="open" style="background-image:url('${this._esc(pic)}')"></div>`
      : this._ph ? `<div class="art ph" data-act="open" style="background-image:url('${this._esc(this._ph)}')"></div>`
      : `<div class="art empty" data-act="open"><ha-icon icon="mdi:music"></ha-icon></div>`;
    const volume = `
      <div class="vol">
        <ha-icon icon="mdi:volume-medium"></ha-icon>
        <span class="vn">${this._esc(mname)}</span>
        <input type="range" min="0" max="100" value="${vol}" style="--v:${vol}%">
        <span class="vp">${vol}</span>
      </div>`;
    const media = `
      <div class="media">
        ${art}
        <div class="where"><span class="dot ${playing ? 'on' : ''}"></span>${this._esc(status)} &middot; ${this._esc(where)}</div>
        <div class="title" data-act="open">${this._esc(hasMedia ? ma.media_title : 'Nothing playing')}</div>
        <div class="artist">${this._esc(hasMedia ? (ma.media_artist || '') : 'Pick a speaker or tap Liked Songs')}</div>
        ${hasMedia && ma.media_duration ? `<div class="prog"><div class="bar"></div></div><div class="ptime"></div>` : ''}
        <div class="ctrls">
          <button data-act="prev"><ha-icon icon="mdi:skip-previous"></ha-icon></button>
          <button class="pp" data-act="pp"><ha-icon icon="${playing ? 'mdi:pause' : 'mdi:play'}"></ha-icon></button>
          <button data-act="next"><ha-icon icon="mdi:skip-next"></ha-icon></button>
          ${full ? '' : `<button class="spk" data-act="open"><ha-icon icon="mdi:speaker-multiple"></ha-icon></button><button class="spk hide" data-act="hide"><ha-icon icon="mdi:eye-off-outline"></ha-icon></button>`}
        </div>
        ${volume}
      </div>`;
    const tiles = this._c.entities.map((e) => {
      const s = this._st(e.entity) || { state: 'unavailable', attributes: {} };
      const isMain = e.entity === mainId;
      const inGrp = !isMain && grp.includes(e.entity);
      const sp = s.state === 'playing' && !this._tvish(s);
      const sub = sp ? (s.attributes.media_title || 'Playing') : this._tvish(s) && s.state === 'playing' ? 'TV' : s.state === 'paused' ? 'Paused' : '';
      return `<div class="tile ${isMain ? 'main' : ''} ${inGrp ? 'grp' : ''}" data-act="sel" data-ent="${e.entity}">
          <ha-icon class="ti" icon="${e.icon || 'mdi:speaker'}"></ha-icon>
          ${sp ? '<span class="eq"><i></i><i></i><i></i></span>' : ''}
          ${s.state === 'playing' ? `<div class="tv"><button data-act="vdn" data-ent="${e.entity}"><ha-icon icon="mdi:minus"></ha-icon></button><span>${Math.round((s.attributes.volume_level || 0) * 100)}</span><button data-act="vup" data-ent="${e.entity}"><ha-icon icon="mdi:plus"></ha-icon></button></div>` : ''}
          <div class="tn">${this._esc(e.name)}</div>
          <div class="ts">${this._esc(sub)}</div>
          ${isMain ? '' : `<button class="plus" data-act="grp" data-ent="${e.entity}"><ha-icon icon="${inGrp ? 'mdi:minus' : 'mdi:plus'}"></ha-icon></button>`}
        </div>`;
    }).join('');
    const pls = (this._c.playlists || []).map((p, i) => `<div class="tile pl" data-act="pl" data-i="${i}" style="background:${p.color || 'var(--tile)'}">
          <ha-icon class="ti" icon="${p.icon || 'mdi:playlist-music'}"></ha-icon>
          <div class="tn">${this._esc(p.name)}</div><div class="ts">Shuffle &middot; ${this._esc(mname)}</div></div>`).join('');
    const right = full ? `
      <div class="right">
        <div class="hdr"><span class="h1">Speakers</span><span class="hint">Tap to show &middot; Hold or + to group</span>
          <button class="x" data-act="close"><ha-icon icon="mdi:close"></ha-icon></button></div>
        <div class="grid">${tiles}</div>
        ${pls ? `<div class="h2">Playlists</div><div class="plrow">${pls}</div>` : ''}
      </div>` : '';
    const css = `
      :host { display:block; font-family: Lexend, var(--paper-font-body1_-_font-family, sans-serif);
        --bg:${P.bg}; --tile:${P.tile}; --text:${P.text}; --muted:${P.muted}; --red:${P.red}; --gold:${P.gold}; --sh:${P.sh}; --line:${P.line}; }
      ${this._c.overlay ? `:host { position:fixed; top:0; right:0; width:100vw; height:100vh; z-index:20; animation: sl .35s ease-out; }
        @keyframes sl { from { transform: translateX(100%); } to { transform: translateX(0); } }` : ''}
      * { box-sizing:border-box; }
      button { font:inherit; border:none; cursor:pointer; -webkit-tap-highlight-color:transparent; }
      .wrap { height:100%; background:var(--bg); color:var(--text); display:grid; ${full ? 'grid-template-columns: minmax(0,0.85fr) minmax(0,1.3fr); gap: 40px; padding: 34px 40px 26px; box-shadow:-18px 0 40px rgba(0,0,0,.35);' : 'padding: 4px 0 0; background:none;'} }
      .media { touch-action: pan-y; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; min-width:0; min-height:0; }
      .art { width:min(100%, ${full ? '40vh' : '33vh'}); aspect-ratio:1/1; border-radius:0; background-size:cover; background-position:center; background-color:var(--tile); cursor:pointer; flex:0 0 auto; }
      .art.empty { display:flex; align-items:center; justify-content:center; --mdc-icon-size:72px; color:var(--muted); }
      .where { margin-top:18px; font-size:15px; font-weight:600; letter-spacing:.06em; text-transform:uppercase; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; display:flex; align-items:center; justify-content:center; gap:8px; max-width:100%; }
      .dot { width:9px; height:9px; border-radius:50%; background:var(--muted); flex:0 0 auto; }
      .dot.on { background:var(--red); }
      .title { max-width:100%; margin-top:8px; font-size:${full ? '44px' : '27px'}; line-height:1.12; padding-bottom:3px; font-weight:800; letter-spacing:-.02em; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; cursor:pointer; }
      .artist { max-width:100%; margin-top:6px; font-size:${full ? '22px' : '18px'}; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      .prog { align-self:stretch; margin-top:16px; height:4px; background:var(--line); border-radius:0; overflow:hidden; }
      .bar { height:100%; width:0; background:var(--red); }
      .ptime { margin-top:6px; font-size:14px; color:var(--muted); }
      .ctrls { padding-top:16px; display:flex; align-items:center; justify-content:center; gap:18px; }
      .ctrls button { width:58px; height:58px; border-radius:50%; background:var(--tile); color:var(--text); display:flex; align-items:center; justify-content:center; --mdc-icon-size:30px; }
      .ctrls button.pp { width:74px; height:74px; background:var(--red); color:#fff; --mdc-icon-size:40px; }
      .ctrls button.spk { margin-left:6px; }
      .ctrls button.hide { margin-left:0; width:46px; height:46px; background:none; color:var(--muted); --mdc-icon-size:24px; }
      .right { display:flex; flex-direction:column; min-width:0; min-height:0; overflow:hidden; }
      .hdr { display:flex; align-items:center; gap:16px; margin-bottom:22px; }
      .h1 { font-size:32px; font-weight:800; }
      .hint { font-size:15px; color:var(--muted); }
      .x { margin-left:auto; width:52px; height:52px; border-radius:50%; background:var(--tile); color:var(--text); display:flex; align-items:center; justify-content:center; --mdc-icon-size:28px; }
      .grid { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); grid-auto-rows:minmax(0,1fr); gap:22px; flex:1 1 auto; min-height:0; }
      .grid .tile { aspect-ratio:auto; }
      .h2 { margin:26px 0 12px; font-size:15px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); }
      .plrow { display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:16px; }
      .tile.pl { color:#fff; padding:12px; }
      .tile.pl .ti, .tile.pl .ts { color:rgba(255,255,255,.85); }
      .tile.pl .tn { font-size:17px; }
      .tile.pl .ti { --mdc-icon-size:24px; top:10px; left:10px; }
      .tile { position:relative; aspect-ratio:1/1; min-height:0; background:var(--tile); border-radius:0; padding:16px; display:flex; flex-direction:column; justify-content:flex-end; cursor:pointer; user-select:none; -webkit-user-select:none; transition: transform .15s, box-shadow .15s; border:3px solid transparent; }
      .tile .ti { position:absolute; top:16px; left:16px; --mdc-icon-size:36px; color:var(--muted); }
      .tn { font-size:24px; font-weight:800; line-height:1.1; overflow-wrap:normal; word-break:keep-all; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
      .ts { margin-top:4px; font-size:13px; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-height:16px; }
      .tile.main { background:var(--gold); color:#1e1e1e; border-color:var(--sh); transform:translate(-6px,-6px); box-shadow:12px 12px 0 var(--sh); }
      .tile.main .ti, .tile.main .ts { color:#1e1e1e; }
      .tile.grp { background:var(--red); color:#fff; border-color:var(--sh); transform:translate(-5px,-5px); box-shadow:10px 10px 0 var(--sh); }
      .tile.grp .ti, .tile.grp .ts { color:rgba(255,255,255,.85); }
      .tile.grp .eq i { background:#fff; }
      .tile.liked { background:var(--red); color:#fff; }
      .tile.liked .ti, .tile.liked .ts { color:rgba(255,255,255,.85); }
      .plus { position:absolute; right:12px; top:12px; width:46px; height:46px; border-radius:50%; background:rgba(127,127,127,.22); color:inherit; display:flex; align-items:center; justify-content:center; --mdc-icon-size:24px; }
      .tile.grp .plus { background:rgba(255,255,255,.25); color:#fff; }
      .tv { margin:0 0 10px; display:flex; align-items:center; justify-content:space-between; gap:6px; align-self:stretch; background:rgba(127,127,127,.22); border-radius:0; padding:3px; }
      .tv button { flex:0 0 auto; width:44px; height:40px; border-radius:0; background:rgba(255,255,255,.18); color:inherit; display:flex; align-items:center; justify-content:center; --mdc-icon-size:22px; }
      .tv span { min-width:30px; text-align:center; font-size:16px; font-weight:800; }
      .eq { position:absolute; top:24px; left:64px; display:flex; gap:3px; align-items:flex-end; height:18px; }
      .eq i { width:4px; background:var(--red); border-radius:0; animation: eq 1s infinite ease-in-out; }
      .tile.main .eq i { background:#1e1e1e; }
      .eq i:nth-child(2) { animation-delay:.2s } .eq i:nth-child(3) { animation-delay:.4s }
      @keyframes eq { 0%,100% { height:5px } 50% { height:18px } }
      .vol { align-self:stretch; display:flex; align-items:center; gap:12px; margin-top:16px; padding-top:14px; border-top:1px solid var(--line); color:var(--muted); --mdc-icon-size:26px; }
      .vn { font-size:15px; font-weight:600; text-transform:uppercase; letter-spacing:.06em; white-space:nowrap; }
      .vp { font-size:16px; font-weight:700; color:var(--text); min-width:34px; text-align:right; }
      input[type=range] { -webkit-appearance:none; appearance:none; flex:1; height:4px; border-radius:0; outline:none; margin:0;
        background: linear-gradient(to right, var(--text) 0%, var(--text) var(--v), var(--line) var(--v), var(--line) 100%); }
      input[type=range]::-webkit-slider-thumb { -webkit-appearance:none; width:26px; height:26px; border-radius:50%; background:var(--text); border:4px solid var(--bg); box-shadow:0 0 0 1px var(--line); }
      input[type=range]::-moz-range-thumb { width:22px; height:22px; border-radius:50%; background:var(--text); border:4px solid var(--bg); }
    `;
    const html = `<style>${css}</style><div class="wrap">${media}${right}</div>`;
    if (html !== this._last) { this._last = html; this.shadowRoot.innerHTML = html; this._progress(); }
  }
  _ent(e) { const el = e.target.closest('[data-act]'); return el ? { act: el.dataset.act, ent: el.dataset.ent } : null; }
  _swipe(e) {
    if ((this._c.mode || 'full') === 'full' || this._sx == null) return;
    const dx = e.clientX - this._sx, dy = e.clientY - this._sy; this._sx = null;
    if (Math.abs(dx) > 80 && Math.abs(dy) < 70 && !this._drag) this._hide();
  }
  _hide() { this._call('input_boolean', 'turn_on', { entity_id: this._c.dismiss_entity || 'input_boolean.media_column_dismissed' }); }
  _down(e) {
    this._sx = e.clientX; this._sy = e.clientY;
    if (e.target.closest('input[type=range]')) { this._drag = true; return; }
    if (e.target.closest('.plus') || e.target.closest('.tv')) return;
    const t = e.target.closest('.tile[data-ent]'); if (!t) return;
    this._held = false;
    clearTimeout(this._ht);
    this._ht = setTimeout(() => { this._held = true; this._toggle(t.dataset.ent); if (navigator.vibrate) navigator.vibrate(30); }, 550);
  }
  _up() { clearTimeout(this._ht); if (this._drag) { this._drag = false; setTimeout(() => this._render(), 300); } }
  _toggle(ent) { this._call('script', 'sonos_toggle_group', { speaker: ent }); }
  _click(e) {
    const a = this._ent(e); if (!a) return;
    const m = this._main();
    const panel = this._c.panel_entity || 'input_boolean.media_panel_open';
    switch (a.act) {
      case 'sel': if (this._held) { this._held = false; return; } this._call('script', 'sonos_set_main', { speaker: a.ent }); break;
      case 'grp': e.stopPropagation(); this._toggle(a.ent); break;
      case 'vup': case 'vdn': { const st = this._st(a.ent); const v0 = (st && st.attributes.volume_level) || 0; const v1 = Math.max(0, Math.min(1, Math.round((v0 + (a.act === 'vup' ? 0.05 : -0.05)) * 100) / 100)); this._call('media_player', 'volume_set', { entity_id: a.ent, volume_level: v1 }); break; }
      case 'pl': { const pl = this._c.playlists[Number(e.target.closest('[data-i]').dataset.i)]; this._call('script', 'sonos_play_playlist', { media_id: pl.media_id, media_type: pl.media_type || 'playlist', speaker: m }); break; }
      case 'pp': this._call('media_player', 'media_play_pause', { entity_id: m }); break;
      case 'prev': this._call('media_player', 'media_previous_track', { entity_id: m }); break;
      case 'next': this._call('media_player', 'media_next_track', { entity_id: m }); break;
      case 'open': if ((this._c.mode || 'full') !== 'full') this._call('input_boolean', 'turn_on', { entity_id: panel }); break;
      case 'hide': this._hide(); break;
      case 'close': this._call('input_boolean', 'turn_off', { entity_id: panel }); break;
    }
  }
  _input(e) {
    const r = e.target; if (r.type !== 'range') return;
    r.style.setProperty('--v', r.value + '%');
    const p = this.shadowRoot.querySelector('.vp'); if (p) p.textContent = r.value;
  }
  _change(e) {
    const r = e.target; if (r.type !== 'range') return;
    this._call('media_player', 'volume_set', { entity_id: this._main(), volume_level: Number(r.value) / 100 });
    this._drag = false;
  }
}
if (!customElements.get('cast-music-panel')) customElements.define('cast-music-panel', CastMusicPanel);
window.customCards = window.customCards || [];
window.customCards.push({ type: 'cast-music-panel', name: 'Cast Music Panel', description: 'Big-tile Sonos speaker picker and now playing' });

class CastRecipePanel extends HTMLElement {
  setConfig(c) {
    this._c = Object.assign({
      entity: 'sensor.recipe_cards',
      dinner_entity: 'sensor.tonights_dinner',
      panel_entity: 'input_boolean.recipe_panel_open',
      set_script: 'script.set_tonights_dinner',
      full_recipe_hash: '#recipes',
      filters: [
        { name: 'Dinner', tag: 'Dinner', icon: 'mdi:silverware-fork-knife' },
        { name: 'Quick', quick: true, icon: 'mdi:timer-sand' },
        { name: 'EZ', tag: 'EZ Dinners', icon: 'mdi:lightning-bolt' },
        { name: 'Slow Cooker', tag: 'Slow Cooker', icon: 'mdi:pot-steam' },
        { name: 'Pressure', tag: 'Pressure Cooker', icon: 'mdi:pot-mix' },
        { name: 'Mexican', tag: 'Mexican', icon: 'mdi:taco' },
        { name: 'Pasta', tag: 'Pasta', icon: 'mdi:pasta' },
        { name: 'Game Day', tag: 'Game Day', icon: 'mdi:football' },
        { name: 'Breakfast', tag: 'Breakfast', icon: 'mdi:egg-fried' },
        { name: 'Dessert', tag: 'Dessert', icon: 'mdi:cupcake' },
        { name: 'All', all: true, icon: 'mdi:view-grid' },
      ],
    }, c || {});
    this._filter = this._filter || this._c.filters[0].name;
    if (!this.shadowRoot) {
      this.attachShadow({ mode: 'open' });
      this.shadowRoot.addEventListener('click', (e) => this._click(e));
    }
  }
  set hass(h) { this._h = h; this._render(); }
  getCardSize() { return 8; }
  _st(id) { return this._h && this._h.states[id]; }
  _esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }
  _pal() {
    const n = this._st('binary_sensor.dashboard_night');
    return (!n || n.state === 'on')
      ? { bg: '#303237', tile: '#45484f', text: '#f3efe7', muted: '#bab6ae', red: '#d26b5f', gold: '#e8b84f', sh: '#151618', line: 'rgba(255,255,255,0.18)' }
      : { bg: '#f6f3ec', tile: '#e4e1d9', text: '#1e1e1e', muted: '#5d5a54', red: '#b5483d', gold: '#c08f22', sh: '#1e1e1e', line: 'rgba(0,0,0,0.15)' };
  }
  _recipes() { const s = this._st(this._c.entity); return (s && s.attributes.recipes) || []; }
  _mins(r) { return r.total_time || ((r.prep_time || 0) + (r.cook_time || 0)) || null; }
  _list() {
    const f = this._c.filters.find((x) => x.name === this._filter) || this._c.filters[0];
    let l = this._recipes().filter((r) => r.title && r.title.toLowerCase() !== 'free choice');
    if (f.quick) l = l.filter((r) => { const m = this._mins(r); return m && m <= 30; });
    else if (f.tag) l = l.filter((r) => (r.tags || []).includes(f.tag));
    return l.sort((a, b) => (b.image ? 1 : 0) - (a.image ? 1 : 0) || a.title.localeCompare(b.title));
  }
  _fmt(m) { if (!m) return ''; return m >= 60 ? Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : '') : m + 'm'; }
  _tonight() {
    const d = this._st(this._c.dinner_entity); const t = d ? String(d.state).trim() : '';
    const r = this._recipes().find((x) => x.title && x.title.toLowerCase() === t.toLowerCase());
    return { title: t, recipe: r };
  }
  _hue(s) { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; }
  _ph(r) { const h = this._hue(r.title); return `linear-gradient(150deg, hsl(${h} 32% 52%), hsl(${(h + 40) % 360} 30% 38%))`; }
  _render() {
    try { this._render2(); } catch (err) { this.shadowRoot.innerHTML = '<div style="position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:20;background:#303237;color:#fff;padding:40px;font:20px sans-serif">Recipe panel error: ' + this._esc(err && err.message) + '</div>'; }
  }
  _render2() {
    if (!this._h || !this._c) return;
    const P = this._pal();
    const list = this._list();
    const tn = this._tonight();
    const sel = this._sel ? this._recipes().find((r) => r.id === this._sel) : null;
    const show = sel || tn.recipe;
    const isTonight = show && tn.recipe && show.id === tn.recipe.id;
    const key = JSON.stringify([P.bg, this._filter, this._sel, tn.title, list.length, (this._st(this._c.entity) || {}).last_updated, this._det ? this._det.id : null]);
    if (key === this._key) return;
    this._key = key;
    const scroller = this.shadowRoot.querySelector('.scroll');
    const scroll = scroller ? scroller.scrollTop : 0;
    const art = show
      ? (show.image ? `<div class="art" style="background-image:url('${this._esc(show.image)}')"></div>` : `<div class="art" style="background:${this._ph(show)}"><ha-icon icon="mdi:chef-hat"></ha-icon></div>`)
      : `<div class="art empty"><ha-icon icon="mdi:silverware-fork-knife"></ha-icon></div>`;
    const meta = show ? [
      show.prep_time ? `<span><b>${this._fmt(show.prep_time)}</b> prep</span>` : '',
      show.cook_time ? `<span><b>${this._fmt(show.cook_time)}</b> cook</span>` : '',
      this._mins(show) ? `<span><b>${this._fmt(this._mins(show))}</b> total</span>` : '',
      show.ingredient_count ? `<span><b>${show.ingredient_count}</b> ingredients</span>` : '',
    ].filter(Boolean).join('') : '';
    const tags = show ? (show.tags || []).map((t) => `<span class="tag">${this._esc(t)}</span>`).join('') : '';
    const left = `
      <div class="left">
        <div class="lbl">${isTonight || (!sel && tn.title) ? "Tonight's dinner" : 'Preview'}</div>
        ${art}
        <div class="ttl">${this._esc(show ? show.title : (tn.title ? tn.title.replace(/^./, (c) => c.toUpperCase()) : 'Nothing planned'))}</div>
        <div class="meta">${meta || (show ? '' : '<span>Pick a recipe on the right, or let the dice decide.</span>')}</div>
        <div class="tags">${tags}</div>
        <div class="acts">
          ${show && !isTonight ? `<button class="go" data-act="set" data-t="${this._esc(show.title)}"><ha-icon icon="mdi:check-bold"></ha-icon>Cook tonight</button>` : (show ? `<button class="go done" data-act="clear"><ha-icon icon="mdi:close-circle-outline"></ha-icon>Tonight &middot; tap to clear</button>` : `<button class="go done" data-act="none"><ha-icon icon="mdi:check-circle"></ha-icon>Free choice tonight</button>`)}
          <button data-act="dice"><ha-icon icon="mdi:dice-5"></ha-icon>Surprise me</button>
          <button data-act="full" ${show ? `data-id="${show.id}"` : 'disabled style="opacity:.45"'}><ha-icon icon="mdi:book-open-variant"></ha-icon>Full recipe</button>
        </div>
      </div>`;
    const chips = this._c.filters.map((f) => `<button class="chip ${f.name === this._filter ? 'on' : ''}" data-act="filter" data-f="${this._esc(f.name)}"><ha-icon icon="${f.icon}"></ha-icon>${this._esc(f.name)}</button>`).join('');
    const tiles = list.map((r) => {
      const on = (sel && sel.id === r.id);
      const tonight = tn.recipe && tn.recipe.id === r.id;
      const m = this._mins(r);
      const bg = r.image ? `background-image:url('${this._esc(r.image)}')` : `background:${this._ph(r)}`;
      return `<div class="tile ${on ? 'sel' : ''} ${tonight ? 'tn' : ''}" data-act="pick" data-id="${r.id}" style="${bg}">
        ${r.image ? '' : '<ha-icon class="ph" icon="mdi:chef-hat"></ha-icon>'}
        ${tonight ? '<span class="badge">Tonight</span>' : m ? `<span class="badge t">${this._fmt(m)}</span>` : ''}
        <div class="cap">${this._esc(r.title)}</div></div>`;
    }).join('');
    const css = `
      :host { display:block; position:fixed; top:0; left:0; width:100vw; height:100vh; z-index:20; font-family: Lexend, sans-serif; animation: sl .35s ease-out;
        --bg:${P.bg}; --tile:${P.tile}; --text:${P.text}; --muted:${P.muted}; --red:${P.red}; --gold:${P.gold}; --sh:${P.sh}; --line:${P.line}; }
      @keyframes sl { from { transform: translateX(100%); } to { transform: translateX(0); } }
      * { box-sizing:border-box; }
      button { font:inherit; border:none; cursor:pointer; -webkit-tap-highlight-color:transparent; }
      .wrap { height:100%; padding-bottom:32px !important; background:var(--bg); color:var(--text); display:grid; grid-template-columns:minmax(0,0.8fr) minmax(0,1.35fr); gap:44px; padding:30px 40px 24px; }
      .left { display:flex; flex-direction:column; min-width:0; min-height:0; }
      .lbl, .h2 { font-size:15px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); }
      .art { margin-top:12px; width:100%; aspect-ratio:4/3; max-height:42vh; border-radius:0; background-size:cover; background-position:center; background-color:var(--tile); box-shadow:10px 10px 0 var(--sh); display:flex; align-items:center; justify-content:center; color:rgba(255,255,255,.85); --mdc-icon-size:72px; flex:0 0 auto; }
      .art.empty { color:var(--muted); }
      .ttl { margin-top:22px; font-size:34px; font-weight:800; line-height:1.1; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
      .meta { margin-top:10px; display:flex; flex-wrap:wrap; gap:6px 16px; font-size:16px; color:var(--muted); }
      .meta b { color:var(--text); font-weight:800; }
      .tags { margin-top:10px; display:flex; flex-wrap:wrap; gap:6px; }
      .tag { font-size:13px; font-weight:700; padding:4px 10px; border-radius:0; background:var(--tile); color:var(--muted); }
      .acts { margin-top:auto; padding-top:16px; display:grid; grid-template-columns:1.4fr 1fr 1fr; gap:14px; }
      .acts button { height:64px; border-radius:0; background:var(--tile); color:var(--text); font-size:15px; font-weight:800; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; --mdc-icon-size:24px; box-shadow:6px 6px 0 var(--sh); }
      .acts .go { background:var(--red); color:#fff; flex-direction:row; gap:10px; font-size:17px; }
      .acts .go.done { background:var(--gold); color:#1e1e1e; }
      .right { display:flex; flex-direction:column; min-width:0; min-height:0; }
      .hdr { display:flex; align-items:center; gap:16px; }
      .h1 { font-size:32px; font-weight:800; }
      .hint { font-size:15px; color:var(--muted); }
      .x { margin-left:auto; width:52px; height:52px; border-radius:50%; background:var(--tile); color:var(--text); display:flex; align-items:center; justify-content:center; --mdc-icon-size:28px; }
      .chips { margin:12px 0 8px; padding-top:6px; padding-left:4px; display:flex; gap:10px; overflow-x:auto; padding-bottom:6px; scrollbar-width:none; flex:0 0 auto; }
      .chips::-webkit-scrollbar { display:none; }
      .chip { flex:0 0 auto; height:46px; padding:0 16px; border-radius:0; background:var(--tile); color:var(--text); font-size:15px; font-weight:800; display:flex; align-items:center; gap:8px; --mdc-icon-size:22px; border:2px solid transparent; }
      .chip.on { background:var(--gold); color:#1e1e1e; border-color:var(--sh); transform:translate(-3px,-3px); box-shadow:5px 5px 0 var(--sh); margin-left:3px; }
      .scroll { flex:1 1 auto; min-height:0; overflow-y:auto; scrollbar-width:none; }
      .scroll::-webkit-scrollbar { display:none; }
      .grid { display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:16px; padding:6px 14px 14px 6px; align-content:start; scrollbar-width:none; }
      .grid::-webkit-scrollbar { display:none; }
      .tile { position:relative; aspect-ratio:1/1; border-radius:0; background-size:cover; background-position:center; overflow:hidden; cursor:pointer; border:3px solid transparent; transition: transform .15s, box-shadow .15s; }
      .tile .ph { position:absolute; top:38%; left:50%; transform:translate(-50%,-50%); --mdc-icon-size:40px; color:rgba(255,255,255,.75); }
      .tile .cap { position:absolute; left:0; right:0; bottom:0; padding:28px 10px 9px; font-size:14px; font-weight:800; line-height:1.15; color:#fff; background:linear-gradient(transparent, rgba(0,0,0,.72)); display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; }
      .tile .badge { position:absolute; top:8px; right:8px; font-size:12px; font-weight:800; padding:3px 8px; border-radius:0; background:var(--gold); color:#1e1e1e; }
      .tile .badge.t { background:rgba(0,0,0,.55); color:#fff; }
      .tile.sel { border-color:var(--sh); transform:translate(-5px,-5px); box-shadow:10px 10px 0 var(--sh); }
      .tile.tn { border-color:var(--gold); }
      .empty-l { grid-column:1/-1; padding:30px 0; color:var(--muted); font-size:18px; }
      .det { height:100%; background:var(--bg); color:var(--text); display:grid; grid-template-columns:minmax(0,0.8fr) minmax(0,1.35fr); gap:44px; padding:30px 40px 24px; }
      .dl, .dr { min-height:0; overflow-y:auto; scrollbar-width:none; padding:0 14px 14px 0; }
      .dl::-webkit-scrollbar, .dr::-webkit-scrollbar { display:none; }
      .dart { width:100%; aspect-ratio:4/3; max-height:34vh; border-radius:0; background-size:cover; background-position:center; box-shadow:10px 10px 0 var(--sh); }
      .dttl { margin-top:20px; font-size:30px; font-weight:800; line-height:1.1; }
      .det .h2 { margin:20px 0 10px; }
      .ing { margin:0; padding:0; list-style:none; }
      .ing li { padding:9px 12px; margin-bottom:6px; border-radius:0; background:var(--tile); font-size:17px; line-height:1.3; }
      .dhdr { display:flex; align-items:center; gap:14px; }
      .back, .go2 { height:52px; padding:0 18px; border-radius:0; background:var(--tile); color:var(--text); font-size:17px; font-weight:800; display:flex; align-items:center; gap:8px; --mdc-icon-size:24px; box-shadow:6px 6px 0 var(--sh); }
      .go2 { background:var(--red); color:#fff; }
      .steps { margin:0; padding:0; list-style:none; counter-reset:st; }
      .steps li { counter-increment:st; position:relative; padding:14px 16px 14px 62px; margin-bottom:10px; border-radius:0; background:var(--tile); font-size:19px; line-height:1.4; }
      .steps li::before { content:counter(st); position:absolute; left:14px; top:12px; width:34px; height:34px; border-radius:0; background:var(--gold); color:#1e1e1e; font-weight:800; display:flex; align-items:center; justify-content:center; }
      .notes { white-space:pre-wrap; font-size:16px; line-height:1.45; color:var(--muted); padding-bottom:20px; }
    `;
    const det = this._det;
    const detail = det ? `<div class="det">
        <div class="dl">
          ${det.image ? `<div class="dart" style="background-image:url('${this._esc(det.image)}')"></div>` : `<div class="dart" style="background:${this._ph(det)}"></div>`}
          <div class="dttl">${this._esc(det.title)}</div>
          <div class="meta">${[det.prep_time ? `<span><b>${this._fmt(det.prep_time)}</b> prep</span>` : '', det.cook_time ? `<span><b>${this._fmt(det.cook_time)}</b> cook</span>` : '', this._mins(det) ? `<span><b>${this._fmt(this._mins(det))}</b> total</span>` : ''].join('')}</div>
          <div class="h2">Ingredients</div>
          <ul class="ing">${(det.ingredients || []).map((i) => `<li>${this._esc(i)}</li>`).join('') || '<li>No ingredients saved.</li>'}</ul>
        </div>
        <div class="dr">
          <div class="dhdr"><button class="back" data-act="back"><ha-icon icon="mdi:arrow-left"></ha-icon>Back</button>
            ${tn.recipe && tn.recipe.id === det.id ? '' : `<button class="go2" data-act="set" data-t="${this._esc(det.title)}"><ha-icon icon="mdi:check-bold"></ha-icon>Cook tonight</button>`}
            <button class="x" data-act="close"><ha-icon icon="mdi:close"></ha-icon></button></div>
          <div class="h2">Steps</div>
          <ol class="steps">${(det.instructions || []).map((i) => `<li>${this._esc(i)}</li>`).join('') || '<li>No steps saved.</li>'}</ol>
          ${det.notes ? `<div class="h2">Notes</div><div class="notes">${this._esc(det.notes)}</div>` : ''}
        </div></div>` : '';
    const html = `<style>${css}</style>${detail}<div class="wrap" ${det ? 'style="display:none"' : ''}>${left}
      <div class="right">
        <div class="hdr"><span class="h1">Recipes</span><span class="hint">${list.length} ${this._esc(this._filter.toLowerCase())} ideas &middot; tap to preview</span>
          <button class="x" data-act="close"><ha-icon icon="mdi:close"></ha-icon></button></div>
        <div class="chips">${chips}</div>
        <div class="scroll"><div class="grid">${tiles || '<div class="empty-l">No recipes with that tag yet.</div>'}</div></div>
      </div></div>`;
    this.shadowRoot.innerHTML = html;
    const g = this.shadowRoot.querySelector('.scroll'); if (g && !this._resetScroll) g.scrollTop = scroll; this._resetScroll = false;
  }
  _click(e) {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const a = el.dataset.act;
    if (a === 'filter') { this._filter = el.dataset.f; this._resetScroll = true; this._key = null; this._render(); }
    else if (a === 'pick') { this._sel = this._sel === el.dataset.id ? null : el.dataset.id; this._key = null; this._render(); }
    else if (a === 'dice') {
      const l = this._list(); if (!l.length) return;
      let r = l[Math.floor(Math.random() * l.length)];
      if (l.length > 1 && this._sel === r.id) r = l[(l.indexOf(r) + 1) % l.length];
      this._sel = r.id; this._key = null; this._render();
      const t = this.shadowRoot.querySelector(`.tile[data-id="${r.id}"]`); if (t) t.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    else if (a === 'set') { const [d, s] = this._c.set_script.split('.'); this._h.callService(d, s, { title: el.dataset.t }); this._sel = null; this._key = null; }
    else if (a === 'full') {
      if (!el.dataset.id) return;
      this._h.callWS({ type: 'recipecards/recipe_get', recipe_id: el.dataset.id }).then((r) => { this._det = r; this._key = null; this._render(); }).catch((err) => { this._det = Object.assign({ instructions: ['Could not load this recipe: ' + (err && err.message)] }, this._recipes().find((x) => x.id === el.dataset.id) || {}); this._key = null; this._render(); });
    }
    else if (a === 'back') { this._det = null; this._key = null; this._render(); }
    else if (a === 'clear') { const [d, s] = this._c.set_script.split('.'); this._h.callService(d, s, { title: '' }); this._sel = null; this._key = null; }
    else if (a === 'close') { this._det = null; this._key = null; this._h.callService('input_boolean', 'turn_off', { entity_id: this._c.panel_entity }); }
  }
}
if (!customElements.get('cast-recipe-panel')) customElements.define('cast-recipe-panel', CastRecipePanel);
window.customCards = window.customCards || [];
window.customCards.push({ type: 'cast-recipe-panel', name: 'Cast Recipe Panel', description: 'Full-screen recipe picker for the cast dashboard' });

class CastWeatherPanel extends HTMLElement {
  setConfig(c) {
    this._c = Object.assign({
      weather: 'weather.pirateweather',
      panel_entity: 'input_boolean.weather_panel_open',
      station: '', // a personal weather station's sensor prefix, e.g. 'sensor.my_station_'
      icons: 'https://bmcdn.nl/assets/weather-icons/v2.0/fill/',
    }, c || {});
    this._day = this._day || 0;
    if (!this.shadowRoot) {
      this.attachShadow({ mode: 'open' });
      this.shadowRoot.addEventListener('click', (e) => this._click(e));
    }
  }
  set hass(h) { this._h = h; this._sub(); this._render(); }
  getCardSize() { return 8; }
  connectedCallback() { this._sub(); }
  disconnectedCallback() { (this._uns || []).forEach((p) => p.then((u) => u && u()).catch(() => {})); this._uns = null; }
  _sub() {
    if (this._uns || !this._h || !this._h.connection || !this.isConnected) return;
    const mk = (t) => this._h.connection.subscribeMessage((m) => { this['_' + t] = m.forecast || []; this._key = null; this._render(); },
      { type: 'weather/subscribe_forecast', forecast_type: t, entity_id: this._c.weather });
    this._uns = [mk('hourly'), mk('daily')];
    this._uns.forEach((p) => p.catch((e) => { this._err = e && e.message; this._key = null; this._render(); }));
  }
  _st(id) { return this._h && this._h.states[id]; }
  _esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }
  _num(id) { const s = this._st(id); const v = s ? parseFloat(s.state) : NaN; return isNaN(v) ? null : v; }
  _pal() {
    const n = this._st('binary_sensor.dashboard_night');
    return (!n || n.state === 'on')
      ? { bg: '#303237', tile: '#45484f', text: '#f3efe7', muted: '#bab6ae', red: '#d26b5f', gold: '#e8b84f', sh: '#151618', line: 'rgba(255,255,255,0.18)', rain: '#6fa8dc' }
      : { bg: '#f6f3ec', tile: '#e4e1d9', text: '#1e1e1e', muted: '#5d5a54', red: '#b5483d', gold: '#c08f22', sh: '#1e1e1e', line: 'rgba(0,0,0,0.15)', rain: '#3d7fbf' };
  }
  _sunHours() {
    const s = this._st('sun.sun'); const a = (s && s.attributes) || {};
    const h = (iso, d) => { if (!iso) return d; const t = new Date(iso); return t.getHours() + t.getMinutes() / 60; };
    return { rise: h(a.next_rising, 7), set: h(a.next_setting, 18), a };
  }
  _isNight(dt) { const { rise, set } = this._sunHours(); const t = new Date(dt); const x = t.getHours() + t.getMinutes() / 60; return x < rise || x >= set; }
  _icon(cond, night) {
    const m = { 'clear-night': 'clear-night', cloudy: 'cloudy', exceptional: 'not-available', fog: 'fog', hail: 'hail', lightning: 'thunderstorms', 'lightning-rainy': 'thunderstorms-rain', partlycloudy: night ? 'partly-cloudy-night' : 'partly-cloudy-day', pouring: 'extreme-rain', rainy: 'rain', snowy: 'snow', 'snowy-rainy': 'sleet', sunny: night ? 'clear-night' : 'clear-day', windy: 'wind', 'windy-variant': 'wind' };
    return this._c.icons + (m[cond] || 'not-available') + '.svg';
  }
  _cond(c) {
    return ({ 'clear-night': 'Clear', cloudy: 'Cloudy', exceptional: 'Unusual', fog: 'Fog', hail: 'Hail', lightning: 'Lightning', 'lightning-rainy': 'Thunderstorms', partlycloudy: 'Partly cloudy', pouring: 'Heavy rain', rainy: 'Rain', snowy: 'Snow', 'snowy-rainy': 'Sleet', sunny: 'Sunny', windy: 'Windy', 'windy-variant': 'Windy' })[c] || (c || '—');
  }
  _compass(b) { if (b == null) return ''; return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(((b % 360) + 360) % 360 / 45) % 8]; }
  _hr(dt) { const d = new Date(dt); let h = d.getHours(); const ap = h < 12 ? 'a' : 'p'; h = h % 12 || 12; return h + ap; }
  _time(iso) { return iso ? new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '—'; }
  _dayName(dt, i) { if (i === 0) return 'Today'; return new Date(dt).toLocaleDateString([], { weekday: 'short' }); }
  _uvc(u) { return u <= 2 ? '#5fae63' : u <= 5 ? '#d9a83a' : u <= 7 ? '#e07b39' : u <= 10 ? '#c9564b' : '#9c6bb3'; }
  _hours() {
    const H = this._hourly || []; const D = this._daily || [];
    if (!this._day || !D[this._day]) { const now = Date.now() - 3600e3; return H.filter((x) => new Date(x.datetime).getTime() >= now).slice(0, 24); }
    const d = new Date(D[this._day].datetime); const y = d.getFullYear(), mo = d.getMonth(), da = d.getDate();
    return H.filter((x) => { const t = new Date(x.datetime); return t.getFullYear() === y && t.getMonth() === mo && t.getDate() === da; });
  }
  _chart(P, hrs) {
    if (!hrs.length) return `<div class="nodata">${this._err ? 'Forecast unavailable: ' + this._esc(this._err) : 'Loading forecast…'}</div>`;
    const W = 640, Ht = 360, top = 92, bot = 308, n = hrs.length, step = W / n;
    const ts = hrs.map((h) => h.temperature);
    let lo = Math.min(...ts), hi = Math.max(...ts); if (hi - lo < 6) { const m = (hi + lo) / 2; lo = m - 3; hi = m + 3; }
    const y = (t) => top + (hi - t) / (hi - lo) * (bot - 96 - top) + 14;
    const x = (i) => step * i + step / 2;
    const pts = hrs.map((h, i) => [x(i), y(h.temperature)]);
    const path = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const area = path + ` L ${pts[n - 1][0].toFixed(1)} ${bot} L ${pts[0][0].toFixed(1)} ${bot} Z`;
    const every = n > 16 ? 3 : 2;
    let s = `<svg viewBox="0 0 ${W} ${Ht}" preserveAspectRatio="xMidYMid meet">
      <defs><linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.red}" stop-opacity=".28"/><stop offset="1" stop-color="${P.red}" stop-opacity="0"/></linearGradient></defs>
      <line x1="0" y1="${bot}" x2="${W}" y2="${bot}" stroke="${P.line}" stroke-width="1"/>`;
    hrs.forEach((h, i) => {
      const pp = h.precipitation_probability || 0; const bh = pp / 100 * 84;
      if (bh > 0) s += `<rect x="${(x(i) - step * 0.36).toFixed(1)}" y="${(bot - bh).toFixed(1)}" width="${(step * 0.72).toFixed(1)}" height="${bh.toFixed(1)}" fill="${P.rain}" opacity=".85"/>`;
    });
    s += `<path d="${area}" fill="url(#tg)"/><path d="${path}" fill="none" stroke="${P.red}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>`;
    hrs.forEach((h, i) => {
      if (i % every) return;
      const pp = h.precipitation_probability || 0;
      s += `<image href="${this._icon(h.condition, this._isNight(h.datetime))}" x="${(x(i) - 30).toFixed(1)}" y="-6" width="60" height="60"/>`;
      s += `<circle cx="${pts[i][0].toFixed(1)}" cy="${pts[i][1].toFixed(1)}" r="4.5" fill="${P.bg}" stroke="${P.red}" stroke-width="3"/>`;
      s += `<text x="${x(i).toFixed(1)}" y="${(pts[i][1] - 14).toFixed(1)}" text-anchor="middle" class="tt">${Math.round(h.temperature)}°</text>`;
      if (pp >= 10) s += `<text x="${x(i).toFixed(1)}" y="${(bot - pp / 100 * 84 - 6).toFixed(1)}" text-anchor="middle" class="pt">${Math.round(pp)}%</text>`;
      s += `<text x="${x(i).toFixed(1)}" y="${bot + 30}" text-anchor="middle" class="ht">${i === 0 && !this._day ? 'Now' : this._hr(h.datetime)}</text>`;
    });
    return s + '</svg>';
  }
  _render() {
    if (!this._h || !this._c) return;
    const P = this._pal();
    const w = this._st(this._c.weather) || { state: '', attributes: {} }; const wa = w.attributes || {};
    const S = (k) => this._num(this._c.station + k);
    const temp = S('temperature') ?? wa.temperature;
    const D = this._daily || [];
    const key = JSON.stringify([P.bg, this._day, temp, w.last_updated, (this._hourly || []).length && this._hourly[0].datetime, D.length && D[0].datetime, (this._hourly || []).length, D.length, this._err,
      ['feels_like', 'humidity', 'dew_point', 'wind_speed', 'max_daily_gust', 'uv_index', 'relative_pressure', 'daily_rain', 'hourly_rain'].map(S), (this._st('sun.sun') || {}).state]);
    if (key === this._key) return; this._key = key;
    const night = (this._st('sun.sun') || {}).state === 'below_horizon';
    const today = D[0] || {};
    const fmt = (v, d = 0) => v == null ? '—' : Number(v).toFixed(d);
    const feels = S('feels_like') ?? wa.apparent_temperature;
    const hum = S('humidity') ?? wa.humidity;
    const dew = S('dew_point') ?? wa.dew_point;
    const wind = S('wind_speed') ?? wa.wind_speed;
    const gust = S('max_daily_gust') ?? wa.wind_gust_speed;
    const uv = S('uv_index') ?? wa.uv_index ?? 0;
    const pres = S('relative_pressure') ?? wa.pressure;
    const rain = S('daily_rain');
    const sun = this._sunHours().a;
    const nextSun = night ? ['Sunrise', 'mdi:weather-sunset-up', this._time(sun.next_rising)] : ['Sunset', 'mdi:weather-sunset-down', this._time(sun.next_setting)];
    const rainDay = D.findIndex((d) => (d.precipitation_probability || 0) >= 30);
    const outlook = !D.length ? '' : rainDay < 0 ? 'No rain expected this week'
      : `Rain ${rainDay === 0 ? 'likely today' : rainDay === 1 ? 'likely tomorrow' : 'possible ' + new Date(D[rainDay].datetime).toLocaleDateString([], { weekday: 'long' })} · ${Math.round(D[rainDay].precipitation_probability)}%`;
    const tile = (icon, label, val, unit, sub, color) => `<div class="st"><ha-icon icon="${icon}" style="${color ? 'color:' + color : ''}"></ha-icon><div class="sv">${val}<small>${unit || ''}</small></div><div class="sl">${label}${sub ? ' · ' + sub : ''}</div></div>`;
    const left = `<div class="left">
        <div class="now">
          <img class="big" src="${this._icon(w.state, night)}">
          <div><div class="temp">${temp == null ? '—' : Math.round(temp)}°</div>
          <div class="cond">${this._esc(this._cond(w.state))}</div></div>
        </div>
        <div class="hl">${today.temperature != null ? `<span>H <b>${Math.round(today.temperature)}°</b></span><span>L <b>${Math.round(today.templow)}°</b></span>` : ''}<span>Feels <b>${fmt(feels)}°</b></span></div>
        <div class="outlook ${rainDay >= 0 ? 'wet' : ''}"><ha-icon icon="${rainDay >= 0 ? 'mdi:umbrella-outline' : 'mdi:weather-sunny'}"></ha-icon>${this._esc(outlook)}</div>
        <div class="stats">
          ${tile('mdi:water-percent', 'Humidity', fmt(hum), '%')}
          ${tile('mdi:thermometer-water', 'Dew point', fmt(dew), '°')}
          ${tile('mdi:weather-windy', 'Wind', fmt(wind), ' mph', this._compass(wa.wind_bearing))}
          ${tile('mdi:weather-dust', 'Gust today', fmt(gust), ' mph')}
          ${tile('mdi:sun-wireless-outline', 'UV index', fmt(uv), '', uv <= 2 ? 'low' : uv <= 5 ? 'moderate' : uv <= 7 ? 'high' : 'very high', this._uvc(uv))}
          ${tile('mdi:gauge', 'Pressure', fmt(pres, 2), ' in')}
          ${tile('mdi:weather-pouring', 'Rain today', fmt(rain, 2), ' in', '', rain ? P.rain : '')}
          ${tile('mdi:eye-outline', 'Visibility', fmt(wa.visibility, 0), ' mi')}
          ${tile(nextSun[1], nextSun[0], nextSun[2], '')}
        </div>
      </div>`;
    const glo = D.length ? Math.min(...D.map((d) => d.templow ?? d.temperature)) : 0;
    const ghi = D.length ? Math.max(...D.map((d) => d.temperature)) : 1;
    const days = D.slice(0, 7).map((d, i) => {
      const pp = Math.round(d.precipitation_probability || 0);
      const l = ((d.templow ?? d.temperature) - glo) / Math.max(1, ghi - glo) * 100, r = (d.temperature - glo) / Math.max(1, ghi - glo) * 100;
      return `<div class="day ${i === this._day ? 'on' : ''}" data-act="day" data-i="${i}">
        <div class="dn">${this._dayName(d.datetime, i)}</div>
        <img src="${this._icon(d.condition, false)}">
        <div class="dh">${Math.round(d.temperature)}°<span>${d.templow != null ? Math.round(d.templow) + '°' : ''}</span></div>
        <div class="rng"><i style="left:${l}%;right:${100 - r}%"></i></div>
        <div class="dp ${pp >= 20 ? 'wet' : ''}"><ha-icon icon="mdi:water"></ha-icon>${pp}%${d.precipitation ? ' · ' + Number(d.precipitation).toFixed(2) + '"' : ''}</div>
      </div>`;
    }).join('');
    const hrs = this._hours();
    const label = !this._day ? 'Next 24 hours' : new Date(D[this._day].datetime).toLocaleDateString([], { weekday: 'long' }) + ' by the hour';
    const css = `
      :host { display:block; position:fixed; top:0; left:0; width:100vw; height:100vh; z-index:20; font-family: Lexend, sans-serif; animation: sl .35s ease-out;
        --bg:${P.bg}; --tile:${P.tile}; --text:${P.text}; --muted:${P.muted}; --red:${P.red}; --gold:${P.gold}; --sh:${P.sh}; --line:${P.line}; --rain:${P.rain}; }
      @keyframes sl { from { transform: translateX(100%); } to { transform: translateX(0); } }
      * { box-sizing:border-box; }
      button { font:inherit; border:none; cursor:pointer; -webkit-tap-highlight-color:transparent; }
      .wrap { height:100%; background:var(--bg); color:var(--text); display:grid; grid-template-columns:minmax(0,0.82fr) minmax(0,1.3fr); grid-template-rows:auto minmax(0,1fr); gap:10px 40px; padding:26px 40px 30px; }
      .hdr { grid-column:1/-1; display:flex; align-items:center; gap:16px; }
      .h1 { font-size:32px; font-weight:800; }
      .hint { font-size:15px; color:var(--muted); }
      .x { margin-left:auto; width:52px; height:52px; border-radius:50%; background:var(--tile); color:var(--text); display:flex; align-items:center; justify-content:center; --mdc-icon-size:28px; }
      .lbl { font-size:15px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); }
      .left { display:flex; flex-direction:column; min-height:0; }
      .now { display:flex; align-items:center; gap:6px; margin-top:-6px; }
      .big { width:128px; height:128px; margin-left:-14px; filter: drop-shadow(0 3px 5px rgba(0,0,0,.35)); }
      .temp { font-size:96px; font-weight:800; line-height:.95; letter-spacing:-.04em; }
      .cond { font-size:22px; font-weight:700; color:var(--muted); margin-top:4px; }
      .hl { display:flex; gap:18px; font-size:18px; color:var(--muted); margin-top:4px; }
      .hl b { color:var(--text); font-weight:800; }
      .outlook { margin-top:12px; display:flex; align-items:center; gap:8px; font-size:16px; font-weight:700; padding:8px 12px; border-radius:0; background:var(--tile); --mdc-icon-size:22px; align-self:flex-start; }
      .outlook.wet { background:var(--rain); color:#fff; }
      .stats { margin-top:16px; flex:1 1 auto; min-height:0; display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); grid-auto-rows:minmax(0,1fr); gap:10px; }
      .st { background:var(--tile); border-radius:0; padding:10px 12px; display:flex; flex-direction:column; justify-content:flex-end; position:relative; min-height:0; overflow:hidden; }
      .st ha-icon { position:absolute; top:9px; left:11px; --mdc-icon-size:32px; color:var(--muted); }
      .sv { font-size:30px; font-weight:800; line-height:1.05; white-space:nowrap; }
      .sv small { font-size:16px; font-weight:700; color:var(--muted); }
      .sl { font-size:15px; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px; }
      .right { display:flex; flex-direction:column; min-width:0; min-height:0; }
      .chart { flex:1 1 auto; min-height:0; display:flex; align-items:center; justify-content:center; margin:4px 0 8px; }
      .chart svg { width:100%; height:100%; overflow:visible; }
      .tt { font-size:23px; font-weight:800; fill:var(--text); }
      .pt { font-size:15px; font-weight:800; fill:var(--rain); }
      .ht { font-size:19px; font-weight:600; fill:var(--muted); }
      .nodata { color:var(--muted); font-size:18px; }
      .days { display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:10px; margin:8px 0 12px; padding:6px 8px 8px 6px; }
      .day { background:var(--tile); border-radius:0; padding:9px 6px 8px; display:flex; flex-direction:column; align-items:center; cursor:pointer; border:3px solid transparent; transition: transform .15s, box-shadow .15s; }
      .day.on { background:var(--gold); color:#1e1e1e; border-color:var(--sh); transform:translate(-4px,-4px); box-shadow:8px 8px 0 var(--sh); }
      .dn { font-size:17px; font-weight:800; }
      .day img { width:46px; height:46px; margin:2px 0; filter: drop-shadow(0 2px 3px rgba(0,0,0,.3)); }
      .dh { font-size:22px; font-weight:800; }
      .dh span { font-size:15px; color:var(--muted); margin-left:5px; font-weight:700; }
      .day.on .dh span, .day.on .dp { color:#1e1e1e; }
      .rng { align-self:stretch; margin:6px 4px 6px; height:5px; border-radius:0; background:var(--line); position:relative; }
      .rng i { position:absolute; top:0; bottom:0; border-radius:0; background:linear-gradient(90deg, var(--rain), var(--red)); }
      .dp { font-size:13px; font-weight:700; color:var(--muted); display:flex; align-items:center; gap:2px; --mdc-icon-size:13px; white-space:nowrap; }
      .dp.wet { color:var(--rain); }
      .day.on .dp.wet { color:#1e1e1e; }
    `;
    this.shadowRoot.innerHTML = `<style>${css}</style><div class="wrap">
      <div class="hdr"><span class="h1">Weather</span><span class="hint">${this._esc((this._st(this._c.station + 'temperature') ? 'Nearby station' : 'Pirate Weather'))} &middot; forecast by Pirate Weather</span>
        <button class="x" data-act="close"><ha-icon icon="mdi:close"></ha-icon></button></div>
      ${left}
      <div class="right">
        <div class="lbl">7-day forecast</div>
        <div class="days">${days}</div>
        <div class="lbl">${this._esc(label)}${this._day ? ' · <span style="color:var(--red)" data-act="day" data-i="0">tap Today to reset</span>' : ''}</div>
        <div class="chart">${this._chart(P, hrs)}</div>
      </div></div>`;
  }
  _click(e) {
    const el = e.target.closest('[data-act]'); if (!el) return;
    if (el.dataset.act === 'day') { const i = Number(el.dataset.i); this._day = i === this._day ? 0 : i; this._key = null; this._render(); }
    else if (el.dataset.act === 'close') { this._day = 0; this._h.callService('input_boolean', 'turn_off', { entity_id: this._c.panel_entity }); }
  }
}
if (!customElements.get('cast-weather-panel')) customElements.define('cast-weather-panel', CastWeatherPanel);
window.customCards = window.customCards || [];
window.customCards.push({ type: 'cast-weather-panel', name: 'Cast Weather Panel', description: 'Full-screen forecast for the cast dashboard' });
}

// ════════════════════════════════════════ TV remote panel (tv-remote-panel)
{
// TV Remote Panel — phone-sized TV remote in the cast-panel style (Lexend, warm palette, hard shadows).
// Modes: 'remote' (one TV) and 'index' (all TVs). Kinds: 'harmony' (Harmony activities + Apple TV) and 'google' (Google TV).
const TVR_APPS = {
  'YouTube TV': { d: 'tv.youtube.com', c: '#282828', f: '#fff', s: 'YT TV' },
  'Netflix': { d: 'netflix.com', c: '#141414', f: '#fff' },
  'Movies Anywhere': { d: 'moviesanywhere.com', c: '#13233f', f: '#fff', s: 'Movies' },
  'Plex': { d: 'plex.tv', c: '#1f2326', f: '#e5a00d' },
  'YouTube': { d: 'youtube.com', c: '#ff0033', f: '#fff' },
  'Disney+': { d: 'disneyplus.com', c: '#0b1e4f', f: '#fff' },
  'Prime Video': { d: 'primevideo.com', c: '#0f79af', f: '#fff', s: 'Prime' },
  'NostalgiaTV': { i: 'mdi:television-classic', c: '#7a3b2e', f: '#fff', s: 'Nostalgia' },
  'HBO Max': { d: 'hbomax.com', c: '#002be7', f: '#fff' },
  'Hulu': { d: 'hulu.com', c: '#1ce783', f: '#0b0c0f' },
  'Peacock': { d: 'peacocktv.com', c: '#000000', f: '#fff' },
  'Spotify': { d: 'spotify.com', c: '#1db954', f: '#0b0c0f' },
  'ESPN': { d: 'espn.com', c: '#cc0000', f: '#fff' },
  'Home': { i: 'mdi:home', c: null },
};
const TVR_SRC_ICONS = [
  [/apple/i, 'mdi:apple'], [/ps5|playstation/i, 'mdi:sony-playstation'], [/xbox/i, 'mdi:microsoft-xbox'],
  [/nintendo|switch/i, 'mdi:nintendo-switch'], [/steam/i, 'mdi:steam'], [/pc/i, 'mdi:desktop-tower-monitor'],
  [/tv/i, 'mdi:television-classic'],
];
const TVR_KEYS = {
  harmony: { up: 'up', down: 'down', left: 'left', right: 'right', select: 'select', back: 'menu', home: 'home', pp: 'play_pause', rew: 'skip_backward', ff: 'skip_forward' },
  google: { up: 'DPAD_UP', down: 'DPAD_DOWN', left: 'DPAD_LEFT', right: 'DPAD_RIGHT', select: 'DPAD_CENTER', back: 'BACK', home: 'HOME', pp: 'MEDIA_PLAY_PAUSE', rew: 'MEDIA_REWIND', ff: 'MEDIA_FAST_FORWARD', vup: 'VOLUME_UP', vdn: 'VOLUME_DOWN', mute: 'VOLUME_MUTE' },
};

class TvRemotePanel extends HTMLElement {
  setConfig(c) {
    if (!c.select && c.mode !== 'index') throw new Error('select required');
    this._c = c; this._last = null;
    if (!this.shadowRoot) {
      this.attachShadow({ mode: 'open' });
      const r = this.shadowRoot;
      r.addEventListener('click', (e) => this._click(e));
      r.addEventListener('pointerdown', (e) => this._pd(e));
      r.addEventListener('pointermove', (e) => this._pm(e));
      r.addEventListener('pointerup', (e) => this._pu(e));
      r.addEventListener('pointercancel', () => this._pend());
      r.addEventListener('input', (e) => this._vin(e));
      r.addEventListener('change', (e) => this._vch(e));
      // keep touchpad swipes inside the card (stops page swipe-navigation / scrolling)
      const inPad = (e) => e.target && e.target.closest && e.target.closest('[data-pad]') && !e.target.closest('[data-act]');
      r.addEventListener('touchstart', (e) => { if (inPad(e)) e.stopPropagation(); }, { passive: true });
      r.addEventListener('touchmove', (e) => { if (inPad(e)) { e.stopPropagation(); if (e.cancelable) e.preventDefault(); } }, { passive: false });
      r.addEventListener('touchend', (e) => { if (inPad(e)) e.stopPropagation(); }, { passive: true });
    }
  }
  set hass(h) { this._h = h; if (!this._pad && !this._drag) this._render(); }
  getCardSize() { return 14; }
  disconnectedCallback() { this._pend(); if (this._kb) { window.removeEventListener('keydown', this._kb, true); this._kb = null; } }
  connectedCallback() {
    // On a computer: arrow keys move, Enter selects, Backspace goes back, H home — for the remote that's on screen
    if (this._kb) return;
    this._kb = (e) => {
      const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'select', Backspace: 'back', h: 'home', H: 'home' };
      const k = map[e.key]; if (!k || e.metaKey || e.ctrlKey || e.altKey) return;
      const path = e.composedPath ? e.composedPath() : []; const t = path[0];
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || ''))) return;
      const pad = this.shadowRoot && this.shadowRoot.querySelector('[data-pad]');
      if (!pad || pad.classList.contains('dis')) return;
      const b = pad.getBoundingClientRect(); if (!b.width || !b.height || b.bottom < 0 || b.top > innerHeight) return;
      e.preventDefault(); e.stopPropagation();
      this._send(k); this._flash(k === 'select' ? '.ok' : `.ch[data-d="${k}"]`);
    };
    window.addEventListener('keydown', this._kb, true);
  }
  _st(id) { return id && this._h && this._h.states[id]; }
  _call(d, s, data) { this._h.callService(d, s, data); }
  _esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }
  _pal() {
    const n = this._st('binary_sensor.dashboard_night');
    const night = !n || n.state === 'on';
    return night
      ? { bg: '#303237', tile: '#45484f', text: '#f3efe7', muted: '#bab6ae', red: '#d26b5f', gold: '#e8b84f', sh: '#151618', line: 'rgba(255,255,255,0.18)' }
      : { bg: '#f6f3ec', tile: '#e4e1d9', text: '#1e1e1e', muted: '#5d5a54', red: '#b5483d', gold: '#c08f22', sh: '#1e1e1e', line: 'rgba(0,0,0,0.15)' };
  }
  _kind() { return this._c.kind || 'google'; }
  _srcIcon(n) { const m = TVR_SRC_ICONS.find(([re]) => re.test(n)); return m ? m[1] : 'mdi:television'; }

  // ---- state helpers ----
  _roomState(r) {
    const sel = this._st(r.select); const opt = sel ? sel.state : 'Off';
    const kind = r.kind || 'google';
    const rem = this._st(r.remote);
    const paired = !!rem && rem.state !== 'unavailable';
    const on = kind === 'google' ? !!rem && rem.state === 'on' : opt !== 'Off';
    let label = on ? (opt && opt !== 'Off' ? opt : 'On') : 'Off';
    const pl = this._st(r.player);
    if (on && kind === 'harmony' && pl && pl.attributes.app_name && /apple/i.test(opt)) label = pl.attributes.app_name;
    return { opt, on, paired, label, kind };
  }

  // ---- rendering ----
  _render() {
    if (!this._h || !this._c) return;
    const P = this._pal();
    const body = this._c.mode === 'index' ? this._renderIndex() : this._renderRemote();
    const css = this._css(P);
    const html = `<style>${css}</style><div class="wrap">${body}</div>`;
    if (html !== this._last) {
      this._last = html; this.shadowRoot.innerHTML = html;
      const row = this.shadowRoot.querySelector('.rooms'); const cur = row && row.querySelector('.chip.cur');
      if (cur) row.scrollLeft = Math.max(0, cur.offsetLeft - row.offsetLeft - 16);
    }
  }
  _rooms(activePath) {
    const rooms = this._c.rooms || [];
    if (!rooms.length) return '';
    const idx = this._c.index_path || '/tv-remote/tvs';
    const home = this._c.home_path || '/lovelace';
    return `<div class="rooms">
      <button class="chip ic" data-act="nav" data-path="${this._esc(home)}" aria-label="Home"><ha-icon icon="mdi:home-variant"></ha-icon></button>
      <button class="chip ic ${activePath === idx ? 'cur' : ''}" data-act="nav" data-path="${this._esc(idx)}" aria-label="All TVs"><ha-icon icon="mdi:view-grid"></ha-icon></button>
      ${rooms.map((r) => {
      const s = this._roomState(r);
      return `<button class="chip ${r.path === activePath ? 'cur' : ''}" data-act="nav" data-path="${this._esc(r.path)}">
        <span class="dot ${s.on ? 'on' : ''}"></span>${this._esc(r.short || r.name)}</button>`;
    }).join('')}</div>`;
  }
  // Volume row on an index tile: the room's speaker if it has one (with its level), otherwise the Google TV's own volume keys.
  _tileVol(r, s) {
    const ve = this._st(r.volume);
    if (ve && ve.state !== 'unavailable') {
      const m = !!ve.attributes.is_volume_muted;
      const v = Math.round(100 * (ve.attributes.volume_level || 0));
      return `<div class="tvol"><button data-act="rvol" data-room="${this._esc(r.path)}" data-d="-1" aria-label="Volume down"><ha-icon icon="mdi:minus"></ha-icon></button>
        <span class="${m ? 'mu' : ''}">${m ? 'Muted' : v}</span>
        <button data-act="rvol" data-room="${this._esc(r.path)}" data-d="1" aria-label="Volume up"><ha-icon icon="mdi:plus"></ha-icon></button></div>`;
    }
    if ((r.kind || 'google') === 'google' && r.remote) {
      return `<div class="tvol ${s.paired ? '' : 'dis'}"><button data-act="rvol" data-room="${this._esc(r.path)}" data-d="-1" aria-label="Volume down"><ha-icon icon="mdi:volume-minus"></ha-icon></button>
        <span><ha-icon icon="mdi:volume-high"></ha-icon></span>
        <button data-act="rvol" data-room="${this._esc(r.path)}" data-d="1" aria-label="Volume up"><ha-icon icon="mdi:volume-plus"></ha-icon></button></div>`;
    }
    return '';
  }
  _roomVol(r, d) {
    const ve = this._st(r.volume);
    if (ve && ve.state !== 'unavailable') {
      const lvl = Math.min(1, Math.max(0, (ve.attributes.volume_level || 0) + d * (r.volume_step || this._c.volume_step || 0.03)));
      return this._call('media_player', 'volume_set', { entity_id: r.volume, volume_level: Math.round(lvl * 100) / 100 });
    }
    if ((r.kind || 'google') === 'google' && r.remote) this._call('remote', 'send_command', { entity_id: r.remote, command: d > 0 ? 'VOLUME_UP' : 'VOLUME_DOWN' });
  }
  _renderIndex() {
    const rooms = this._c.rooms || [];
    const tiles = rooms.map((r) => {
      if (r.placeholder) {
        return `<div class="rt ph"><ha-icon class="ti" icon="${this._esc(r.icon || 'mdi:television')}"></ha-icon>
          <div class="tn">${this._esc(r.name)}</div><div class="ts">Coming soon</div></div>`;
      }
      const s = this._roomState(r);
      return `<div class="rt ${s.on ? 'on' : ''}" data-act="nav" data-path="${this._esc(r.path)}">
        <ha-icon class="ti" icon="${this._esc(r.icon || 'mdi:television')}"></ha-icon>
        <button class="pw sm ${s.on ? 'on' : ''}" data-act="rpower" data-room="${this._esc(r.path)}"><ha-icon icon="mdi:power"></ha-icon></button>
        <div class="tn">${this._esc(r.name)}</div>
        <div class="ts">${s.paired ? this._esc(s.label) : 'Not paired yet'}</div>
        ${this._tileVol(r, s)}
      </div>`;
    }).join('');
    const home = this._c.home_path;
    return `<div class="hdr">${home ? `<button class="gb" data-act="nav" data-path="${this._esc(home)}" aria-label="Back to Bayside"><ha-icon icon="mdi:home-variant"></ha-icon></button>` : ''}<div class="hl"><div class="h1">${this._esc(this._c.title || 'TVs')}</div>
      <div class="st">Tap a room for its remote</div></div></div>
      <div class="rgrid">${tiles}</div>`;
  }
  _renderRemote() {
    const c = this._c; const kind = this._kind();
    const s = this._roomState(c);
    const pl = this._st(c.player);
    const path = c.path || location.pathname;

    const power = `<button class="pw ${s.on ? 'on' : ''}" data-act="power" aria-label="Power"><ha-icon icon="mdi:power"></ha-icon></button>`;
    // now playing: only while the TV is on and something is actually playing/paused
    let np = '';
    const live = s.on && pl && ['playing', 'paused', 'buffering'].includes(pl.state) && (kind === 'google' || /apple/i.test(s.opt));
    if (live) {
      const a = pl.attributes;
      const title = a.media_title || '';
      if (title) {
        const sub = [a.media_artist || a.media_series_title, a.app_name].filter(Boolean).join(' · ');
        const art = a.entity_picture ? `<div class="npart" style="background-image:url('${this._esc(a.entity_picture)}')"></div>`
          : `<div class="npart e"><ha-icon icon="mdi:play-box-outline"></ha-icon></div>`;
        np = `<div class="np">${art}<div class="npt"><div class="npa">${this._esc(title)}</div>${sub ? `<div class="nps">${this._esc(sub)}</div>` : ''}</div>
          <div class="eq ${pl.state === 'playing' ? '' : 'still'}"><i></i><i></i><i></i></div>${power}</div>`;
      }
    }

    let srcs = '';
    if (kind === 'harmony') {
      const sel = this._st(c.select);
      const opts = ((sel && sel.attributes.options) || []).filter((o) => o !== 'Off');
      srcs = `<div class="srcs" style="grid-template-columns:repeat(${Math.max(1, opts.length)}, minmax(0,1fr))">${opts.map((o) => {
        const nm = (c.source_names && c.source_names[o]) || o.replace(/^(Watch|Play) /, '');
        const cur = s.opt === o;
        return `<button class="src ${cur ? 'cur' : ''}" data-act="src" data-opt="${this._esc(o)}">
          <ha-icon icon="${this._srcIcon(o)}"></ha-icon><span>${this._esc(nm)}</span></button>`;
      }).join('')}</div>`;
    }

    const apps = c.apps || [];
    const curApp = kind === 'google' ? s.opt : (pl && s.on ? pl.attributes.app_name : null);
    const appTiles = apps.map((name, i) => {
      const A = Object.assign({}, TVR_APPS[name] || {}, (c.app_defs || {})[name] || {});
      const cur = s.on && curApp === name;
      const logo = A.i ? `<ha-icon icon="${A.i}"></ha-icon>`
        : A.d ? `<img src="https://www.google.com/s2/favicons?domain=${A.d}&sz=128" alt="" loading="lazy">` : `<b>${this._esc(name[0])}</b>`;
      const style = A.c ? `--brand:${A.c}` : '';
      return `<button class="app ${cur ? 'cur' : ''}" style="${style}" data-act="app" data-i="${i}" aria-label="${this._esc(name)}">
        <span class="lg">${logo}</span><span class="an">${this._esc(A.s || name)}</span></button>`;
    }).join('');
    const appsBlock = apps.length ? `<div class="apps ${kind === 'google' && !s.paired ? 'dis' : ''}" style="grid-template-columns:repeat(${Math.min(6, apps.length)}, minmax(0,1fr))">${appTiles}</div>` : '';

    const dis = s.paired ? '' : 'dis';
    const pad = `<div class="pad ${dis}" data-pad="1">
        <ha-icon class="ch u" data-d="up" icon="mdi:chevron-up"></ha-icon>
        <ha-icon class="ch d" data-d="down" icon="mdi:chevron-down"></ha-icon>
        <ha-icon class="ch l" data-d="left" icon="mdi:chevron-left"></ha-icon>
        <ha-icon class="ch r" data-d="right" icon="mdi:chevron-right"></ha-icon>
        <div class="ok"></div>
        <button class="pk tl" data-act="key" data-k="home" aria-label="Menu"><ha-icon icon="${kind === 'harmony' ? 'mdi:television' : 'mdi:home'}"></ha-icon></button>
        <button class="pk bl" data-act="key" data-k="back" aria-label="Back"><ha-icon icon="mdi:arrow-u-left-top"></ha-icon></button>
      </div>`;

    let vol = '';
    const ve = this._st(c.volume);
    if (ve && ve.state !== 'unavailable') {
      const v = Math.round(100 * (ve.attributes.volume_level || 0));
      const m = !!ve.attributes.is_volume_muted;
      vol = `<div class="vol">
        <button class="vb ${m ? 'muted' : ''}" data-act="mute"><ha-icon icon="${m ? 'mdi:volume-off' : 'mdi:volume-high'}"></ha-icon></button>
        <button class="vb" data-act="vstep" data-d="-1"><ha-icon icon="mdi:minus"></ha-icon></button>
        <input type="range" min="0" max="100" value="${v}" style="--v:${v}%">
        <button class="vb" data-act="vstep" data-d="1"><ha-icon icon="mdi:plus"></ha-icon></button>
        <span class="vp">${v}</span></div>`;
    } else if (kind === 'google') {
      vol = `<div class="rocker ${dis}">
        <button data-act="key" data-k="vdn"><ha-icon icon="mdi:volume-minus"></ha-icon></button>
        <button data-act="key" data-k="mute"><ha-icon icon="mdi:volume-off"></ha-icon></button>
        <button data-act="key" data-k="vup"><ha-icon icon="mdi:volume-plus"></ha-icon></button></div>`;
    }

    const warn = s.paired ? '' : `<div class="warn"><ha-icon icon="mdi:link-variant-off"></ha-icon>
      <span>Not connected yet. Pair this TV with Android TV Remote to enable it.</span></div>`;

    const idx = c.index_path || '/tv-remote/tvs';
    const head = `<div class="hdr">
        <button class="gb" data-act="nav" data-path="${this._esc(idx)}" aria-label="All TVs"><ha-icon icon="mdi:view-grid"></ha-icon></button>
        <div class="hl"><div class="h1">${this._esc(c.name)}</div></div>
        ${c.input ? `<button class="inp" data-act="input" aria-label="Switch to ${this._esc(c.input.name || 'input')}"><ha-icon icon="${this._esc(c.input.icon || 'mdi:hdmi-port')}"></ha-icon><span>${this._esc(c.input.name || 'Input')}</span></button>` : ''}
        ${np ? '' : power}</div>`;

    return `${head}${warn}${np}${srcs}${appsBlock}${pad}${vol}`;
  }

  _css(P) {
    const remote = this._c.mode !== 'index';
    return `
      :host { display:block; font-family: Lexend, var(--paper-font-body1_-_font-family, sans-serif);
        --bg:${P.bg}; --tile:${P.tile}; --text:${P.text}; --muted:${P.muted}; --red:${P.red}; --gold:${P.gold}; --sh:${P.sh}; --line:${P.line}; }
      * { box-sizing:border-box; }
      button { font:inherit; border:none; cursor:pointer; -webkit-tap-highlight-color:transparent; color:inherit; padding:0; }
      .wrap { background:var(--bg); color:var(--text); max-width:560px; margin:0 auto; -webkit-user-select:none; user-select:none;
        padding: ${this._c.top_pad != null ? this._c.top_pad : 8}px 16px calc(env(safe-area-inset-bottom, 0px) + 4px);
        display:flex; flex-direction:column; gap:9px; height:calc(100vh - env(safe-area-inset-top, 0px)); height:calc(100dvh - env(safe-area-inset-top, 0px)); overflow:${remote ? 'hidden' : 'auto'}; }
      .rooms { display:flex; gap:6px; overflow-x:auto; padding:2px 6px 6px 16px; margin:0 -16px; scrollbar-width:none; flex:0 0 auto; }
      .rooms::-webkit-scrollbar { display:none; }
      .chip { flex:0 0 auto; height:34px; padding:0 12px; border-radius:0; background:var(--tile); font-size:13px; font-weight:700; display:flex; align-items:center; gap:7px; border:2px solid transparent; white-space:nowrap; --mdc-icon-size:18px; }
      .chip.ic { padding:0 9px; color:var(--muted); }
      .chip.cur { background:var(--gold); color:#1e1e1e; border-color:var(--sh); transform:translate(-2px,-2px); box-shadow:4px 4px 0 var(--sh); }
      .chip.cur .dot { background:#1e1e1e; } .chip.cur .dot.on { background:var(--red); box-shadow:0 0 0 2px #1e1e1e; }
      .dot { width:8px; height:8px; border-radius:50%; background:var(--muted); flex:0 0 auto; opacity:.6; }
      .dot.on { background:var(--red); opacity:1; }
      .hdr { display:flex; align-items:center; gap:12px; flex:0 0 auto; }
      .hl { min-width:0; flex:1; }
      .gb { width:44px; height:44px; border-radius:0; background:var(--tile); color:var(--muted); display:flex; align-items:center; justify-content:center; --mdc-icon-size:24px; flex:0 0 auto; }
      .gb:active { transform:scale(.94); }
      .h1 { font-size:30px; font-weight:800; letter-spacing:-.02em; line-height:1.1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      .st { margin-top:3px; font-size:12px; font-weight:600; letter-spacing:.06em; text-transform:uppercase; color:var(--muted); display:flex; align-items:center; gap:7px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      .np .pw { width:44px; height:44px; margin-left:4px; --mdc-icon-size:24px; box-shadow:3px 3px 0 var(--sh); }
      .inp { margin-left:auto; height:40px; padding:0 14px 0 11px; display:flex; align-items:center; gap:7px; background:var(--tile); color:var(--text); font-size:13px; font-weight:800; --mdc-icon-size:20px; flex:0 0 auto; transition:transform .1s, background .15s; }
      .inp:active, .inp.hit { transform:scale(.95); background:var(--gold); color:#1e1e1e; }
      .inp + .pw { margin-left:8px; }
      .pw { margin-left:auto; width:48px; height:48px; border-radius:50%; background:var(--tile); display:flex; align-items:center; justify-content:center; --mdc-icon-size:26px; flex:0 0 auto; transition:transform .1s; }
      .pw.on { background:var(--red); color:#fff; box-shadow:4px 4px 0 var(--sh); transform:translate(-2px,-2px); }
      .pw:active { transform:scale(.94); }
      .pw.sm { position:absolute; top:12px; right:12px; width:42px; height:42px; --mdc-icon-size:22px; box-shadow:none; transform:none; }
      .warn { display:flex; gap:8px; align-items:center; padding:8px 12px; border-radius:0; background:var(--tile); color:var(--muted); font-size:12.5px; line-height:1.3; --mdc-icon-size:20px; flex:0 0 auto; }
      .warn ha-icon { color:var(--gold); flex:0 0 auto; }
      .np { display:flex; align-items:center; gap:10px; padding:6px 6px 6px 6px; border-radius:0; background:var(--tile); flex:0 0 auto; }
      .npart { width:40px; height:40px; border-radius:0; background-size:cover; background-position:center; background-color:var(--bg); flex:0 0 auto; }
      .npart.e { display:flex; align-items:center; justify-content:center; color:var(--muted); --mdc-icon-size:22px; }
      .npt { min-width:0; flex:1; }
      .npa { font-size:14px; font-weight:800; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      .nps { margin-top:2px; font-size:11.5px; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      .eq { display:flex; gap:3px; align-items:flex-end; height:16px; }
      .eq i { width:3px; background:var(--red); border-radius:0; animation: eq 1s infinite ease-in-out; }
      .eq.still i { animation:none; height:4px; opacity:.6; }
      .eq i:nth-child(2) { animation-delay:.2s } .eq i:nth-child(3) { animation-delay:.4s }
      @keyframes eq { 0%,100% { height:4px } 50% { height:16px } }
      .srcs { display:grid; gap:8px; flex:0 0 auto; padding:0 4px 4px 0; }
      .src { height:54px; border-radius:0; background:var(--tile); display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; --mdc-icon-size:22px; border:2px solid transparent; transition:transform .15s, box-shadow .15s; min-width:0; }
      .src ha-icon { color:var(--muted); }
      .src span { font-size:11px; font-weight:800; line-height:1.1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%; padding:0 3px; }
      .src.cur { background:var(--gold); color:#1e1e1e; border-color:var(--sh); transform:translate(-3px,-3px); box-shadow:4px 4px 0 var(--sh); }
      .src.cur ha-icon { color:#1e1e1e; }
      .src:active, .app:active, .rocker button:active, .vb:active { transform:scale(.95); }
      .apps { display:grid; gap:8px; flex:0 0 auto; padding:0 4px 4px 0; }
      .app { position:relative; height:56px; border-radius:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; border:2px solid transparent; transition:transform .15s, box-shadow .15s; overflow:hidden; min-width:0; }
      .app { background:var(--tile); color:var(--text); }
      .app.cur::before { content:''; position:absolute; left:10px; right:10px; bottom:0; height:4px; border-radius:0; background:var(--gold); }
      .app .lg { width:28px; height:28px; border-radius:0; background:rgba(255,255,255,.95); display:flex; align-items:center; justify-content:center; overflow:hidden; --mdc-icon-size:20px; color:#1e1e1e; flex:0 0 auto; }
      .app .lg img { width:22px; height:22px; object-fit:contain; }
      .app .lg b { font-size:15px; }
      .app .an { opacity:.85; font-size:9.5px; font-weight:800; line-height:1.1; padding:0 2px; text-align:center; max-width:100%; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      .pad { position:relative; flex:1 1 auto; min-height:150px; border-radius:0; background:var(--tile); touch-action:none; overflow:hidden; border:3px solid var(--sh); box-shadow:5px 5px 0 var(--sh); margin:0 5px 5px 0; }
      .pad::before { content:''; position:absolute; inset:0; background:radial-gradient(circle at 50% 50%, rgba(255,255,255,.07), transparent 62%); pointer-events:none; }
      .pad .ok { position:absolute; left:50%; top:50%; width:64px; height:64px; margin:-32px 0 0 -32px; border-radius:50%; border:2px solid var(--line); pointer-events:none; transition:background .15s, transform .15s; }
      .pad .ok.hit { background:var(--gold); transform:scale(.9); border-color:var(--sh); }
      .pad .ch { position:absolute; --mdc-icon-size:30px; color:var(--muted); opacity:.55; pointer-events:none; transition:color .12s, opacity .12s, transform .12s; }
      .pad .ch.hit { color:var(--gold); opacity:1; transform:scale(1.35); }
      .pad .u { top:8px; left:50%; margin-left:-15px; } .pad .d { bottom:22px; left:50%; margin-left:-15px; }
      .pad .l { left:8px; top:50%; margin-top:-15px; } .pad .r { right:8px; top:50%; margin-top:-15px; }
      .pad .hint { position:absolute; left:0; right:0; bottom:6px; text-align:center; font-size:10px; font-weight:600; letter-spacing:.06em; text-transform:uppercase; color:var(--muted); opacity:.7; pointer-events:none; }
      .pad .pk { position:absolute; width:46px; height:46px; border-radius:50%; background:var(--bg); color:var(--text); display:flex; align-items:center; justify-content:center; --mdc-icon-size:24px; z-index:1; transition:transform .1s; }
      .pad .pk:active { transform:scale(.92); background:var(--gold); color:#1e1e1e; }
      .pad .tl { top:10px; right:10px; } .pad .bl { bottom:10px; left:10px; }
      .pad.dis, .rocker.dis, .apps.dis { opacity:.4; pointer-events:none; }
      .vol { display:flex; align-items:center; gap:8px; flex:0 0 auto; margin-top:4px; }
      .vb { width:40px; height:40px; border-radius:50%; background:var(--tile); display:flex; align-items:center; justify-content:center; --mdc-icon-size:20px; flex:0 0 auto; transition:transform .1s; }
      .vb.muted { background:var(--red); color:#fff; }
      .vp { font-size:14px; font-weight:800; min-width:26px; text-align:right; }
      input[type=range] { -webkit-appearance:none; appearance:none; flex:1; min-width:0; height:4px; border-radius:0; outline:none; margin:0;
        background: linear-gradient(to right, var(--text) 0%, var(--text) var(--v), var(--line) var(--v), var(--line) 100%); }
      input[type=range]::-webkit-slider-thumb { -webkit-appearance:none; width:26px; height:26px; border-radius:50%; background:var(--text); border:4px solid var(--bg); box-shadow:0 0 0 1px var(--line); }
      input[type=range]::-moz-range-thumb { width:20px; height:20px; border-radius:50%; background:var(--text); border:4px solid var(--bg); }
      .rocker { display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px; flex:0 0 auto; margin-top:4px; }
      .rocker button { height:44px; border-radius:0; background:var(--tile); display:flex; align-items:center; justify-content:center; --mdc-icon-size:24px; transition:transform .1s; }
      .rgrid { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); grid-auto-rows:minmax(150px,auto); gap:14px; padding:4px 6px 6px 0; flex:1 1 auto; }
      .rt { position:relative; border-radius:0; background:var(--tile); padding:14px; display:flex; flex-direction:column; justify-content:flex-end; cursor:pointer; border:3px solid transparent; transition:transform .15s, box-shadow .15s; }
      .rt .ti { position:absolute; top:14px; left:14px; --mdc-icon-size:32px; color:var(--muted); }
      .rt.on { background:var(--gold); color:#1e1e1e; border-color:var(--sh); transform:translate(-4px,-4px); box-shadow:7px 7px 0 var(--sh); }
      .rt.on .ti, .rt.on .ts { color:#1e1e1e; }
      .rt .tn { font-size:21px; font-weight:800; line-height:1.1; }
      .rt .ts { margin-top:4px; font-size:13px; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      .rt.on .pw.sm { background:var(--red); color:#fff; }
      .tvol { margin-top:10px; display:grid; grid-template-columns:44px 1fr 44px; align-items:center; gap:6px; background:rgba(127,127,127,.18); padding:3px; }
      .tvol button { height:38px; background:rgba(255,255,255,.22); display:flex; align-items:center; justify-content:center; --mdc-icon-size:22px; color:inherit; transition:transform .1s; }
      .tvol button:active { transform:scale(.92); }
      .tvol span { text-align:center; font-size:15px; font-weight:800; --mdc-icon-size:18px; opacity:.85; }
      .tvol span.mu { color:var(--red); font-size:12px; text-transform:uppercase; letter-spacing:.06em; }
      .tvol.dis { opacity:.4; pointer-events:none; }
      .rt.ph { background:transparent; border:3px dashed var(--line); cursor:default; color:var(--muted); }
    `;
  }

  _send(k) {
    const c = this._c; const kind = this._kind();
    const cmd = (TVR_KEYS[kind] || {})[k];
    if (!cmd || !c.remote) return;
    this._call('remote', 'send_command', { entity_id: c.remote, command: cmd });
  }
  _select(entity, option) { this._call('input_select', 'select_option', { entity_id: entity, option }); }
  _power(r) {
    const s = this._roomState(r);
    // Google TVs: switch the TV itself (the app dropdown can already say "Off" while the TV is on, and picking
    // the same option again does nothing). The sync automation then updates the dropdown.
    if ((r.kind || 'google') === 'google' && r.remote) {
      if (s.on) { this._call('remote', 'turn_off', { entity_id: r.remote }); return; }
      this._call('remote', 'turn_on', { entity_id: r.remote });
      if (r.select && r.power_on && r.power_on !== 'Home') this._select(r.select, r.power_on);
      return;
    }
    if (s.on) this._select(r.select, 'Off');
    else this._select(r.select, r.power_on || ((r.kind || 'google') === 'google' ? 'Home' : 'Off'));
  }
  _nav(path) {
    if (!path || path === location.pathname) return;
    history.pushState(null, '', path);
    window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
  }
  _click(e) {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const act = el.dataset.act; const c = this._c;
    if (act === 'rpower') {
      e.stopPropagation();
      const r = (c.rooms || []).find((x) => x.path === el.dataset.room); if (r) this._power(r); return;
    }
    if (act === 'rvol') {
      e.stopPropagation();
      const r = (c.rooms || []).find((x) => x.path === el.dataset.room); if (r) this._roomVol(r, +el.dataset.d); return;
    }
    if (act === 'nav') return this._nav(el.dataset.path);
    if (act === 'power') return this._power(c);
    // Input button: switch the TV itself to the input this room's streamer is on (e.g. the Frame to HDMI 1)
    if (act === 'input' && c.input) {
      const i = c.input; const [dom, svc] = (i.action || 'remote.send_command').split('.');
      this._call(dom, svc, Object.assign({ entity_id: i.entity }, i.data || (i.command ? { command: i.command } : {})));
      el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 400); return;
    }
    if (act === 'src') return this._select(c.select, el.dataset.opt);
    if (act === 'key') return this._send(el.dataset.k);
    if (act === 'app') {
      const name = (c.apps || [])[+el.dataset.i]; if (!name) return;
      if (this._kind() === 'google') return this._select(c.select, name);
      const sel = this._st(c.select);
      if (c.power_on && (!sel || sel.state !== c.power_on)) this._select(c.select, c.power_on);
      const src = (c.app_sources && c.app_sources[name]) || name;
      if (c.player) this._call('media_player', 'select_source', { entity_id: c.player, source: src });
      return;
    }
    if (act === 'mute') {
      const v = this._st(c.volume); if (!v) return;
      return this._call('media_player', 'volume_mute', { entity_id: c.volume, is_volume_muted: !v.attributes.is_volume_muted });
    }
    if (act === 'vstep') {
      const v = this._st(c.volume); if (!v) return;
      const lvl = Math.min(1, Math.max(0, (v.attributes.volume_level || 0) + (+el.dataset.d) * (c.volume_step || 0.03)));
      return this._call('media_player', 'volume_set', { entity_id: c.volume, volume_level: Math.round(lvl * 100) / 100 });
    }
  }
  _vin(e) {
    if (e.target.type !== 'range') return;
    this._drag = true;
    e.target.style.setProperty('--v', e.target.value + '%');
    const vp = this.shadowRoot.querySelector('.vp'); if (vp) vp.textContent = e.target.value;
  }
  _vch(e) {
    if (e.target.type !== 'range') return;
    this._drag = false;
    this._call('media_player', 'volume_set', { entity_id: this._c.volume, volume_level: (+e.target.value) / 100 });
  }

  // ---- touchpad gestures ----
  _flash(sel) {
    const el = this.shadowRoot.querySelector(sel); if (!el) return;
    el.classList.add('hit'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('hit'), 180);
  }
  _pd(e) {
    const pad = e.target.closest('[data-pad]'); if (!pad || e.target.closest('[data-act]')) return;
    e.preventDefault();
    try { pad.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    this._pad = { x: e.clientX, y: e.clientY, t: Date.now(), dir: null, id: e.pointerId, mouse: e.pointerType === 'mouse', el: pad };
    // Mouse: press on an edge of the pad = that direction (hold to repeat); the middle = OK
    if (e.pointerType === 'mouse') {
      const b = pad.getBoundingClientRect(); const dx = e.clientX - (b.left + b.width / 2); const dy = e.clientY - (b.top + b.height / 2);
      if (Math.hypot(dx, dy) > 44) {
        const p = this._pad; p.dir = Math.abs(dx) / b.width > Math.abs(dy) / b.height ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        const go = () => { this._send(p.dir); this._flash(`.ch[data-d="${p.dir}"]`); };
        go(); p.hold = setTimeout(() => { p.rep = setInterval(go, 170); }, 480);
      }
    }
  }
  _pm(e) {
    const p = this._pad; if (!p || p.dir || e.pointerId !== p.id) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (Math.hypot(dx, dy) < 26) return;
    p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    const go = () => { this._send(p.dir); this._flash(`.ch[data-d="${p.dir}"]`); };
    go();
    p.hold = setTimeout(() => { p.rep = setInterval(go, 170); }, 480);
  }
  _pu(e) {
    const p = this._pad; if (!p || e.pointerId !== p.id) return;
    if (!p.dir && Date.now() - p.t < 600) { this._send('select'); this._flash('.ok'); }
    this._pend();
  }
  _pend() {
    const p = this._pad; if (!p) return;
    clearTimeout(p.hold); clearInterval(p.rep); this._pad = null;
    setTimeout(() => this._render(), 50);
  }
}
if (!customElements.get('tv-remote-panel')) customElements.define('tv-remote-panel', TvRemotePanel);
window.customCards = window.customCards || [];
window.customCards.push({ type: 'tv-remote-panel', name: 'TV Remote Panel', description: 'Phone-sized TV remote with touchpad, sources, apps and volume' });
}

// ════════════════════════════════════════ Bayside mobile cards (bayside-*)
{
// Bayside Mobile — phone / iPad dashboard cards in the cast-panel style
// (Lexend, warm day / dark night / Halloween palette, square corners, hard offset shadows).
// Cards: bayside-header, bayside-media, bayside-today, bayside-tile, bayside-label, bayside-chips,
// plus popup-friendly versions of the cast panels: bayside-music-panel, bayside-weather-panel, bayside-recipe-panel.
(() => {
  const PAL = {
    day: { bg: 'linear-gradient(160deg, #f6f3ec 0%, #ebe7de 100%)', pop: '#f6f3ec', tile: '#e4e1d9', surf: '#ffffff', text: '#1e1e1e', muted: '#5d5a54', red: '#b5483d', gold: '#c08f22', sh: '#1e1e1e', line: 'rgba(0,0,0,0.15)' },
    night: { bg: 'linear-gradient(160deg, #36383d 0%, #2c2e32 55%, #26282c 100%)', pop: '#303237', tile: '#45484f', surf: '#3b3d43', text: '#f3efe7', muted: '#bab6ae', red: '#d26b5f', gold: '#e8b84f', sh: '#151618', line: 'rgba(255,255,255,0.18)' },
    halloween: { bg: 'radial-gradient(120% 90% at 85% 0%, #3a2547 0%, #231a2c 45%, #15111a 100%)', pop: '#211a29', tile: '#3a2f45', surf: '#2d2436', text: '#f7eee2', muted: '#c4b3cf', red: '#e0731f', gold: '#8cff32', sh: '#0c0910', line: 'rgba(255,255,255,0.18)' },
  };
  const ICONS = 'https://bmcdn.nl/assets/weather-icons/v2.0/fill/';
  const COND = { 'clear-night': 'Clear', cloudy: 'Cloudy', exceptional: 'Unusual', fog: 'Fog', hail: 'Hail', lightning: 'Lightning', 'lightning-rainy': 'Storms', partlycloudy: 'Partly cloudy', pouring: 'Heavy rain', rainy: 'Rain', snowy: 'Snow', 'snowy-rainy': 'Sleet', sunny: 'Sunny', windy: 'Windy', 'windy-variant': 'Windy' };

  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pal = (h) => {
    const s = (id) => h && h.states[id] && h.states[id].state;
    if (s('input_boolean.halloween_theme') === 'on') return PAL.halloween;
    return s('binary_sensor.dashboard_night') === 'on' ? PAL.night : PAL.day;
  };
  const vars = (P) => `--bg:${P.bg}; --pop:${P.pop}; --tile:${P.tile}; --surf:${P.surf}; --text:${P.text}; --muted:${P.muted}; --red:${P.red}; --gold:${P.gold}; --sh:${P.sh}; --line:${P.line};`;
  const BASE = `* { box-sizing:border-box; } button { font:inherit; border:none; cursor:pointer; -webkit-tap-highlight-color:transparent; }
    :host { display:block; padding:var(--bay-pad, 4px 6px); font-family: Lexend, var(--paper-font-body1_-_font-family, sans-serif); -webkit-tap-highlight-color:transparent; }`;
  // Text colour that reads on a given accent: dark on light accents, light on dark ones.
  const onText = (c) => {
    const m = /^#([0-9a-f]{6})$/i.exec(String(c || '').trim()); if (!m) return '#1e1e1e';
    const n = parseInt(m[1], 16); const l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    return l > 0.6 ? '#1e1e1e' : '#fbf7f0';
  };
  // Joins "Sam at Home" + "Alex at Home" on the same day into "Sam and Alex at Home".
  const AT = /^(.+?)\s+(at\s+.+)$/i;
  const joinNames = (n) => (n.length < 2 ? n[0] : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]);
  const mergeAt = (list) => {
    const out = []; const groups = {};
    list.forEach((x) => {
      const m = !x.start.dateTime && AT.exec(x.summary || '');
      if (!m) { out.push(x); return; }
      const k = m[2].toLowerCase();
      const names = m[1].split(/\s*(?:,|&|\band\b)\s*/i).filter(Boolean);
      if (groups[k]) { names.forEach((n) => { if (!groups[k]._names.includes(n)) groups[k]._names.push(n); }); groups[k].summary = joinNames(groups[k]._names) + ' ' + groups[k]._tail; return; }
      const y = Object.assign({}, x, { _names: names, _tail: m[2] }); y.summary = joinNames(names) + ' ' + m[2];
      groups[k] = y; out.push(y);
    });
    return out;
  };
  // Joins "School Starts" (7:45) + "School Pick up" (12:40) into one "School 7:45–12:40p" entry.
  const START = /^(.+?)\s+(?:starts?|begins?)$/i;
  const END = /^(.+?)\s+(?:pick\s*-?\s*up|ends?|dismissal|out)$/i;
  const mergeRange = (list) => {
    const out = list.slice();
    list.forEach((s) => {
      const ms = s.start && s.start.dateTime && START.exec((s.summary || '').trim()); if (!ms) return;
      const e = list.find((x) => x !== s && x.start && x.start.dateTime && (() => { const me = END.exec((x.summary || '').trim()); return me && me[1].toLowerCase() === ms[1].toLowerCase(); })());
      if (!e || new Date(e.start.dateTime) <= new Date(s.start.dateTime)) return;
      const i = out.indexOf(s); const j = out.indexOf(e); if (i < 0 || j < 0) return;
      out[i] = Object.assign({}, s, { summary: ms[1], end: e.end || e.start, _range: [s.start.dateTime, e.start.dateTime] });
      out.splice(j, 1);
    });
    return out;
  };
  const wxIcon = (cond, night) => {
    const m = { 'clear-night': 'clear-night', cloudy: 'cloudy', exceptional: 'not-available', fog: night ? 'fog-night' : 'fog-day', hail: 'hail', lightning: 'thunderstorms', 'lightning-rainy': 'thunderstorms-rain', partlycloudy: night ? 'partly-cloudy-night' : 'partly-cloudy-day', pouring: 'extreme-rain', rainy: 'rain', snowy: 'snow', 'snowy-rainy': 'sleet', sunny: night ? 'clear-night' : 'clear-day', windy: 'wind', 'windy-variant': 'wind' };
    return ICONS + (m[cond] || 'not-available') + '.svg';
  };

  // Navigation helpers: '#hash' opens a Bubble Card pop-up on this device only.
  const go = (path) => {
    if (!path) return;
    const url = path.startsWith('#') ? location.pathname + location.search + path : path;
    history.pushState(null, '', url);
    window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
  };
  // Closes the open Bubble pop-up by dropping the '#hash' from the address.
  const closePop = () => {
    history.replaceState(null, '', location.pathname + location.search);
    window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: true } }));
  };

  class BayBase extends HTMLElement {
    setConfig(c) { this._c = c || {}; this._key = null; if (!this.shadowRoot) { this.attachShadow({ mode: 'open' }); this._wire(); } }
    set hass(h) { this._h = h; const k = this._stateKey(); if (k !== this._key) { this._key = k; this._render(); } }
    _stateKey() { return JSON.stringify(this._watch().map((id) => { const s = this._h.states[id]; return s ? [s.state, s.last_updated] : null; })) + pal(this._h).pop; }
    _watch() { return []; }
    _st(id) { return this._h && id ? this._h.states[id] : undefined; }
    _call(svc, data, target) { const [d, s] = svc.split('.'); this._h.callService(d, s, data || {}, target); }
    _more(id) { this.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId: id } })); }
    _haptic(t) { this.dispatchEvent(new CustomEvent('haptic', { bubbles: true, composed: true, detail: t || 'light' })); }
    _act(a, ent) {
      if (!a || a.action === 'none') return;
      this._haptic();
      switch (a.action) {
        case 'toggle': if (ent) this._call('homeassistant.toggle', { entity_id: ent }); break;
        case 'more-info': this._more(a.entity || ent); break;
        case 'hash': go(a.hash); break;
        case 'navigate': go(a.navigation_path || a.path); break;
        case 'url': window.open(a.url_path, '_blank'); break;
        case 'perform-action': this._call(a.perform_action, a.data, a.target); break;
        case 'menu': this.dispatchEvent(new Event('hass-toggle-menu', { bubbles: true, composed: true })); break;
      }
    }
    // Tap / hold on any element carrying data-tap (pointer based so it plays well with scrolling).
    _wire() {
      const r = this.shadowRoot;
      r.addEventListener('pointerdown', (e) => {
        const el = e.target.closest('[data-tap]'); if (!el || e.target.closest('[data-stop]')) return;
        this._pd = { el, x: e.clientX, y: e.clientY, held: false };
        clearTimeout(this._ht);
        this._ht = setTimeout(() => { if (this._pd) { this._pd.held = true; this._hold(el); } }, 500);
      });
      r.addEventListener('pointermove', (e) => { if (this._pd && Math.hypot(e.clientX - this._pd.x, e.clientY - this._pd.y) > 10) { clearTimeout(this._ht); this._pd = null; } });
      const end = () => { clearTimeout(this._ht); };
      r.addEventListener('pointercancel', () => { end(); this._pd = null; });
      r.addEventListener('pointerup', () => { end(); const p = this._pd; this._pd = null; if (p && !p.held) this._tap(p.el); });
      r.addEventListener('click', (e) => { const s = e.target.closest('[data-stop]'); if (s) { e.stopPropagation(); this._stop(s); } });
      r.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    _tap() {}
    _hold() {}
    _stop() {}
    getCardSize() { return 2; }
  }

  // ───────────────────────── Header: Bayside + weather (fixed palette background behind the view)
  class BaysideHeader extends BayBase {
    _watch() { const c = this._c; return [c.weather || 'weather.pirateweather', c.temp_sensor, c.feels_sensor, 'sun.sun'].filter(Boolean); }
    connectedCallback() { this._clock = setInterval(() => { const d = new Date().getDate(); if (d !== this._d) { this._key = null; this._render(); } }, 60000); }
    disconnectedCallback() { clearInterval(this._clock); }
    _render() {
      if (!this._h) return;
      const c = this._c; const P = pal(this._h);
      const w = this._st(c.weather || 'weather.pirateweather');
      const tS = this._st(c.temp_sensor); const fS = this._st(c.feels_sensor);
      const t = tS && !isNaN(parseFloat(tS.state)) ? Math.round(parseFloat(tS.state)) : (w ? Math.round(w.attributes.temperature) : null);
      const feels = fS && !isNaN(parseFloat(fS.state)) ? Math.round(parseFloat(fS.state)) : (w && w.attributes.apparent_temperature != null ? Math.round(w.attributes.apparent_temperature) : null);
      const night = this._st('sun.sun') && this._st('sun.sun').state === 'below_horizon';
      const cond = w ? w.state : '';
      const now = new Date(); this._d = now.getDate();
      const date = now.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
      this.shadowRoot.innerHTML = `<style>${BASE}
        :host { ${vars(P)} }
        .bg { position:fixed; inset:0; z-index:-1; background:var(--bg); pointer-events:none; }
        .h { display:flex; align-items:flex-end; justify-content:space-between; gap:12px; padding:0 2px 2px; color:var(--text); }
        .l { min-width:0; cursor:pointer; }
        .t { font-size:40px; font-weight:800; letter-spacing:-.03em; line-height:1; }
        .d { margin-top:6px; font-size:13px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); white-space:nowrap; }
        .w { display:flex; flex-direction:column; align-items:flex-end; cursor:pointer; padding:2px 0 0 8px; }
        .wr { display:flex; align-items:center; gap:2px; }
        .w img { width:58px; height:58px; margin:-10px -2px -10px 0; filter:drop-shadow(0 2px 2px rgba(0,0,0,.35)); }
        .tp { font-size:38px; font-weight:800; letter-spacing:-.04em; line-height:1; }
        .cd { margin-top:4px; font-size:12px; font-weight:700; color:var(--muted); white-space:nowrap; }
        @media (min-width: 700px) {
          .t { font-size:56px; } .d { font-size:15px; margin-top:8px; }
          .w img { width:84px; height:84px; margin:-14px -4px -14px 0; }
          .tp { font-size:60px; } .cd { font-size:15px; margin-top:6px; }
        }
      </style><div class="bg"></div>
      <div class="h">
        <div class="l" data-tap="title"><div class="t">${esc(c.title || 'Bayside')}</div><div class="d">${esc(date)}</div></div>
        <div class="w" data-tap="weather">
          <div class="wr"><img src="${wxIcon(cond, night)}" alt=""><div class="tp">${t == null ? '—' : t + '°'}</div></div>
          <div class="cd">${esc(COND[cond] || cond)}${feels != null && feels !== t ? ' · feels ' + feels + '°' : ''}</div>
        </div>
      </div>`;
    }
    _tap(el) {
      if (el.dataset.tap === 'weather') this._act(this._c.weather_action || { action: 'hash', hash: this._c.hash || '#weather' });
      else this._act(this._c.title_action || { action: 'menu' });
    }
    _hold(el) { if (el.dataset.tap === 'weather') this._more(this._c.weather || 'weather.pirateweather'); }
  }

  // ───────────────────────── Media square: cover art of the main Sonos, opens the speaker pop-up
  class BaysideMedia extends BayBase {
    _watch() { return [this._c.main_sensor || 'sensor.main_sonos', ...(this._c.entities || []).map((e) => e.entity || e)]; }
    _main() {
      const ents = (this._c.entities || []).map((e) => (typeof e === 'string' ? { entity: e } : e));
      const s = this._st(this._c.main_sensor || 'sensor.main_sonos');
      const id = s && s.state;
      return ents.find((e) => e.entity === id) || ents[0] || {};
    }
    _probe() {
      if (this._phTried) return; this._phTried = true;
      const c = this._c.placeholder ? [this._c.placeholder] : ['/local/covers/ALBUMS1.jpg', '/local/ALBUMS1.jpg', '/local/covers.png', '/local/covers.jpg'];
      const next = (i) => { if (i >= c.length) return; const im = new Image(); im.onload = () => { this._ph = c[i]; this._key = null; this._render(); }; im.onerror = () => next(i + 1); im.src = c[i]; };
      next(0);
    }
    _render() {
      if (!this._h) return; this._probe();
      const P = pal(this._h); const m = this._main(); const s = this._st(m.entity) || { state: 'unavailable', attributes: {} };
      const a = s.attributes; const playing = s.state === 'playing';
      const tv = a.media_title === 'TV' || a.source === 'TV';
      const has = (playing || s.state === 'paused') && a.media_title && !tv;
      const pic = has && a.entity_picture ? a.entity_picture : this._ph || '';
      const name = m.name || a.friendly_name || 'Speaker';
      const grp = (a.group_members || []).length > 1 ? ' +' + ((a.group_members || []).length - 1) : '';
      this.shadowRoot.innerHTML = `<style>${BASE}
        :host { ${vars(P)} }
        .sq { position:relative; aspect-ratio:1/1; background:var(--tile) center/cover no-repeat; overflow:hidden; cursor:pointer; color:#fff; box-shadow:6px 6px 0 var(--sh); }
        .sq.empty { display:flex; align-items:center; justify-content:center; color:var(--muted); --mdc-icon-size:54px; }
        .ov { position:absolute; left:0; right:0; bottom:0; padding:34px 12px 11px; background:linear-gradient(transparent, rgba(0,0,0,.78)); }
        .sq.empty .ov { background:none; color:var(--text); }
        .wh { display:flex; align-items:center; gap:6px; font-size:10.5px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; opacity:.85; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .dot { width:7px; height:7px; border-radius:50%; background:currentColor; opacity:.6; flex:0 0 auto; }
        .dot.on { background:var(--red); opacity:1; }
        .ti { margin-top:4px; font-size:16px; font-weight:800; line-height:1.15; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
        .ar { margin-top:2px; font-size:12px; opacity:.8; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .pp { position:absolute; top:10px; right:10px; width:44px; height:44px; border-radius:50%; background:var(--red); color:#fff; display:flex; align-items:center; justify-content:center; --mdc-icon-size:26px; box-shadow:3px 3px 0 var(--sh); }
        .eq { position:absolute; top:14px; left:12px; display:flex; gap:3px; align-items:flex-end; height:16px; }
        .eq i { width:4px; background:#fff; animation: eq 1s infinite ease-in-out; } .eq i:nth-child(2) { animation-delay:.2s } .eq i:nth-child(3) { animation-delay:.4s }
        @keyframes eq { 0%,100% { height:4px } 50% { height:16px } }
        .bg-ic { position:absolute; top:42%; left:50%; transform:translate(-50%,-50%); }
      </style>
      <div class="sq ${pic ? '' : 'empty'}" data-tap="open" style="${pic ? `background-image:url('${esc(pic)}')` : ''}">
        ${pic ? '' : '<ha-icon class="bg-ic" icon="mdi:music"></ha-icon>'}
        ${playing && !tv ? '<span class="eq"><i></i><i></i><i></i></span>' : ''}
        <button class="pp" data-stop="pp"><ha-icon icon="${playing ? 'mdi:pause' : 'mdi:play'}"></ha-icon></button>
        <div class="ov">
          <div class="wh"><span class="dot ${playing ? 'on' : ''}"></span>${esc(name + grp)}</div>
          <div class="ti">${esc(has ? a.media_title : tv && playing ? 'TV audio' : 'Nothing playing')}</div>
          <div class="ar">${esc(has ? a.media_artist || '' : 'Tap for speakers')}</div>
        </div>
      </div>`;
    }
    _tap() { this._act(this._c.tap_action || { action: 'hash', hash: this._c.hash || '#music' }); }
    _hold() { const m = this._main(); if (m.entity) this._more(m.entity); }
    _stop(el) { if (el.dataset.stop === 'pp') { const m = this._main(); if (m.entity) { this._haptic(); this._call('media_player.media_play_pause', { entity_id: m.entity }); } } }
  }

  // ───────────────────────── Today square: today's calendar entries
  class BaysideToday extends BayBase {
    _cals() { return (this._c.calendars || []).map((c) => (typeof c === 'string' ? { entity: c } : c)); }
    _watch() { return this._cals().map((c) => c.entity); }
    _days() { return this._c.layout === 'agenda' ? (this._c.days || 7) : 1; }
    connectedCallback() { this._fetch(); this._iv = setInterval(() => this._fetch(), 10 * 60e3); }
    disconnectedCallback() { clearInterval(this._iv); }
    set hass(h) { const first = !this._h; super.hass = h; const k = this._watch().map((id) => h.states[id] && h.states[id].last_changed).join(); if (first || k !== this._ck) { this._ck = k; this._fetch(); } }
    // Events overlapping a given local day, with same-day "X at Bayside" entries joined.
    _forDay(all, d0) {
      const d1 = new Date(d0); d1.setDate(d1.getDate() + 1);
      const l = all.filter((x) => {
        const s = x.start.dateTime ? new Date(x.start.dateTime) : new Date(x.start.date + 'T00:00');
        const e = x.end ? (x.end.dateTime ? new Date(x.end.dateTime) : new Date(x.end.date + 'T00:00')) : new Date(s.getTime() + 1);
        return s < d1 && (e > d0 || s >= d0);
      }).sort((a, b) => ((a.start.dateTime ? 1 : 0) - (b.start.dateTime ? 1 : 0)) || String(a.start.dateTime || '').localeCompare(String(b.start.dateTime || '')));
      return mergeAt(mergeRange(l));
    }
    async _fetch() {
      if (!this._h || this._busy) return; this._busy = true;
      const s = new Date(); s.setHours(0, 0, 0, 0); const e = new Date(s); e.setDate(e.getDate() + this._days());
      const q = `?start=${encodeURIComponent(s.toISOString())}&end=${encodeURIComponent(e.toISOString())}`;
      try {
        const res = await Promise.all(this._cals().map((c) => this._h.callApi('GET', `calendars/${c.entity}${q}`).then((l) => l.map((x) => Object.assign(x, { _color: c.color }))).catch(() => [])));
        this._all = [].concat(...res);
      } catch (err) { this._all = []; }
      this._busy = false; this._render();
    }
    _fmt(iso) { const d = new Date(iso); let h = d.getHours(); const m = d.getMinutes(); const ap = h < 12 ? 'a' : 'p'; h = h % 12 || 12; return h + (m ? ':' + String(m).padStart(2, '0') : '') + ap; }
    _span([a, b]) { let fa = this._fmt(a); const fb = this._fmt(b); if (fa.slice(-1) === fb.slice(-1)) fa = fa.slice(0, -1); return fa + '–' + fb; }
    _row(x, now) {
      const past = x.end && x.end.dateTime && new Date(x.end.dateTime) < now;
      return `<div class="ev ${past ? 'past' : ''}"><i style="background:${esc(x._color || 'var(--red)')}"></i>
        <span class="tm">${x._range ? this._span(x._range) : x.start.dateTime ? this._fmt(x.start.dateTime) : 'All day'}</span><span class="nm">${esc(x.summary || 'Busy')}</span></div>`;
    }
    _render() {
      if (!this._h) return;
      const P = pal(this._h); const now = new Date(); const lay = this._c.layout || 'square';
      const d0 = new Date(); d0.setHours(0, 0, 0, 0);
      const css = `${BASE}
        :host { ${vars(P)} }
        .sq { background:var(--surf); color:var(--text); padding:13px 14px 11px; display:flex; flex-direction:column; cursor:pointer; overflow:hidden; box-shadow:6px 6px 0 var(--sh); }
        :host { container-type:inline-size; }
        .sq.square { aspect-ratio:1/1; }
        .sq.wide { height:calc((100cqw - 4px) / 3 - 12px); padding:14px 22px 12px; }
        .wide .top { align-items:center; } .wide .top > div { display:flex; align-items:baseline; gap:10px; }
        .wide .lb { font-size:14px; } .wide .wd { font-size:14px; } .wide .dn { font-size:30px; }
        .top { display:flex; align-items:baseline; justify-content:space-between; gap:6px; }
        .lb { font-size:10.5px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:var(--red); }
        .dn { font-size:30px; font-weight:800; line-height:.95; letter-spacing:-.03em; }
        .wd { font-size:12px; font-weight:700; color:var(--muted); text-transform:uppercase; letter-spacing:.06em; }
        .list { margin-top:10px; display:flex; flex-direction:column; gap:7px; min-height:0; flex:1 1 auto; overflow:hidden; }
        .wide .list { display:grid; grid-template-columns:1fr 1fr; grid-auto-rows:min-content; gap:10px 28px; margin-top:10px; }
        .ev { display:grid; grid-template-columns:4px auto minmax(0,1fr); align-items:center; gap:7px; font-size:12.5px; line-height:1.2; }
        .wide .ev { font-size:18px; gap:10px; grid-template-columns:5px auto minmax(0,1fr); } .wide .ev .tm { font-size:14px; } .wide .ev i { min-height:22px; } .wide .none, .wide .more { font-size:15px; }
        .ev i { align-self:stretch; min-height:16px; }
        .ev .tm { font-weight:800; color:var(--muted); font-size:11px; white-space:nowrap; }
        .ev .nm { font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .ev.past { opacity:.45; }
        .none { margin-top:auto; font-size:13px; color:var(--muted); }
        .more { margin-top:auto; font-size:11px; font-weight:700; color:var(--muted); }
        .ag { display:grid; grid-template-columns:repeat(auto-fill, minmax(min(300px, 100%), 1fr)); gap:14px; padding-bottom:20px; align-items:start; }
        @container (min-width: 700px) {
          .day { padding:16px 18px; } .dh b { font-size:24px; } .dh span { font-size:14px; }
          .day .list { gap:12px; } .day .ev { font-size:18px; } .day .ev .tm { font-size:14px; min-width:62px; } .day .ev i { min-height:22px; }
        }
        .day { background:var(--surf); color:var(--text); padding:12px 14px; box-shadow:5px 5px 0 var(--sh); }
        .day.today { border-left:5px solid var(--red); }
        .dh { display:flex; align-items:baseline; gap:8px; margin-bottom:9px; }
        .dh b { font-size:18px; font-weight:800; } .dh span { font-size:12px; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:var(--muted); }
        .day .list { margin-top:0; gap:9px; } .day .ev { font-size:14px; } .day .ev .tm { font-size:12px; min-width:50px; }
        .day .none { margin:0; }
        .day .ev { align-items:start; } .day .ev .nm { white-space:normal; overflow:visible; overflow-wrap:break-word; } .day .ev .tm { line-height:inherit; }`;
      if (lay === 'agenda') {
        const days = [];
        for (let i = 0; i < this._days(); i++) {
          const d = new Date(d0); d.setDate(d.getDate() + i);
          const ev = this._all ? this._forDay(this._all, d) : null;
          const nm = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString([], { weekday: 'long' });
          days.push(`<div class="day ${i === 0 ? 'today' : ''}"><div class="dh"><b>${esc(nm)}</b><span>${esc(d.toLocaleDateString([], { month: 'short', day: 'numeric' }))}</span></div>
            <div class="list">${ev == null ? '<div class="none">Loading…</div>' : ev.map((x) => this._row(x, now)).join('') || '<div class="none">Nothing planned</div>'}</div></div>`);
        }
        this.shadowRoot.innerHTML = `<style>${css}</style><div class="ag">${days.join('')}</div>`;
        return;
      }
      const ev = this._all ? this._forDay(this._all, d0) : null;
      const max = this._c.max || (lay === 'wide' ? 8 : 4);
      const rows = (ev || []).slice(0, max).map((x) => this._row(x, now)).join('');
      const more = ev && ev.length > max ? `<div class="more">+${ev.length - max} more</div>` : '';
      this.shadowRoot.innerHTML = `<style>${css}</style>
      <div class="sq ${lay}" data-tap="open">
        <div class="top"><div><div class="lb">Today</div><div class="wd">${esc(now.toLocaleDateString([], { weekday: lay === 'wide' ? 'long' : 'short' }))}</div></div><div class="dn">${now.getDate()}</div></div>
        <div class="list">${ev == null ? '<div class="none">Loading…</div>' : rows || '<div class="none">Nothing on the calendar today</div>'}</div>${more}
      </div>`;
    }
    _tap() { if ((this._c.layout || 'square') !== 'agenda') this._act(this._c.tap_action || { action: 'hash', hash: this._c.hash || '#calendar' }); }
  }

  // ───────────────────────── Generic tile: lights, switches, rooms, climate, shortcuts, actions
  // size: 'square' | 'mid' (96px, label + brightness bar) | 'short' (64px row) | 'btn' (72px, icon over name)
  class BaysideTile extends BayBase {
    _watch() { return [this._c.entity, ...(this._c.lights || []), this._c.media, this._c.temp].filter(Boolean); }
    _info() {
      const c = this._c; const s = this._st(c.entity); const dom = c.entity ? c.entity.split('.')[0] : '';
      let on = false; let label = c.label || ''; let bar = null; let icon = c.icon;
      const unav = s && (s.state === 'unavailable' || s.state === 'unknown');
      if (c.lights) {
        const ls = c.lights.map((id) => this._st(id)).filter(Boolean);
        const n = ls.filter((x) => x.state === 'on').length;
        const m = this._st(c.media); const mp = m && m.state === 'playing';
        on = n > 0;
        if (!label) label = n ? `${n} light${n > 1 ? 's' : ''} on` : mp ? 'Music playing' : ls.length ? 'All off' : c.placeholder ? 'Not set up' : (m ? (m.state === 'paused' ? 'Paused' : 'Quiet') : '');
        const t = this._st(c.temp); if (t && !isNaN(parseFloat(t.state))) label = Math.round(parseFloat(t.state)) + '° · ' + label;
      } else if (s && dom === 'light') {
        on = s.state === 'on';
        const b = s.attributes.brightness; if (on && b != null) bar = Math.max(4, Math.round(b / 2.55));
        if (!c.label) label = unav ? 'Unavailable' : c.bulb ? (on ? (b != null ? Math.round(b / 2.55) + '% on' : 'Lights on') : 'Lights off') : on ? (b != null ? Math.round(b / 2.55) + '%' : 'On') : 'Off';
      } else if (s && dom === 'climate') {
        const a = s.attributes; const cur = a.current_temperature != null ? Math.round(a.current_temperature) + '°' : '';
        const tgt = a.temperature != null ? Math.round(a.temperature) + '°' : (a.target_temp_low != null ? Math.round(a.target_temp_low) + '–' + Math.round(a.target_temp_high) + '°' : '');
        if (c.active_state) on = s.state === c.active_state;
        else if (c.active_attr) on = a[c.active_attr] === c.active_value;
        else on = s.state !== 'off';
        if (!c.label) label = unav ? 'Unavailable' : s.state === 'off' ? `${cur} · Off` : `${cur} · ${(a.hvac_action || s.state).replace(/_/g, ' ')} ${tgt}`;
      } else if (s && dom === 'media_player') {
        on = s.state === 'playing' || s.state === 'on';
        if (!c.label) label = unav ? 'Unavailable' : s.state === 'playing' ? (s.attributes.media_title || 'Playing') : s.state.charAt(0).toUpperCase() + s.state.slice(1);
      } else if (s && dom === 'lock') {
        on = s.state === 'unlocked'; if (!icon) icon = on ? 'mdi:lock-open-variant' : 'mdi:lock';
        if (!c.label) label = s.state.charAt(0).toUpperCase() + s.state.slice(1);
      } else if (s && dom === 'binary_sensor' && s.attributes.device_class === 'lock') {
        on = s.state === 'on'; if (!c.label) label = unav ? 'Unavailable' : on ? 'Unlocked' : 'Locked';
        if (!icon) icon = on ? 'mdi:lock-open-variant' : 'mdi:lock';
      } else if (s && c.active_state) {
        on = s.state === c.active_state;
      } else if (s && ['switch', 'fan', 'input_boolean', 'binary_sensor', 'automation'].includes(dom)) {
        on = s.state === 'on'; if (!c.label) label = unav ? 'Unavailable' : on ? 'On' : 'Off';
      } else if (s && dom === 'todo') {
        if (!c.label) label = s.state + ' to get';
      }
      if (!icon) icon = (s && s.attributes.icon) || ({ light: on ? 'mdi:lightbulb-on' : 'mdi:lightbulb-outline', switch: 'mdi:power-socket-us', climate: 'mdi:thermostat', media_player: 'mdi:speaker' }[dom]) || 'mdi:circle-outline';
      const name = c.name || (s && s.attributes.friendly_name) || '';
      return { on, label, bar, icon, name, unav: unav && !c.lights };
    }
    _render() {
      if (!this._h) return;
      const P = pal(this._h); const c = this._c; const i = this._info();
      const size = c.size || 'square';
      let accent = c.color || 'var(--gold)';
      const s = this._st(c.entity);
      if (!c.color && s && c.entity.startsWith('climate.') && !c.active_state && !c.active_attr) {
        const act = s.attributes.hvac_action || s.state;
        accent = /cool/.test(act) ? '#4f7cac' : /heat/.test(act) ? '#c9645a' : act === 'fan' ? '#5d7f86' : accent;
      }
      const fg = accent.startsWith('#') ? onText(accent) : '#1e1e1e';
      const slider = this._isSlider();
      const sl = slider && i.bar != null && i.bar >= 55 ? fg : 'var(--text)';
      this.shadowRoot.innerHTML = `<style>${BASE}
        :host { ${vars(P)} }
        .t { position:relative; background:var(--tile); color:var(--text); cursor:pointer; overflow:hidden; user-select:none; -webkit-user-select:none;
          border:2px solid transparent; transition: transform .15s, box-shadow .15s, background .2s; }
        .t.on { background:${accent}; color:${fg}; border-color:var(--sh); transform:translate(-3px,-3px); box-shadow:6px 6px 0 var(--sh); }
        .t.un { opacity:.5; }
        .t.square { aspect-ratio:1/1; padding:11px; display:flex; flex-direction:column; justify-content:flex-end; }
        .t.mid { height:70px; padding:0 14px; display:flex; flex-direction:row; align-items:center; gap:12px; }
        .t.short { height:52px; padding:0 12px; display:flex; align-items:center; gap:11px; }
        .t.btn { height:64px; padding:6px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:5px; text-align:center; }
        .t.app { height:92px; padding:8px 6px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:3px; text-align:center; }
        .t.app ha-icon { --mdc-icon-size:30px; margin-bottom:3px; } .t.app .tx { max-width:100%; }
        .t.app .n { font-size:13.5px; -webkit-line-clamp:1; } .t.app .l { font-size:11px; margin-top:1px; }
        ha-icon { color:var(--muted); flex:0 0 auto; --mdc-icon-size:26px; }
        .t.on ha-icon { color:${fg}; }
        .t.square ha-icon { position:absolute; top:11px; left:11px; } .t.mid ha-icon { position:relative; --mdc-icon-size:26px; }
        .t.slider { touch-action:pan-y; background:var(--tile); }
        .t.slider.on { background:var(--tile); color:var(--text); }
        .t.slider.on ha-icon { color:var(--text); } .t.slider.on .l { color:var(--text); }
        .fill { position:absolute; left:0; top:0; bottom:0; background:${accent}; opacity:.9; transition:width .15s; }
        .t.slider ha-icon, .t.slider .tx { position:relative; z-index:1; }
        .t.slider.on .tx, .t.slider.on ha-icon, .t.slider.on .l { color:${sl}; }
        .t.square ha-icon { --mdc-icon-size:${c.big_icon ? 34 : 28}px; }
        .t.btn ha-icon { --mdc-icon-size:24px; }
        .tx { min-width:0; }
        .n { font-size:${size === 'btn' ? 12.5 : 15}px; font-weight:800; line-height:1.15; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
        .l { margin-top:2px; font-size:11.5px; font-weight:600; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .t.on .l { color:${fg}; opacity:.78; }
        .bar { position:absolute; left:0; bottom:0; height:4px; background:${fg}; opacity:.7; }
        .chev { margin-left:auto; --mdc-icon-size:20px; opacity:.7; }
        .t .bulb { opacity:.6; }
        .t .bulb.lit { opacity:1; color:#ffd36b !important; filter:drop-shadow(0 0 5px rgba(255,196,70,.95)) drop-shadow(0 0 12px rgba(255,196,70,.55)); }
        .t.on.slider { box-shadow:6px 6px 0 var(--sh), 0 0 18px rgba(255,196,70,.28); }
        @media (min-width: 700px) { .t.mid, .t.short { height:61px; } }
      </style>
      <div class="t ${size} ${slider ? 'slider' : ''} ${i.on ? 'on' : ''} ${i.unav ? 'un' : ''}" data-tap="t">
        ${slider ? `<div class="fill" style="width:${i.on ? (i.bar == null ? 100 : i.bar) : 0}%"></div>` : ''}
        <ha-icon class="${c.bulb ? 'bulb ' + (i.on ? 'lit' : '') : ''}" icon="${esc(c.bulb ? (i.on ? 'mdi:lightbulb-on' : 'mdi:lightbulb-outline') : i.icon)}"></ha-icon>
        <div class="tx"><div class="n">${esc(i.name)}</div>${i.label && size !== 'btn' ? `<div class="l">${esc(i.label)}</div>` : ''}</div>
        ${size === 'short' && (c.chevron || (c.tap_action && ['navigate', 'hash'].includes(c.tap_action.action))) ? '<ha-icon class="chev" icon="mdi:chevron-right"></ha-icon>' : ''}
        ${i.bar != null && !slider ? `<div class="bar" style="width:${i.bar}%"></div>` : ''}
      </div>`;
    }
    _isSlider() { const c = this._c; return !!(c.entity && c.entity.startsWith('light.') && c.slider !== false && (c.slider || c.size === 'mid')); }
    set hass(h) { if (this._drag) { this._h = h; return; } super.hass = h; }
    _wire() {
      if (!this._isSlider()) { super._wire(); return; }
      // Drag sideways to set brightness, tap to toggle, hold for the usual hold action.
      const r = this.shadowRoot;
      r.addEventListener('pointerdown', (e) => {
        const el = e.target.closest('.t'); if (!el) return;
        this._sd = { el, x: e.clientX, y: e.clientY, id: e.pointerId, mode: null, held: false };
        clearTimeout(this._ht);
        this._ht = setTimeout(() => { if (this._sd && !this._sd.mode) { this._sd.held = true; this._hold(); } }, 500);
      });
      r.addEventListener('pointermove', (e) => {
        const d = this._sd; if (!d) return;
        const dx = e.clientX - d.x; const dy = e.clientY - d.y;
        if (!d.mode) {
          if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { d.mode = 'slide'; clearTimeout(this._ht); this._drag = true; try { d.el.setPointerCapture(d.id); } catch (err) { /* ignore */ } }
          else if (Math.abs(dy) > 10) { clearTimeout(this._ht); this._sd = null; return; }
        }
        if (d.mode === 'slide') {
          const rc = d.el.getBoundingClientRect();
          d.p = Math.max(1, Math.min(100, Math.round(((e.clientX - rc.left) / rc.width) * 100)));
          const f = d.el.querySelector('.fill'); if (f) { f.style.transition = 'none'; f.style.width = d.p + '%'; }
          const l = d.el.querySelector('.l'); if (l) l.textContent = d.p + '%';
          d.el.classList.add('on');
        }
      });
      const up = () => {
        clearTimeout(this._ht); const d = this._sd; this._sd = null; if (!d) return;
        if (d.mode === 'slide') { this._drag = false; this._key = null; if (d.p) { this._haptic(); this._call('light.turn_on', { entity_id: this._c.entity, brightness_pct: d.p }); } }
        else if (!d.held) this._tap();
      };
      r.addEventListener('pointerup', up);
      r.addEventListener('pointercancel', () => { if (this._sd && this._sd.mode === 'slide') up(); else { clearTimeout(this._ht); this._sd = null; } });
      r.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    _defTap() {
      const c = this._c; const dom = c.entity ? c.entity.split('.')[0] : '';
      if (c.hash) return { action: 'hash', hash: c.hash };
      if (['light', 'switch', 'fan', 'input_boolean'].includes(dom)) return { action: 'toggle' };
      if (dom) return { action: 'more-info' };
      return { action: 'none' };
    }
    _tap() { this._act(this._c.tap_action || this._defTap(), this._c.entity); }
    _hold() { const a = this._c.hold_action || (this._c.entity ? { action: 'more-info' } : null); if (a) this._act(a, this._c.entity); }
  }

  // ───────────────────────── Section label with optional action button on the right
  class BaysideLabel extends BayBase {
    _render() {
      if (!this._h) return; const P = pal(this._h); const c = this._c;
      this.shadowRoot.innerHTML = `<style>${BASE}
        :host { ${vars(P)} }
        .r { display:flex; align-items:flex-end; justify-content:space-between; gap:10px; padding:${c.top === false ? 0 : 2}px 2px 0; min-height:22px; }
        .n { font-size:13px; font-weight:700; letter-spacing:.09em; text-transform:uppercase; color:var(--muted); }
        .b { height:30px; padding:0 12px; background:var(--tile); color:var(--text); font-size:12px; font-weight:800; display:flex; align-items:center; gap:6px; --mdc-icon-size:16px; box-shadow:3px 3px 0 var(--sh); }
        .r.title { align-items:center; padding:2px 2px 6px; }
        .title .n { font-size:28px; font-weight:800; letter-spacing:-.01em; text-transform:none; color:var(--text); line-height:1.2; }
        .x { margin-left:auto; width:46px; height:46px; border-radius:50%; background:var(--tile); color:var(--text); display:flex; align-items:center; justify-content:center; --mdc-icon-size:26px; }
        ${c.accent ? (P === PAL.day
          ? `.n { text-decoration:underline; text-decoration-color:${c.accent_day || c.accent}; text-decoration-thickness:3px; text-underline-offset:6px; }`
          : `.n { color:${c.accent_night || c.accent}; }`) : ''}
      </style><div class="r ${c.title ? 'title' : ''}"><div class="n">${esc(c.name || '')}</div>${c.button ? `<button class="b" data-tap="b">${c.button_icon ? `<ha-icon icon="${esc(c.button_icon)}"></ha-icon>` : ''}${esc(c.button)}</button>` : ''}${c.close ? '<button class="x" data-tap="x"><ha-icon icon="mdi:close"></ha-icon></button>' : ''}</div>`;
    }
    _tap(el) { if (el && el.dataset.tap === 'x') { this._haptic(); closePop(); } else this._act(this._c.tap_action); }
    getCardSize() { return 1; }
  }

  // ───────────────────────── Scrolling chip row (scenes or custom actions)
  class BaysideChips extends BayBase {
    _render() {
      if (!this._h) return; const P = pal(this._h); const c = this._c;
      const items = (c.scenes || []).map((id) => {
        const s = this._st(id); let n = (s && s.attributes.friendly_name) || id.split('.')[1];
        (c.strip || []).forEach((p) => { if (n.toLowerCase().startsWith(p.toLowerCase())) n = n.slice(p.length).trim(); });
        return { name: n || 'Scene', icon: (s && s.attributes.icon) || 'mdi:palette', tap_action: { action: 'perform-action', perform_action: 'scene.turn_on', target: { entity_id: id } } };
      }).concat(c.items || []);
      this._items = items;
      this.shadowRoot.innerHTML = `<style>${BASE}
        :host { ${vars(P)} }
        .row { display:flex; gap:10px; overflow-x:auto; scrollbar-width:none; padding:2px 8px 8px 2px; margin:0 -2px; }
        .row::-webkit-scrollbar { display:none; }
        .c { flex:0 0 auto; height:40px; padding:0 13px; background:var(--tile); color:var(--text); font-size:13px; font-weight:800; display:flex; align-items:center; gap:7px; --mdc-icon-size:18px; white-space:nowrap; }
        .c ha-icon { color:var(--muted); }
        .c.hit { background:var(--gold); color:#1e1e1e; transform:translate(-2px,-2px); box-shadow:4px 4px 0 var(--sh); }
        .c.hit ha-icon { color:#1e1e1e; }
      </style><div class="row">${items.map((x, i) => `<button class="c" data-tap="${i}"><ha-icon icon="${esc(x.icon || 'mdi:palette')}"></ha-icon>${esc(x.name)}</button>`).join('')}</div>`;
    }
    _tap(el) {
      const x = this._items[Number(el.dataset.tap)]; if (!x) return;
      this._act(x.tap_action);
      el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 900);
    }
    getCardSize() { return 1; }
  }

  // ───────────────────────── Responsive grid: as many columns as fit (2 on a phone, more on an iPad)
  class BaysideGrid extends HTMLElement {
    setConfig(c) { this._c = c || {}; if (!this.shadowRoot) this.attachShadow({ mode: 'open' }); this._build(); }
    async _build() {
      const c = this._c; const r = this.shadowRoot;
      r.innerHTML = `<style>:host { display:block; } .g { display:grid; grid-template-columns:repeat(auto-fill, minmax(min(${c.min || '160px'}, 100%), 1fr)); gap:${c.gap || '0px'}; align-items:start; }</style><div class="g"></div>`;
      const helpers = await window.loadCardHelpers();
      const g = r.querySelector('.g');
      this._cards = (c.cards || []).map((cc) => { const el = helpers.createCardElement(cc); if (this._h) el.hass = this._h; g.appendChild(el); return el; });
    }
    set hass(h) { this._h = h; (this._cards || []).forEach((el) => { el.hass = h; }); }
    getCardSize() { return 4; }
  }
  if (!customElements.get('bayside-grid')) customElements.define('bayside-grid', BaysideGrid);

  // ───────────────────────── Speaker card for room pop-ups: art + now playing, transport, drag volume bar,
  // and home-theater sound buttons (rear speakers, sub, night, speech, loudness) found on the same device.
  const SND = [
    ['surround_enabled', 'Rears', 'mdi:surround-sound'],
    ['subwoofer_enabled', 'Sub', 'mdi:speaker'],
    ['night_sound', 'Night', 'mdi:weather-night'],
    ['speech_enhancement', 'Speech', 'mdi:account-voice'],
    ['loudness', 'Loudness', 'mdi:equalizer'],
    ['surround_music_full_volume', 'Music surround', 'mdi:surround-sound'],
  ];
  class BaysideSpeaker extends BayBase {
    _snd() {
      const c = this._c; const h = this._h; if (!h || !c.entity) return [];
      if (this._sndCache && this._sndCache.n === Object.keys(h.entities || {}).length) return this._sndCache.v;
      let v = [];
      if (Array.isArray(c.settings)) v = c.settings.map((x) => (typeof x === 'string' ? { entity: x } : x));
      else {
        const reg = h.entities || {}; const me = reg[c.entity]; const dev = me && me.device_id;
        if (dev) {
          const sw = Object.keys(reg).filter((id) => id.startsWith('switch.') && reg[id].device_id === dev && !reg[id].hidden && !reg[id].disabled_by);
          SND.forEach(([k, name, icon]) => { const id = sw.find((x) => new RegExp(k + '(_\\d+)?$').test(x)); if (id) v.push({ entity: id, name, icon, k }); });
        }
      }
      this._sndCache = { n: Object.keys(h.entities || {}).length, v };
      return v;
    }
    _sonos() {
      const reg = (this._h && this._h.entities) || {};
      return Object.keys(reg).filter((id) => id.startsWith('media_player.') && reg[id].platform === 'sonos');
    }
    _watch() { return [this._c.entity, ...this._snd().map((x) => x.entity), ...this._sonos()]; }
    set hass(h) { if (this._drag) { this._h = h; return; } super.hass = h; }
    _render() {
      if (!this._h) return;
      const P = pal(this._h); const c = this._c; const s = this._st(c.entity);
      const a = (s && s.attributes) || {};
      const st = s ? s.state : 'unavailable'; const unav = st === 'unavailable' || st === 'unknown';
      const playing = st === 'playing';
      const name = c.name || a.friendly_name || c.entity;
      const title = a.media_title || ''; const artist = a.media_artist || a.media_album_artist || '';
      const label = unav ? 'Unavailable' : playing ? [title, artist].filter(Boolean).join(' · ') || 'Playing'
        : st === 'paused' ? (title ? 'Paused · ' + title : 'Paused') : st === 'on' ? (a.source || 'On') : st.charAt(0).toUpperCase() + st.slice(1);
      let pic = a.entity_picture || ''; if (pic && pic.startsWith('/')) pic = this._h.hassUrl ? this._h.hassUrl(pic) : pic;
      const vol = a.volume_level != null ? Math.round(a.volume_level * 100) : null; const muted = !!a.is_volume_muted;
      const all = this._snd().map((x) => ({ ...x, s: this._st(x.entity) })).filter((x) => x.s);
      const mode = all.find((x) => x.k === 'surround_music_full_volume'); const snd = all.filter((x) => x !== mode && x.k !== 'surround_enabled');
      const cols = snd.length === 4 ? 2 : Math.min(3, snd.length || 1);
      const me = c.entity; const gm = a.group_members || [me]; const inGroup = gm.length > 1;
      const short = (id) => { const x = this._st(id); return ((x && x.attributes.friendly_name) || id).replace(/\s+(Sonos|Era 100|Era 300|Play:1|Play:3|Play:5|Home Theater|Ray|Arc|Playbar|Beam|One|Five|Move|Roam)$/i, ''); };
      const others = unav ? [] : this._sonos().filter((id) => id !== me).map((id) => this._st(id))
        .filter((x) => x && x.state === 'playing' && (x.attributes.group_members || [x.entity_id])[0] === x.entity_id && !(x.attributes.group_members || []).includes(me));
      const rear = all.find((x) => x.k === 'surround_enabled'); const full = mode && mode.s.state === 'on';
      this.shadowRoot.innerHTML = `<style>${BASE}
        :host { ${vars(P)} }
        .sp { background:var(--tile); color:var(--text); padding:12px; border:2px solid transparent; transition:transform .15s, box-shadow .15s; user-select:none; -webkit-user-select:none; }
        .sp.on { border-color:var(--sh); transform:translate(-3px,-3px); box-shadow:6px 6px 0 var(--sh); }
        .sp.un { opacity:.55; }
        .top { display:flex; align-items:center; gap:12px; min-width:0; cursor:pointer; }
        .art { flex:0 0 auto; width:58px; height:58px; background:var(--pop) center/cover no-repeat; display:flex; align-items:center; justify-content:center; --mdc-icon-size:28px; color:var(--muted); }
        .sp.on .art.ic { background:var(--gold); color:${onText(P.gold)}; }
        .tx { min-width:0; flex:1 1 auto; }
        .n { font-size:15px; font-weight:800; line-height:1.15; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .l { margin-top:3px; font-size:11.5px; font-weight:600; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .row { display:grid; grid-template-columns:1fr 1fr 1fr; gap:8px; margin-top:12px; }
        .b { height:46px; background:var(--pop); color:var(--text); display:flex; align-items:center; justify-content:center; --mdc-icon-size:24px; border:2px solid transparent; transition:transform .1s, box-shadow .1s, background .15s; }
        .b:active { transform:translate(-2px,-2px); box-shadow:3px 3px 0 var(--sh); border-color:var(--sh); }
        .b.pp.on { background:var(--gold); color:${onText(P.gold)}; border-color:var(--sh); }
        .vr { display:flex; gap:12px; margin:16px 0 4px; padding-top:14px; border-top:1px solid var(--line); }
        .vr .b { flex:0 0 50px; height:50px; }
        .b.mu.on { background:var(--red); color:#fbf7f0; }
        .vb { position:relative; flex:1 1 auto; height:50px; background:var(--pop); overflow:hidden; touch-action:pan-y; cursor:pointer; }
        .fill { position:absolute; left:0; top:0; bottom:0; background:var(--gold); opacity:${muted ? .35 : .9}; transition:width .15s; }
        .vn { position:absolute; left:12px; top:0; bottom:0; display:flex; align-items:center; gap:6px; font-size:13px; font-weight:800; --mdc-icon-size:18px; z-index:1; pointer-events:none; }
        .grp { margin-top:14px; padding-top:14px; border-top:1px solid var(--line); display:flex; align-items:center; gap:10px; }
        .grp.col { flex-direction:column; align-items:stretch; gap:8px; }
        .gh, .gl span { font-size:11px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); }
        .gl { flex:1 1 auto; min-width:0; } .gl b { display:block; margin-top:3px; font-size:14px; font-weight:800; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .gb, .jn { height:46px; padding:0 14px; background:var(--pop); color:var(--text); display:flex; align-items:center; gap:10px; font-size:13px; font-weight:800; --mdc-icon-size:20px; border:2px solid transparent; flex:0 0 auto; transition:transform .1s, box-shadow .1s, background .15s; }
        .jn { width:100%; text-align:left; }
        .jt { min-width:0; display:flex; flex-direction:column; } .jt small { margin-top:1px; font-size:11px; font-weight:600; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .gb:active, .jn:active { background:var(--gold); border-color:var(--sh); transform:translate(-2px,-2px); box-shadow:3px 3px 0 var(--sh); }
        .snd { display:flex; flex-wrap:wrap; gap:10px; margin-top:14px; padding-top:14px; border-top:1px solid var(--line); }
        .seg { display:flex; align-items:center; justify-content:space-between; gap:10px; margin-top:12px; }
        .seg span { font-size:11px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); }
        .seg.off { opacity:.45; }
        .sg { display:grid; grid-template-columns:1fr 1fr; gap:0; flex:0 0 auto; min-width:190px; background:var(--pop); }
        .sg button { height:38px; padding:0 14px; background:none; color:var(--text); font-size:12.5px; font-weight:800; border:2px solid transparent; }
        .sg button.on { background:var(--gold); color:${onText(P.gold)}; border-color:var(--sh); }
        .snd .c { flex:1 1 calc((100% - ${(cols - 1) * 10}px) / ${cols}); min-width:0; }
        .c { height:42px; padding:0 10px; justify-content:center; white-space:nowrap; background:var(--pop); color:var(--text); font-size:12.5px; font-weight:800; display:flex; align-items:center; gap:7px; --mdc-icon-size:18px; border:2px solid transparent; transition:transform .12s, box-shadow .12s, background .15s; }
        .c.on { background:var(--gold); color:${onText(P.gold)}; border-color:var(--sh); transform:translate(-2px,-2px); box-shadow:3px 3px 0 var(--sh); }
        .c.un { opacity:.45; }
        @media (min-width: 700px) { .art { width:66px; height:66px; } .n { font-size:17px; } .l { font-size:13px; } .b, .vb { height:52px; } .vr .b { flex-basis:52px; height:52px; } }
      </style>
      <div class="sp ${playing ? 'on' : ''} ${unav ? 'un' : ''}">
        <div class="top" data-tap="info">
          ${pic ? `<div class="art" style="background-image:url('${esc(pic)}')"></div>` : `<div class="art ic"><ha-icon icon="${esc(c.icon || 'mdi:speaker')}"></ha-icon></div>`}
          <div class="tx"><div class="n">${esc(name)}</div><div class="l">${esc(label)}</div></div>
        </div>
        <div class="row">
          <button class="b" data-tap="prev"><ha-icon icon="mdi:skip-previous"></ha-icon></button>
          <button class="b pp ${playing ? 'on' : ''}" data-tap="play"><ha-icon icon="${playing ? 'mdi:pause' : 'mdi:play'}"></ha-icon></button>
          <button class="b" data-tap="next"><ha-icon icon="mdi:skip-next"></ha-icon></button>
        </div>
        ${vol != null || !unav ? `<div class="vr">
          <button class="b mu ${muted ? 'on' : ''}" data-tap="mute"><ha-icon icon="${muted ? 'mdi:volume-off' : 'mdi:volume-high'}"></ha-icon></button>
          <div class="vb"><div class="fill" style="width:${vol || 0}%"></div><div class="vn"><span>${vol != null ? vol + '%' : '—'}</span></div></div>
        </div>` : ''}
        ${inGroup ? `<div class="grp"><div class="gl"><span>Grouped with</span><b>${esc(gm.filter((x) => x !== me).map(short).join(', '))}</b></div><button class="gb" data-tap="unjoin"><ha-icon icon="mdi:link-variant-off"></ha-icon>Leave</button></div>`
          : others.length ? `<div class="grp col"><span class="gh">Playing elsewhere</span>${others.map((x) => `<button class="jn" data-tap="join:${esc(x.entity_id)}"><ha-icon icon="mdi:link-variant-plus"></ha-icon><span class="jt"><b>Join ${esc(short(x.entity_id))}</b>${x.attributes.media_title ? `<small>${esc([x.attributes.media_title, x.attributes.media_artist].filter(Boolean).join(' · '))}</small>` : ''}</span></button>`).join('')}</div>` : ''}
        ${snd.length ? `<div class="snd">${snd.map((x) => `<button class="c ${x.s.state === 'on' ? 'on' : ''} ${x.s.state === 'unavailable' ? 'un' : ''}" data-tap="sw:${esc(x.entity)}"><ha-icon icon="${esc(x.icon || 'mdi:tune')}"></ha-icon>${esc(x.name || x.s.attributes.friendly_name)}</button>`).join('')}</div>` : ''}
        ${mode ? `<div class="seg ${rear && rear.s.state !== 'on' ? 'off' : ''}"><span>Rears for music</span><div class="sg"><button class="${full ? '' : 'on'}" data-tap="mode:${esc(mode.entity)}:off">Ambient</button><button class="${full ? 'on' : ''}" data-tap="mode:${esc(mode.entity)}:on">Full</button></div></div>` : ''}
      </div>`;
    }
    _wire() {
      super._wire();
      // Volume bar: drag sideways (or tap a spot) to set the level.
      const r = this.shadowRoot;
      const pct = (el, x) => { const rc = el.getBoundingClientRect(); return Math.max(0, Math.min(100, Math.round(((x - rc.left) / rc.width) * 100))); };
      const show = (el, p) => { const f = el.querySelector('.fill'); const n = el.querySelector('.vn span'); if (f) { f.style.transition = 'none'; f.style.width = p + '%'; } if (n) n.textContent = p + '%'; };
      r.addEventListener('pointerdown', (e) => { const el = e.target.closest('.vb'); if (!el) return; this._vd = { el, x: e.clientX, y: e.clientY, id: e.pointerId, mode: null }; });
      r.addEventListener('pointermove', (e) => {
        const d = this._vd; if (!d) return;
        const dx = e.clientX - d.x; const dy = e.clientY - d.y;
        if (!d.mode) {
          if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) { d.mode = 'slide'; this._drag = true; try { d.el.setPointerCapture(d.id); } catch (err) { /* ignore */ } }
          else if (Math.abs(dy) > 10) { this._vd = null; return; }
        }
        if (d.mode === 'slide') { d.p = pct(d.el, e.clientX); show(d.el, d.p); }
      });
      const up = (e) => {
        const d = this._vd; this._vd = null; if (!d) return;
        if (!d.mode) { d.p = pct(d.el, e.clientX); show(d.el, d.p); }
        this._drag = false; this._key = null;
        if (d.p != null) { this._haptic(); this._call('media_player.volume_set', { entity_id: this._c.entity, volume_level: d.p / 100 }); }
      };
      r.addEventListener('pointerup', up);
      r.addEventListener('pointercancel', () => { this._vd = null; this._drag = false; });
    }
    _tap(el) {
      const t = el.dataset.tap; const id = this._c.entity; const s = this._st(id); this._haptic();
      if (t === 'info') this._act(this._c.tap_action || { action: 'more-info' }, id);
      else if (t === 'prev') this._call('media_player.media_previous_track', { entity_id: id });
      else if (t === 'next') this._call('media_player.media_next_track', { entity_id: id });
      else if (t === 'play') this._call('media_player.media_play_pause', { entity_id: id });
      else if (t === 'mute') this._call('media_player.volume_mute', { entity_id: id, is_volume_muted: !(s && s.attributes.is_volume_muted) });
      else if (t.startsWith('sw:')) this._call('switch.toggle', { entity_id: t.slice(3) });
      else if (t.startsWith('join:')) this._call('media_player.join', { entity_id: t.slice(5), group_members: [id] });
      else if (t === 'unjoin') this._call('media_player.unjoin', { entity_id: id });
      else if (t.startsWith('mode:')) { const [, e, v] = t.split(':'); this._call('switch.turn_' + v, { entity_id: e }); }
    }
    _hold(el) { const t = el.dataset.tap; if (t.startsWith('sw:')) this._more(t.slice(3)); else if (t.startsWith('mode:')) this._more(t.split(':')[1]); else this._more(this._c.entity); }
    getCardSize() { return 3; }
  }

  // ───────────────────────── Fun light controls for the kids (one colour bulb): mode 'colors' | 'effects' | 'play'
  const KCOL = [['Red', '#e5484d'], ['Orange', '#f7883e'], ['Yellow', '#ffd23f'], ['Green', '#46c46a'], ['Teal', '#2ec4b6'], ['Blue', '#3b82f6'], ['Purple', '#8b5cf6'], ['Pink', '#ff5fa2']];
  const KFX = {
    fire: ['Fire', 'mdi:fire', '#ff4d1f', '#ffb703'], candle: ['Candle', 'mdi:candle', '#ff9f43', '#ffd8a8'], underwater: ['Underwater', 'mdi:fish', '#0077b6', '#48cae4'],
    cosmos: ['Cosmos', 'mdi:creation', '#3a0ca3', '#b5179e'], sparkle: ['Sparkle', 'mdi:shimmer', '#f72585', '#ffc6ff'], prism: ['Prism', 'mdi:looks', '#ff595e', '#1982c4'],
    enchant: ['Enchant', 'mdi:magic-staff', '#7b2cbf', '#ff9ef5'], glisten: ['Glisten', 'mdi:star-four-points', '#48bfe3', '#e0fbfc'], opal: ['Opal', 'mdi:diamond-stone', '#a2d2ff', '#ffc8dd'],
    sunrise: ['Sunrise', 'mdi:weather-sunset-up', '#ff7b00', '#ffe066'], sunset: ['Sunset', 'mdi:weather-sunset-down', '#9d0208', '#f48c06'], sunbeam: ['Sunbeam', 'mdi:white-balance-sunny', '#ffb703', '#fff3b0'],
  };
  const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  class BaysideFunLight extends BayBase {
    _watch() { return [this._c.entity, this._c.dance_script, this._c.rainbow_script].filter(Boolean); }
    _render() {
      if (!this._h) return;
      const P = pal(this._h); const c = this._c; const s = this._st(c.entity); const a = (s && s.attributes) || {};
      const on = s && s.state === 'on'; const mode = c.mode || 'colors';
      const run = (id) => { const x = this._st(id); return x && x.state === 'on'; };
      const busy = run(c.dance_script) || run(c.rainbow_script);
      let items = '';
      if (mode === 'colors') {
        const cur = on && a.color_mode !== 'color_temp' && !busy && (!a.effect || a.effect === 'off' || a.effect === 'None') ? a.rgb_color : null;
        items = KCOL.map(([n, hx]) => {
          const rgb = hex2rgb(hx); const act = cur && Math.hypot(cur[0] - rgb[0], cur[1] - rgb[1], cur[2] - rgb[2]) < 70;
          return `<button class="k sw ${act ? 'on' : ''}" style="background:${hx}; color:${onText(hx)}" data-tap="rgb:${hx}"><span>${n}</span></button>`;
        }).join('');
      } else if (mode === 'effects') {
        const list = (a.effect_list || []).filter((e) => KFX[e]);
        items = list.map((e) => { const [n, ic, c1, c2] = KFX[e]; const act = on && a.effect === e;
          return `<button class="k fx ${act ? 'on' : ''}" style="background:linear-gradient(135deg, ${c1}, ${c2}); color:${onText(c1)}" data-tap="fx:${e}"><ha-icon icon="${ic}"></ha-icon><span>${n}</span></button>`; }).join('');
      } else {
        const B = [
          ['dance', 'Dance party', 'mdi:party-popper', 'linear-gradient(135deg, #ff595e, #ffca3a 33%, #8ac926 66%, #1982c4)', run(c.dance_script)],
          ['rainbow', 'Slow rainbow', 'mdi:looks', 'linear-gradient(135deg, #ff5fa2, #8b5cf6 50%, #2ec4b6)', run(c.rainbow_script)],
          ['night', 'Night light', 'mdi:weather-night', 'linear-gradient(135deg, #2b2d42, #5c4d7d)', on && !busy && a.brightness != null && a.brightness < 30],
          ['off', 'Lights off', 'mdi:power', 'var(--tile)', !on],
        ];
        items = B.map(([k, n, ic, bg, act]) => `<button class="k pl ${act ? 'on' : ''} ${k === 'off' ? 'plain' : ''}" style="background:${bg}" data-tap="play:${k}"><ha-icon icon="${ic}"></ha-icon><span>${n}</span>${act && (k === 'dance' || k === 'rainbow') ? '<small>Tap to stop</small>' : ''}</button>`).join('');
      }
      const cols = mode === 'colors' ? 4 : mode === 'effects' ? 3 : 2;
      this.shadowRoot.innerHTML = `<style>${BASE}
        :host { ${vars(P)} }
        .g { display:grid; grid-template-columns:repeat(${cols}, minmax(0, 1fr)); gap:12px; padding:2px 6px 6px 0; }
        .k { position:relative; border:2px solid transparent; color:#fff; display:flex; flex-direction:column; justify-content:flex-end; align-items:flex-start; gap:4px; padding:10px; text-align:left; font-weight:800; transition:transform .12s, box-shadow .12s; }
        .k:active { transform:scale(.96); }
        .k.on { border-color:var(--sh); transform:translate(-3px,-3px); box-shadow:6px 6px 0 var(--sh); }
        .k.on::after { content:''; position:absolute; top:8px; right:8px; width:12px; height:12px; background:currentColor; border:2px solid var(--sh); }
        .sw { aspect-ratio:1/1; font-size:13px; }
        .fx { aspect-ratio:1/1; font-size:13.5px; --mdc-icon-size:28px; text-shadow:0 1px 2px rgba(0,0,0,.25); }
        .fx ha-icon { position:absolute; top:10px; left:10px; }
        .pl { height:92px; color:#fff; font-size:16px; --mdc-icon-size:30px; text-shadow:0 1px 2px rgba(0,0,0,.3); }
        .pl ha-icon { position:absolute; top:12px; left:12px; } .pl small { font-size:11px; font-weight:700; opacity:.9; }
        .pl.plain { color:var(--text); text-shadow:none; } .pl.plain ha-icon { color:var(--muted); }
        @media (min-width: 700px) { .g { grid-template-columns:repeat(${mode === 'colors' ? 8 : mode === 'effects' ? 6 : 4}, minmax(0, 1fr)); } }
      </style><div class="g">${items}</div>`;
    }
    _wire() {
      this.shadowRoot.addEventListener('click', (e) => { const b = e.target.closest('[data-tap]'); if (b) this._tapK(b.dataset.tap); });
    }
    _tapK(t) {
      const c = this._c; const id = c.entity; this._haptic('medium');
      const stop = () => [c.dance_script, c.rainbow_script].filter(Boolean).forEach((sid) => { const x = this._st(sid); if (x && x.state === 'on') this._call('script.turn_off', { entity_id: sid }); });
      const [k, v] = [t.slice(0, t.indexOf(':')), t.slice(t.indexOf(':') + 1)];
      if (k === 'rgb') { stop(); this._call('light.turn_on', { entity_id: id, rgb_color: hex2rgb(v), brightness: 255, transition: 0.4 }); }
      else if (k === 'fx') { stop(); this._call('light.turn_on', { entity_id: id, effect: v, brightness: 255 }); }
      else if (k === 'play') {
        if (v === 'dance' || v === 'rainbow') {
          const sid = v === 'dance' ? c.dance_script : c.rainbow_script; const x = this._st(sid);
          if (x && x.state === 'on') { this._call('script.turn_off', { entity_id: sid }); this._call('light.turn_on', { entity_id: id, color_temp_kelvin: 2700, brightness: 200, transition: 1 }); }
          else { stop(); this._call('script.turn_on', { entity_id: sid }); }
        } else if (v === 'night') { stop(); this._call('light.turn_on', { entity_id: id, rgb_color: [255, 120, 40], brightness: 12, transition: 1.5 }); }
        else if (v === 'off') { stop(); this._call('light.turn_off', { entity_id: id, transition: 0.5 }); }
      }
    }
    getCardSize() { return 3; }
  }

  // ───────────────────────── Shopping list: active items + tap "+" for a grid of everything bought before (completed items)
  class BaysideList extends BayBase {
    _watch() { return [this._c.entity]; }
    connectedCallback() { this._sub(); }
    disconnectedCallback() { if (this._unsub) { this._unsub.then((u) => u && u()).catch(() => {}); this._unsub = null; } }
    set hass(h) { const first = !this._h; super.hass = h; if (first) this._sub(); }
    _sub() {
      if (this._unsub || !this._h || !this.isConnected || !this._c) return;
      this._unsub = this._h.connection.subscribeMessage((m) => { this._items = (m && m.items) || []; this._key = null; this._render(); }, { type: 'todo/item/subscribe', entity_id: this._c.entity });
    }
    _render() {
      if (!this._h) return;
      const P = pal(this._h); const c = this._c; const s = this._st(c.entity);
      const items = this._items || []; const q = (this._q || '').trim().toLowerCase();
      const act = items.filter((x) => x.status === 'needs_action');
      const seen = {}; const hist = [];
      items.forEach((x) => { const k = (x.summary || '').trim().toLowerCase() + '|' + (x.description || '').trim().toLowerCase(); if (!k || seen[k]) return; seen[k] = 1; hist.push(x); });
      hist.sort((a, b) => (a.summary || '').localeCompare(b.summary || ''));
      const shown = hist.filter((x) => !q || (x.summary || '').toLowerCase().includes(q) || (x.description || '').toLowerCase().includes(q));
      const title = c.title || (s && s.attributes.friendly_name) || c.entity;
      const r = this.shadowRoot;
      // Build the shell once (and again only when the palette changes) so typing never loses the keyboard.
      if (!r.querySelector('.w') || this._palKey !== P.pop) {
        this._palKey = P.pop;
        r.innerHTML = `<style>${BASE}
        :host { ${vars(P)} --bay-pad:0; }
        .w { background:var(--tile); color:var(--text); padding:14px; }
        .hd { display:flex; align-items:baseline; justify-content:space-between; gap:10px; }
        .t { font-size:18px; font-weight:800; } .ct { font-size:12px; font-weight:800; color:var(--muted); letter-spacing:.06em; text-transform:uppercase; }
        .add { display:flex; gap:8px; margin-top:12px; }
        input { flex:1 1 auto; min-width:0; height:46px; border:2px solid transparent; background:var(--pop); color:var(--text); font:inherit; font-size:16px; font-weight:600; padding:0 12px; outline:none; border-radius:0; -webkit-appearance:none; }
        input:focus { border-color:var(--sh); }
        input::placeholder { color:var(--muted); font-weight:500; }
        .pb { flex:0 0 46px; height:46px; background:var(--gold); color:${onText(P.gold)}; display:flex; align-items:center; justify-content:center; --mdc-icon-size:26px; border:2px solid var(--sh); box-shadow:3px 3px 0 var(--sh); transition:transform .1s, box-shadow .1s; }
        .pb:active { transform:translate(2px,2px); box-shadow:1px 1px 0 var(--sh); }
        .pb.open { background:var(--sh); color:var(--pop); }
        .gh { margin:16px 0 8px; display:flex; justify-content:space-between; align-items:center; font-size:11px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); }
        .grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(104px, 1fr)); gap:10px; padding:0 4px 4px 0; max-height:${c.grid_height || '320px'}; overflow-y:auto; }
        .h { position:relative; min-height:62px; padding:9px 10px; background:var(--pop); color:var(--text); text-align:left; display:flex; flex-direction:column; justify-content:flex-end; border:2px solid transparent; transition:transform .12s, box-shadow .12s, background .15s; }
        .h b { font-size:13px; font-weight:800; line-height:1.15; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
        .h small { margin-top:2px; font-size:11px; font-weight:600; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .h.on { background:var(--gold); color:${onText(P.gold)}; border-color:var(--sh); transform:translate(-2px,-2px); box-shadow:4px 4px 0 var(--sh); }
        .h.on small { color:inherit; opacity:.75; }
        .h.on::after { content:''; position:absolute; top:7px; right:7px; width:10px; height:10px; background:currentColor; }
        .h.new { border:2px dashed var(--muted); background:none; }
        .none { font-size:13px; color:var(--muted); padding:6px 0; }
        .ls { margin-top:14px; display:flex; flex-direction:column; gap:6px; }
        .it { display:flex; align-items:center; gap:12px; min-height:46px; padding:6px 10px; background:var(--pop); text-align:left; color:var(--text); }
        .bx { flex:0 0 22px; height:22px; border:2px solid var(--text); }
        .it .tx { min-width:0; } .it b { display:block; font-size:15px; font-weight:700; } .it small { display:block; font-size:12px; color:var(--muted); }
        .it.done { opacity:.45; } .it.done .bx { background:var(--gold); } .it.done b { text-decoration:line-through; }
        .empty { margin-top:12px; font-size:13px; color:var(--muted); }
        </style>
        <div class="w">
          <div class="hd"><div class="t"></div><div class="ct"></div></div>
          <div class="add"><input enterkeyhint="done" autocomplete="off"><button class="pb" data-k="plus"><ha-icon icon="mdi:plus"></ha-icon></button></div>
          <div class="dyn"></div>
        </div>`;
        const inp = r.querySelector('input'); inp.value = this._q || '';
        inp.addEventListener('input', (e) => { this._q = e.target.value; if (!this._open && this._q) this._open = true; this._render(); });
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); this._addText(); } });
      }
      r.querySelector('.t').textContent = title;
      r.querySelector('.ct').textContent = act.length ? act.length + ' to get' : 'All set';
      const inp = r.querySelector('input');
      if (inp.value !== (this._q || '')) inp.value = this._q || '';
      inp.placeholder = this._open ? 'Search or add new…' : 'Add item';
      const pb = r.querySelector('.pb'); pb.classList.toggle('open', !!this._open);
      pb.querySelector('ha-icon').setAttribute('icon', this._open && !q ? 'mdi:close' : 'mdi:plus');
      const key = (i) => (i.summary || '').trim().toLowerCase() + '|' + (i.description || '').trim().toLowerCase();
      r.querySelector('.dyn').innerHTML = `${this._open ? `<div class="gh"><span>Previously added · tap to add</span><span>${shown.length}</span></div>
          <div class="grid">${q && !hist.some((x) => (x.summary || '').trim().toLowerCase() === q) ? `<button class="h new" data-k="new"><b>+ ${esc((this._q || '').trim())}</b><small>New item</small></button>` : ''}${shown.map((x) => { const on = act.some((y) => key(y) === key(x));
            return `<button class="h ${on ? 'on' : ''}" data-k="hist" data-uid="${esc(x.uid)}"><b>${esc(x.summary)}</b>${x.description ? `<small>${esc(x.description)}</small>` : ''}</button>`; }).join('') || (!q ? '<div class="none">Nothing yet. Items you check off show up here.</div>' : '')}</div>` : ''}
        ${act.length ? `<div class="ls">${act.map((x) => `<button class="it ${this._done && this._done[x.uid] ? 'done' : ''}" data-k="done" data-uid="${esc(x.uid)}"><span class="bx"></span><span class="tx"><b>${esc(x.summary)}</b>${x.description ? `<small>${esc(x.description)}</small>` : ''}</span></button>`).join('')}</div>` : (this._open ? '' : '<div class="empty">Nothing on the list. Tap + to add from past items.</div>')}`;
    }
    _wire() {
      this.shadowRoot.addEventListener('click', (e) => {
        const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; this._haptic();
        if (k === 'plus') { if ((this._q || '').trim()) this._addText(); else { this._open = !this._open; this._render(); } }
        else if (k === 'new') this._addText();
        else if (k === 'hist') this._toggleHist(b.dataset.uid);
        else if (k === 'done') this._complete(b.dataset.uid);
      });
    }
    _svc(s, d) { this._h.callService('todo', s, d, { entity_id: this._c.entity }); }
    _addText() {
      const t = (this._q || '').trim(); if (!t) return;
      const m = (this._items || []).find((x) => (x.summary || '').trim().toLowerCase() === t.toLowerCase());
      if (m && m.status === 'completed') this._svc('update_item', { item: m.uid, status: 'needs_action' });
      else if (!m) this._svc('add_item', { item: t });
      this._q = ''; this._render();
    }
    _toggleHist(uid) {
      const items = this._items || []; const x = items.find((i) => i.uid === uid); if (!x) return;
      const key = (i) => (i.summary || '').trim().toLowerCase() + '|' + (i.description || '').trim().toLowerCase();
      const active = items.find((i) => i.status === 'needs_action' && key(i) === key(x));
      if (active) this._svc('update_item', { item: active.uid, status: 'completed' });
      else this._svc('update_item', { item: x.uid, status: 'needs_action' });
      if (this._q) { this._q = ''; this._render(); }
    }
    _complete(uid) {
      this._done = this._done || {}; this._done[uid] = 1; this._render();
      setTimeout(() => { this._svc('update_item', { item: uid, status: 'completed' }); delete this._done[uid]; }, 450);
    }
    getCardSize() { return 4; }
  }

  // ───────────────────────── Section panel: a framed block (title + child cards in a fixed-column grid) to break up the home screen
  class BaysidePanel extends HTMLElement {
    setConfig(c) { this._c = c || {}; if (!this.shadowRoot) this.attachShadow({ mode: 'open' }); this._build(); }
    async _build() {
      const c = this._c; const r = this.shadowRoot;
      r.innerHTML = `<style>
        :host { display:block; container-type:inline-size; }
        .p { background:var(--bp-surf, #fff); border:1px solid var(--bp-line, rgba(0,0,0,.12)); padding:6px 6px 10px; }
        .p.plain { background:none; border:none; padding:0; }
        .p.float { background:var(--bp-surf, #fff); border:none; padding:6px 0 8px; margin:4px 6px 14px;
          box-shadow: 0 10px 24px rgba(0,0,0,var(--bp-f1, .14)), 0 2px 6px rgba(0,0,0,var(--bp-f2, .10)); }
        .p.inset { background:var(--bp-well, #d9d3c8); border:none; padding:8px 8px 12px; margin:4px 0;
          box-shadow: inset 0 3px 8px rgba(0,0,0,var(--bp-sh1, .22)), inset 0 1px 2px rgba(0,0,0,var(--bp-sh2, .18)), inset 0 -1px 0 rgba(255,255,255,var(--bp-hi, .5)); }
        .hd { padding:2px 0 0; }
        .g { display:grid; grid-template-columns:repeat(${c.cols || 2}, minmax(0, 1fr)); gap:${c.gap || '0px'}; align-items:start; }
        @container (min-width: 640px) { .g { grid-template-columns:repeat(${c.cols_wide || (c.cols || 2) * 2}, minmax(0, 1fr)); } }
      </style><div class="hd"></div><div class="p ${c.look || 'frame'}"><div class="g"></div></div>`;
      const helpers = await window.loadCardHelpers();
      const hd = r.querySelector('.hd'); const g = r.querySelector('.g');
      this._cards = (c.cards || []).map((cc) => {
        const el = helpers.createCardElement(cc); if (this._h) el.hass = this._h;
        (cc.type === 'custom:bayside-label' ? hd : g).appendChild(el); return el;
      });
      this._paint();
    }
    _paint() {
      if (!this._h) return; const P = pal(this._h);
      this.style.setProperty('--bp-surf', P.surf); this.style.setProperty('--bp-line', P.line);
      const dark = P !== PAL.day;
      this.style.setProperty('--bp-well', P === PAL.halloween ? '#17111d' : dark ? '#26282b' : '#dcd6cb');
      this.style.setProperty('--bp-f1', dark ? '.5' : '.14'); this.style.setProperty('--bp-f2', dark ? '.35' : '.1');
      this.style.setProperty('--bp-sh1', dark ? '.55' : '.2'); this.style.setProperty('--bp-sh2', dark ? '.45' : '.16'); this.style.setProperty('--bp-hi', dark ? '.06' : '.55');
    }
    set hass(h) { this._h = h; (this._cards || []).forEach((el) => { el.hass = h; }); this._paint(); }
    getCardSize() { return 4; }
  }
  if (!customElements.get('bayside-panel')) customElements.define('bayside-panel', BaysidePanel);

  [['bayside-header', BaysideHeader, 'Bayside header'], ['bayside-media', BaysideMedia, 'Bayside media square'], ['bayside-today', BaysideToday, 'Bayside today square'],
   ['bayside-tile', BaysideTile, 'Bayside tile'], ['bayside-label', BaysideLabel, 'Bayside label'], ['bayside-chips', BaysideChips, 'Bayside chips'], ['bayside-speaker', BaysideSpeaker, 'Bayside speaker'], ['bayside-fun-light', BaysideFunLight, 'Bayside fun light'], ['bayside-list', BaysideList, 'Bayside list']].forEach(([tag, C, name]) => {
    if (!customElements.get(tag)) customElements.define(tag, C);
    window.customCards = window.customCards || []; window.customCards.push({ type: tag, name, description: 'Bayside mobile dashboard' });
  });

  // ───────────────────────── Pop-up versions of the cast panels: one column, scrolls inside a Bubble pop-up,
  // no fixed overlay and no close button (the pop-up has its own), so nothing touches the Kitchen Hub cast.
  const POP = ':host { position:relative !important; inset:auto !important; width:auto !important; height:auto !important; animation:none !important; z-index:auto !important; } .title, .artist, .ttl, .dttl, .tn { padding-bottom:.12em !important; line-height:1.22 !important; }';
  const STACK = {
    'cast-music-panel': ['bayside-music-panel', `
      .wrap { display:flex !important; flex-direction:column; gap:20px !important; padding:0 2px 24px !important; box-shadow:none !important; background:none !important; height:auto !important; }
      .media { display:grid !important; grid-template-columns:104px minmax(0,1fr); column-gap:14px; align-items:center !important; text-align:left !important; }
      .art { grid-column:1; grid-row:1 / span 3; width:104px !important; box-shadow:5px 5px 0 var(--sh); }
      .where { margin-top:0 !important; font-size:11px !important; justify-content:flex-start !important; align-self:end; }
      .title { font-size:19px !important; margin-top:3px !important; }
      .artist { font-size:14px !important; align-self:start; margin-top:2px !important; }
      .prog, .ptime, .ctrls, .vol { grid-column:1 / -1; }
      .prog { margin-top:12px !important; } .ptime { text-align:center; font-size:12px !important; }
      .ctrls { padding-top:10px !important; gap:14px !important; }
      .ctrls button { width:46px !important; height:46px !important; } .ctrls button.pp { width:58px !important; height:58px !important; }
      .vol { margin-top:10px !important; padding-top:10px !important; } .vn { font-size:12px !important; }
      .right { overflow:visible !important; }
      .hdr { margin-bottom:10px !important; flex-wrap:wrap; gap:2px 12px !important; }
      .h1 { font-size:20px !important; } .hint { font-size:12px !important; } .x { width:44px !important; height:44px !important; }
      .grid { grid-template-columns:repeat(3, minmax(0,1fr)) !important; grid-auto-rows:auto !important; gap:12px !important; }
      .grid .tile { aspect-ratio:1/1 !important; }
      .tile { padding:10px !important; }
      .tile .ti { --mdc-icon-size:24px !important; top:10px !important; left:10px !important; }
      .tn { font-size:15px !important; } .ts { font-size:11px !important; min-height:13px !important; }
      .plus { width:32px !important; height:32px !important; right:6px !important; top:6px !important; --mdc-icon-size:18px !important; }
      .tv { display:none !important; }
      .eq { top:auto !important; bottom:12px !important; left:auto !important; right:10px !important; }
      .tile.main, .tile.grp { transform:translate(-3px,-3px) !important; box-shadow:6px 6px 0 var(--sh) !important; }
      .h2 { margin:18px 0 10px !important; font-size:12px !important; }
      .plrow { grid-template-columns:repeat(2, minmax(0,1fr)) !important; gap:12px !important; }
      .tile.pl { aspect-ratio:auto !important; min-height:70px; }
      .tile.pl .tn { font-size:15px !important; }`,
      `.wrap { height:min(calc(100vh - 140px), 760px) !important; padding:4px 6px 10px !important; box-shadow:none !important; background:none !important; gap:36px !important; }
       .title { font-size:34px !important; } .artist { font-size:19px !important; } .art { width:min(100%, 34vh) !important; }
       .tv { position:absolute !important; top:auto !important; left:12px; right:12px; bottom:12px; margin:0 !important; z-index:1; }
       .tile:has(.tv) { padding-bottom:58px !important; } .tv button { width:40px !important; height:34px !important; --mdc-icon-size:18px !important; } .tv span { font-size:14px !important; }
       .tile:not(.pl) { padding:12px 14px !important; } .tile:not(.pl) .tn { font-size:18px !important; -webkit-line-clamp:1 !important; white-space:nowrap; text-overflow:ellipsis; } .tile:not(.pl) .ts { font-size:12px !important; }
       .tile .ti { --mdc-icon-size:26px !important; top:14px !important; left:14px !important; }
       .grid .tile:not(.pl):has(.tv) { padding-bottom:58px !important; }
       .plus { width:36px !important; height:36px !important; top:10px !important; right:10px !important; --mdc-icon-size:20px !important; }
       .tile.pl .tn { font-size:16px !important; } .tile.pl .ti { --mdc-icon-size:22px !important; }
       .eq { top:20px !important; left:52px !important; bottom:auto !important; right:auto !important; }`],
    'cast-weather-panel': ['bayside-weather-panel', `
      .wrap { display:flex !important; flex-direction:column; gap:14px !important; padding:0 2px 28px !important; height:auto !important; background:none !important; }
      .hdr { flex-wrap:wrap; gap:2px 12px !important; } .h1 { font-size:24px !important; } .hint { font-size:12px !important; } .x { width:44px !important; height:44px !important; }
      .big { width:96px !important; height:96px !important; } .temp { font-size:66px !important; }
      .cond { font-size:18px !important; } .hl { font-size:15px !important; } .outlook { font-size:14px !important; }
      .stats { flex:none !important; grid-auto-rows:auto !important; }
      .st { min-height:84px; padding-top:42px !important; } .st ha-icon { --mdc-icon-size:24px !important; }
      .sv { font-size:21px !important; } .sv small { font-size:12px !important; } .sl { font-size:11.5px !important; }
      .days { display:flex !important; overflow-x:auto; scrollbar-width:none; gap:8px !important; margin:8px -2px 12px !important; }
      .days::-webkit-scrollbar { display:none; }
      .day { flex:0 0 72px; }
      .dn { font-size:14px !important; } .dh { font-size:17px !important; } .dh span { font-size:12px !important; } .day img { width:38px !important; height:38px !important; }
      .chart { flex:none !important; height:230px; }
      .tt { font-size:30px !important; } .ht { font-size:26px !important; } .pt { font-size:22px !important; }`,
      `.wrap { height:min(calc(100vh - 140px), 760px) !important; padding:4px 6px 10px !important; background:none !important; }`],
    'cast-recipe-panel': ['bayside-recipe-panel', `
      .wrap, .det { display:flex !important; flex-direction:column; gap:18px !important; padding:0 2px 28px !important; height:auto !important; background:none !important; }
      .art, .dart { max-height:230px !important; box-shadow:6px 6px 0 var(--sh) !important; }
      .art { max-height:150px !important; height:150px !important; }
      .wrap { padding-top:8px !important; }
      .ttl, .dttl { font-size:24px !important; margin-top:16px !important; }
      .meta { font-size:14px !important; }
      .acts { margin-top:14px !important; } .acts button { height:56px !important; font-size:13px !important; }
      .hdr, .dhdr { flex-wrap:wrap; gap:4px 12px !important; }
      .h1 { font-size:22px !important; } .hint { font-size:12px !important; }
      .chips { margin:10px -2px 6px !important; } .chip { height:40px !important; font-size:13px !important; padding:0 12px !important; }
      .scroll { overflow:visible !important; }
      .grid { grid-template-columns:repeat(auto-fill, minmax(128px, 1fr)) !important; gap:12px !important; padding:6px 8px 8px 4px !important; }
      .tile .cap { font-size:13px !important; }
      .tile .cap { display:-webkit-box !important; -webkit-box-orient:vertical !important; -webkit-line-clamp:3 !important; overflow:hidden !important; max-height:none !important; height:auto !important; }
      .dl { overflow:visible !important; padding:0 !important; }
      .dr { display:contents !important; } .dhdr { order:-1; }
      .ing li { font-size:15px !important; } .steps li { font-size:16px !important; padding:12px 12px 12px 54px !important; }
      .back, .go2 { height:46px !important; font-size:15px !important; }
      .wrap { gap:0 !important; padding-top:4px !important; }
      .right { display:contents !important; }
      .hdr { order:-1; flex-wrap:nowrap !important; align-items:center !important; margin-bottom:14px; }
      .h1 { font-size:28px !important; line-height:1.2; letter-spacing:-.01em; } .hint { display:none !important; }
      .x { width:46px !important; height:46px !important; --mdc-icon-size:26px !important; flex:0 0 auto; }
      .left { order:0; } .chips { order:2; margin:12px -2px 6px !important; } .scroll { order:3; }
      .lbl, .left::after { font-size:13px !important; font-weight:700; letter-spacing:.09em; text-transform:uppercase; color:var(--text); text-decoration:underline; text-decoration-thickness:3px; text-underline-offset:6px; }
      .lbl { text-decoration-color:#d9694f; margin-bottom:2px; }
      .left::after { content:'Dinner ideas'; display:block; margin-top:30px; text-decoration-color:#c08f22; }
      :host([night]) .lbl { color:#f0937a; text-decoration:none; } :host([night]) .left::after { color:#e8b84f; text-decoration:none; }
      .ttl { margin-top:16px !important; font-size:24px !important; }
      .meta:empty, .tags:empty { display:none !important; }
      .tags { margin-top:8px !important; } .tag { font-size:12px !important; padding:3px 9px !important; }
      .acts { margin-top:16px !important; padding-top:0 !important; grid-template-columns:repeat(3, minmax(0,1fr)) !important; gap:12px !important; }
      .acts button, .acts .go { height:62px !important; flex-direction:column !important; gap:4px !important; font-size:13px !important; padding:0 6px !important; line-height:1.15; text-align:center; --mdc-icon-size:22px !important; }`,
      `.wrap, .det { height:calc(100dvh - 64px) !important; padding:4px 6px 10px !important; background:none !important; }
       .tile .cap { display:-webkit-box !important; -webkit-box-orient:vertical !important; -webkit-line-clamp:3 !important; overflow:hidden !important; max-height:none !important; height:auto !important; }`],
  };
  // TV remotes inside pop-ups on this dashboard: '#tv-…' paths switch pop-ups, 'close' shuts the pop-up.
  customElements.whenDefined('tv-remote-panel').then(() => {
    if (customElements.get('bayside-tv-panel')) return;
    const B = customElements.get('tv-remote-panel');
    class TvPop extends B {
      _nav(path) { if (path === 'close') { closePop(); return; } if (path && path.startsWith('#')) { go(path); return; } super._nav(path); }
      _render() {
        super._render();
        const r = this.shadowRoot; if (!r || r.querySelector('style[data-bay]')) return;
        const st = document.createElement('style'); st.setAttribute('data-bay', '');
        st.textContent = this._c.mode === 'index'
          ? '.wrap { height:min(900px, calc(100dvh - env(safe-area-inset-top, 0px) - 40px)) !important; overflow:auto !important; padding-top:6px !important; background:none !important; } .rgrid { grid-auto-rows:minmax(112px, 1fr) !important; gap:12px !important; } .rt { padding:12px !important; } .rt .ti { top:12px !important; left:12px !important; --mdc-icon-size:26px !important; } .rt .tn { font-size:18px !important; } .rt .ts { font-size:12px !important; margin-top:2px !important; } .tvol { margin-top:8px !important; } .tvol button { height:34px !important; } .pw.sm { top:10px !important; right:10px !important; width:38px !important; height:38px !important; } .h1 { font-size:26px !important; }'
          : '.wrap { height:min(820px, calc(100dvh - env(safe-area-inset-top, 0px) - 40px)) !important; padding-top:6px !important; background:none !important; }';
        r.appendChild(st);
      }
    }
    customElements.define('bayside-tv-panel', TvPop);
  });

  Object.entries(STACK).forEach(([base, [tag, narrow, wide]]) => {
    const css = `${POP} :host { container-type:inline-size; }
      @container (max-width: 759px) { ${narrow} }
      @container (min-width: 760px) { ${wide} }`;
    customElements.whenDefined(base).then(() => {
      if (customElements.get(tag)) return;
      const B = customElements.get(base);
      class Pop extends B {
        setConfig(c) { super.setConfig(Object.assign({}, c, { overlay: false, mode: c && c.mode ? c.mode : 'full' })); }
        _render() {
          super._render(); this._inject();
          if (tag !== 'bayside-recipe-panel' || !this.shadowRoot) return;
          const st = (id) => (this._h && this._h.states[id] || {}).state;
          this.toggleAttribute('night', st('binary_sensor.dashboard_night') === 'on' || st('input_boolean.halloween_theme') === 'on');
          // no recipe tags under tonight's dinner; the filter buttons below cover them
          const tg = this.shadowRoot.querySelector('.left .tags'); if (tg) tg.remove();
          const done = this.shadowRoot.querySelector('.acts .go.done');
          if (done && !done.__bay) { done.__bay = true; done.innerHTML = '<ha-icon icon="mdi:close-circle-outline"></ha-icon>Clear tonight'; }
          const go = this.shadowRoot.querySelector('.acts .go:not(.done)');
          if (go && !go.__bay) { go.__bay = true; go.innerHTML = '<ha-icon icon="mdi:check-bold"></ha-icon>Cook tonight'; }
        }
        _inject() {
          const r = this.shadowRoot; if (!r || r.querySelector('style[data-bay]')) return;
          const s = document.createElement('style'); s.setAttribute('data-bay', ''); s.textContent = css; r.appendChild(s);
        }
        _click(e) {
          const el = e.target.closest && e.target.closest('[data-act]');
          const a = el && el.dataset.act;
          if (a === 'hide' || a === 'open') return;
          if (a === 'close') { this._det = null; this._day = 0; this._sel = null; this._key = null; closePop(); return; }
          super._click(e);
          if (tag === 'bayside-recipe-panel' && ['pick', 'dice', 'full', 'back'].includes(a)) setTimeout(() => this.scrollIntoView({ block: 'start', behavior: 'smooth' }), a === 'full' ? 350 : 30);
        }
      }
      customElements.define(tag, Pop);
    });
  });
})();
}

// ════════════════════════════════════════ Bayside patches, part 1
{
// Bayside patches for shared cards.
// Calendar merge for the Week Planner card (cast dashboard and anywhere else it is used).
// Same rules as the Bayside mobile dashboard:
//  • All-day "Sam at Home" + "Alex at Home" → "Sam and Alex at Home" on every day they overlap
//  • "School Starts" (7:45) + "School Pick up" (12:40) on the same day → "School" 7:45 – 12:40.
(() => {
  const AT = /^(.+?)\s+(at\s+.+)$/i;
  const START = /^(.+?)\s+(?:starts?|begins?)$/i;
  const END = /^(.+?)\s+(?:pick\s*-?\s*up|ends?|dismissal|out)$/i;
  const names = (n) => (n.length < 2 ? n[0] : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]);
  const day = (x) => new Date(x.start.dateTime).toDateString();

  // Split each all-day "X at Y" entry into single days, join names per day, then re-join
  // consecutive days with the same names, so overlapping stays merge on every shared day.
  const addDay = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
  const mergeAt = (list) => {
    const out = []; const days = {};
    list.forEach((x) => {
      const m = x.start && x.start.date && !x.start.dateTime && AT.exec((x.summary || '').trim());
      if (!m) { out.push(x); return; }
      const tail = m[2]; const k = tail.toLowerCase();
      const ns = m[1].split(/\s*(?:,|&|\band\b)\s*/i).filter(Boolean);
      const end = (x.end && x.end.date) || addDay(x.start.date, 1);
      for (let d = x.start.date, i = 0; d < end && i < 366; d = addDay(d, 1), i++) {
        const g = days[k + '|' + d] || (days[k + '|' + d] = { k, d, tail, n: [], ev: x });
        ns.forEach((n) => { if (!g.n.includes(n)) g.n.push(n); });
      }
    });
    const runs = [];
    Object.values(days).sort((a, b) => (a.k + a.d).localeCompare(b.k + b.d)).forEach((g) => {
      const sum = names(g.n) + ' ' + g.tail; const r = runs[runs.length - 1];
      if (r && r.k === g.k && r.summary === sum && r.end === g.d) { r.end = addDay(g.d, 1); return; }
      runs.push({ k: g.k, summary: sum, start: g.d, end: addDay(g.d, 1), ev: g.ev });
    });
    runs.forEach((r) => out.push(Object.assign({}, r.ev, { summary: r.summary, start: { date: r.start }, end: { date: r.end } })));
    return out;
  };

  const mergeRange = (list) => {
    const out = list.slice();
    list.forEach((s) => {
      const ms = s.start && s.start.dateTime && START.exec((s.summary || '').trim()); if (!ms) return;
      const e = out.find((x) => {
        if (x === s || !x.start || !x.start.dateTime) return false;
        const me = END.exec((x.summary || '').trim());
        return me && me[1].toLowerCase() === ms[1].toLowerCase() && day(x) === day(s) && new Date(x.start.dateTime) > new Date(s.start.dateTime);
      });
      const i = out.indexOf(s); if (!e || i < 0) return;
      out[i] = Object.assign({}, s, { summary: ms[1], end: { dateTime: e.start.dateTime } });
      out.splice(out.indexOf(e), 1);
    });
    return out;
  };

  const merge = (list) => mergeRange(mergeAt(list));
  window.baysideCalendarMerge = merge;

  // Give each Week Planner card a hass whose calendar fetches come back merged.
  const cache = new WeakMap();
  const wrap = (h) => {
    if (!h || typeof h.callApi !== 'function') return h;
    let w = cache.get(h);
    if (!w) {
      w = Object.create(h);
      w.callApi = (method, path, ...rest) => h.callApi(method, path, ...rest).then((r) =>
        (String(method).toLowerCase() === 'get' && /^calendars\//.test(path) && Array.isArray(r) ? merge(r) : r));
      cache.set(h, w);
    }
    return w;
  };
  customElements.whenDefined('week-planner-card').then(() => {
    const C = customElements.get('week-planner-card');
    if (C.prototype.__bayMerge) return;
    C.prototype.__bayMerge = true;
    Object.defineProperty(C.prototype, 'hass', {
      configurable: true,
      get() { return this.__bayHass; },
      set(h) { this.__bayHass = wrap(h); },
    });
  });
})();

// ───────── Music panel playlists: one row that scrolls sideways (4 showing on the cast / iPad, ~2½ on a phone).
customElements.whenDefined('cast-music-panel').then(() => {
  const C = customElements.get('cast-music-panel');
  if (C.prototype.__bayPl) return;
  C.prototype.__bayPl = true;
  const css = `.right .plrow { grid-template-columns:none !important; grid-auto-flow:column !important; grid-auto-columns:calc((100% - 48px) / 4) !important;
      overflow-x:auto; overscroll-behavior-x:contain; scroll-snap-type:x mandatory; scrollbar-width:none; -webkit-overflow-scrolling:touch; flex:0 0 auto; }
    .right .plrow::-webkit-scrollbar { display:none; } .right .plrow > .tile { scroll-snap-align:start; }
    @container (max-width: 759px) { .right .plrow { grid-auto-columns:calc((100% - 24px) / 2.4) !important; } }`;
  const orig = C.prototype._render;
  C.prototype._render = function (...a) {
    const r = orig.apply(this, a);
    const root = this.shadowRoot;
    if (root && root.querySelector('.plrow') && !root.querySelector('style[data-bay-pl]')) {
      const st = document.createElement('style'); st.setAttribute('data-bay-pl', ''); st.textContent = css; root.appendChild(st);
    }
    return r;
  };
});

// ───────── Pop-up title with live stats inline: "Network  ↓ 182 Mbps  ↑ 101 Mbps  ⏱ 20 ms   [Speed test] [×]".
// Config: name, stats: [{entity, icon, unit, color, decimals}], button: {name, icon, action, entities, watch}, close.
(() => {
  if (customElements.get('bayside-title-stats')) return;
  const PAL = {
    day: { tile: '#e4e1d9', text: '#1e1e1e', muted: '#5d5a54', sh: '#1e1e1e' },
    night: { tile: '#45484f', text: '#f3efe7', muted: '#bab6ae', sh: '#151618' },
    halloween: { tile: '#3a2f45', text: '#f7eee2', muted: '#c4b3cf', sh: '#0c0910' },
  };
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  class TitleStats extends HTMLElement {
    setConfig(c) {
      this._c = c || {}; this._key = null;
      if (!this.shadowRoot) {
        this.attachShadow({ mode: 'open' });
        this.shadowRoot.addEventListener('click', (e) => {
          const b = e.target.closest('[data-a]'); if (!b) return;
          this.dispatchEvent(new CustomEvent('haptic', { bubbles: true, composed: true, detail: 'light' }));
          if (b.dataset.a === 'x') {
            history.replaceState(null, '', location.pathname + location.search);
            window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: true } }));
          } else if (b.dataset.a === 'run' && !this._running()) {
            const bt = this._c.button || {};
            const w = this._h.states[bt.watch || (bt.entities || [])[0]];
            this._run = { t: Date.now(), was: w && w.last_updated };
            const [d, s] = (bt.action || 'homeassistant.update_entity').split('.');
            this._h.callService(d, s, {}, { entity_id: bt.entities || [] });
            this._key = null; this._render();
            clearTimeout(this._to); this._to = setTimeout(() => { this._key = null; this._render(); }, 120000);
          }
        });
      }
    }
    _running() {
      if (!this._run) return false;
      const bt = this._c.button || {}; const w = this._h && this._h.states[bt.watch || (bt.entities || [])[0]];
      if ((w && w.last_updated !== this._run.was) || Date.now() - this._run.t > 120000) { this._run = null; return false; }
      return true;
    }
    set hass(h) {
      this._h = h;
      const s = (id) => h.states[id];
      const ids = (this._c.stats || []).map((x) => x.entity).concat([(this._c.button || {}).watch || ((this._c.button || {}).entities || [])[0]]);
      const k = JSON.stringify(ids.map((id) => s(id) && [s(id).state, s(id).last_updated])) + (s('binary_sensor.dashboard_night') || {}).state + (s('input_boolean.halloween_theme') || {}).state + this._running();
      if (k !== this._key) { this._key = k; this._render(); }
    }
    _render() {
      if (!this._h) return;
      const h = this._h; const c = this._c;
      const P = (h.states['input_boolean.halloween_theme'] || {}).state === 'on' ? PAL.halloween : (h.states['binary_sensor.dashboard_night'] || {}).state === 'on' ? PAL.night : PAL.day;
      const run = this._running(); const bt = c.button;
      const stats = (c.stats || []).map((x) => {
        const st = h.states[x.entity]; const v = st ? parseFloat(st.state) : NaN;
        const val = isNaN(v) ? '—' : v.toFixed(x.decimals || 0);
        return `<div class="s"><ha-icon icon="${esc(x.icon || 'mdi:circle-small')}" style="color:${esc(x.color || P.muted)}"></ha-icon><b>${esc(val)}</b><span>${esc(x.unit || '')}</span></div>`;
      }).join('');
      this.shadowRoot.innerHTML = `<style>
        :host { display:block; padding:2px 6px 4px; font-family: Lexend, var(--paper-font-body1_-_font-family, sans-serif); container-type:inline-size; color:${P.text}; }
        * { box-sizing:border-box; } button { font:inherit; border:none; cursor:pointer; -webkit-tap-highlight-color:transparent; }
        .r { display:flex; align-items:center; gap:10px 22px; flex-wrap:wrap; }
        .t { font-size:28px; font-weight:800; letter-spacing:-.01em; line-height:1.2; }
        .st { display:flex; align-items:baseline; gap:20px; flex:1 1 auto; min-width:0; }
        .s { display:flex; align-items:baseline; gap:5px; white-space:nowrap; }
        .s ha-icon { --mdc-icon-size:18px; align-self:center; }
        .s b { font-size:22px; font-weight:800; letter-spacing:-.02em; }
        .s span { font-size:12px; font-weight:700; color:${P.muted}; text-transform:uppercase; letter-spacing:.06em; }
        .end { display:flex; align-items:center; gap:12px; margin-left:auto; }
        .b { height:38px; padding:0 14px; background:${P.tile}; color:${P.text}; font-size:13px; font-weight:800; display:flex; align-items:center; gap:7px; --mdc-icon-size:18px; box-shadow:3px 3px 0 ${P.sh}; white-space:nowrap; }
        .b.on { opacity:.75; box-shadow:none; transform:translate(3px,3px); }
        .b.on ha-icon { animation: spin 1s linear infinite; }
        @keyframes spin { to { transform:rotate(360deg); } }
        .x { width:46px; height:46px; border-radius:50%; background:${P.tile}; color:${P.text}; display:flex; align-items:center; justify-content:center; --mdc-icon-size:26px; flex:0 0 auto; }
        @container (max-width: 599px) {
          .st { order:3; flex-basis:100%; gap:16px; } .s b { font-size:19px; } .b span.lbl { display:none; } .b { padding:0 11px; }
        }
      </style><div class="r">
        <div class="t">${esc(c.name || '')}</div>
        <div class="st">${stats}</div>
        <div class="end">
          ${bt ? `<button class="b ${run ? 'on' : ''}" data-a="run"><ha-icon icon="${run ? 'mdi:loading' : esc(bt.icon || 'mdi:speedometer')}"></ha-icon><span class="lbl">${run ? 'Testing…' : esc(bt.name || 'Run')}</span></button>` : ''}
          ${c.close === false ? '' : '<button class="x" data-a="x"><ha-icon icon="mdi:close"></ha-icon></button>'}
        </div>
      </div>`;
    }
    getCardSize() { return 1; }
  }
  customElements.define('bayside-title-stats', TitleStats);
})();

// ───────── Bayside TV pop-ups: on an iPhone full screen, sized exactly like the TV remotes dashboard (the pop-up itself
// goes full screen through its Bubble styles); on iPad / desktop a normal pop-up whose All TVs screen fills its height.
customElements.whenDefined('bayside-tv-panel').then(() => {
  const C = customElements.get('bayside-tv-panel');
  if (C.prototype.__bayFull) return;
  C.prototype.__bayFull = true;
  const orig = C.prototype._render;
  C.prototype._render = function (...a) {
    const r = orig.apply(this, a);
    const root = this.shadowRoot;
    if (root && this._c && !root.querySelector('style[data-bay-full]')) {
      const st = document.createElement('style'); st.setAttribute('data-bay-full', '');
      const idx = this._c.mode === 'index';
      st.textContent = '@media (max-width: 767px) { .wrap { height:calc(100dvh - 100px - env(safe-area-inset-bottom, 0px) * .5) !important; padding-top:8px !important; overflow:'
        + (idx ? 'auto' : 'hidden') + ' !important; } }'
        + ' [data-path="close"]:not(.bx) { display:none !important; }'
        + ' .hdr { align-items:center !important; padding-top:4px; }'
        + ' .bx { width:46px; height:46px; border-radius:50%; background:var(--tile); color:var(--text); display:flex; align-items:center; justify-content:center; --mdc-icon-size:26px; flex:0 0 auto; margin-left:6px; }'
        + ' .bx:active { transform:scale(.94); }'
        + ' .wrap { max-width:none !important; padding-left:0 !important; padding-right:0 !important; } .rooms { margin:0 !important; padding-left:0 !important; }'
        + (idx ? ' .h1 { font-size:28px !important; } .hdr .st { display:none !important; }'
          + ' :host .rgrid { gap:9px !important; padding:2px 2px 4px 2px !important; grid-auto-rows:minmax(0,1fr) !important; }'
          + ' :host .rt { justify-content:flex-start !important; padding:46px 10px 10px 12px !important; border-width:2px !important; }'
          + ' :host .rt .ti { top:13px !important; left:12px !important; --mdc-icon-size:24px !important; }'
          + ' :host .rt .tn { font-size:16px !important; line-height:1.2 !important; }'
          + ' :host .rt .ts { font-size:11.5px !important; margin-top:2px !important; }'
          + ' :host .rt .pw.sm { top:8px !important; right:8px !important; width:32px !important; height:32px !important; --mdc-icon-size:18px !important; }'
          + ' :host .rt.on { transform:translate(-2px,-2px) !important; box-shadow:4px 4px 0 var(--sh) !important; }'
          + ' :host .rt .tvol { margin-top:auto !important; grid-template-columns:40px 1fr 40px !important; gap:4px !important; }'
          + ' :host .rt .ts + .tvol { margin-top:auto !important; } :host .rt .tvol button { height:34px !important; --mdc-icon-size:18px !important; }'
          + ' :host .rt .tvol span { font-size:14px !important; } :host .rt .ts { margin-bottom:8px !important; }' : '')
        + ' @media (min-width: 768px) { .wrap { padding-left:2px !important; padding-right:2px !important; }'
        + (idx ? ' .wrap { height:min(820px, calc(100dvh - 96px)) !important; overflow:auto !important; }' : '') + ' }';
      root.appendChild(st);
    }
    const hdr = root && root.querySelector('.hdr');
    if (hdr && !hdr.querySelector('.bx')) {
      const b = document.createElement('button'); b.className = 'bx'; b.dataset.act = 'nav'; b.dataset.path = 'close'; b.setAttribute('aria-label', 'Close');
      b.innerHTML = '<ha-icon icon="mdi:close"></ha-icon>'; hdr.appendChild(b);
    }
    return r;
  };
});

// ───────── Hue Play HDMI Sync Box card (Den pop-up). Config: prefix (default 'den_sync_box'), color (accent).
// Power + Light Sync tiles, then Mode / Intensity / Brightness / Input / Area in the Bayside style.
(() => {
  if (customElements.get('bayside-syncbox')) return;
  const PAL = {
    day: { tile: '#e4e1d9', surf: '#ffffff', text: '#1e1e1e', muted: '#5d5a54', red: '#b5483d', gold: '#c08f22', sh: '#1e1e1e', line: 'rgba(0,0,0,0.15)' },
    night: { tile: '#45484f', surf: '#3b3d43', text: '#f3efe7', muted: '#bab6ae', red: '#d26b5f', gold: '#e8b84f', sh: '#151618', line: 'rgba(255,255,255,0.18)' },
    halloween: { tile: '#3a2f45', surf: '#2d2436', text: '#f7eee2', muted: '#c4b3cf', red: '#e0731f', gold: '#8cff32', sh: '#0c0910', line: 'rgba(255,255,255,0.18)' },
  };
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cap = (s) => String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1);
  const onText = (c) => {
    const m = /^#([0-9a-f]{6})$/i.exec(String(c || '').trim()); if (!m) return '#1e1e1e';
    const n = parseInt(m[1], 16); const l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    return l > 0.6 ? '#1e1e1e' : '#fbf7f0';
  };
  const MODE_IC = { video: 'mdi:movie-open-outline', music: 'mdi:music-note', game: 'mdi:controller' };
  class SyncBox extends HTMLElement {
    setConfig(c) {
      this._c = c || {}; const p = this._c.prefix || 'den_sync_box';
      this._e = {
        power: `switch.${p}_power`, sync: `switch.${p}_light_sync`, dv: `switch.${p}_dolby_vision_compatibility`,
        mode: `select.${p}_sync_mode`, intensity: `select.${p}_intensity`, input: `select.${p}_hdmi_input`,
        area: `select.${p}_entertainment_area`, led: `select.${p}_led_indicator`, bri: `number.${p}_brightness`,
      };
      this._hdmi = [1, 2, 3, 4].map((i) => `sensor.${p}_hdmi${i}_status`);
      this._key = null;
      if (!this.shadowRoot) {
        this.attachShadow({ mode: 'open' });
        const r = this.shadowRoot;
        r.addEventListener('click', (e) => this._click(e));
        r.addEventListener('pointerdown', (e) => this._bd(e));
        r.addEventListener('pointermove', (e) => this._bm(e));
        r.addEventListener('pointerup', () => this._bu());
        r.addEventListener('pointercancel', () => this._bu(true));
      }
    }
    set hass(h) {
      this._h = h; if (this._drag) return;
      const ids = Object.values(this._e).concat(this._hdmi, ['binary_sensor.dashboard_night', 'input_boolean.halloween_theme']);
      const k = ids.map((id) => (h.states[id] || {}).state).join('|');
      if (k !== this._key) { this._key = k; this._render(); }
    }
    getCardSize() { return 6; }
    _s(id) { return this._h && this._h.states[id]; }
    _v(k) { const s = this._s(this._e[k]); return s ? s.state : undefined; }
    _haptic() { this.dispatchEvent(new CustomEvent('haptic', { bubbles: true, composed: true, detail: 'light' })); }
    _seg(key, labels) {
      const s = this._s(this._e[key]); if (!s) return '';
      const opts = s.attributes.options || [];
      return `<div class="seg" style="grid-template-columns:repeat(${opts.length}, minmax(0,1fr))">${opts.map((o) => {
        const L = (labels && labels[o]) || {};
        return `<button class="o ${s.state === o ? 'cur' : ''}" data-sel="${key}" data-opt="${esc(o)}">${L.icon ? `<ha-icon icon="${L.icon}"></ha-icon>` : ''}<span>${esc(L.name || cap(o))}</span>${L.dot ? `<i class="dot ${L.dot}"></i>` : ''}</button>`;
      }).join('')}</div>`;
    }
    _render() {
      if (!this._h) return;
      const h = this._h;
      const P = (h.states['input_boolean.halloween_theme'] || {}).state === 'on' ? PAL.halloween : (h.states['binary_sensor.dashboard_night'] || {}).state === 'on' ? PAL.night : PAL.day;
      const acc = this._c.color || '#c9645a'; const fg = onText(acc);
      const power = this._v('power') === 'on'; const sync = this._v('sync') === 'on';
      const mode = this._v('mode'); const bri = Math.round(parseFloat(this._v('bri')) || 0);
      const unav = !this._s(this._e.power) || this._v('power') === 'unavailable';
      const inputs = {};
      this._hdmi.forEach((id, i) => { const st = (h.states[id] || {}).state; inputs[`HDMI ${i + 1}`] = { name: `HDMI ${i + 1}`, dot: st === 'linked' || st === 'plugged' ? 'on' : '' }; });
      const areaS = this._s(this._e.area);
      const areas = areaS ? (areaS.attributes.options || []) : [];
      this.shadowRoot.innerHTML = `<style>
        :host { display:block; padding:4px 6px; font-family: Lexend, var(--paper-font-body1_-_font-family, sans-serif); color:${P.text};
          --tile:${P.tile}; --surf:${P.surf}; --text:${P.text}; --muted:${P.muted}; --sh:${P.sh}; --line:${P.line}; --acc:${acc}; --fg:${fg}; }
        * { box-sizing:border-box; } button { font:inherit; border:none; cursor:pointer; color:inherit; padding:0; -webkit-tap-highlight-color:transparent; }
        .box { background:var(--tile); padding:12px; border:2px solid transparent; transition:transform .15s, box-shadow .15s; }
        .box.on { border-color:var(--sh); transform:translate(-3px,-3px); box-shadow:6px 6px 0 var(--sh); }
        .top { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
        .t { position:relative; height:70px; padding:0 14px; background:var(--surf); display:flex; align-items:center; gap:12px; border:2px solid transparent; text-align:left; transition:transform .15s, box-shadow .15s; }
        .t ha-icon { --mdc-icon-size:26px; color:var(--muted); flex:0 0 auto; }
        .t .n { font-size:15px; font-weight:800; line-height:1.15; }
        .t .l { margin-top:2px; font-size:11.5px; font-weight:600; color:var(--muted); white-space:nowrap; }
        .t.on { background:var(--acc); color:var(--fg); border-color:var(--sh); transform:translate(-3px,-3px); box-shadow:6px 6px 0 var(--sh); }
        .t.on ha-icon, .t.on .l { color:var(--fg); } .t.on .l { opacity:.8; }
        .body { margin-top:12px; display:flex; flex-direction:column; gap:10px; transition:opacity .2s; }
        .body.off { opacity:.4; pointer-events:none; }
        .k { font-size:10.5px; font-weight:800; letter-spacing:.09em; text-transform:uppercase; color:var(--muted); margin:2px 2px -4px; }
        .seg { display:grid; gap:6px; }
        .o { position:relative; height:42px; background:var(--surf); display:flex; align-items:center; justify-content:center; gap:6px; font-size:12.5px; font-weight:800; --mdc-icon-size:18px; border:2px solid transparent; min-width:0; transition:transform .12s, box-shadow .12s; }
        .o span { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .o ha-icon { color:var(--muted); }
        .o.cur { background:var(--acc); color:var(--fg); border-color:var(--sh); transform:translate(-2px,-2px); box-shadow:4px 4px 0 var(--sh); }
        .o.cur ha-icon { color:var(--fg); }
        .o:active { transform:scale(.96); }
        .dot { position:absolute; top:6px; right:6px; width:6px; height:6px; border-radius:50%; background:var(--line); }
        .dot.on { background:#5fae6b; }
        .bar { position:relative; height:42px; background:var(--surf); overflow:hidden; touch-action:pan-y; cursor:pointer; }
        .bar .f { position:absolute; left:0; top:0; bottom:0; background:var(--acc); opacity:.9; }
        .bar .bl { position:absolute; inset:0; display:flex; align-items:center; justify-content:space-between; padding:0 12px; font-size:12.5px; font-weight:800; --mdc-icon-size:18px; }
        .chips { display:flex; gap:6px; overflow-x:auto; scrollbar-width:none; padding:2px 6px 6px 2px; margin:0 -2px; }
        .chips::-webkit-scrollbar { display:none; }
        .chips .o { flex:0 0 auto; padding:0 12px; height:38px; }
        .row2 { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:10px; align-items:end; }
        .dvb { height:42px; padding:0 12px; background:var(--surf); display:flex; align-items:center; gap:7px; font-size:12px; font-weight:800; --mdc-icon-size:18px; border:2px solid transparent; white-space:nowrap; }
        .dvb.on { background:var(--acc); color:var(--fg); border-color:var(--sh); }
        .na { padding:14px; background:var(--tile); color:var(--muted); font-size:13px; }
      </style>
      ${unav ? '<div class="na">Sync Box is unavailable.</div>' : `<div class="box ${power ? 'on' : ''}">
      <div class="top">
        <button class="t ${power ? 'on' : ''}" data-sw="power"><ha-icon icon="mdi:power"></ha-icon><div><div class="n">Sync Box</div><div class="l">${power ? 'On' : 'Off'}</div></div></button>
        <button class="t ${sync ? 'on' : ''}" data-sw="sync"><ha-icon icon="${sync ? (MODE_IC[mode] || 'mdi:television-ambient-light') : 'mdi:television-ambient-light'}"></ha-icon><div><div class="n">Light Sync</div><div class="l">${sync ? cap(mode) + ' · ' + cap(this._v('intensity')) : 'Off'}</div></div></button>
      </div>
      <div class="body ${power ? '' : 'off'}">
        <div class="k">Mode</div>
        ${this._seg('mode', { video: { icon: MODE_IC.video }, music: { icon: MODE_IC.music }, game: { icon: MODE_IC.game } })}
        <div class="k">Intensity</div>
        ${this._seg('intensity')}
        <div class="k">Brightness</div>
        <div class="bar" data-bar="1"><div class="f" style="width:${bri}%"></div><div class="bl"><ha-icon icon="mdi:brightness-6"></ha-icon><span class="bp">${bri}%</span></div></div>
        <div class="k">Input</div>
        ${this._seg('input', inputs)}
        ${areas.length ? `<div class="k">Entertainment area</div><div class="chips">${areas.map((a) => `<button class="o ${areaS.state === a ? 'cur' : ''}" data-sel="area" data-opt="${esc(a)}"><span>${esc(a)}</span></button>`).join('')}</div>` : ''}
      </div></div>`}`;
    }
    _click(e) {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.sw) { this._haptic(); this._h.callService('switch', 'toggle', { entity_id: this._e[b.dataset.sw] }); return; }
      if (b.dataset.sel) {
        this._haptic();
        const ent = this._e[b.dataset.sel];
        this._h.callService('select', 'select_option', { entity_id: ent, option: b.dataset.opt });
        // turning on sync when picking a mode feels natural
        if (b.dataset.sel === 'mode' && this._v('sync') !== 'on') this._h.callService('switch', 'turn_on', { entity_id: this._e.sync });
      }
    }
    _bd(e) { const bar = e.target.closest('[data-bar]'); if (!bar) return; this._bar = { el: bar, x: e.clientX, y: e.clientY, id: e.pointerId, mode: null }; }
    _bm(e) {
      const d = this._bar; if (!d) return;
      if (!d.mode) {
        const dx = e.clientX - d.x; const dy = e.clientY - d.y;
        if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) { d.mode = 'slide'; this._drag = true; try { d.el.setPointerCapture(d.id); } catch (_) { /* ignore */ } }
        else if (Math.abs(dy) > 10) { this._bar = null; return; }
      }
      if (d.mode === 'slide') this._setBar(e.clientX);
    }
    _setBar(x) {
      const d = this._bar; const rc = d.el.getBoundingClientRect();
      d.p = Math.max(1, Math.min(100, Math.round(((x - rc.left) / rc.width) * 100)));
      d.el.querySelector('.f').style.width = d.p + '%'; d.el.querySelector('.bp').textContent = d.p + '%';
    }
    _bu(cancel) {
      const d = this._bar; this._bar = null; if (!d) return;
      if (!d.mode && !cancel) { this._bar = d; this._setBar(d.x); this._bar = null; }
      this._drag = false;
      if (d.p && !cancel) { this._haptic(); this._h.callService('number', 'set_value', { entity_id: this._e.bri, value: d.p }); }
      this._key = null;
    }
  }
  customElements.define('bayside-syncbox', SyncBox);
  window.customCards = window.customCards || []; window.customCards.push({ type: 'bayside-syncbox', name: 'Bayside Sync Box', description: 'Hue Play HDMI Sync Box controls' });
})();

// ───────── Room tiles: count real lights. A Hue room/zone ("All lights") counts as the bulbs inside it, not as one more
// light; a Home Assistant light group (e.g. the two Play Bars) counts as one light; nothing is counted twice.
// Lights the Hue Sync Box drives: while Light Sync is on, Hue reports them as off, so show them as "Syncing" instead.
const BAY_SYNC_LIGHTS = { 'light.tv_lights': 'switch.den_sync_box_light_sync', 'light.hue_play_bar_1': 'switch.den_sync_box_light_sync', 'light.hue_play_bar_2': 'switch.den_sync_box_light_sync' };
const syncing = (h, id) => { const sw = BAY_SYNC_LIGHTS[id]; return !!sw && (h.states[sw] || {}).state === 'on'; };
customElements.whenDefined('bayside-tile').then(() => {
  const C = customElements.get('bayside-tile');
  if (C.prototype.__baySync) return;
  C.prototype.__baySync = true;
  const origWatch = C.prototype._watch;
  C.prototype._watch = function () {
    const w = origWatch.call(this);
    return this._c && BAY_SYNC_LIGHTS[this._c.entity] ? w.concat([BAY_SYNC_LIGHTS[this._c.entity]]) : w.concat([...new Set(Object.values(BAY_SYNC_LIGHTS))]);
  };
  const origInfo = C.prototype._info;
  C.prototype._info = function () {
    const r = origInfo.call(this);
    const c = this._c;
    if (c && c.entity && this._h && syncing(this._h, c.entity) && (this._h.states[c.entity] || {}).state !== 'on') {
      r.on = true; r.bar = null; r.unav = false; if (!c.label) r.label = 'Syncing';
    }
    return r;
  };
});
customElements.whenDefined('bayside-tile').then(() => {
  const C = customElements.get('bayside-tile');
  if (C.prototype.__bayCount) return;
  C.prototype.__bayCount = true;
  const units = (h, list) => {
    const byName = {}; const grpOf = {};
    Object.keys(h.states).forEach((id) => {
      if (!id.startsWith('light.')) return;
      const s = h.states[id]; byName[s.attributes.friendly_name] = id;
      const m = s.attributes.entity_id;
      if (Array.isArray(m) && !s.attributes.is_hue_group) m.forEach((x) => { grpOf[x] = id; });
    });
    const out = new Set();
    const add = (id) => { if (id) out.add(grpOf[id] || id); };
    list.forEach((id) => {
      const s = h.states[id]; if (!s) return;
      if (s.attributes.is_hue_group && Array.isArray(s.attributes.lights)) s.attributes.lights.forEach((n) => add(byName[n]));
      else add(id);
    });
    return [...out];
  };
  const origWatch = C.prototype._watch;
  C.prototype._watch = function () {
    const w = origWatch.call(this);
    return this._c && this._c.lights && this._h ? w.concat(units(this._h, this._c.lights)) : w;
  };
  const origInfo = C.prototype._info;
  C.prototype._info = function () {
    const r = origInfo.call(this);
    const c = this._c;
    if (c && c.lights && !c.label && this._h) {
      const n = units(this._h, c.lights).filter((id) => (this._h.states[id] || {}).state === 'on' || syncing(this._h, id)).length;
      r.label = String(r.label || '').replace(/\d+ lights? on/, n ? `${n} light${n > 1 ? 's' : ''} on` : 'All off');
    }
    return r;
  };
});

// ───────── Tiles lit when any of a set of things is on (e.g. TV Remotes when any TV is on).
// Config: on_any: [entity | { entity, name }] — counts as on unless its state is off/Off/idle/standby/unavailable/unknown.
// Label becomes "Den on" for one, "2 on" for several; the tile's own label shows when everything is off.
customElements.whenDefined('bayside-tile').then(() => {
  const C = customElements.get('bayside-tile');
  if (C.prototype.__bayAny) return;
  C.prototype.__bayAny = true;
  const OFF = ['off', 'Off', 'idle', 'standby', 'unavailable', 'unknown', 'None', ''];
  const items = (c) => (c.on_any || []).map((x) => (typeof x === 'string' ? { entity: x } : x)).filter((x) => x && x.entity);
  const origWatch = C.prototype._watch;
  C.prototype._watch = function () { const w = origWatch.call(this); return this._c && this._c.on_any ? w.concat(items(this._c).map((x) => x.entity)) : w; };
  const origInfo = C.prototype._info;
  C.prototype._info = function () {
    const r = origInfo.call(this); const c = this._c;
    if (c && c.on_any && this._h) {
      const lit = items(c).filter((x) => { const st = this._h.states[x.entity]; return st && !OFF.includes(st.state); });
      r.on = lit.length > 0;
      if (lit.length === 1) r.label = `${lit[0].name || (this._h.states[lit[0].entity].attributes.friendly_name || 'One')} on`;
      else if (lit.length > 1) r.label = `${lit.length} on`;
    }
    return r;
  };
});

// ───────── Room tiles: tell Sonos TV audio apart from music ("TV on" instead of "Music playing").
customElements.whenDefined('bayside-tile').then(() => {
  const C = customElements.get('bayside-tile');
  if (C.prototype.__bayTv) return;
  C.prototype.__bayTv = true;
  const kind = (s) => {
    if (!s || s.state !== 'playing') return null;
    const a = s.attributes; const id = String(a.media_content_id || '');
    if (a.source === 'TV' || a.media_title === 'TV' || /htastream|:spdif|hdmi/i.test(id)) return 'TV on';
    if (/x-rincon-stream/i.test(id) || /line-?in/i.test(String(a.source || ''))) return 'Line-in playing';
    return null;
  };
  const origInfo = C.prototype._info;
  C.prototype._info = function () {
    const r = origInfo.call(this);
    const c = this._c;
    if (c && c.lights && c.media && !c.label && this._h) {
      const k = kind(this._h.states[c.media]);
      if (k) r.label = String(r.label || '').replace('Music playing', k);
    }
    return r;
  };
});

// ───────── Balanced pop-up layout: sections (a label and the cards under it) packed into as many columns as fit,
// each next section going into the shortest column, so wide screens don't leave one tall column and a gap.
// Config: min (column min width, default 340px), max_columns (default 3), gap ('row col'), sections: [{ cards: [...] }].
(() => {
  if (customElements.get('bayside-masonry')) return;
  class Masonry extends HTMLElement {
    setConfig(c) { this._c = c || {}; if (!this.shadowRoot) this.attachShadow({ mode: 'open' }); this._build(); }
    async _build() {
      const c = this._c; const r = this.shadowRoot;
      const g = String(c.gap || '0 26px').trim().split(/\s+/); this._gx = parseFloat(g[1] || g[0]) || 0;
      r.innerHTML = `<style>:host { display:block; } .cols { display:flex; align-items:flex-start; column-gap:${this._gx}px; }
        .col { flex:1 1 0; min-width:0; display:flex; flex-direction:column; gap:var(--vertical-stack-card-gap, 8px); }
        .sec { display:flex; flex-direction:column; gap:var(--vertical-stack-card-gap, 8px); }</style><div class="cols"></div>`;
      const helpers = await window.loadCardHelpers();
      this._cards = []; this._secs = (c.sections || []).map((s) => {
        const d = document.createElement('div'); d.className = 'sec';
        (s.cards || []).forEach((cc) => { const el = helpers.createCardElement(cc); if (this._h) el.hass = this._h; d.appendChild(el); this._cards.push(el); });
        return d;
      });
      this._key = null; this._n = 0;
      if (!this._ro) {
        this._ro = new ResizeObserver(() => { cancelAnimationFrame(this._raf); this._raf = requestAnimationFrame(() => this._layout()); });
        this._ro.observe(this);
      }
      this._secs.forEach((s) => this._ro.observe(s));
      this._layout(true);
    }
    _layout(force) {
      if (!this._secs) return;
      const c = this._c; const w = this.clientWidth || this.getBoundingClientRect().width;
      const min = parseFloat(c.min) || 340; const gx = this._gx;
      const n = Math.max(1, Math.min(c.max_columns || 3, this._secs.length, w ? Math.floor((w + gx) / (min + gx)) : 1));
      const cols = this.shadowRoot.querySelector('.cols');
      if (n !== this._n || force) {
        // first pass in order so every section gets the final column width before it is measured
        this._n = n; cols.innerHTML = '';
        const cs = Array.from({ length: n }, () => { const d = document.createElement('div'); d.className = 'col'; cols.appendChild(d); return d; });
        this._secs.forEach((s, i) => cs[n === 1 ? 0 : i % n].appendChild(s));
        this._key = null;
        if (n > 1) { cancelAnimationFrame(this._raf); this._raf = requestAnimationFrame(() => this._layout()); }
        return;
      }
      if (n === 1) return;
      const hs = this._secs.map((s) => s.offsetHeight);
      const tot = new Array(n).fill(0); const pick = hs.map((h) => { let j = 0; for (let k = 1; k < n; k++) if (tot[k] < tot[j] - 1) j = k; tot[j] += h + 8; return j; });
      const key = pick.join(',');
      if (key === this._key) return;
      this._key = key;
      const cs = Array.from(cols.children);
      this._secs.forEach((s, i) => cs[pick[i]].appendChild(s));
    }
    set hass(h) { this._h = h; (this._cards || []).forEach((el) => { el.hass = h; }); }
    getCardSize() { return 8; }
  }
  customElements.define('bayside-masonry', Masonry);
})();

// ───────── Wide calendar beside another square: config span: 2 makes the wide Today card exactly media-square height
// when it is 12 columns (two squares wide) instead of 18.
customElements.whenDefined('bayside-today').then(() => {
  const C = customElements.get('bayside-today');
  if (C.prototype.__baySpan) return;
  C.prototype.__baySpan = true;
  const orig = C.prototype._render;
  C.prototype._render = function (...a) {
    const r = orig.apply(this, a);
    const root = this.shadowRoot;
    if (root && this._c && this._c.span === 2 && !root.querySelector('style[data-bay-span]')) {
      const st = document.createElement('style'); st.setAttribute('data-bay-span', '');
      st.textContent = '.sq.wide { height:calc((100cqw + 4px) / 2 - 12px) !important; } .wide .list { grid-template-columns:1fr !important; gap:9px !important; } .wide .ev { font-size:16px !important; }';
      root.appendChild(st);
    }
    return r;
  };
});

// ───────── "At home" square: who's home, A/C, car, tonight's dinner — sits beside the calendar on wide screens.
// Config: people: [person.*], climate, car_battery, car_range, dinner, rows tap hashes: ac_hash, car_hash, dinner_hash.
(() => {
  if (customElements.get('bayside-glance')) return;
  const PAL = {
    day: { surf: '#ffffff', tile: '#e4e1d9', text: '#1e1e1e', muted: '#5d5a54', red: '#b5483d', gold: '#c08f22', sh: '#1e1e1e' },
    night: { surf: '#3b3d43', tile: '#45484f', text: '#f3efe7', muted: '#bab6ae', red: '#d26b5f', gold: '#e8b84f', sh: '#151618' },
    halloween: { surf: '#2d2436', tile: '#3a2f45', text: '#f7eee2', muted: '#c4b3cf', red: '#e0731f', gold: '#8cff32', sh: '#0c0910' },
  };
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cap = (s) => String(s || '').replace(/_/g, ' ').replace(/^./, (x) => x.toUpperCase());
  class Glance extends HTMLElement {
    setConfig(c) {
      this._c = c || {}; this._key = null;
      if (!this.shadowRoot) {
        this.attachShadow({ mode: 'open' });
        this.shadowRoot.addEventListener('click', (e) => {
          const r = e.target.closest('[data-hash]'); if (!r || !r.dataset.hash) return;
          this.dispatchEvent(new CustomEvent('haptic', { bubbles: true, composed: true, detail: 'light' }));
          history.pushState(null, '', location.pathname + location.search + r.dataset.hash);
          window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
        });
      }
    }
    _ids() { const c = this._c; return [...(c.people || []), c.climate, c.car_fuel, c.car_battery, c.car_range, c.dinner, 'binary_sensor.dashboard_night', 'input_boolean.halloween_theme'].filter(Boolean); }
    set hass(h) {
      this._h = h;
      const k = this._ids().map((id) => { const s = h.states[id]; return s ? s.state + '|' + JSON.stringify([s.attributes.current_temperature, s.attributes.temperature, s.attributes.hvac_action]) : ''; }).join('/');
      if (k !== this._key) { this._key = k; this._render(); }
    }
    _render() {
      const h = this._h; const c = this._c; if (!h) return;
      const P = (h.states['input_boolean.halloween_theme'] || {}).state === 'on' ? PAL.halloween : (h.states['binary_sensor.dashboard_night'] || {}).state === 'on' ? PAL.night : PAL.day;
      const st = (id) => h.states[id];
      const rows = [];
      const ppl = (c.people || []).map((id) => st(id)).filter(Boolean);
      const away = ppl.filter((p) => p.state !== 'home');
      if (away.length) {
        const first = (p) => String(p.attributes.friendly_name || '').split(' ')[0];
        const val = away.length === ppl.length ? 'Nobody home' : away.map(first).join(' & ') + ' away';
        const sub = away.map((p) => `${first(p)}: ${p.state === 'not_home' ? 'Away' : cap(p.state)}`).join(' · ');
        rows.push({ icon: 'mdi:home-account', v: val, s: sub, dots: ppl.map((p) => p.state === 'home'), hash: c.people_hash || '#away' });
      }
      const cl = st(c.climate);
      if (cl) {
        const a = cl.attributes; const cur = a.current_temperature != null ? Math.round(a.current_temperature) + '°' : '';
        const act = a.hvac_action || cl.state;
        rows.push({ icon: 'mdi:home-thermometer', v: `${cur} inside`, s: cl.state === 'off' ? 'A/C off' : `${cap(act)}${a.temperature != null ? ' · set ' + Math.round(a.temperature) + '°' : ''}`, hash: c.ac_hash || '#ac' });
      }
      const cb = st(c.car_fuel || c.car_battery); const cr = st(c.car_range);
      if (cb || cr) rows.push({ icon: c.car_fuel ? 'mdi:gas-station' : 'mdi:car-electric', v: cb ? `${Math.round(parseFloat(cb.state))}% ${c.car_fuel ? 'gas' : 'battery'}` : 'Car', s: cr ? `${Math.round(parseFloat(cr.state))} mi range` : '', hash: c.car_hash || '#car' });
      const dn = st(c.dinner);
      if (dn) rows.push({ icon: 'mdi:silverware-fork-knife', v: cap(dn.state), s: "Tonight's dinner", hash: c.dinner_hash || '#recipes' });
      this.shadowRoot.innerHTML = `<style>
        :host { display:block; padding:4px 6px; font-family: Lexend, var(--paper-font-body1_-_font-family, sans-serif); -webkit-tap-highlight-color:transparent; }
        * { box-sizing:border-box; }
        .sq { aspect-ratio:1/1; background:${P.surf}; color:${P.text}; padding:13px 14px calc(11px + var(--bay-swipe-pad, 0px)); display:flex; flex-direction:column; box-shadow:6px 6px 0 ${P.sh}; overflow:hidden; container-type:inline-size; }
        .lb { font-size:10.5px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:${P.red}; }
        .rows { flex:1; display:flex; flex-direction:column; justify-content:flex-start; gap:8px; margin-top:6px; min-height:0; overflow-y:auto; overflow-x:hidden; overscroll-behavior-x:auto; -webkit-overflow-scrolling:touch; scrollbar-width:none; }
        .rows::-webkit-scrollbar { display:none; }
        .rows.more { -webkit-mask-image:linear-gradient(#000 calc(100% - 22px), transparent); mask-image:linear-gradient(#000 calc(100% - 22px), transparent); }
        .rows.more.end { -webkit-mask-image:none; mask-image:none; }
        .r { flex:0 0 auto; }
        @container (max-width: 230px) { .r { grid-template-columns:22px minmax(0,1fr) auto; gap:8px; } .r ha-icon { --mdc-icon-size:20px; } .ch { display:none; } .v { font-size:14px; } .s { font-size:11px; } }
        .r { display:grid; grid-template-columns:30px minmax(0,1fr) auto; align-items:center; gap:10px; cursor:default; }
        .r[data-hash] { cursor:pointer; }
        .r ha-icon { --mdc-icon-size:24px; color:${P.muted}; }
        .v { font-size:15px; font-weight:800; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .s { font-size:11.5px; font-weight:600; color:${P.muted}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:1px; }
        .dots { display:flex; gap:4px; } .dots i { width:8px; height:8px; border-radius:50%; background:${P.tile}; } .dots i.on { background:${P.gold}; }
        .ch { --mdc-icon-size:18px !important; opacity:.6; }
      </style><div class="sq"><div class="lb">At home</div><div class="rows">${rows.map((r) => `
        <div class="r" ${r.hash ? `data-hash="${esc(r.hash)}"` : ''}><ha-icon icon="${r.icon}"></ha-icon>
          <div style="min-width:0"><div class="v">${esc(r.v)}</div>${r.s ? `<div class="s">${esc(r.s)}</div>` : ''}</div>
          ${r.dots ? `<div class="dots">${r.dots.map((d) => `<i class="${d ? 'on' : ''}"></i>`).join('')}</div>` : r.hash ? '<ha-icon class="ch" icon="mdi:chevron-right"></ha-icon>' : '<span></span>'}
        </div>`).join('')}</div></div>`;
      requestAnimationFrame(() => {
        const box = this.shadowRoot.querySelector('.rows'); if (!box) return;
        // Everything fits: spread the rows out. Too many for the square: scroll, with a fade showing there's more below.
        if (box.scrollHeight <= box.clientHeight + 1) { box.style.justifyContent = 'space-evenly'; return; }
        box.classList.add('more'); const top = this._scrollTop || 0; box.scrollTop = top;
        const edge = () => { this._scrollTop = box.scrollTop; box.classList.toggle('end', box.scrollTop + box.clientHeight >= box.scrollHeight - 2); };
        box.addEventListener('scroll', edge, { passive: true }); edge();
      });
    }
    getCardSize() { return 4; }
  }
  customElements.define('bayside-glance', Glance);
})();

// ───────── Section label with a small on/off pill on the right (e.g. Vacation Mode beside "Controls").
// Config: toggle: entity, toggle_name, toggle_icon.
customElements.whenDefined('bayside-label').then(() => {
  const C = customElements.get('bayside-label');
  if (C.prototype.__bayToggle) return;
  C.prototype.__bayToggle = true;
  const oW = C.prototype._watch; const oR = C.prototype._render; const oT = C.prototype._tap;
  C.prototype._watch = function () { const w = oW.call(this); return this._c && this._c.toggle ? w.concat([this._c.toggle, 'binary_sensor.dashboard_night', 'input_boolean.halloween_theme']) : w; };
  C.prototype._render = function (...a) {
    const r = oR.apply(this, a); const c = this._c; const root = this.shadowRoot;
    // pop-up section labels: colored like the home page labels, in the pop-up's own color, and tight to the cards below
    if (root && c && this._h && !c.title && !c.accent && !root.querySelector('style[data-bay-acc]')) {
      if (!this.__bayHash && this.isConnected) {
        let a = this;
        for (let i = 0; a && i < 60; i++) { if (a.tagName === 'BUBBLE-CARD' && a.config && a.config.hash) { this.__bayHash = a.config.hash; this.__bayPop = a; break; } a = a.parentElement || (a.getRootNode && a.getRootNode().host); }
      }
      if (this.__bayPop && this.__bayIdx == null) {
        const list = []; const walk = (n, d) => { if (!n || d > 14) return; for (const x of n.querySelectorAll('*')) { if (x.tagName === 'BAYSIDE-LABEL' && !(x._c && (x._c.title || x._c.accent))) list.push(x); if (x.shadowRoot) walk(x.shadowRoot, d + 1); } };
        walk(this.__bayPop, 0); if (this.__bayPop.shadowRoot) walk(this.__bayPop.shadowRoot, 0);
        const i = list.indexOf(this); if (i >= 0) this.__bayIdx = i;
      }
      if (!this.__bayCon) { this.__bayCon = true; const self = this; requestAnimationFrame(() => setTimeout(() => { if (!self.__bayHash || self.__bayIdx == null) { const st0 = self.shadowRoot.querySelector('style[data-bay-acc]'); if (st0) st0.remove(); self._render(); } }, 400)); }
      const T = window.__bayTint || {}; const h = (this.__bayHash || '').slice(1).replace(/^tv-/, '');
      const CYC = ['#f0937a', '#e8b84f', '#7fc0cc', '#a9cf8a', '#c4a6e6'];
      const CYD = ['#d9694f', '#c08f22', '#4f8f9c', '#5f8f4a', '#7d5fa0'];
      const night0 = (this._h.states['binary_sensor.dashboard_night'] || {}).state === 'on' || (this._h.states['input_boolean.halloween_theme'] || {}).state === 'on';
      const hex = this.__bayIdx != null ? (night0 ? CYC : CYD)[this.__bayIdx % CYC.length] : (T[h] || (h.startsWith('tv') ? T.tvs : ''));
      if (this.__bayHash) {
        const night = (this._h.states['binary_sensor.dashboard_night'] || {}).state === 'on' || (this._h.states['input_boolean.halloween_theme'] || {}).state === 'on';
        const lite = this.__bayIdx != null ? hex : hex ? '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.substr(i, 2), 16) * 0.6 + 255 * 0.4).toString(16).padStart(2, '0')).join('') : '';
        const sa = document.createElement('style'); sa.setAttribute('data-bay-acc', '');
        sa.textContent = ':host { margin-bottom:-4px; } .r { padding-top:6px !important; }'
          + (hex ? (night ? ` .n { color:${lite} !important; }` : ` .n { color:var(--text) !important; text-decoration:underline; text-decoration-color:${hex}; text-decoration-thickness:3px; text-underline-offset:6px; }`) : '');
        root.appendChild(sa);
      }
    }
    if (root && !root.querySelector('style[data-bay-lb]')) {
      const sb = document.createElement('style'); sb.setAttribute('data-bay-lb', '');
      sb.textContent = '.b { height:24px !important; padding:0 2px !important; background:transparent !important; color:var(--muted) !important; box-shadow:none !important; font-size:10.5px !important; font-weight:800 !important; letter-spacing:.05em; text-transform:uppercase; gap:4px !important; --mdc-icon-size:14px !important; opacity:.6; align-self:center; } .b:active { opacity:1; }';
      root.appendChild(sb);
    }
    if (!c || !c.toggle || !root || !this._h) return r;
    const s = this._h.states[c.toggle]; const on = !!s && s.state === 'on';
    const row = root.querySelector('.r'); if (!row) return r;
    const st = document.createElement('style');
    st.textContent = `.vt { height:24px; min-width:24px; padding:0; border:none; font:inherit; font-size:10.5px; font-weight:800; letter-spacing:.05em; text-transform:uppercase; display:flex; align-items:center; justify-content:center; gap:4px; --mdc-icon-size:16px; cursor:pointer; -webkit-tap-highlight-color:transparent;
        background:transparent; color:var(--muted); opacity:.5; margin-left:auto; align-self:center; }
      .vt.on { padding:0 8px; background:${c.toggle_color || '#5d7f86'}; color:#fbf7f0; opacity:1; --mdc-icon-size:14px; }`;
    root.appendChild(st);
    const b = document.createElement('button'); b.className = 'vt' + (on ? ' on' : ''); b.dataset.tap = 'vt';
    b.innerHTML = `<ha-icon icon="${c.toggle_icon || 'mdi:airplane'}"></ha-icon>${on ? `<span>${c.toggle_name || 'Vacation'}</span>` : ''}`; b.setAttribute('aria-label', (c.toggle_name || 'Vacation') + (on ? ' on' : ' off'));
    row.appendChild(b);
    return r;
  };
  C.prototype._tap = function (el) {
    if (el && el.dataset.tap === 'vt') { this._haptic(); this._call('homeassistant.toggle', { entity_id: this._c.toggle }); return; }
    return oT.call(this, el);
  };
});

// ───────── Bayside music pop-up: speakers as tiles with their own volume, playlists as cover art, and a
// Boys-Room-style now-playing bar pinned to the bottom (art, title, shuffle / back / play / next).
// Play (or the empty artwork) with nothing loaded starts Liked Songs on the main speaker.
customElements.whenDefined('cast-music-panel').then(() => {
  const C = customElements.get('cast-music-panel');
  if (C.prototype.__bayArt2) return;
  C.prototype.__bayArt2 = true;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const css = `
    .wrap > .media { display:none !important; }
    :host .wrap { grid-template-columns:minmax(0,1fr) !important; height:auto !important; max-height:none !important; padding-bottom:0 !important; }
    .right { overflow:visible !important; }
    .right .plrow { padding:2px 8px 10px 2px; gap:14px !important; }
    .tile.pl.pcov { background:none !important; padding:0 !important; aspect-ratio:auto !important; min-height:0 !important; display:block !important; border:none !important; color:var(--text) !important; transform:none !important; box-shadow:none !important; }
    .tile.pl.pcov .pa { position:relative; aspect-ratio:1/1; background-size:cover; background-position:center; box-shadow:4px 4px 0 var(--sh); display:flex; align-items:center; justify-content:center; --mdc-icon-size:34px; color:rgba(255,255,255,.85); transition:transform .12s, box-shadow .12s; }
    .tile.pl.pcov .pa ha-icon { position:static; }
    .tile.pl.pcov:active .pa { transform:translate(3px,3px); box-shadow:1px 1px 0 var(--sh); }
    .tile.pl.pcov .pa i { position:absolute; right:7px; bottom:7px; width:30px; height:30px; border-radius:50%; background:rgba(0,0,0,.55); display:flex; align-items:center; justify-content:center; --mdc-icon-size:18px; color:#fff; }
    .tile.pl.pcov .pa i ha-icon { --mdc-icon-size:18px; }
    .tile.pl.pcov .tn { margin-top:9px; font-size:14px !important; line-height:1.2 !important; color:var(--text) !important; display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; padding-bottom:1px !important; }
    .tile.pl.pcov .ts { font-size:11px !important; color:var(--muted) !important; margin-top:1px !important; min-height:0 !important; }
    .right .grid { flex:none !important; grid-template-columns:repeat(2, minmax(0,1fr)) !important; grid-auto-rows:auto !important; gap:12px !important; padding:4px 8px 8px 4px !important; }
    .right .grid .tile { aspect-ratio:auto !important; min-height:0; display:flex !important; flex-direction:column; justify-content:flex-start; }
    .right .grid .tile:not(.pl):not(.zz) { padding:48px 10px 10px 12px !important; }
    .right .grid .tile .ti { position:absolute !important; top:13px !important; left:12px !important; --mdc-icon-size:24px !important; }
    .right .grid .tile .tn { font-size:16px !important; line-height:1.2 !important; padding-bottom:0 !important; display:block !important; white-space:normal !important; overflow:visible !important; overflow-wrap:break-word; word-break:normal; min-height:0; -webkit-line-clamp:unset !important; }
    .right .grid .tile .ts { font-size:11.5px !important; margin-top:2px !important; min-height:14px !important; }
    .right .grid .tile .plus { position:absolute !important; top:8px !important; right:8px !important; width:32px !important; height:32px !important; --mdc-icon-size:18px !important; }
    .right .grid .tile .eq { top:17px !important; left:44px !important; right:auto !important; bottom:auto !important; height:14px !important; }
    .right .grid .tile .eq i { width:3px !important; }
    .right .grid .tile .tv { display:flex !important; position:static !important; order:9; margin:10px 0 0 !important; padding:3px !important; gap:4px !important; align-self:stretch; background:rgba(127,127,127,.18) !important; }
    .right .grid .tile .tv button { width:40px !important; height:34px !important; --mdc-icon-size:18px !important; background:rgba(255,255,255,.22) !important; }
    .right .grid .tile .tv button:active { transform:scale(.94); }
    .right .grid .tile .tv span { flex:1; font-size:14px !important; }
    .right .grid .tile.main, .right .grid .tile.grp { transform:translate(-2px,-2px) !important; box-shadow:4px 4px 0 var(--sh) !important; }
    .bnp { position:sticky; bottom:calc(6px + env(safe-area-inset-bottom, 0px) * .4); z-index:5; margin:14px 6px 6px 2px; padding:10px; background:var(--tile); border:2px solid var(--sh); box-shadow:4px 4px 0 var(--sh); display:flex; align-items:center; gap:12px; }
    .bnp .ba { width:56px; height:56px; flex:0 0 auto; border:2px solid var(--sh); background:var(--bg) center/cover no-repeat; display:flex; align-items:center; justify-content:center; --mdc-icon-size:28px; color:var(--text); box-shadow:3px 3px 0 var(--sh); cursor:pointer; }
    .bnp .bt { flex:1 1 auto; min-width:0; }
    .bnp .bl { font-size:10px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .bnp .bn { margin-top:3px; font-size:16px; font-weight:800; line-height:1.2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .bnp .bar2 { margin-top:1px; font-size:12px; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .bnp .bc { flex:0 0 auto; display:flex; align-items:center; gap:6px; }
    .bnp .bc button { width:40px; height:40px; padding:0; border:2px solid transparent; background:transparent; color:var(--text); display:flex; align-items:center; justify-content:center; --mdc-icon-size:24px; }
    .bnp .bc button.pp { width:50px; height:50px; background:var(--gold); color:#1e1e1e; border-color:var(--sh); box-shadow:3px 3px 0 var(--sh); --mdc-icon-size:30px; margin-right:3px; }
    .bnp .bc button.on { background:var(--gold); color:#1e1e1e; border-color:var(--sh); }
    .bnp .bc button:active { transform:translate(2px,2px); box-shadow:none; }
    @container (max-width: 759px) {
      .right .plrow { grid-auto-columns:calc((100% - 34px) / 2.7) !important; }
      .hint { font-size:11.5px !important; opacity:.85; }
    }
    @container (max-width: 520px) {
      :host .wrap { grid-template-rows:minmax(0,1fr) !important; min-height:calc(100dvh - 98px); padding-bottom:calc(78px + env(safe-area-inset-bottom, 0px)) !important; box-sizing:border-box; }
      :host .right .hdr { padding-top:8px; align-items:center !important; }
      :host .right .h2 { margin:14px 0 8px !important; }
      :host .right .grid { flex:1 1 auto !important; grid-template-columns:repeat(2, minmax(0,1fr)) !important; grid-auto-rows:minmax(0,1fr) !important; gap:9px !important; padding:2px 6px 4px 2px !important; }
      .right .grid .tile:not(.pl):not(.zz) { padding:38px 10px 9px 12px !important; }
      .right .grid .tile .tv { margin-top:auto !important; }
      .right .grid .tile .ts { min-height:14px !important; margin-bottom:3px !important; }
      .right .grid .tile .tv button { height:30px !important; }
      .right .plrow { grid-auto-columns:calc((100% - 36px) / 3.2) !important; gap:14px !important; padding-bottom:4px; }
      .tile.pl.pcov .ts { display:none; }
      .tile.pl.pcov .tn { font-size:14px !important; margin-top:8px; }
      .bnp { position:fixed !important; left:0; right:0; bottom:0 !important; margin:0 !important; border-width:2px 0 0 !important; box-shadow:none !important; padding:8px 16px calc(8px + env(safe-area-inset-bottom, 0px)) !important; gap:12px; z-index:30; }
      .bnp .bc button.sh { display:none; }
      .bnp .ba { width:50px; height:50px; box-shadow:2px 2px 0 var(--sh); }
      .bnp .bn { font-size:16px; }
      .bnp .bc { gap:4px; }
      .bnp .bc button:not(.pp) { width:40px; height:40px; }
      .bnp .bc button.pp { width:50px; height:50px; }
    }
    @container (min-width: 760px) { .right .grid { grid-template-columns:repeat(3, minmax(0,1fr)) !important; } .wrap { gap:0 !important; } }
    .bnp .bt { cursor:pointer; }
    :host([np]) .bnp { display:none !important; }
    :host([np]) .wrap > .media { display:flex !important; flex-direction:column !important; align-items:center !important; justify-content:center !important; text-align:center !important;
      position:fixed !important; inset:0 !important; z-index:40; margin:0 !important; padding:62px 26px calc(26px + env(safe-area-inset-bottom, 0px)) !important; background:var(--bg) !important;
      isolation:isolate; overflow:hidden; animation:npIn .34s cubic-bezier(.2,.9,.3,1); }
    :host([np]) .media::before { content:''; position:absolute; inset:-80px; background:var(--np-art, none) center/cover no-repeat; filter:blur(48px) saturate(1.7); opacity:.55; z-index:-2; }
    :host([np]) .media::after { content:''; position:absolute; inset:0; background:linear-gradient(transparent 25%, var(--bg) 95%); z-index:-1; }
    :host([np]) .media .art { width:min(100%, 46vh, 440px) !important; box-shadow:10px 10px 0 var(--sh) !important; grid-column:auto !important; grid-row:auto !important; cursor:default; }
    :host([np]) .media .where { margin-top:28px !important; font-size:12px !important; justify-content:center !important; align-self:center !important; }
    :host([np]) .media .title { font-size:27px !important; margin-top:8px !important; line-height:1.2 !important; max-width:100%; }
    :host([np]) .media .artist { font-size:17px !important; margin-top:4px !important; align-self:center !important; }
    :host([np]) .media .prog { align-self:stretch !important; margin-top:24px !important; height:6px !important; }
    :host([np]) .media .ptime { align-self:stretch; text-align:center; font-size:12px !important; margin-top:6px; }
    :host([np]) .media .ctrls { padding-top:18px !important; gap:24px !important; }
    :host([np]) .media .ctrls button { width:62px !important; height:62px !important; } :host([np]) .media .ctrls button.pp { width:80px !important; height:80px !important; box-shadow:5px 5px 0 var(--sh); }
    :host([np]) .media .vol { align-self:stretch !important; margin-top:18px !important; padding-top:14px !important; }
    .npx { display:none; }
    :host([np]) .npx { display:flex; position:absolute; top:12px; left:14px; width:44px; height:44px; border-radius:50%; background:var(--tile); color:var(--text); align-items:center; justify-content:center; --mdc-icon-size:30px; z-index:2; }
    :host([np]) .npg { display:block; position:absolute; top:8px; left:50%; width:38px; height:5px; margin-left:-19px; border-radius:3px; background:var(--muted); opacity:.5; }
    .npg { display:none; }
    @keyframes npIn { from { transform:translateY(40px); opacity:0; } to { transform:none; opacity:1; } }
    @media (prefers-reduced-motion: reduce) { :host([np]) .wrap > .media { animation:none; } }`;
  const liked = (c) => (c.playlists || []).find((p) => /liked/i.test(p.name || '')) || (c.playlists || [])[0];
  const orig = C.prototype._render;
  C.prototype._render = function (...a) {
    const r = orig.apply(this, a);
    if (this.tagName !== 'BAYSIDE-MUSIC-PANEL') return r;
    const root = this.shadowRoot; if (!root || !this._c || !this._h) return r;
    if (!root.querySelector('style[data-bay-art]')) { const st = document.createElement('style'); st.setAttribute('data-bay-art', ''); st.textContent = css; root.appendChild(st); }
    if (!this._np) {
      this._np = (on) => { this.toggleAttribute('np', !!on); };
    }
    if (!this.__bnpWired) {
      this.__bnpWired = true;
      window.addEventListener('location-changed', () => this.toggleAttribute('np', false));
      let ty = null;
      root.addEventListener('touchstart', (e) => { ty = this.hasAttribute('np') && e.target.closest && e.target.closest('.media') && !e.target.closest('input, .prog') ? e.touches[0].clientY : null; }, { passive: true });
      root.addEventListener('touchend', (e) => { if (ty != null && e.changedTouches[0].clientY - ty > 90) this._np(false); ty = null; }, { passive: true });
      root.addEventListener('click', (e) => {
        const b = e.target.closest && e.target.closest('[data-bnp]'); if (!b) return;
        e.stopPropagation();
        const m = this._main(); const s = this._st(m) || { attributes: {} };
        const loaded = (s.state === 'playing' || s.state === 'paused') && s.attributes.media_title && !this._tvish(s);
        const playLiked = () => { const p = liked(this._c); if (p) this._call('script', 'sonos_play_playlist', { media_id: p.media_id, media_type: p.media_type || 'playlist', speaker: m }); };
        this.dispatchEvent(new CustomEvent('haptic', { bubbles: true, composed: true, detail: 'light' }));
        switch (b.dataset.bnp) {
          case 'art': if (!loaded && !(s.state === 'playing' && this._tvish(s))) playLiked(); else this._np(true); break;
          case 'np': this._np(true); break;
          case 'npx': this._np(false); break;
          case 'pp': if (loaded) this._call('media_player', 'media_play_pause', { entity_id: m }); else playLiked(); break;
          case 'prev': this._call('media_player', 'media_previous_track', { entity_id: m }); break;
          case 'next': this._call('media_player', 'media_next_track', { entity_id: m }); break;
          case 'sh': this._call('media_player', 'shuffle_set', { entity_id: m, shuffle: !s.attributes.shuffle }); break;
        }
      }, true);
    }
    root.querySelectorAll('.grid .tile[data-ent]').forEach((t) => {
      if (t.querySelector('.tv')) return;
      const e = t.dataset.ent; const st = this._h.states[e];
      const v = Math.round(((st && st.attributes.volume_level) || 0) * 100);
      const d = document.createElement('div'); d.className = 'tv';
      d.innerHTML = `<button data-act="vdn" data-ent="${esc(e)}"><ha-icon icon="mdi:minus"></ha-icon></button><span>${st && st.state !== 'unavailable' ? v : '–'}</span><button data-act="vup" data-ent="${esc(e)}"><ha-icon icon="mdi:plus"></ha-icon></button>`;
      t.appendChild(d);
    });
    const pls = this._c.playlists || [];
    root.querySelectorAll('.tile.pl[data-i]:not(.pcov)').forEach((t) => {
      const p = pls[Number(t.dataset.i)]; if (!p) return;
      const ts = t.querySelector('.ts');
      t.classList.add('pcov');
      t.innerHTML = `<div class="pa" style="background-color:${esc(p.color || 'var(--tile)')};${p.image ? `background-image:url('${esc(p.image)}')` : ''}">${p.image ? '' : `<ha-icon icon="${esc(p.icon || 'mdi:playlist-music')}"></ha-icon>`}<i><ha-icon icon="mdi:shuffle-variant"></ha-icon></i></div>`
        + `<div class="tn">${esc(p.name)}</div>${ts ? `<div class="ts">${ts.innerHTML}</div>` : ''}`;
    });
    // now-playing bar
    const wrap = root.querySelector('.wrap'); if (!wrap) return r;
    const med = wrap.querySelector(':scope > .media');
    if (med && !med.querySelector('.npx')) {
      med.insertAdjacentHTML('afterbegin', '<span class="npg"></span><button class="npx" data-bnp="npx" aria-label="Close player"><ha-icon icon="mdi:chevron-down"></ha-icon></button>');
    }
    const m = this._main(); const s = this._st(m) || { state: 'unavailable', attributes: {} }; const at = s.attributes;
    const name = (this._c.entities.find((x) => x.entity === m) || {}).name || at.friendly_name || '';
    const others = ((at.group_members) || []).filter((g) => g !== m).map((g) => (this._c.entities.find((x) => x.entity === g) || {}).name).filter(Boolean);
    const where = name + (others.length ? ' + ' + others.join(', ') : '');
    const playing = s.state === 'playing';
    const loaded = (playing || s.state === 'paused') && at.media_title && !this._tvish(s);
    const tv = playing && this._tvish(s);
    const tvi = tv && window.__bayTv ? window.__bayTv(this._h, m) : null; // what the TV in the same room is showing
    const pic = loaded && at.entity_picture ? at.entity_picture : tvi && tvi.pic ? tvi.pic : '';
    if (med && tvi) {
      const a0 = med.querySelector('.art'); const t0 = med.querySelector('.title'); const r0 = med.querySelector('.artist');
      if (a0) { a0.classList.remove('empty', 'ph'); a0.style.backgroundImage = tvi.pic ? `url('${tvi.pic.replace(/'/g, '%27')}')` : ''; if (tvi.pic) a0.innerHTML = ''; }
      if (t0) t0.textContent = tvi.title; if (r0) r0.textContent = tvi.sub;
    }
    if (med) med.style.setProperty('--np-art', pic ? `url('${pic.replace(/'/g, '%27')}')` : 'none');
    const label = (playing && !tv ? 'Now playing' : tv ? 'TV audio' : s.state === 'paused' && loaded ? 'Paused' : 'Nothing playing') + ' · ' + where;
    const html = `<div class="ba" data-bnp="art" style="${pic ? `background-image:url('${esc(pic)}')` : ''}">${pic ? '' : '<ha-icon icon="mdi:music"></ha-icon>'}</div>
      <div class="bt" data-bnp="np"><div class="bl">${esc(label)}</div><div class="bn">${esc(loaded ? at.media_title : tvi ? tvi.title : 'Play Liked Songs')}</div><div class="bar2">${esc(loaded ? (at.media_artist || '') : tvi ? tvi.sub : 'Tap play or pick a playlist')}</div></div>
      <div class="bc"><button class="sh ${at.shuffle ? 'on' : ''}" data-bnp="sh"><ha-icon icon="mdi:shuffle-variant"></ha-icon></button><button data-bnp="prev"><ha-icon icon="mdi:skip-previous"></ha-icon></button><button class="pp" data-bnp="pp"><ha-icon icon="${playing && loaded ? 'mdi:pause' : 'mdi:play'}"></ha-icon></button><button data-bnp="next"><ha-icon icon="mdi:skip-next"></ha-icon></button></div>`;
    let bar = wrap.querySelector(':scope > .bnp');
    if (!bar) { bar = document.createElement('div'); bar.className = 'bnp'; wrap.appendChild(bar); }
    if (bar.__h !== html) { bar.__h = html; bar.innerHTML = html; }
    return r;
  };
});

// ───────── TV audio on a Sonos: find what the TV in the same room is showing (its artwork, title and app), so the
// home screen square and the music pop-up show that instead of a blank "TV audio".
(() => {
  if (window.__bayTv) return;
  const areaOf = (h, id) => { const e = h.entities && h.entities[id]; if (!e) return null; return e.area_id || (e.device_id && h.devices && h.devices[e.device_id] && h.devices[e.device_id].area_id) || null; };
  const APP = { 'org.pbskids.video': 'PBS Kids', 'com.google.android.youtube.tv': 'YouTube', 'com.netflix.ninja': 'Netflix', 'com.disney.disneyplus': 'Disney+', 'com.plexapp.android': 'Plex',
    'com.amazon.amazonvideo.livingroom': 'Prime Video', 'com.google.android.youtube.tvunplugged': 'YouTube TV', 'com.hulu.livingroomplus': 'Hulu', 'com.wbd.stream': 'HBO Max', 'com.peacocktv.peacockandroid': 'Peacock' };
  const app = (a) => { if (!a) return ''; if (APP[a]) return APP[a]; return /\s/.test(a) || !/\./.test(a) ? a : ''; };
  const cache = new WeakMap();
  window.__bayTvCands = (h, sp) => {
    let per = cache.get(h.states); if (!per) { per = {}; cache.set(h.states, per); }
    if (per[sp]) return per[sp];
    const ar = areaOf(h, sp);
    return (per[sp] = ar ? Object.keys(h.states).filter((id) => id.startsWith('media_player.') && id !== sp && areaOf(h, id) === ar) : []);
  };
  window.__bayTv = (h, sp) => {
    let best = null; let bs = 0;
    window.__bayTvCands(h, sp).forEach((id) => {
      const s = h.states[id]; if (!s) return; const A = s.attributes;
      if (!['playing', 'paused', 'on'].includes(s.state) || A.group_members || A.source === 'TV' || A.source === 'Music Assistant Queue') return;
      let n = s.state === 'playing' ? 3 : s.state === 'paused' ? 2 : 1;
      if (A.entity_picture) n += 4; if (A.media_title) n += 2; if (app(A.app_name)) n += 1;
      if (n > bs) { bs = n; best = s; }
    });
    if (!best || bs < 2) return null;
    const A = best.attributes; const ap = app(A.app_name);
    return { entity: best.entity_id, pic: A.entity_picture || '', title: A.media_title || ap || 'TV audio',
      sub: [A.media_series_title || A.media_artist, ap].filter((x, i, l) => x && l.indexOf(x) === i && x !== (A.media_title || ap)).join(' · ') || A.friendly_name || '' };
  };
  customElements.whenDefined('bayside-media').then(() => {
    const C = customElements.get('bayside-media');
    if (C.prototype.__bayTvArt) return;
    C.prototype.__bayTvArt = true;
    const oW = C.prototype._watch; const oR = C.prototype._render;
    C.prototype._watch = function () { const w = oW.call(this); const m = this._main && this._main(); return m && m.entity && this._h ? w.concat(window.__bayTvCands(this._h, m.entity)) : w; };
    C.prototype._render = function (...x) {
      const r = oR.apply(this, x);
      const m = this._main(); const s = this._h && this._st(m.entity);
      if (!s || s.state !== 'playing' || !(s.attributes.media_title === 'TV' || s.attributes.source === 'TV')) return r;
      const t = window.__bayTv(this._h, m.entity); if (!t) return r;
      const sq = this.shadowRoot.querySelector('.sq'); if (!sq) return r;
      if (t.pic) { sq.classList.remove('empty'); sq.style.backgroundImage = `url('${t.pic.replace(/'/g, '%27')}')`; const ic = sq.querySelector('.bg-ic'); if (ic) ic.remove(); }
      const ti = sq.querySelector('.ti'); const ar = sq.querySelector('.ar');
      if (ti) ti.textContent = t.title; if (ar) ar.textContent = t.sub || 'TV audio';
      return r;
    };
  });
})();

}

// ════════════════════════════════════════ Bayside patches, part 2
{
// Bayside patches, part 2 — cameras, page top / pop-up backdrop, calendar + swipe squares, points jars.
// 
// ───────── Cameras pop-up: one big live view with a recent picture behind it while the stream connects, and the other
// cameras as picture tiles below (tap one to make it the live view). Config: cameras: [{ entity, name, snapshot (a
// faster still-image camera entity), rotate (180 for an upside-down camera), light (a light to toggle from the view),
// scrypted (Scrypted NVR card id: plays the live view in Scrypted's player, with audio; tap it for the full player
// with talk) }]. A garage alert or a tap on a recent-activity clip can play a recording in the big view: open the
// dashboard with ?clip=<ms>[&cam=<Scrypted id>] (Scrypted cameras), or send window event 'bayside-clip' { t, scrypted }. A Live button
// goes back to the live view. Optional chrome (px, default 190): the height the pop-up's title and padding take up, used to shrink
// the live view on wide screens so it and all the camera tiles fit without scrolling.
(() => {
  if (customElements.get('bayside-cams')) return;
  const PAL = {
    day: { bg: '#f6f3ec', tile: '#e4e1d9', text: '#1e1e1e', muted: '#5d5a54', red: '#b5483d', gold: '#c08f22', sh: '#1e1e1e' },
    night: { bg: '#303237', tile: '#45484f', text: '#f3efe7', muted: '#bab6ae', red: '#d26b5f', gold: '#e8b84f', sh: '#151618' },
    halloween: { bg: '#211a29', tile: '#3a2f45', text: '#f7eee2', muted: '#c4b3cf', red: '#e0731f', gold: '#8cff32', sh: '#0c0910' },
  };
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = (e) => 'bayCam:' + e;
  const mem = {}; // entity -> last good picture (data URL) this session
  const cached = (e) => { if (mem[e]) return mem[e]; try { return localStorage.getItem(KEY(e)) || ''; } catch (_) { return ''; } };
  const keep = (e, url) => { mem[e] = url; try { localStorage.setItem(KEY(e), url); } catch (_) { /* full or blocked */ } };
  const toData = (src, rot) => { // draw an <img> or <video> to a small JPEG
    const w = src.videoWidth || src.naturalWidth; const h = src.videoHeight || src.naturalHeight; if (!w || !h) return '';
    const W = Math.min(640, w); const H = Math.round(h * (W / w));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    if (rot === 180) { g.translate(W, H); g.rotate(Math.PI); }
    try { g.drawImage(src, 0, 0, W, H); return cv.toDataURL('image/jpeg', 0.7); } catch (_) { return ''; }
  };
  const findVideo = (root, d = 0) => {
    if (!root || d > 8) return null;
    const v = root.querySelector && root.querySelector('video'); if (v) return v;
    const all = root.querySelectorAll ? root.querySelectorAll('*') : [];
    for (const n of all) if (n.shadowRoot) { const f = findVideo(n.shadowRoot, d + 1); if (f) return f; }
    return null;
  };
  class Cams extends HTMLElement {
    setConfig(c) {
      this._c = c || {}; this._cur = this._cur || 0; this._key = null;
      if (!this.shadowRoot) {
        this.attachShadow({ mode: 'open' });
        this.shadowRoot.addEventListener('click', (e) => this._click(e));
      }
    }
    connectedCallback() {
      if (!this._onClip) {
        this._onClip = (e) => this._playClip(e.detail || {});
        window.addEventListener('bayside-clip', this._onClip);
      }
      if (!this._io) {
        this._io = new IntersectionObserver((en) => { const v = en.some((x) => x.isIntersecting); if (v !== this._vis) { this._vis = v; v ? this._start() : (this._stop(), this._parkLayer()); } });
      }
      this._io.observe(this);
    }
    disconnectedCallback() { if (this._io) this._io.disconnect(); this._vis = false; this._stop(); this._parkLayer(); }
    // Play a Scrypted recording at time t (ms) in the big view; t null goes back to live.
    _playClip({ t, scrypted }) {
      const cams = this._cams();
      const i = t ? cams.findIndex((c) => c.scrypted != null && (scrypted == null || String(c.scrypted) === String(scrypted))) : this._cur;
      if (i < 0) return;
      t = t ? Number(t) : null;
      if (t) { try { localStorage.setItem('bayside_last_garage_clip', String(t)); } catch (_) { /* blocked */ } }
      this._stop(); this._cur = i; this._clip = t; this._grab = 0; this._spk = false; this._mic = false; this._key = null; this._render();
      if (t) window.dispatchEvent(new CustomEvent('bayside-clip-shown', { detail: { t } }));
    }
    _clipFromUrl() {
      const q = new URLSearchParams(location.search); const t = q.get('clip'); const cam = q.get('cam');
      if (!t && !cam) return;
      q.delete('clip'); q.delete('cam'); const qs = q.toString();
      history.replaceState(history.state, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
      if (t) { this._playClip({ t, scrypted: cam || undefined }); return; }
      // ?cam=<Scrypted id> alone: open that camera's live view
      const i = this._cams().findIndex((c) => String(c.scrypted) === String(cam));
      if (i >= 0 && i !== this._cur) { this._stop(); this._cur = i; this._clip = null; this._key = null; this._render(); }
    }
    set hass(h) {
      const first = !this._h;
      this._h = h;
      if (first && this._c && this._cams().length) setTimeout(() => this._clipFromUrl(), 0);
      if (this._live) this._live.hass = h;
      const k = (this._c.cameras || []).map((x) => ((h.states[x.entity] || {}).state === 'unavailable' ? 0 : 1)).join('')
        + ['binary_sensor.dashboard_night', 'input_boolean.halloween_theme'].map((id) => (h.states[id] || {}).state).join('|') + this._cur;
      if (k !== this._key) { this._key = k; this._render(); }
      const cur = this._cams()[this._cur]; const lb = this.shadowRoot && this.shadowRoot.querySelector('[data-a="light"]');
      if (lb && cur && cur.light) lb.classList.toggle('on', (h.states[cur.light] || {}).state === 'on');
    }
    _P() { const h = this._h; return (h.states['input_boolean.halloween_theme'] || {}).state === 'on' ? PAL.halloween : (h.states['binary_sensor.dashboard_night'] || {}).state === 'on' ? PAL.night : PAL.day; }
    _cams() { return this._c.cameras || []; }
    _src(cam) { const s = this._h && this._h.states[cam.snapshot || cam.entity]; return s && s.state !== 'unavailable' && s.attributes.entity_picture; }
    _render() {
      if (!this._h) return;
      const P = this._P(); const cams = this._cams(); const cur = cams[this._cur] || cams[0]; if (!cur) return;
      const off = (cam) => { const s = this._h.states[cam.entity]; return !s || s.state === 'unavailable'; };
      const lt = cur.light && this._h.states[cur.light];
      const clip = this._clip && cur.scrypted != null ? this._clip : null;
      const clipAt = clip ? new Date(clip + 3000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' }) : '';
      // The card's own content is rebuilt on each render; the clip player layer (see _layer) sits beside it so it keeps
      // running between renders.
      if (!this._main || this._main.parentNode !== this.shadowRoot) { this._main = document.createElement('div'); this.shadowRoot.prepend(this._main); }
      this._main.innerHTML = `<style>
        :host { position:relative; display:block; padding:4px 6px 8px 2px; font-family: Lexend, var(--paper-font-body1_-_font-family, sans-serif); container-type:inline-size; color:${P.text};
          --tile:${P.tile}; --sh:${P.sh}; --gold:${P.gold}; --red:${P.red}; --muted:${P.muted}; }
        * { box-sizing:border-box; } button { font:inherit; border:none; cursor:pointer; padding:0; color:inherit; -webkit-tap-highlight-color:transparent; }
        .lay { display:grid; gap:14px; }
        .feat { position:relative; aspect-ratio:16/9; background:#111 center/cover no-repeat; box-shadow:6px 6px 0 var(--sh); overflow:hidden; }
        .feat .pic, .tl .pic { position:absolute; inset:0; background:#111 center/cover no-repeat; transition:opacity .35s; }
        .rot { transform:rotate(180deg); }
        .live { position:absolute; inset:0; opacity:0; transition:opacity .35s; --ha-card-background:transparent; --ha-card-border-radius:0; --ha-card-box-shadow:none; --ha-card-border-width:0; }
        .live.on { opacity:1; }
        .live > * { display:block; height:100%; }
        .chip { position:absolute; left:10px; top:10px; z-index:2; height:28px; padding:0 10px; background:rgba(0,0,0,.55); color:#fff; display:flex; align-items:center; gap:7px; font-size:12.5px; font-weight:800; letter-spacing:.02em; backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px); }
        .chip i { width:8px; height:8px; border-radius:50%; background:#bbb; }
        .chip i.on { background:#e5483c; box-shadow:0 0 0 3px rgba(229,72,60,.3); }
        .acts { position:absolute; right:10px; top:10px; z-index:2; display:flex; gap:6px; }
        .ab { width:34px; height:34px; background:rgba(0,0,0,.55); color:#fff; display:flex; align-items:center; justify-content:center; --mdc-icon-size:19px; backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px); }
        .ab.on { background:var(--gold); color:#1e1e1e; }
        .msg { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; color:#ddd; font-size:13px; font-weight:700; gap:8px; --mdc-icon-size:20px; z-index:1; }
        /* Every camera in one row (narrow screens use smaller gaps and labels so they all fit). */
        .thumbs { display:grid; grid-template-columns:repeat(${cams.length}, minmax(0,1fr)); gap:8px; }
        .tl { position:relative; aspect-ratio:16/9; background:#111; overflow:hidden; cursor:pointer; outline:3px solid transparent; outline-offset:-3px; }
        .tl.cur { outline-color:var(--gold); box-shadow:4px 4px 0 var(--sh); }
        .tl .nm { position:absolute; left:0; right:0; bottom:0; z-index:2; padding:16px 9px 6px; background:linear-gradient(transparent, rgba(0,0,0,.65)); color:#fff; font-size:12.5px; font-weight:800; display:flex; align-items:center; gap:6px; }
        .tl .nm i { width:7px; height:7px; border-radius:50%; background:#e5483c; }
        .tl.off .pic { opacity:.35; }
        .tl .ic { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; color:#888; --mdc-icon-size:26px; }
        .live scrypted-nvr-camera { display:block; width:100%; height:100%; }
        .cl { position:absolute; z-index:1; overflow:hidden; background:#000; visibility:hidden; pointer-events:none; }
        .cl.show { visibility:visible; }
        .cl iframe { position:absolute; left:0; top:0; width:820px; height:1000px; border:0; transform-origin:0 0; opacity:0; transition:opacity .25s; }
        .cl.ok iframe { opacity:1; }
        .cl .m { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; gap:8px; color:#ddd; font-size:13px; font-weight:700; --mdc-icon-size:20px; }
        .cl.ok .m { display:none; }
        .chip i.clip { background:var(--gold); box-shadow:0 0 0 3px rgba(232,184,79,.3); }
        .golive { width:auto; padding:0 12px; gap:6px; font-size:12.5px; font-weight:800; letter-spacing:.04em; --mdc-icon-size:16px; }
        /* Phones: a list, one camera per line, with a small preview on the left. */
        @container (max-width: 520px) {
          .thumbs { grid-template-columns:1fr; gap:8px; }
          .tl { aspect-ratio:auto; display:flex; align-items:center; height:62px; background:var(--tile); outline-width:2px; outline-offset:-2px; }
          .tl .pic { position:relative; inset:auto; flex:none; width:110px; height:62px; }
          .tl .ic { right:auto; width:110px; }
          .tl .nm { position:static; flex:1; min-width:0; padding:0 14px; background:none; color:inherit; font-size:14.5px; gap:8px; }
          .tl .nm i { flex:none; }
          .tl.cur { box-shadow:3px 3px 0 var(--sh); }
          .tl.off .nm { color:var(--muted); }
        }
        @container (min-width: 760px) {
          .thumbs { gap:12px; }
          /* Wide screens (iPad): size the live view so it plus the row of tiles fits the screen height. The tile row is
             one tile tall: (width minus gaps) / number of cameras, at 16:9. */
          .feat { width:min(100%, calc((100dvh - ${Number(this._c.chrome) || 190}px - 14px - (100cqw - ${(cams.length - 1) * 12}px) / ${cams.length} * 9 / 16) * 16 / 9)); justify-self:center; }
        }
      </style>
      <div class="lay">
        <div class="feat">
          <div class="pic" id="fpic" style="${cached(cur.entity) ? `background-image:url('${cached(cur.entity)}')` : ''}"></div>
          ${off(cur) ? '<div class="msg"><ha-icon icon="mdi:video-off-outline"></ha-icon>Camera offline</div>' : `<div class="msg" id="fmsg" style="${cached(cur.entity) ? 'display:none' : ''}"><ha-icon icon="mdi:loading"></ha-icon>Connecting…</div><div class="live ${cur.rotate === 180 ? 'rot' : ''}" id="live"></div>`}
          <div class="chip"><i id="dot" class="${clip ? 'clip' : ''}"></i>${esc(cur.name || cur.entity)}${clip ? ' · ' + esc(clipAt) : ''}</div>
          <div class="acts">${clip ? '<button class="ab golive" data-a="golive" title="Go live"><ha-icon icon="mdi:access-point"></ha-icon>LIVE</button>' : cur.scrypted != null && !off(cur) ? `<button class="ab ${this._spk ? 'on' : ''}" data-a="spk" title="${this._spk ? 'Mute' : 'Listen'}"><ha-icon icon="${this._spk ? 'mdi:volume-high' : 'mdi:volume-off'}"></ha-icon></button><button class="ab ${this._mic ? 'on' : ''}" data-a="mic" title="${window.isSecureContext ? (this._mic ? 'Stop talking' : 'Talk') : 'Talk needs the app or an https address'}" ${window.isSecureContext ? '' : 'style="opacity:.45"'}><ha-icon icon="${this._mic ? 'mdi:microphone' : 'mdi:microphone-off'}"></ha-icon></button>` : ''}${lt ? `<button class="ab ${lt.state === 'on' ? 'on' : ''}" data-a="light" title="Light"><ha-icon icon="mdi:light-flood-down"></ha-icon></button>` : ''}<button class="ab" data-a="full" title="Full screen"><ha-icon icon="mdi:arrow-expand"></ha-icon></button></div>
        </div>
        <div class="thumbs">${cams.map((cam, i) => {
          const pic = cached(cam.entity);
          return `<div class="tl ${i === this._cur ? 'cur' : ''} ${off(cam) ? 'off' : ''}" data-i="${i}">
            <div class="pic" data-pic="${i}" style="${pic ? `background-image:url('${pic}')` : ''}"></div>
            ${pic ? '' : `<div class="ic"><ha-icon icon="${off(cam) ? 'mdi:video-off-outline' : 'mdi:cctv'}"></ha-icon></div>`}
            <div class="nm">${i === this._cur && !off(cam) ? '<i></i>' : ''}${esc(cam.name || cam.entity)}${off(cam) ? ' · Offline' : ''}</div></div>`;
        }).join('')}</div>
      </div>`;
      this._liveFor = null;
      if (this._vis) this._start();
      this._placeLayer();
    }
    // Recordings play in a Scrypted timeline page kept loaded in the background while the pop-up is open, so moving
    // to another clip is a quick jump instead of starting Scrypted again (about 1 second instead of 6 or 7).
    _layer() {
      if (this._cl && this._cl.parentNode === this.shadowRoot) return this._cl;
      const cl = document.createElement('div'); cl.className = 'cl';
      cl.innerHTML = '<div class="m"><ha-icon icon="mdi:loading"></ha-icon>Loading clip…</div>';
      const f = document.createElement('iframe'); f.setAttribute('allow', 'autoplay; fullscreen'); f.setAttribute('tabindex', '-1');
      cl.appendChild(f); this.shadowRoot.appendChild(cl);
      this._cl = cl; this._clipFrame = f; this._clRoute = null;
      return cl;
    }
    _route(r) {
      this._layer(); const f = this._clipFrame;
      if (this._clRoute === r) return;
      const base = this._scryptedBase(); if (!base) return;
      this._clRoute = r; this._clAt = Date.now(); this._cl.classList.remove('ok');
      let w = null; try { w = f.getAttribute('src') && f.contentWindow && f.contentWindow.location.pathname.includes('/endpoint/@scrypted/nvr/public') ? f.contentWindow : null; } catch (_) { w = null; }
      if (w) w.location.hash = '#' + r; else f.src = base + '/endpoint/@scrypted/nvr/public/#' + r;
    }
    _parkLayer() { // hide it and stop the recording stream, but keep Scrypted loaded
      if (!this._cl) return;
      this._cl.classList.remove('show');
      if (this._clRoute && this._clRoute.startsWith('/timeline')) this._route('/detections');
    }
    _placeLayer() {
      if (!this._cl || !this.shadowRoot) return; const feat = this.shadowRoot.querySelector('.feat'); if (!feat) return;
      const a = feat.getBoundingClientRect(); const b = this.getBoundingClientRect();
      if (!a.width) return;
      Object.assign(this._cl.style, { left: (a.left - b.left) + 'px', top: (a.top - b.top) + 'px', width: a.width + 'px', height: a.height + 'px' });
      if (!this._ro) this._ro = new ResizeObserver(() => this._placeLayer());
      if (this._roFeat !== feat) { if (this._roFeat) this._ro.unobserve(this._roFeat); this._ro.observe(feat); this._roFeat = feat; }
    }
    async _start() {
      if (!this._h || !this.shadowRoot) return;
      const cams = this._cams(); const cur = cams[this._cur];
      const host = this.shadowRoot.getElementById('live');
      const want = cur && (this._clip && cur.scrypted != null ? cur.entity + '@' + this._clip : cur.entity);
      const clipMode = !!(cur && this._clip && cur.scrypted != null);
      if (clipMode) {
        this._layer(); this._placeLayer(); this._cl.classList.add('show');
        this._route('/timeline/' + cur.scrypted + '?playbackTime=' + this._clip);
        if (host) host.innerHTML = ''; this._live = null; this._liveFor = want;
      } else if (cams.some((c) => c.scrypted != null)) {
        // Warm up the clip player out of sight (Scrypted's events page, no video) so the first clip starts fast.
        this._layer(); this._parkLayer(); if (!this._clRoute) this._route('/detections');
      }
      if (host && cur && !clipMode && this._liveFor !== want) {
        this._liveFor = want;
        let card;
        if (cur.scrypted != null && customElements.get('scrypted-nvr-camera')) {
          // Scrypted's own player: live video with audio; a tap opens its full player (timeline, speaker, talk).
          card = document.createElement('scrypted-nvr-camera');
          card.setConfig({ id: cur.scrypted, live: true, destination: 'low-resolution', imageClick: 'popup', videoClick: 'popup', theme: this._P() === PAL.day ? 'light' : 'dark', speakerOn: !!this._spk, microphoneOn: !!this._mic, style: 'width:100%; height:100%; aspect-ratio:16/9;' });
        } else {
          const helpers = await window.loadCardHelpers();
          card = helpers.createCardElement({ type: 'picture-entity', entity: cur.entity, camera_view: 'live', show_name: false, show_state: false, aspect_ratio: '16:9', tap_action: { action: 'none' }, hold_action: { action: 'none' } });
          card.hass = this._h;
        }
        if (this._liveFor !== want) return; // switched cameras while loading
        this._live = card; host.innerHTML = ''; host.appendChild(card);
      }
      clearInterval(this._poll);
      this._poll = setInterval(() => this._tick(), 700);
      this._refreshStills(true);
      clearInterval(this._still); this._still = setInterval(() => this._refreshStills(false), 10000);
    }
    _stop() {
      clearInterval(this._poll); clearInterval(this._still);
      const host = this.shadowRoot && this.shadowRoot.getElementById('live');
      if (host) host.innerHTML = '';
      this._live = null; this._liveFor = null;
    }
    // Where Scrypted is served through Home Assistant (the /api/scrypted/<token> address its web components load from).
    _scryptedBase() {
      if (this._sb) return this._sb;
      if (this._c.scrypted_base) return (this._sb = this._c.scrypted_base);
      const s = [...document.querySelectorAll('script[src*="/api/scrypted/"], link[href*="/api/scrypted/"]')].map((e) => e.src || e.href)[0]
        || (performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes('/api/scrypted/')) || '');
      const m = s.match(/(\/api\/scrypted\/[^/]+)/); this._sb = m ? m[1] : ''; return this._sb;
    }
    // Scale and shift the timeline page so its video fills the big view, whatever layout Scrypted picked.
    _alignClip() {
      const f = this._clipFrame; if (!f) return null;
      let d; try { d = f.contentDocument; } catch (_) { return null; }
      if (!d) return null;
      const vids = [...d.querySelectorAll('video')].filter((v) => v.getBoundingClientRect().width > 50);
      const v = vids.sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0];
      if (!v) return null;
      const r = v.getBoundingClientRect(); const box = f.parentElement.getBoundingClientRect();
      if (!r.width || !box.width) return null;
      const k = Math.max(box.width / r.width, box.height / r.height);
      f.style.transform = `translate(${(-r.x * k + (box.width - r.width * k) / 2).toFixed(1)}px, ${(-r.y * k + (box.height - r.height * k) / 2).toFixed(1)}px) scale(${k.toFixed(4)})`;
      return v;
    }
    _tick() {
      const host = this.shadowRoot.getElementById('live'); if (!host) return;
      const clipMode = !!(this._cl && this._cl.classList.contains('show'));
      const v = clipMode ? this._alignClip() : findVideo(host);
      const ok = v && v.readyState >= 2 && v.videoWidth && (!clipMode || Date.now() - this._clAt > 800);
      if (clipMode) { this._cl.classList.toggle('ok', !!ok); this._placeLayer(); }
      host.classList.toggle('on', !!ok && !clipMode);
      const dot = this.shadowRoot.getElementById('dot'); if (dot) dot.classList.toggle('on', !!ok);
      const msg = this.shadowRoot.getElementById('fmsg'); if (msg && ok) msg.style.display = 'none';
      const fp = this.shadowRoot.getElementById('fpic'); if (fp) fp.style.opacity = ok ? '0' : '1';
      if (!ok) { this._okAt = 0; return; }
      if (!this._okAt) this._okAt = Date.now();
      const cur = this._cams()[this._cur];
      if (cur && !clipMode && Date.now() - this._okAt > 3000 && (!this._grab || Date.now() - this._grab > 15000)) {
        this._grab = Date.now();
        const url = toData(v, cur.rotate); if (url) { keep(cur.entity, url); this._paint(this._cur, url); }
      }
    }
    _paint(i, url) {
      const t = this.shadowRoot.querySelector(`[data-pic="${i}"]`); if (t) { t.style.backgroundImage = `url('${url}')`; const ic = t.parentElement.querySelector('.ic'); if (ic) ic.remove(); }
      if (i === this._cur) { const f = this.shadowRoot.getElementById('fpic'); if (f) f.style.backgroundImage = `url('${url}')`; }
    }
    _refreshStills(first) {
      this._cams().forEach((cam, i) => {
        if (i === this._cur && !first) return; // the live view keeps itself fresh
        const src = this._src(cam); if (!src) return;
        const img = new Image();
        img.onload = () => { const url = toData(img, cam.rotate); if (url) { keep(cam.entity, url); this._paint(i, url); } };
        img.src = src + (src.includes('?') ? '&' : '?') + '_=' + Date.now();
      });
    }
    _click(e) {
      const t = e.target.closest('[data-i]');
      if (t) { const i = Number(t.dataset.i); if (i !== this._cur || this._clip) { this._stop(); this._cur = i; this._clip = null; this._grab = 0; this._spk = false; this._mic = false; this._key = null; this._render(); } return; }
      const b = e.target.closest('[data-a]'); if (!b) return;
      const cur = this._cams()[this._cur];
      this.dispatchEvent(new CustomEvent('haptic', { bubbles: true, composed: true, detail: 'light' }));
      if (b.dataset.a === 'golive') { this._playClip({ t: null }); return; }
      if (b.dataset.a === 'light' && cur.light) this._h.callService('light', 'toggle', { entity_id: cur.light });
      if (b.dataset.a === 'full') this.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId: cur.entity } }));
      if (b.dataset.a === 'spk') {
        // Unmute the playing video right here in the tap, so the browser allows the sound; the setting also carries
        // into a reconnect (talk toggles reconnect the player).
        this._spk = !this._spk;
        const v = findVideo(this.shadowRoot.getElementById('live'));
        if (v) { v.muted = !this._spk; if (this._spk) v.play().catch(() => {}); }
        b.classList.toggle('on', this._spk); b.title = this._spk ? 'Mute' : 'Listen';
        const ic = b.querySelector('ha-icon'); if (ic) ic.setAttribute('icon', this._spk ? 'mdi:volume-high' : 'mdi:volume-off');
      }
      if (b.dataset.a === 'mic') {
        if (!window.isSecureContext) return; // browsers only give the microphone to https pages and the app
        // Talking turns listening on too, so it is a two-way conversation. The player reconnects with the mic open.
        this._mic = !this._mic; if (this._mic) this._spk = true;
        this._stop(); this._key = null; this._render();
      }
    }
    getCardSize() { return 8; }
  }
  customElements.define('bayside-cams', Cams);
})();

// ───────── Bayside page behaviour: less empty space above the header, the page keeps its scroll spot while pop-ups
// open and close, and the pop-up backdrop is a light colour-boosted blur tinted for each pop-up.
(() => {
  if (window.__bayTop) return; window.__bayTop = true;
  const seen = new WeakSet();
  const deep = (root, tag, d = 0) => {
    if (!root || d > 12) return null;
    const hit = root.querySelector && root.querySelector(tag); if (hit) return hit;
    for (const n of (root.querySelectorAll ? root.querySelectorAll('*') : [])) if (n.shadowRoot) { const f = deep(n.shadowRoot, tag, d + 1); if (f) return f; }
    return null;
  };
  const PAGE = { day: 'rgba(246,243,236,.30)', night: 'rgba(30,31,35,.35)', halloween: 'rgba(33,26,41,.35)' };
  let styled = false;
  const TINT = { den: '#c9645a', 'living-room': '#c2932f', courtyard: '#5d7f86', bedroom: '#6f6a8a', kitchen: '#7d8a4e', garage: '#4f7cac',
    'boys-room': '#d08a3e', dining: '#a0624a', 'toy-closet': '#8a5a8c', hallway: '#5f7a6a', bathroom: '#4a8a8a', 'guest-room': '#8a8580',
    music: '#c9645a', tvs: '#c2932f', cameras: '#4f7cac', ac: '#6fa8dc', recipes: '#7d8a4e', shopping: '#7d8a4e', network: '#5d7f86',
    car: '#c2932f', away: '#c2932f', points: '#6fa8dc', calendar: '#c75b4f', weather: '#6fa8dc' };
  window.__bayTint = TINT;
  const sync = () => {
    const on = location.pathname.startsWith('/bayside-mobile');
    const pop = on && /^#[^/]/.test(location.hash);
    if (!styled) {
      styled = true; // Bubble's scroll lock jumps the page to the top; on Bayside the page stays put instead
      const cs = document.createElement('style');
      cs.textContent = 'html.bay-keep.bubble-body-scroll-locked body { overflow:visible !important; padding-right:0 !important; } html.bay-keep.bubble-body-scroll-locked { scrollbar-gutter:auto !important; }';
      document.head.appendChild(cs);
    }
    document.documentElement.classList.toggle('bay-keep', on);
    const ha = document.querySelector('home-assistant'); const st = ha && ha.hass && ha.hass.states;
    const mode = st && (st['input_boolean.halloween_theme'] || {}).state === 'on' ? 'halloween' : st && (st['binary_sensor.dashboard_night'] || {}).state === 'on' ? 'night' : 'day';
    // keep the page where it was: remember the scroll spot when a pop-up opens, put it back when it closes
    const se = document.scrollingElement || document.documentElement;
    if (pop && !sync.pop) sync.yOpen = sync.y;
    if (!pop && sync.pop && sync.yOpen != null) { const y = sync.yOpen; [0, 60, 200, 450].forEach((ms) => setTimeout(() => { if (!/^#[^/]/.test(location.hash) && Math.abs(se.scrollTop - y) > 2) se.scrollTop = y; }, ms)); }
    sync.pop = pop;
    if (!sync.bd || !sync.bd.isConnected) sync.bd = deep(document, '.bubble-backdrop');
    const bd = sync.bd;
    if (bd) {
      const set = (k, v) => bd.style.setProperty(k, on ? v : '', on ? 'important' : '');
      const h = (location.hash.slice(1).split('?')[0] || '').replace(/^tv-/, '');
      const hex = TINT[h] || (h.startsWith('tv') ? TINT.tvs : '');
      const rgb = hex ? [1, 3, 5].map((i) => parseInt(hex.substr(i, 2), 16)).join(',') : '';
      set('background-color', PAGE[mode]);
      set('background-image', rgb ? `linear-gradient(rgba(${rgb},.32), rgba(${rgb},.32))` : 'none');
      set('transition', 'background-color .3s, background-image .3s');
      set('backdrop-filter', 'blur(9px) saturate(1.9)'); set('-webkit-backdrop-filter', 'blur(9px) saturate(1.9)');
    }
    if (!on) return;
    if (sync.v && sync.v.isConnected) return;
    const v = deep(document, 'hui-sections-view');
    if (v && v.shadowRoot && !seen.has(v)) {
      seen.add(v); sync.v = v;
      const st = document.createElement('style');
      st.textContent = '.container { padding-top: 4px !important; }';
      v.shadowRoot.appendChild(st);
    }
  };
  window.addEventListener('scroll', () => { if (!/^#[^/]/.test(location.hash)) { const se = document.scrollingElement || document.documentElement; sync.y = se.scrollTop; } }, { passive: true, capture: true });
  ['location-changed', 'popstate', 'hashchange'].forEach((ev) => window.addEventListener(ev, () => setTimeout(sync, 0)));
  sync(); let n = 0; const t = setInterval(() => { sync(); if (++n > 20) { clearInterval(t); setInterval(sync, 5000); } }, 500);
})();

// ───────── Today square, "upcoming" style (config upcoming: true): a one-line date header, then today's remaining
// events and the next few days under small day headings, names allowed two lines.
customElements.whenDefined('bayside-today').then(() => {
  const C = customElements.get('bayside-today');
  if (C.prototype.__bayUp) return;
  C.prototype.__bayUp = true;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const oDays = C.prototype._days;
  C.prototype._days = function () { return this._c && this._c.upcoming && (this._c.layout || 'square') === 'square' ? (this._c.days || 4) : oDays.call(this); };
  const oRender = C.prototype._render;
  C.prototype._render = function (...a) {
    const r = oRender.apply(this, a);
    const c = this._c; const root = this.shadowRoot;
    if (!c || !c.upcoming || (c.layout || 'square') !== 'square' || !root) return r;
    const sq = root.querySelector('.sq.square'); if (!sq) return r;
    const now = new Date(); const d0 = new Date(); d0.setHours(0, 0, 0, 0);
    const top = sq.querySelector('.top');
    if (top) top.outerHTML = `<div class="top up"><span class="lb">Today</span><span class="wd">${esc(now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }))}</span></div>`;
    const list = sq.querySelector('.list'); const more = sq.querySelector('.more'); if (more) more.remove();
    if (list && this._all) {
      let html = '';
      for (let i = 0; i < this._days(); i++) {
        const d = new Date(d0); d.setDate(d.getDate() + i);
        let ev = this._forDay(this._all, d);
        if (i === 0) ev = ev.filter((x) => !(x.end && x.end.dateTime && new Date(x.end.dateTime) < now));
        if (i > 0 && !ev.length) continue;
        if (i > 0) html += `<div class="gh">${esc(i === 1 ? 'Tomorrow' : d.toLocaleDateString([], { weekday: 'long' }))}</div>`;
        html += ev.length ? ev.map((x) => this._row(x, now)).join('') : '<div class="none0">Nothing else today</div>';
      }
      list.innerHTML = html;
      const fit = () => {
        const lim = list.getBoundingClientRect().bottom + 0.5; const kids = [...list.children];
        let cut = false;
        kids.forEach((k) => { if (cut || k.getBoundingClientRect().bottom > lim) { cut = true; k.remove(); } });
        let last = list.lastElementChild; while (last && last.classList.contains('gh')) { last.remove(); last = list.lastElementChild; }
      };
      requestAnimationFrame(fit);
    }
    if (!root.querySelector('style[data-bay-up]')) {
      const st = document.createElement('style'); st.setAttribute('data-bay-up', '');
      st.textContent = `.top.up { display:flex; align-items:baseline; justify-content:space-between; gap:8px; }
        .top.up .wd { font-size:11px; }
        .sq.square { padding-bottom:calc(11px + var(--bay-swipe-pad, 0px)) !important; } .sq.square .list { margin-top:8px; gap:6px; }
        .sq.square .ev { grid-template-columns:4px minmax(0,1fr); grid-template-rows:auto auto; column-gap:8px; row-gap:0; align-items:start; }
        .sq.square .ev i { grid-row:1 / span 2; }
        .sq.square .ev .tm { grid-column:2; grid-row:1; font-size:10.5px; line-height:1.25; }
        .sq.square .ev .nm { grid-column:2; grid-row:2; font-size:13.5px; line-height:1.2; white-space:normal; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
        .gh { margin-top:4px; font-size:10px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); padding-top:6px; border-top:1px solid var(--line); }
        .none0 { font-size:12px; color:var(--muted); }`;
      root.appendChild(st);
    }
    return r;
  };
});

// ───────── Swipe between squares (phone): the cards sit side by side, swipe sideways, dots show which one is up.
// Config: cards: [...], dots (default true).
(() => {
  if (customElements.get('bayside-swipe')) return;
  class Swipe extends HTMLElement {
    setConfig(c) { this._c = c || {}; if (!this.shadowRoot) this.attachShadow({ mode: 'open' }); this._build(); }
    async _build() {
      const r = this.shadowRoot; const c = this._c;
      r.innerHTML = `<style>
        :host { display:block; position:relative; }
        .rail { display:flex; overflow-x:auto; overflow-y:hidden; scroll-snap-type:x mandatory; scrollbar-width:none; -webkit-overflow-scrolling:touch; overscroll-behavior-x:contain; padding-bottom:8px; margin-bottom:-8px; }
        .rail::-webkit-scrollbar { display:none; }
        .pg { flex:0 0 100%; min-width:0; scroll-snap-align:start; scroll-snap-stop:always; --bay-swipe-pad:14px; }
        .dots { position:absolute; left:0; right:0; bottom:16px; display:flex; justify-content:center; gap:5px; pointer-events:none; }
        .dots i { width:6px; height:6px; border-radius:50%; background:currentColor; opacity:.25; transition:opacity .2s, width .2s; color:var(--bay-dot, #888); }
        .dots i.on { opacity:.9; width:14px; border-radius:3px; }
      </style><div class="rail"></div>${c.dots === false ? '' : `<div class="dots">${(c.cards || []).map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>`}`;
      const helpers = await window.loadCardHelpers();
      const rail = r.querySelector('.rail');
      this._cards = (c.cards || []).map((cc) => { const p = document.createElement('div'); p.className = 'pg'; const el = helpers.createCardElement(cc); if (this._h) el.hass = this._h; p.appendChild(el); rail.appendChild(p); return el; });
      rail.addEventListener('scroll', () => {
        const i = Math.round(rail.scrollLeft / Math.max(1, rail.clientWidth));
        r.querySelectorAll('.dots i').forEach((d, j) => d.classList.toggle('on', j === i));
      }, { passive: true });
    }
    set hass(h) { this._h = h; (this._cards || []).forEach((el) => { el.hass = h; }); }
    getCardSize() { return 4; }
  }
  customElements.define('bayside-swipe', Swipe);
})();

// ───────── Points jars (Points pop-up): a card per kid with a jar of stars filling toward the goal, − / + and
// "empty jar", and the goal itself adjustable underneath. A little playful: stars pop in, confetti on a point, a
// cheer when the jar is full. Config: kids: [{ entity, name, icon, color }], goal: input_number entity.
(() => {
  if (customElements.get('bayside-points')) return;
  const PAL = {
    day: { surf: '#ffffff', tile: '#e4e1d9', text: '#1e1e1e', muted: '#5d5a54', gold: '#c08f22', sh: '#1e1e1e', line: 'rgba(0,0,0,.12)' },
    night: { surf: '#3b3d43', tile: '#45484f', text: '#f3efe7', muted: '#bab6ae', gold: '#e8b84f', sh: '#151618', line: 'rgba(255,255,255,.14)' },
    halloween: { surf: '#2d2436', tile: '#3a2f45', text: '#f7eee2', muted: '#c4b3cf', gold: '#8cff32', sh: '#0c0910', line: 'rgba(255,255,255,.14)' },
  };
  const CONF = ['#c9645a', '#e8b84f', '#5d7f86', '#7fc0cc', '#a9cf8a', '#c4a6e6', '#d08a3e'];
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const onText = (hex) => { const n = parseInt(String(hex).slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 > 0.6 ? '#1e1e1e' : '#fbf7f0'; };
  const cheer = (n, goal) => {
    const left = goal - n;
    if (left <= 0) return '🎉 Reward ready!';
    if (n === 0) return 'Fresh jar — let’s go!';
    if (left === 1) return 'One more star!';
    if (left <= 3) return `So close — ${left} to go`;
    if (n * 2 === goal) return `Halfway there! ${left} to go`;
    return `${left} to go`;
  };
  class Points extends HTMLElement {
    setConfig(c) {
      this._c = c || {}; this._key = null;
      if (!this.shadowRoot) {
        this.attachShadow({ mode: 'open' });
        this.shadowRoot.innerHTML = '<style></style><div class="main"></div><div class="fx"></div>';
        this.shadowRoot.addEventListener('click', (e) => this._click(e));
      }
    }
    set hass(h) {
      this._h = h;
      const ids = (this._c.kids || []).map((k) => k.entity).concat([this._c.goal, 'binary_sensor.dashboard_night', 'input_boolean.halloween_theme']);
      const k = ids.map((id) => (h.states[id] || {}).state).join('|') + (this._arm || '');
      if (k !== this._key) {
        // remember who just went up so their newest star can pop in
        (this._c.kids || []).forEach((kd) => { const n = this._n(kd.entity); const was = (this._last || {})[kd.entity]; if (was != null && n > was) this._pop = { e: kd.entity, i: n - 1 }; });
        this._last = Object.fromEntries((this._c.kids || []).map((kd) => [kd.entity, this._n(kd.entity)]));
        this._key = k; this._render(); this._pop = null;
      }
    }
    _n(id) { const s = this._h && this._h.states[id]; return s ? Math.round(parseFloat(s.state)) || 0 : 0; }
    _set(id, v) {
      const s = this._h.states[id]; if (!s) return; const a = s.attributes;
      const val = Math.max(a.min != null ? a.min : 0, Math.min(a.max != null ? a.max : 999, v));
      this._h.callService('input_number', 'set_value', { entity_id: id, value: val });
    }
    _burst(btn, color, big) {
      const fx = this.shadowRoot.querySelector('.fx'); const hb = this.getBoundingClientRect(); const b = btn.getBoundingClientRect();
      const x = b.left - hb.left + b.width / 2; const y = b.top - hb.top + b.height / 2;
      const n = big ? 34 : 14;
      for (let i = 0; i < n; i++) {
        const p = document.createElement('i');
        const ang = (Math.PI * 2 * i) / n + Math.random() * 0.6; const dist = (big ? 90 : 50) + Math.random() * (big ? 90 : 40);
        p.style.cssText = `left:${x}px; top:${y}px; background:${i % 3 === 0 ? color : CONF[i % CONF.length]}; --dx:${Math.cos(ang) * dist}px; --dy:${Math.sin(ang) * dist - 30}px; --r:${Math.random() * 540 - 270}deg; animation-delay:${Math.random() * 60}ms; ${i % 4 === 0 ? 'border-radius:50%;' : ''}`;
        fx.appendChild(p); setTimeout(() => p.remove(), 1100);
      }
    }
    _click(e) {
      const b = e.target.closest('[data-a]'); if (!b) return;
      this.dispatchEvent(new CustomEvent('haptic', { bubbles: true, composed: true, detail: b.dataset.a === 'up' ? 'success' : 'light' }));
      const id = b.dataset.e; const a = b.dataset.a; const kid = (this._c.kids || []).find((k) => k.entity === id);
      if (a === 'up') { const n = this._n(id) + 1; this._set(id, n); if (kid) this._burst(b, kid.color || '#e8b84f', n === Math.max(1, this._n(this._c.goal))); }
      if (a === 'dn') this._set(id, this._n(id) - 1);
      if (a === 'empty') {
        if (this._arm === id) { this._arm = null; clearTimeout(this._armT); this._set(id, 0); }
        else { this._arm = id; clearTimeout(this._armT); this._armT = setTimeout(() => { this._arm = null; this._key = null; this.hass = this._h; }, 3000); }
        this._key = null; this.hass = this._h;
      }
    }
    _render() {
      const h = this._h; const c = this._c; if (!h) return;
      const P = (h.states['input_boolean.halloween_theme'] || {}).state === 'on' ? PAL.halloween : (h.states['binary_sensor.dashboard_night'] || {}).state === 'on' ? PAL.night : PAL.day;
      const goal = Math.max(1, this._n(c.goal));
      const kids = (c.kids || []).map((k) => {
        const n = this._n(k.entity); const col = k.color || P.gold; const fg = onText(col); const done = n >= goal;
        const pop = this._pop && this._pop.e === k.entity ? this._pop.i : -1;
        const cells = Array.from({ length: goal }, (_, i) => `<i class="${i < n ? 'on' : ''} ${i === pop ? 'pop' : ''}" style="--d:${i * 25}ms"><ha-icon icon="${i < n ? 'mdi:star' : 'mdi:star-outline'}"></ha-icon></i>`).join('');
        const armed = this._arm === k.entity;
        return `<div class="kid ${done ? 'done' : ''}" style="--k:${col}; --kfg:${fg}">
          <div class="top"><div class="ic ${pop >= 0 ? 'hop' : ''}"><ha-icon icon="${esc(k.icon || 'mdi:star')}"></ha-icon></div>
            <div class="nm"><b>${esc(k.name)}</b><span>${esc(cheer(n, goal))}</span></div>
            <div class="ct ${pop >= 0 ? 'bump' : ''}"><b>${n}</b><span>/ ${goal}</span></div></div>
          <div class="jar" style="grid-template-columns:repeat(${Math.min(goal, 10)}, minmax(0,1fr))">${cells}</div>
          <div class="bt">
            <button class="sm" data-a="dn" data-e="${esc(k.entity)}" aria-label="Take a star"><ha-icon icon="mdi:minus"></ha-icon></button>
            <button class="add" data-a="up" data-e="${esc(k.entity)}"><ha-icon icon="mdi:star-plus"></ha-icon>Add a star</button>
            <button class="emp ${armed ? 'arm' : ''}" data-a="empty" data-e="${esc(k.entity)}"><ha-icon icon="mdi:gift-open-outline"></ha-icon>${armed ? 'Sure? Tap' : 'Empty'}</button>
          </div></div>`;
      }).join('');
      this.shadowRoot.querySelector('style').textContent = `
        :host { display:block; position:relative; padding:2px 6px 8px 2px; font-family: Lexend, var(--paper-font-body1_-_font-family, sans-serif); color:${P.text}; container-type:inline-size; }
        * { box-sizing:border-box; } button { font:inherit; border:none; cursor:pointer; padding:0; color:inherit; -webkit-tap-highlight-color:transparent; }
        .kids { display:grid; grid-template-columns:1fr; gap:14px; }
        @container (min-width: 620px) { .kids { grid-template-columns:1fr 1fr; } }
        .kid { position:relative; background:${P.tile}; padding:12px; display:flex; flex-direction:column; gap:10px; border:2px solid transparent; transition:transform .2s, box-shadow .2s; overflow:hidden; }
        .kid::after { content:''; position:absolute; right:-30px; top:-30px; width:110px; height:110px; border-radius:50%; background:var(--k); opacity:.12; pointer-events:none; }
        .kid.done { border-color:${P.sh}; transform:translate(-2px,-2px); box-shadow:5px 5px 0 ${P.sh}; }
        .kid.done .ic { animation:wig 1.6s ease-in-out infinite; }
        .top { position:relative; z-index:1; display:grid; grid-template-columns:46px minmax(0,1fr) auto; gap:12px; align-items:center; }
        .ic { width:46px; height:46px; background:var(--k); color:var(--kfg); display:flex; align-items:center; justify-content:center; --mdc-icon-size:28px; box-shadow:3px 3px 0 ${P.sh}; transform:rotate(-4deg); }
        .ic.hop { animation:hop .5s cubic-bezier(.3,1.6,.5,1); }
        .nm b { display:block; font-size:19px; font-weight:800; line-height:1.15; }
        .nm span { font-size:12px; font-weight:700; color:${P.muted}; }
        .done .nm span { color:var(--k); font-size:13px; }
        .ct { display:flex; align-items:baseline; gap:4px; } .ct b { font-size:36px; font-weight:800; letter-spacing:-.03em; line-height:1; color:var(--k); } .ct span { font-size:13px; font-weight:700; color:${P.muted}; }
        .ct.bump b { display:inline-block; animation:bump .45s cubic-bezier(.3,1.8,.5,1); }
        .jar { position:relative; z-index:1; display:grid; gap:3px; justify-items:center; }
        .jar i { display:flex; color:${P.muted}; opacity:.45; --mdc-icon-size:22px; transition:color .2s, opacity .2s; }
        .jar i.on { color:var(--k); opacity:1; filter:drop-shadow(1px 1px 0 ${P.sh}); }
        .jar i.pop { animation:pop .6s cubic-bezier(.3,1.8,.5,1); }
        .done .jar i.on { animation:twinkle 2.4s ease-in-out infinite; animation-delay:var(--d); }
        .bt { position:relative; z-index:1; display:grid; grid-template-columns:48px minmax(0,1fr) auto; gap:8px; }
        .bt button { height:48px; display:flex; align-items:center; justify-content:center; gap:7px; font-size:15px; font-weight:800; --mdc-icon-size:22px; background:${P.surf}; transition:transform .1s; }
        .bt button:active { transform:scale(.93); }
        .bt .add { background:var(--k); color:var(--kfg); border:2px solid ${P.sh}; box-shadow:3px 3px 0 ${P.sh}; }
        .bt .add:active { transform:translate(3px,3px) scale(.97); box-shadow:0 0 0 ${P.sh}; }
        .bt .emp { padding:0 12px; font-size:12.5px; color:${P.muted}; --mdc-icon-size:18px; }
        .bt .emp.arm { background:#c9645a; color:#fff; animation:shake .35s; }
        .goal { margin-top:16px; display:grid; grid-template-columns:auto minmax(0,1fr) 44px 52px 44px; align-items:center; gap:8px; background:${P.tile}; padding:8px 8px 8px 12px; }
        .goal ha-icon.g { --mdc-icon-size:24px; color:${P.gold}; animation:wig 3s ease-in-out infinite; }
        .goal .t { font-size:14px; font-weight:800; } .goal .t span { display:block; font-size:11.5px; font-weight:600; color:${P.muted}; }
        .goal button { height:40px; background:${P.surf}; display:flex; align-items:center; justify-content:center; --mdc-icon-size:20px; }
        .goal button:active { transform:scale(.93); }
        .goal b { text-align:center; font-size:22px; font-weight:800; }
        .fx { position:absolute; inset:0; pointer-events:none; overflow:visible; z-index:5; }
        .fx i { position:absolute; width:8px; height:10px; margin:-5px 0 0 -4px; animation:fly 1s cubic-bezier(.15,.7,.4,1) forwards; }
        @keyframes fly { 0% { transform:translate(0,0) rotate(0); opacity:1; } 100% { transform:translate(var(--dx), calc(var(--dy) + 60px)) rotate(var(--r)); opacity:0; } }
        @keyframes pop { 0% { transform:scale(0) rotate(-60deg); } 70% { transform:scale(1.5) rotate(10deg); } 100% { transform:scale(1) rotate(0); } }
        @keyframes bump { 0% { transform:scale(1); } 40% { transform:scale(1.35); } 100% { transform:scale(1); } }
        @keyframes hop { 0% { transform:rotate(-4deg) translateY(0); } 40% { transform:rotate(6deg) translateY(-8px); } 100% { transform:rotate(-4deg) translateY(0); } }
        @keyframes wig { 0%, 100% { transform:rotate(-4deg); } 50% { transform:rotate(6deg); } }
        @keyframes twinkle { 0%, 100% { transform:scale(1); } 50% { transform:scale(1.18); } }
        @keyframes shake { 0%, 100% { transform:translateX(0); } 25% { transform:translateX(-3px); } 75% { transform:translateX(3px); } }
        @media (prefers-reduced-motion: reduce) { * { animation:none !important; } }`;
      this.shadowRoot.querySelector('.main').innerHTML = `<div class="kids">${kids}</div>
      ${c.goal ? `<div class="goal"><ha-icon class="g" icon="mdi:gift-outline"></ha-icon><div class="t">Reward goal<span>Stars to fill a jar</span></div>
        <button data-a="dn" data-e="${esc(c.goal)}" aria-label="Lower goal"><ha-icon icon="mdi:minus"></ha-icon></button><b>${goal}</b>
        <button data-a="up" data-e="${esc(c.goal)}" aria-label="Raise goal"><ha-icon icon="mdi:plus"></ha-icon></button></div>` : ''}`;
    }
    getCardSize() { return 6; }
  }
  customElements.define('bayside-points', Points);
})();
}

// ════════════════════════════════════════ Network pop-up cards: speed chart, system boxes, storage drives
{
// Shared look for the three cards (same palettes as the rest of Bayside).
const NPAL = {
  day: { surf: '#ffffff', tile: '#e4e1d9', text: '#1e1e1e', muted: '#5d5a54', red: '#b5483d', gold: '#c08f22', green: '#5f8f4a', sh: '#1e1e1e', line: 'rgba(0,0,0,.10)' },
  night: { surf: '#3b3d43', tile: '#45484f', text: '#f3efe7', muted: '#bab6ae', red: '#d26b5f', gold: '#e8b84f', green: '#a9cf8a', sh: '#151618', line: 'rgba(255,255,255,.12)' },
  halloween: { surf: '#2d2436', tile: '#3a2f45', text: '#f7eee2', muted: '#c4b3cf', red: '#e0731f', gold: '#8cff32', green: '#8cff32', sh: '#0c0910', line: 'rgba(255,255,255,.12)' },
};
const npal = (h) => ((h.states['input_boolean.halloween_theme'] || {}).state === 'on' ? NPAL.halloween : (h.states['binary_sensor.dashboard_night'] || {}).state === 'on' ? NPAL.night : NPAL.day);
const nesc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const NBASE = (P) => `:host { display:block; padding:2px 6px 8px 2px; font-family: Lexend, var(--paper-font-body1_-_font-family, sans-serif); color:${P.text}; container-type:inline-size;
    --surf:${P.surf}; --tile:${P.tile}; --text:${P.text}; --muted:${P.muted}; --red:${P.red}; --gold:${P.gold}; --green:${P.green}; --sh:${P.sh}; --line:${P.line}; }
  * { box-sizing:border-box; } button { font:inherit; border:none; cursor:pointer; padding:0; color:inherit; -webkit-tap-highlight-color:transparent; }`;
const ago = (t) => {
  const s = Math.max(0, (Date.now() - new Date(t).getTime()) / 1000);
  if (s < 60) return 'just now'; if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) { const h = Math.round(s / 3600); return `${h} hr${h > 1 ? 's' : ''} ago`; }
  const d = Math.round(s / 86400); return `${d} day${d > 1 ? 's' : ''} ago`;
};
const clock = (t) => { const d = new Date(t); const today = new Date().toDateString() === d.toDateString();
  return (today ? 'today ' : d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }) + ', ') + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(' ', '').toLowerCase(); };
const num = (v) => { const n = parseFloat(v); return isNaN(n) ? null : n; };
const path = (pts) => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');

// ───────── Internet speed chart: download and upload over 24 hours / 7 / 30 / 90 days (default 7 days), with a
// "last tested" line. Tap or drag on the chart to read a day. Config: download, upload, days (default 7).
class BaysideSpeed extends HTMLElement {
  setConfig(c) {
    this._c = Object.assign({ download: 'sensor.speedtest_download', upload: 'sensor.speedtest_upload', days: 7, ranges: [1, 7, 30, 90] }, c || {});
    this._days = this._days || this._c.days; this._data = null; this._key = null;
    if (!this.shadowRoot) {
      this.attachShadow({ mode: 'open' });
      this.shadowRoot.addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b && Number(b.dataset.d) !== this._days) { this._days = Number(b.dataset.d); this._data = null; this._sel = null; this._load(); this._render(); } });
      const pick = (e) => { const svg = this.shadowRoot.querySelector('svg.ch'); if (!svg || !this._pts) return; const r = svg.getBoundingClientRect(); const x = ((e.touches ? e.touches[0].clientX : e.clientX) - r.left) / r.width * 600;
        let best = 0; this._pts.forEach((p, i) => { if (Math.abs(p.x - x) < Math.abs(this._pts[best].x - x)) best = i; }); if (best !== this._sel) { this._sel = best; this._render(); } };
      this.shadowRoot.addEventListener('pointerdown', (e) => { if (e.target.closest('svg.ch')) { this._drag = true; pick(e); } });
      this.shadowRoot.addEventListener('pointermove', (e) => { if (this._drag) pick(e); });
      window.addEventListener('pointerup', () => { this._drag = false; });
    }
  }
  set hass(h) {
    this._h = h;
    const d = h.states[this._c.download]; const u = h.states[this._c.upload];
    const k = [d && d.state, d && d.last_updated, u && u.state, npal(h).surf].join('|');
    if (k !== this._key) { const first = !this._key; this._key = k; if (first || !this._data) this._load(); else this._render(); }
  }
  connectedCallback() { clearInterval(this._tick); this._tick = setInterval(() => this._render(), 60000); }
  disconnectedCallback() { clearInterval(this._tick); }
  async _load() {
    if (!this._h || this._loading) return; this._loading = true;
    const days = this._days; const end = new Date(); const start = new Date(end.getTime() - days * 86400000);
    try {
      const r = await this._h.callWS({ type: 'recorder/statistics_during_period', start_time: start.toISOString(), end_time: end.toISOString(),
        statistic_ids: [this._c.download, this._c.upload], period: days <= 7 ? 'hour' : 'day', types: ['mean'] });
      if (days === this._days) this._data = { days, dl: r[this._c.download] || [], ul: r[this._c.upload] || [] };
    } catch (_) { this._data = { days, dl: [], ul: [] }; }
    this._loading = false; this._render();
  }
  _render() {
    if (!this._h) return;
    const P = npal(this._h); const c = this._c; const d = this._h.states[c.download];
    const data = this._data && this._data.days === this._days ? this._data : null;
    // join both series on time
    const map = new Map();
    if (data) {
      data.dl.forEach((s) => { if (s.mean != null) map.set(s.start, Object.assign(map.get(s.start) || {}, { t: s.start, dl: s.mean })); });
      data.ul.forEach((s) => { if (s.mean != null) map.set(s.start, Object.assign(map.get(s.start) || {}, { t: s.start, ul: s.mean })); });
    }
    const rows = [...map.values()].sort((a, b) => a.t - b.t);
    const W = 600; const H = 170; const L = 34; const R = 8; const T = 10; const B = 24;
    const max = Math.max(10, ...rows.map((r) => Math.max(r.dl || 0, r.ul || 0)));
    const top = Math.ceil(max / (max > 200 ? 100 : max > 50 ? 25 : 10)) * (max > 200 ? 100 : max > 50 ? 25 : 10);
    const t0 = Date.now() - this._days * 86400000; const t1 = Date.now();
    const X = (t) => L + ((t - t0) / (t1 - t0)) * (W - L - R); const Y = (v) => T + (1 - v / top) * (H - T - B);
    this._pts = rows.map((r) => ({ x: X(r.t), r }));
    const line = (k) => { const p = rows.filter((r) => r[k] != null).map((r) => [X(r.t), Y(r[k])]); return p.length ? path(p) : ''; };
    const area = (k) => { const p = rows.filter((r) => r[k] != null).map((r) => [X(r.t), Y(r[k])]); return p.length > 1 ? `${path(p)} L${p[p.length - 1][0].toFixed(1)} ${H - B} L${p[0][0].toFixed(1)} ${H - B} Z` : ''; };
    const grid = [0, 0.5, 1].map((f) => { const v = top * f; const y = Y(v); return `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="${P.line}" stroke-dasharray="${f ? '3 4' : '0'}"/><text x="${L - 6}" y="${y + 4}" text-anchor="end">${Math.round(v)}</text>`; }).join('');
    const fmtX = (t) => (this._days <= 1 ? new Date(t).toLocaleTimeString([], { hour: 'numeric' }).replace(' ', '').toLowerCase() : new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' }));
    const xl = [0, 0.5, 1].map((f, i) => { const t = t0 + f * (t1 - t0); return `<text x="${X(t)}" y="${H - 6}" text-anchor="${['start', 'middle', 'end'][i]}">${f === 1 ? 'Now' : fmtX(t)}</text>`; }).join('');
    const avg = (k) => { const v = rows.map((r) => r[k]).filter((x) => x != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; };
    const sel = this._sel != null ? this._pts[this._sel] : null;
    const label = { 1: '24h', 7: '7 days', 30: '30 days', 90: '90 days' };
    const cDl = '#4f7cac'; const cUl = '#c2932f';
    const selTxt = sel ? `${this._days <= 7 ? new Date(sel.r.t).toLocaleString([], { weekday: 'short', hour: 'numeric' }).replace(' ', ' ') : new Date(sel.r.t).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}` : `Average · ${label[this._days] || this._days + ' days'}`;
    const vDl = sel ? sel.r.dl : avg('dl'); const vUl = sel ? sel.r.ul : avg('ul');
    this.shadowRoot.innerHTML = `<style>${NBASE(P)}
      .box { background:var(--tile); padding:14px 14px 12px; }
      .top { display:flex; align-items:flex-start; justify-content:space-between; gap:10px; flex-wrap:wrap; }
      .vals { display:flex; gap:18px; align-items:baseline; }
      .v { display:flex; flex-direction:column; } .v small { font-size:10.5px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); display:flex; align-items:center; gap:5px; }
      .v small i { width:9px; height:9px; display:inline-block; } .v b { font-size:24px; font-weight:800; letter-spacing:-.02em; line-height:1.15; } .v b span { font-size:12px; font-weight:700; color:var(--muted); margin-left:3px; }
      .when { font-size:11.5px; font-weight:700; color:var(--muted); margin-top:2px; }
      .seg { display:flex; background:var(--surf); padding:3px; gap:3px; }
      .seg button { height:30px; padding:0 11px; font-size:12px; font-weight:800; color:var(--muted); background:transparent; }
      .seg button.on { background:var(--text); color:var(--surf); }
      svg.ch { display:block; width:100%; height:auto; margin-top:10px; touch-action:pan-y; cursor:crosshair; }
      svg text { font-size:11px; font-weight:600; fill:var(--muted); font-family:inherit; }
      .foot { margin-top:6px; display:flex; align-items:center; gap:7px; font-size:12px; font-weight:700; color:var(--muted); --mdc-icon-size:16px; }
      .foot b { color:var(--text); font-weight:800; }
      .foot.old b { color:var(--red); }
      .none { padding:40px 0; text-align:center; font-size:13px; color:var(--muted); }
    </style><div class="box">
      <div class="top">
        <div><div class="vals">
          <div class="v"><small><i style="background:${cDl}"></i>Download</small><b>${vDl != null ? Math.round(vDl) : '—'}<span>Mbps</span></b></div>
          <div class="v"><small><i style="background:${cUl}"></i>Upload</small><b>${vUl != null ? Math.round(vUl) : '—'}<span>Mbps</span></b></div>
        </div><div class="when">${nesc(selTxt)}</div></div>
        <div class="seg">${(c.ranges || [1, 7, 30, 90]).map((n) => `<button data-d="${n}" class="${n === this._days ? 'on' : ''}">${n === 1 ? '24h' : n + 'd'}</button>`).join('')}</div>
      </div>
      ${!data ? '<div class="none">Loading…</div>' : !rows.length ? '<div class="none">No speed tests in this range yet</div>' : `<svg class="ch" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
        ${grid}${xl}
        <path d="${area('dl')}" fill="${cDl}" opacity=".12"/><path d="${area('ul')}" fill="${cUl}" opacity=".10"/>
        <path d="${line('dl')}" fill="none" stroke="${cDl}" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
        <path d="${line('ul')}" fill="none" stroke="${cUl}" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
        ${sel ? `<line x1="${sel.x}" x2="${sel.x}" y1="${T}" y2="${H - B}" stroke="${P.text}" stroke-width="1" opacity=".5"/>${sel.r.dl != null ? `<circle cx="${sel.x}" cy="${Y(sel.r.dl)}" r="4.5" fill="${cDl}" stroke="${P.tile}" stroke-width="2"/>` : ''}${sel.r.ul != null ? `<circle cx="${sel.x}" cy="${Y(sel.r.ul)}" r="4.5" fill="${cUl}" stroke="${P.tile}" stroke-width="2"/>` : ''}` : ''}
      </svg>`}
      <div class="foot ${d && Date.now() - new Date(d.last_updated).getTime() > 6 * 3600000 ? 'old' : ''}"><ha-icon icon="mdi:history"></ha-icon>Last speed test <b>${d ? nesc(ago(d.last_updated)) : '—'}</b>${d ? ` · ${nesc(clock(d.last_updated))}` : ''}</div>
    </div>`;
  }
  getCardSize() { return 5; }
}
if (!customElements.get('bayside-speed')) customElements.define('bayside-speed', BaysideSpeed);

// ───────── System box: a 24-hour sparkline and a grid of readings for one machine or service.
// Config: spark: [{ entity, name, color }], hours (24), stats: [{ label, entity, fmt, unit, decimals, scale, warn }]
//   fmt: 'num' (default), 'pct', 'online' (binary sensor), 'ago' (timestamp), 'state', 'update' (update entity), 'power' (rpi power, on = low)
class BaysideSysbox extends HTMLElement {
  setConfig(c) { this._c = Object.assign({ hours: 24, spark: [], stats: [] }, c || {}); this._hist = null; this._key = null; if (!this.shadowRoot) this.attachShadow({ mode: 'open' }); }
  set hass(h) {
    this._h = h;
    const ids = this._c.stats.map((s) => s.entity).concat(this._c.spark.map((s) => s.entity));
    const k = ids.map((id) => (h.states[id] || {}).state).join('|') + npal(h).surf;
    if (k !== this._key) { this._key = k; this._render(); }
    if (this._c.spark.length && (!this._histAt || Date.now() - this._histAt > 300000)) this._loadHist();
  }
  async _loadHist() {
    this._histAt = Date.now();
    const end = new Date(); const start = new Date(end.getTime() - this._c.hours * 3600000);
    try {
      const r = await this._h.callWS({ type: 'history/history_during_period', start_time: start.toISOString(), end_time: end.toISOString(),
        entity_ids: this._c.spark.map((s) => s.entity), minimal_response: true, no_attributes: true, significant_changes_only: false });
      this._hist = {}; this._t0 = start.getTime(); this._t1 = end.getTime();
      Object.keys(r).forEach((id) => { this._hist[id] = r[id].map((p) => [(p.lu != null ? p.lu * 1000 : new Date(p.last_updated || p.last_changed).getTime()), num(p.s != null ? p.s : p.state)]).filter((p) => p[1] != null); });
    } catch (_) { this._hist = {}; }
    this._render();
  }
  _fmt(s) {
    const st = this._h.states[s.entity]; if (!st || ['unknown', 'unavailable'].includes(st.state)) return { v: '—', bad: !!st && st.state === 'unavailable' && s.fmt === 'online' };
    const f = s.fmt || 'num'; const v = st.state;
    if (f === 'online') return v === 'on' ? { v: 'Online', good: true } : { v: 'Offline', bad: true };
    if (f === 'power') return v === 'on' ? { v: 'Low', bad: true } : { v: 'OK', good: true };
    if (f === 'update') return v === 'on' ? { v: 'Update', warn: true } : { v: 'Current', good: true };
    if (f === 'ago') { const t = new Date(v); return isNaN(t) ? { v } : { v: ago(t).replace(' ago', '') }; }
    if (f === 'state') return { v: String(v).replace(/^./, (x) => x.toUpperCase()) };
    let n = num(v); if (n == null) return { v };
    n *= s.scale || 1; const dec = s.decimals != null ? s.decimals : f === 'pct' || Math.abs(n) >= 100 ? 0 : 1;
    const txt = n.toLocaleString([], { maximumFractionDigits: dec, minimumFractionDigits: dec });
    return { v: txt, u: f === 'pct' ? '%' : s.unit || '', warn: s.warn != null && n >= s.warn };
  }
  _render() {
    if (!this._h) return; const P = npal(this._h); const c = this._c;
    const W = 300; const H = 54;
    let spark = '';
    if (c.spark.length) {
      const all = this._hist ? c.spark.map((s) => this._hist[s.entity] || []) : [];
      const mx = Math.max(1, ...all.flat().map((p) => p[1]));
      const lines = all.map((pts, i) => { if (!pts.length) return ''; const t0 = this._t0; const t1 = this._t1;
        const p = pts.concat([[t1, pts[pts.length - 1][1]]]).map((q) => [Math.max(0, (q[0] - t0) / (t1 - t0)) * W, H - 3 - (q[1] / mx) * (H - 8)]);
        return `<path d="${path(p)}" fill="none" stroke="${c.spark[i].color || P.text}" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`; }).join('');
      spark = `<div class="sp"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${lines}</svg>
        <div class="lg">${c.spark.map((s) => { const st = this._h.states[s.entity]; const n0 = st && num(st.state); const n = n0 != null ? n0 * (s.scale || 1) : null;
          return `<span><i style="background:${s.color || P.text}"></i>${nesc(s.name || '')}${n != null ? ` <b>${n.toLocaleString([], { maximumFractionDigits: n >= 100 ? 0 : 1 })}${nesc(s.unit != null ? ' ' + s.unit : (st.attributes.unit_of_measurement === '%' ? '%' : ''))}</b>` : ''}</span>`; }).join('')}<em>${c.hours}h</em></div></div>`;
    }
    const cells = c.stats.map((s) => { const f = this._fmt(s);
      return `<div class="c ${f.bad ? 'bad' : f.warn ? 'warn' : ''}"><small>${nesc(s.label)}</small><b>${nesc(f.v)}${f.u ? `<span>${nesc(f.u)}</span>` : ''}</b></div>`; }).join('');
    this.shadowRoot.innerHTML = `<style>${NBASE(P)}
      .box { background:var(--tile); padding:12px; display:flex; flex-direction:column; gap:10px; height:100%; }
      .sp svg { display:block; width:100%; height:54px; }
      .lg { display:flex; flex-wrap:wrap; gap:4px 12px; margin-top:6px; font-size:11.5px; font-weight:700; color:var(--muted); align-items:center; }
      .lg span { display:flex; align-items:center; gap:5px; } .lg i { width:9px; height:9px; } .lg b { color:var(--text); font-weight:800; } .lg em { margin-left:auto; font-style:normal; font-size:10.5px; opacity:.8; }
      .g { display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:6px; }
      @container (max-width: 330px) { .g { grid-template-columns:repeat(2, minmax(0,1fr)); } }
      .c { background:var(--surf); padding:8px 9px 9px; min-width:0; border-left:3px solid transparent; }
      .c small { display:block; font-size:9.5px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      .c b { display:block; margin-top:3px; font-size:16px; font-weight:800; letter-spacing:-.01em; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      .c b span { font-size:11px; font-weight:700; color:var(--muted); margin-left:2px; }
      .c.warn { border-left-color:var(--gold); } .c.bad { border-left-color:var(--red); } .c.bad b { color:var(--red); }
    </style><div class="box">${spark}<div class="g">${cells}</div></div>`;
  }
  getCardSize() { return 3; }
}
if (!customElements.get('bayside-sysbox')) customElements.define('bayside-sysbox', BaysideSysbox);

// ───────── Storage drives: a bar per drive (usage %, free space), fullest first, disconnected drives at the end.
// Config: drives: [{ name, usage (entity, %), free (entity, GiB), icon }], sort ('full' | 'config'), warn (85), full (93)
class BaysideDrives extends HTMLElement {
  setConfig(c) { this._c = Object.assign({ drives: [], sort: 'full', warn: 85, full: 93 }, c || {}); this._key = null; if (!this.shadowRoot) this.attachShadow({ mode: 'open' }); }
  set hass(h) {
    this._h = h; const k = this._c.drives.map((d) => (h.states[d.usage] || {}).state + (h.states[d.free] || {}).state).join('|') + npal(h).surf;
    if (k !== this._key) { this._key = k; this._render(); }
  }
  _render() {
    if (!this._h) return; const P = npal(this._h); const c = this._c;
    const size = (g) => (g >= 1024 ? `${(g / 1024).toFixed(g >= 10240 ? 0 : 1)} TB` : `${Math.round(g)} GB`);
    let rows = c.drives.map((d, i) => { const u = this._h.states[d.usage]; const f = this._h.states[d.free]; const p = u && num(u.state); const fr = f && num(f.state);
      return { d, i, p, fr, on: p != null }; });
    if (c.sort === 'full') rows.sort((a, b) => (b.on - a.on) || ((b.p || 0) - (a.p || 0)) || a.i - b.i);
    const used = rows.filter((r) => r.on);
    const html = rows.map((r) => {
      if (!r.on) return `<div class="r off"><ha-icon icon="${nesc(r.d.icon || 'mdi:harddisk')}"></ha-icon><div class="n">${nesc(r.d.name)}</div><div class="s">Not connected</div></div>`;
      const lvl = r.p >= c.full ? 'full' : r.p >= c.warn ? 'warn' : '';
      const tot = r.fr != null ? r.fr / Math.max(0.001, 1 - r.p / 100) : null;
      return `<div class="r ${lvl}"><ha-icon icon="${nesc(r.d.icon || 'mdi:harddisk')}"></ha-icon>
        <div class="n">${nesc(r.d.name)}${tot ? `<small>${size(tot)}</small>` : ''}</div>
        <div class="s"><b>${Math.round(r.p)}%</b>${r.fr != null ? ` · ${size(r.fr)} free` : ''}</div>
        <div class="bar"><i style="width:${Math.min(100, Math.max(1, r.p))}%"></i></div></div>`; }).join('');
    const tight = used.filter((r) => r.p >= c.warn).length;
    this.shadowRoot.innerHTML = `<style>${NBASE(P)}
      .box { background:var(--tile); padding:12px; }
      .sum { font-size:12px; font-weight:700; color:var(--muted); margin:0 2px 10px; } .sum b { color:var(--text); }
      .list { display:grid; grid-template-columns:1fr; gap:8px; }
      @container (min-width: 620px) { .list { grid-template-columns:1fr 1fr; } }
      .r { background:var(--surf); padding:10px 12px 11px; display:grid; grid-template-columns:24px minmax(0,1fr) auto; align-items:center; gap:4px 10px; }
      .r ha-icon { --mdc-icon-size:20px; color:var(--muted); grid-row:1 / span 2; align-self:start; margin-top:1px; }
      .n { font-size:14.5px; font-weight:800; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } .n small { font-size:11px; font-weight:700; color:var(--muted); margin-left:6px; }
      .s { font-size:12px; font-weight:700; color:var(--muted); white-space:nowrap; } .s b { color:var(--text); font-size:14px; }
      .bar { grid-column:2 / span 2; height:8px; background:var(--tile); overflow:hidden; }
      .bar i { display:block; height:100%; background:#4f7cac; }
      .warn .bar i { background:var(--gold); } .warn .s b { color:var(--gold); }
      .full .bar i { background:var(--red); } .full .s b { color:var(--red); } .full ha-icon { color:var(--red); }
      .off { opacity:.55; } .off .s { font-style:italic; }
    </style><div class="box"><div class="sum"><b>${used.length}</b> drive${used.length === 1 ? '' : 's'} connected${tight ? ` · <b>${tight}</b> nearly full` : ''}</div><div class="list">${html}</div></div>`;
  }
  getCardSize() { return 4; }
}
if (!customElements.get('bayside-drives')) customElements.define('bayside-drives', BaysideDrives);
}

// ════════════════════════════════════════ Gradient light segments (bayside-segments)
{
// A Hue gradient light (Festavia, Play gradient lightstrip…) shown as its sections: tap a section (or "All") and
// pick a colour, or tap a preset look. Also on/off and brightness for the whole light.
// Config: entity, segments: [light entities, in order], presets: [{ name, icon, colors: ['#ff0000' | 'k2400', …], brightness }],
// palette (optional list of colours), step (brightness step %, default 10)
// Scenes: every Home Assistant scene that covers this light and its sections is listed (oldest first). "Save current" makes
// a new scene from whatever the light shows now (set here, in the Hue app or anywhere); hold a scene to update it with the
// current colours, rename or delete it. scene_prefix (default: the light's name) is put before scene names and hidden here;
// scene_id_prefix names new scene ids. presets (fixed looks in the card config) still work alongside.
const SPAL = {
  day: { surf: '#ffffff', tile: '#e4e1d9', text: '#1e1e1e', muted: '#5d5a54', gold: '#c08f22', sh: '#1e1e1e' },
  night: { surf: '#3b3d43', tile: '#45484f', text: '#f3efe7', muted: '#bab6ae', gold: '#e8b84f', sh: '#151618' },
  halloween: { surf: '#2d2436', tile: '#3a2f45', text: '#f7eee2', muted: '#c4b3cf', gold: '#8cff32', sh: '#0c0910' },
};
const SEG_PALETTE = [['k2400', 'Warm'], ['k4000', 'White'], ['#ff1414', 'Red'], ['#ff5a00', 'Orange'], ['#ff8c00', 'Amber'], ['#ffbe3c', 'Gold'], ['#00c828', 'Green'], ['#00b4a0', 'Teal'], ['#1e3cff', 'Blue'], ['#8c00ff', 'Purple'], ['#ff2878', 'Pink']];
const kToRgb = (k) => { const t = k / 100; let r; let g; let b;
  if (t <= 66) { r = 255; g = 99.47 * Math.log(t) - 161.12; b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04; } else { r = 329.7 * Math.pow(t - 60, -0.1332); g = 288.12 * Math.pow(t - 60, -0.0755); b = 255; }
  return [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v)))); };
const specCss = (s) => { if (/^k\d+/.test(s)) { const c = kToRgb(parseInt(s.slice(1), 10)); return `rgb(${c.join(',')})`; } return s; };
const specData = (s) => (/^k\d+/.test(s) ? { color_temp_kelvin: parseInt(s.slice(1), 10) } : { rgb_color: [1, 3, 5].map((i) => parseInt(s.substr(i, 2), 16)) });
const sesc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
class BaysideSegments extends HTMLElement {
  setConfig(c) {
    this._c = Object.assign({ segments: [], presets: [], step: 10 }, c || {}); this._key = null; if (this._sel == null) this._sel = 'all';
    if (!this.shadowRoot) {
      this.attachShadow({ mode: 'open' }); const r = this.shadowRoot;
      r.addEventListener('click', (e) => this._click(e));
      r.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-a="scn"]'); if (!b) return; clearTimeout(this._lpT);
        this._lpT = setTimeout(() => { this._lp = Date.now(); this.dispatchEvent(new CustomEvent('haptic', { bubbles: true, composed: true, detail: 'medium' })); this._open('edit', b.dataset.s); }, 550); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => r.addEventListener(t, () => clearTimeout(this._lpT)));
      r.addEventListener('pointermove', (e) => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 6) clearTimeout(this._lpT); });
      r.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-a="scn"]')) e.preventDefault(); });
      r.addEventListener('input', (e) => { if (e.target.name === 'nm') this._name = e.target.value; });
      r.addEventListener('keydown', (e) => { if (e.target.name === 'nm' && e.key === 'Enter') { e.preventDefault(); this._save(); } });
    }
  }
  // Scenes for this light: Home Assistant scenes that cover the light and its sections, oldest first
  _scenes() {
    const c = this._c; const h = this._h; if (!h) return [];
    return Object.values(h.states).filter((s) => s.entity_id.startsWith('scene.') && (s.attributes.entity_id || []).includes(c.entity)
      && c.segments.some((x) => (s.attributes.entity_id || []).includes(x)))
      .sort((x, y) => String(x.attributes.id || x.entity_id).localeCompare(String(y.attributes.id || y.entity_id)));
  }
  _prefix() { const p = this._h.states[this._c.entity]; return this._c.scene_prefix || (p && p.attributes.friendly_name) || ''; }
  _short(name) { const pre = this._prefix(); name = String(name || ''); return pre && name.toLowerCase().startsWith(pre.toLowerCase() + ' ') ? name.slice(pre.length + 1) : name; }
  // Scene configs hold the colours, for the little previews (admin only; previews are just left plain otherwise)
  async _loadCfgs(list) {
    this._cfg = this._cfg || {}; const need = list.filter((s) => s.attributes.id && !(s.attributes.id in this._cfg));
    if (!need.length) return;
    need.forEach((s) => { this._cfg[s.attributes.id] = null; });
    await Promise.all(need.map(async (s) => { try { this._cfg[s.attributes.id] = await this._h.callApi('GET', `config/scene/config/${s.attributes.id}`); } catch (e) { /* not admin */ } }));
    this._key = null; if (!this._mode) this._render();
  }
  // What the light is showing now, as scene entity states (sections in the light's own colour mode, so Hue colours come back exactly)
  _capture() {
    const h = this._h; const c = this._c; const ents = {}; const prev = [];
    const p = h.states[c.entity]; const on = p && p.state === 'on';
    ents[c.entity] = on ? Object.assign({ state: 'on', brightness: p.attributes.brightness }, (p.attributes.effect_list || []).length ? { effect: 'off' } : {}) : { state: 'off' };
    c.segments.forEach((id) => { const s = h.states[id]; const a = (s && s.attributes) || {};
      if (!s || s.state !== 'on') { ents[id] = { state: 'off' }; prev.push(null); return; }
      const e = { state: 'on', brightness: a.brightness };
      if (a.color_mode === 'color_temp' && a.color_temp_kelvin) Object.assign(e, { color_mode: 'color_temp', color_temp_kelvin: a.color_temp_kelvin });
      else if (a.xy_color) Object.assign(e, { color_mode: 'xy', xy_color: a.xy_color, rgb_color: a.rgb_color });
      else if (a.hs_color) Object.assign(e, { color_mode: 'hs', hs_color: a.hs_color, rgb_color: a.rgb_color });
      else if (a.rgb_color) Object.assign(e, { color_mode: 'rgb', rgb_color: a.rgb_color });
      ents[id] = e; prev.push(this._entCss(e)); });
    return { entities: ents, prev, bri: on ? Math.max(1, Math.round((p.attributes.brightness || 0) / 2.55)) : 0 };
  }
  _entCss(e) { if (!e || e.state !== 'on') return null; if (e.color_temp_kelvin) return `rgb(${kToRgb(e.color_temp_kelvin).join(',')})`; if (e.rgb_color) return `rgb(${e.rgb_color.join(',')})`; return '#ffd9a0'; }
  _cfgCols(id) { const cf = this._cfg && this._cfg[id]; if (!cf || !cf.entities) return null; return this._c.segments.map((x) => this._entCss(cf.entities[x])).filter(Boolean); }
  _open(kind, sid) {
    const sc = sid ? this._h.states[sid] : null;
    this._mode = { kind, sid, cap: this._capture() }; this._err = '';
    this._name = kind === 'edit' && sc ? this._short(sc.attributes.friendly_name) : '';
    this._render(); const f = this.shadowRoot.querySelector('input[name=nm]'); if (f && kind === 'new') setTimeout(() => f.focus(), 50);
  }
  _close() { this._mode = null; this._err = ''; this._key = null; this._render(); }
  async _setArea(cfgId) {
    // Put a new scene in the light's area so it shows up with the room
    const h = this._h; const reg = h.entities || {}; const pe = reg[this._c.entity] || {};
    const area = pe.area_id || ((h.devices || {})[pe.device_id] || {}).area_id;
    for (let i = 0; i < 20; i++) {
      const st = Object.values(this._h.states).find((s) => s.entity_id.startsWith('scene.') && s.attributes.id === cfgId);
      if (st) {
        if (area) try { await this._h.callWS({ type: 'config/entity_registry/update', entity_id: st.entity_id, area_id: area }); } catch (e) { /* fine */ }
        // Same voice assistants as the light itself (e.g. Google Assistant), so "turn on <scene>" works
        try { const ex = await this._h.callWS({ type: 'homeassistant/expose_entity/list' }); const mine = (ex.exposed_entities || {})[this._c.entity] || {};
          const to = Object.keys(mine).filter((k) => mine[k]); if (to.length) await this._h.callWS({ type: 'homeassistant/expose_entity', assistants: to, entity_ids: [st.entity_id], should_expose: true }); } catch (e) { /* fine */ }
        return; }
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  async _save(action) {
    const m = this._mode; if (!m || this._busy) return; const h = this._h;
    const name = (this._name || '').trim(); const pre = this._prefix();
    this._busy = true; this._err = ''; this._render();
    try {
      if (m.kind === 'new') {
        const base = (this._c.scene_id_prefix || this._c.entity.split('.')[1]).replace(/[^a-z0-9_]/gi, '_').toLowerCase();
        const id = `${base}_${Date.now()}`; const n = name || `Scene ${this._scenes().length + 1}`;
        await h.callApi('POST', `config/scene/config/${id}`, { id, name: pre ? `${pre} ${n}` : n, icon: 'mdi:palette', entities: m.cap.entities });
        this._cfg = Object.assign(this._cfg || {}, { [id]: { entities: m.cap.entities } });
        this._setArea(id);
      } else {
        const st = h.states[m.sid]; const id = st && st.attributes.id; if (!id) throw new Error('This scene can’t be edited here');
        if (action === 'del') { await h.callApi('DELETE', `config/scene/config/${id}`); if (this._cfg) delete this._cfg[id]; }
        else {
          const cur = await h.callApi('GET', `config/scene/config/${id}`);
          const next = Object.assign({}, cur, { id });
          if (name) next.name = pre ? `${pre} ${name}` : name;
          if (action === 'upd') { next.entities = m.cap.entities; delete next.metadata; }
          await h.callApi('POST', `config/scene/config/${id}`, next);
          this._cfg = Object.assign(this._cfg || {}, { [id]: next });
        }
      }
      this._busy = false; this._close();
    } catch (e) {
      this._busy = false; this._err = (e && (e.body && e.body.message || e.message || e.code)) || 'Save failed';
      if (/unauthori|admin|401|403/i.test(this._err)) this._err = 'Only an admin user can save scenes'; this._render();
    }
  }
  set hass(h) {
    this._h = h; const ids = [this._c.entity, ...this._c.segments];
    const k = ids.map((id) => { const s = h.states[id]; return s ? s.state + JSON.stringify([s.attributes.rgb_color, s.attributes.brightness]) : ''; }).join('|')
      + (h.states['binary_sensor.dashboard_night'] || {}).state + (h.states['input_boolean.halloween_theme'] || {}).state
      + this._scenes().map((s) => s.entity_id + s.attributes.friendly_name + s.attributes.icon).join(',');
    if (k !== this._key && !this._mode) { this._key = k; this._render(); }
  }
  _call(ent, data) { return this._h.callService('light', 'turn_on', Object.assign({ entity_id: ent }, data)); }
  async _apply(colors, bri) {
    const p = this._h.states[this._c.entity]; const d = {};
    if (bri != null) d.brightness_pct = bri;
    if (p && (p.attributes.effect_list || []).length) d.effect = 'off';
    await this._call(this._c.entity, d);
    this._c.segments.forEach((seg, i) => { const col = colors[i % colors.length]; if (col) this._call(seg, Object.assign(specData(col), bri != null ? { brightness_pct: bri } : {})); });
  }
  _click(e) {
    const b = e.target.closest('[data-a]'); if (!b) return;
    this.dispatchEvent(new CustomEvent('haptic', { bubbles: true, composed: true, detail: 'light' }));
    const a = b.dataset.a; const p = this._h.states[this._c.entity]; const on = p && p.state === 'on';
    if (a === 'save') { this._open('new'); return; }
    if (a === 'cancel') { this._close(); return; }
    if (a === 'ok') { this._save(this._mode && this._mode.kind === 'edit' ? 'name' : null); return; }
    if (a === 'upd' || a === 'del') { this._save(a); return; }
    if (a === 'sel') { this._sel = b.dataset.i === 'all' ? 'all' : Number(b.dataset.i); this._key = null; this._render(); return; }
    if (a === 'pow') { this._h.callService('light', on ? 'turn_off' : 'turn_on', { entity_id: this._c.entity }); return; }
    if (a === 'dn' || a === 'up') { const cur = on ? Math.round((p.attributes.brightness || 0) / 2.55) : 0; const v = Math.max(1, Math.min(100, cur + (a === 'up' ? 1 : -1) * this._c.step)); this._call(this._c.entity, { brightness_pct: v }); return; }
    if (a === 'col') {
      const col = b.dataset.c;
      if (this._sel === 'all') this._apply([col]); else { if (!on) this._call(this._c.entity, {}); this._call(this._c.segments[this._sel], specData(col)); }
      return;
    }
    if (a === 'scn') { if (this._lp && Date.now() - this._lp < 800) return; this._h.callService('scene', 'turn_on', { entity_id: b.dataset.s }); return; }
    if (a === 'pre') { const pr = this._c.presets[Number(b.dataset.i)]; if (pr) this._apply(pr.colors || [], pr.brightness); }
  }
  _render() {
    if (!this._h) return; const h = this._h; const c = this._c;
    const P = (h.states['input_boolean.halloween_theme'] || {}).state === 'on' ? SPAL.halloween : (h.states['binary_sensor.dashboard_night'] || {}).state === 'on' ? SPAL.night : SPAL.day;
    const p = h.states[c.entity]; const on = p && p.state === 'on'; const bri = on ? Math.round((p.attributes.brightness || 0) / 2.55) : 0;
    const segCol = (id) => { const s = h.states[id]; if (!s || s.state !== 'on') return null; const a = s.attributes;
      if (a.rgb_color) return `rgb(${a.rgb_color.join(',')})`; if (a.color_temp_kelvin) return `rgb(${kToRgb(a.color_temp_kelvin).join(',')})`; return '#ffd9a0'; };
    const segs = c.segments.map((id, i) => { const col = segCol(id);
      return `<button class="sg ${this._sel === i ? 'sel' : ''} ${col ? '' : 'off'}" data-a="sel" data-i="${i}" style="${col ? `--c:${col}` : ''}"><span>${i + 1}</span></button>`; }).join('');
    const pal = (c.palette || SEG_PALETTE).map((x) => { const v = Array.isArray(x) ? x[0] : x; const n = Array.isArray(x) ? x[1] : x;
      return `<button class="pc" data-a="col" data-c="${sesc(v)}" style="--c:${specCss(v)}" title="${sesc(n)}" aria-label="${sesc(n)}"></button>`; }).join('');
    const gradOf = (list) => { const cols = (list || []).map(specCss);
      return cols.length > 1 ? `linear-gradient(90deg, ${cols.map((x, j) => `${x} ${Math.round(j / cols.length * 100)}% ${Math.round((j + 1) / cols.length * 100)}%`).join(', ')})` : cols[0] || P.surf; };
    const scs = this._scenes(); this._loadCfgs(scs);
    const cssGrad = (cols) => (cols && cols.length > 1 ? `linear-gradient(90deg, ${cols.map((x, j) => `${x} ${Math.round(j / cols.length * 100)}% ${Math.round((j + 1) / cols.length * 100)}%`).join(', ')})` : (cols && cols[0]) || P.tile);
    const scHtml = scs.map((st) => { const cols = this._cfgCols(st.attributes.id);
      return `<button class="pr" data-a="scn" data-s="${sesc(st.entity_id)}"><i style="background:${cssGrad(cols)}"></i><span>${st.attributes.icon ? `<ha-icon icon="${sesc(st.attributes.icon)}"></ha-icon>` : ''}${sesc(this._short(st.attributes.friendly_name))}</span></button>`; }).join('');
    const pres = c.presets.map((pr, i) => { const grad = gradOf(pr.colors);
      return `<button class="pr" data-a="pre" data-i="${i}"><i style="background:${grad}"></i><span>${pr.icon ? `<ha-icon icon="${sesc(pr.icon)}"></ha-icon>` : ''}${sesc(pr.name)}</span></button>`; }).join('');
    this.shadowRoot.innerHTML = `<style>
      :host { display:block; padding:2px 6px 8px 2px; font-family: Lexend, var(--paper-font-body1_-_font-family, sans-serif); color:${P.text}; container-type:inline-size; }
      * { box-sizing:border-box; } button { font:inherit; border:none; cursor:pointer; padding:0; color:inherit; background:none; -webkit-tap-highlight-color:transparent; }
      .box { background:${P.tile}; padding:12px; display:flex; flex-direction:column; gap:12px; }
      .top { display:flex; align-items:center; gap:8px; }
      .pw { height:40px; padding:0 14px; display:flex; align-items:center; gap:8px; font-size:13.5px; font-weight:800; background:${P.surf}; --mdc-icon-size:20px; }
      .pw.on { background:${P.gold}; color:#1e1e1e; box-shadow:3px 3px 0 ${P.sh}; transform:translate(-2px,-2px); }
      .br { margin-left:auto; display:flex; align-items:center; background:${P.surf}; }
      .br button { width:40px; height:40px; display:flex; align-items:center; justify-content:center; --mdc-icon-size:20px; }
      .br b { min-width:48px; text-align:center; font-size:15px; font-weight:800; }
      .row { display:flex; gap:6px; align-items:stretch; }
      .all { flex:0 0 auto; padding:0 12px; font-size:12px; font-weight:800; letter-spacing:.06em; text-transform:uppercase; background:${P.surf}; border:2px solid transparent; }
      .all.sel { border-color:${P.text}; }
      .sg { flex:1 1 0; height:52px; background:var(--c, ${P.surf}); border:2px solid transparent; position:relative; box-shadow:inset 0 0 0 1px rgba(0,0,0,.08); }
      .sg.off { background:repeating-linear-gradient(45deg, ${P.surf}, ${P.surf} 6px, ${P.tile} 6px, ${P.tile} 12px); }
      .sg span { position:absolute; left:6px; bottom:4px; font-size:10.5px; font-weight:800; color:#fff; text-shadow:0 1px 2px rgba(0,0,0,.6); }
      .sg.off span { color:${P.muted}; text-shadow:none; }
      .sg.sel, .all.sel { border-color:${P.text}; transform:translate(-2px,-2px); box-shadow:3px 3px 0 ${P.sh}; }
      .hint { font-size:11.5px; font-weight:700; color:${P.muted}; margin-top:-4px; }
      .pal { display:grid; grid-template-columns:repeat(auto-fill, minmax(34px, 1fr)); gap:8px; }
      .pc { aspect-ratio:1/1; border-radius:50%; background:var(--c); box-shadow:inset 0 0 0 2px rgba(0,0,0,.12); transition:transform .1s; }
      .pc:active { transform:scale(.88); }
      .pres { display:grid; grid-template-columns:repeat(auto-fill, minmax(130px, 1fr)); gap:8px; }
      .pr { background:${P.surf}; text-align:left; display:flex; flex-direction:column; transition:transform .1s; }
      .pr i { height:12px; display:block; }
      .pr span { padding:8px 10px 9px; font-size:13px; font-weight:800; display:flex; align-items:center; gap:6px; --mdc-icon-size:16px; }
      .pr:active { transform:translate(2px,2px); }
      .sub { font-size:10.5px; font-weight:800; letter-spacing:.09em; text-transform:uppercase; color:${P.muted}; margin-bottom:-4px; display:flex; align-items:center; gap:8px; }
      .sub .sv { margin-left:auto; display:flex; align-items:center; gap:5px; height:28px; padding:0 10px; background:${P.surf}; color:${P.text}; font-size:11px; letter-spacing:.06em; --mdc-icon-size:16px; }
      .pr { -webkit-touch-callout:none; user-select:none; -webkit-user-select:none; }
      .ed { background:${P.surf}; padding:12px; display:flex; flex-direction:column; gap:10px; box-shadow:4px 4px 0 ${P.sh}; }
      .ed .t { font-size:14px; font-weight:800; }
      .ed .pv { display:flex; flex-direction:column; gap:4px; font-size:11.5px; font-weight:700; color:${P.muted}; }
      .ed .pv i { height:22px; display:block; }
      .ed input { font:inherit; font-size:16px; font-weight:700; padding:10px 12px; border:2px solid ${P.text}; background:${P.tile}; color:${P.text}; outline:none; border-radius:0; width:100%; }
      .ed .bt { display:flex; flex-wrap:wrap; gap:8px; }
      .ed .bt button { height:38px; padding:0 14px; font-size:13px; font-weight:800; background:${P.tile}; display:flex; align-items:center; gap:6px; --mdc-icon-size:18px; }
      .ed .bt .go { background:${P.gold}; color:#1e1e1e; box-shadow:3px 3px 0 ${P.sh}; }
      .ed .bt .rm { margin-left:auto; color:#d04a3a; }
      .ed .er { font-size:12px; font-weight:700; color:#d04a3a; }
      .ed[busy] { opacity:.6; pointer-events:none; }
    </style><div class="box">
      <div class="top">
        <button class="pw ${on ? 'on' : ''}" data-a="pow"><ha-icon icon="mdi:power"></ha-icon>${on ? 'On' : 'Off'}</button>
        <div class="br"><button data-a="dn" aria-label="Dimmer"><ha-icon icon="mdi:minus"></ha-icon></button><b>${on ? bri + '%' : '—'}</b><button data-a="up" aria-label="Brighter"><ha-icon icon="mdi:plus"></ha-icon></button></div>
      </div>
      <div class="row"><button class="all ${this._sel === 'all' ? 'sel' : ''}" data-a="sel" data-i="all">All</button>${segs}</div>
      <div class="hint">${this._sel === 'all' ? 'Pick a colour for the whole light, or tap a section to colour it on its own' : `Colour for section ${this._sel + 1}`}</div>
      <div class="pal">${pal}</div>
      <div class="sub">Scenes<button class="sv" data-a="save"><ha-icon icon="mdi:content-save-outline"></ha-icon>Save current</button></div>
      ${this._mode ? this._editor(cssGrad) : ''}
      ${scHtml || pres ? `<div class="pres">${scHtml}${pres}</div>` : ''}
      ${scHtml ? '<div class="hint" style="margin-top:-2px">Hold a scene to update, rename or delete it</div>' : ''}
    </div>`;
    const f = this.shadowRoot.querySelector('input[name=nm]'); if (f) f.value = this._name || '';
  }
  _editor(cssGrad) {
    const m = this._mode; const ed = m.kind === 'edit'; const st = ed ? this._h.states[m.sid] : null;
    const nm = st ? this._short(st.attributes.friendly_name) : '';
    return `<div class="ed" ${this._busy ? 'busy' : ''}>
      <div class="t">${ed ? `Edit “${sesc(nm)}”` : 'Save the current colours as a scene'}</div>
      ${ed ? `<div class="pv">Saved<i style="background:${cssGrad(this._cfgCols(st && st.attributes.id))}"></i></div>` : ''}
      <div class="pv">Light now${m.cap.bri ? ` · ${m.cap.bri}%` : ' · off'}<i style="background:${cssGrad(m.cap.prev.filter(Boolean))}"></i></div>
      <input name="nm" type="text" enterkeyhint="done" autocomplete="off" placeholder="${ed ? 'Name' : 'Name this scene'}" maxlength="28">
      ${this._err ? `<div class="er">${sesc(this._err)}</div>` : ''}
      <div class="bt">${ed
        ? `<button class="go" data-a="upd"><ha-icon icon="mdi:palette-swatch-outline"></ha-icon>Use current colours</button><button data-a="ok">Rename only</button><button data-a="cancel">Cancel</button><button class="rm" data-a="del"><ha-icon icon="mdi:delete-outline"></ha-icon>Delete</button>`
        : `<button class="go" data-a="ok"><ha-icon icon="mdi:content-save-outline"></ha-icon>${this._busy ? 'Saving…' : 'Save scene'}</button><button data-a="cancel">Cancel</button>`}</div>
    </div>`;
  }
  getCardSize() { return 5; }
}
if (!customElements.get('bayside-segments')) customElements.define('bayside-segments', BaysideSegments);
}

// ════════════════════════════════════════ Who's away (bayside-away) — details under the map in the Away pop-up  
{
// Config: people: [{ person, name (first name), phone (sensor prefix of the phone's Companion app, e.g. 'sensor.jh_iphone') }],
// car: { name, tracker, fuel, range, updated, tires: [psi sensors] }
const APAL = {
  day: { surf: '#ffffff', tile: '#e4e1d9', text: '#1e1e1e', muted: '#5d5a54', red: '#b5483d', gold: '#c08f22', sh: '#1e1e1e' },
  night: { surf: '#3b3d43', tile: '#45484f', text: '#f3efe7', muted: '#bab6ae', red: '#d26b5f', gold: '#e8b84f', sh: '#151618' },
  halloween: { surf: '#2d2436', tile: '#3a2f45', text: '#f7eee2', muted: '#c4b3cf', red: '#e0731f', gold: '#8cff32', sh: '#0c0910' },
};
const aesc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const since = (t) => { const s = Math.max(0, (Date.now() - new Date(t).getTime()) / 1000);
  if (s < 90) return 'just now'; if (s < 3600) return `${Math.round(s / 60)} min`; if (s < 86400) { const h = Math.floor(s / 3600); const m = Math.round((s % 3600) / 60); return m && h < 6 ? `${h} hr ${m} min` : `${h} hr`; }
  return `${Math.round(s / 86400)} days`; };
const miles = (a, b) => { const R = 3958.8; const r = Math.PI / 180; const dLa = (b[0] - a[0]) * r; const dLo = (b[1] - a[1]) * r;
  const x = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const ACT = { Automotive: ['Driving', 'mdi:car'], Walking: ['Walking', 'mdi:walk'], Running: ['Running', 'mdi:run'], Cycling: ['Cycling', 'mdi:bike'], Stationary: ['Not moving', 'mdi:map-marker'] };
class BaysideAway extends HTMLElement {
  setConfig(c) { this._c = Object.assign({ people: [] }, c || {}); this._key = null; if (!this.shadowRoot) { this.attachShadow({ mode: 'open' }); this.shadowRoot.addEventListener('click', (e) => this._click(e)); } }
  _ids() { const c = this._c; const ids = ['zone.home', 'binary_sensor.dashboard_night', 'input_boolean.halloween_theme'];
    c.people.forEach((p) => { ids.push(p.person); if (p.phone) ['battery_level', 'battery_state', 'activity', 'geocoded_location', 'connection_type', 'ssid', 'audio_output', 'steps'].forEach((k) => ids.push(`${p.phone}_${k}`)); });
    if (c.car) ids.push(c.car.tracker, c.car.fuel, c.car.range, c.car.updated, ...(c.car.tires || [])); return ids.filter(Boolean); }
  set hass(h) { this._h = h; const k = this._ids().map((id) => { const s = h.states[id]; return s ? s.state + (s.attributes.latitude || '') : ''; }).join('|'); if (k !== this._key) { this._key = k; this._render(); }
    clearTimeout(this._t); this._t = setTimeout(() => { this._key = null; this.hass = this._h; }, 60000); }
  _st(id) { return id && this._h.states[id]; }
  // when someone actually left home: their last 'home' state in the past 2 days (passing through other zones doesn't count)
  _left(pid, s) {
    this._lh = this._lh || {}; const k = pid + '|' + s.last_changed; const hit = this._lh[pid];
    if (hit && hit.k === k) return hit.t || s.last_changed;
    if (!hit || hit.k !== k) {
      this._lh[pid] = { k, t: null };
      const end = new Date(); const start = new Date(end.getTime() - 2 * 86400000);
      this._h.callWS({ type: 'history/history_during_period', start_time: start.toISOString(), end_time: end.toISOString(), entity_ids: [pid], minimal_response: true, no_attributes: true })
        .then((r) => { const rows = (r[pid] || []).map((x) => ({ s: x.s != null ? x.s : x.state, t: x.lu != null ? x.lu * 1000 : new Date(x.last_changed || x.last_updated).getTime() }));
          let t = null; for (let i = rows.length - 1; i > 0; i--) { if (rows[i - 1].s === 'home' && rows[i].s !== 'home') { t = rows[i].t; break; } }
          if (this._lh[pid] && this._lh[pid].k === k && t) { this._lh[pid].t = new Date(t).toISOString(); this._render(); } }).catch(() => {});
    }
    return s.last_changed;
  }
  _v(id) { const s = this._st(id); return s && !['unknown', 'unavailable', ''].includes(s.state) ? s.state : null; }
  _click(e) { const b = e.target.closest('[data-more]'); if (b) this.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId: b.dataset.more } })); }
  _where(s) { if (!s) return '—'; if (s.state === 'home') return 'Home'; if (s.state === 'not_home') return 'Away'; const z = Object.values(this._h.states).find((x) => x.entity_id.startsWith('zone.') && x.attributes.friendly_name && x.attributes.friendly_name.trim().toLowerCase() === s.state.trim().toLowerCase()); return (z ? z.attributes.friendly_name : s.state).trim(); }
  _render() {
    if (!this._h) return; const h = this._h; const c = this._c;
    const P = (h.states['input_boolean.halloween_theme'] || {}).state === 'on' ? APAL.halloween : (h.states['binary_sensor.dashboard_night'] || {}).state === 'on' ? APAL.night : APAL.day;
    const maps = (s) => (s && s.attributes.latitude != null ? `https://maps.apple.com/?ll=${s.attributes.latitude},${s.attributes.longitude}` : null);
    const clock = (t) => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(' ', '').toLowerCase();
    const car = c.car && this._st(c.car.tracker);
    const all = c.people.map((p) => ({ p, s: this._st(p.person) })).filter((x) => x.s);
    const away = all.filter((x) => x.s.state !== 'home'); const home = all.filter((x) => x.s.state === 'home');
    const cell = (ic, lab, val, cls) => `<div class="c ${cls || ''}"><small><ha-icon icon="${ic}"></ha-icon>${aesc(lab)}</small><b>${aesc(val == null ? '—' : val)}</b></div>`;
    const card = (o) => `<div class="pc"><div class="hd" data-more="${aesc(o.more)}">
        <div class="av ${o.pic ? '' : 'ic'}" style="${o.pic ? `background-image:url('${aesc(o.pic)}')` : ''}">${o.pic ? '' : `<ha-icon icon="${o.icon}"></ha-icon>`}</div>
        <div class="nm"><b>${aesc(o.name)}</b><span class="st">${o.sicon ? `<ha-icon icon="${o.sicon}"></ha-icon>` : ''}${aesc(o.status)}</span><span class="sb">${aesc(o.sub || '')}</span></div>
        ${o.link ? `<a class="go" href="${aesc(o.link)}" target="_blank" rel="noopener" aria-label="Open in Maps"><ha-icon icon="mdi:directions"></ha-icon></a>` : ''}
      </div><div class="cells">${o.cells.join('')}</div></div>`;
    const cards = away.map(({ p, s }) => {
      const name = p.name || String(s.attributes.friendly_name || '').split(' ')[0]; const ph = p.phone || '';
      const actS = this._st(`${ph}_activity`); const act = this._v(`${ph}_activity`);
      const fresh = actS && Date.now() - new Date(actS.last_updated).getTime() < 5 * 60000; // the phone only reports activity now and then
      const a = act && act !== 'Stationary' && fresh ? ACT[act] : null;
      const geo = this._v(`${ph}_geocoded_location`);
      const town = geo ? (geo.split('\n').find((l) => !/^\d/.test(l)) || '').replace(/ [A-Z]{2} \d{5}(-\d{4})?$/, '').trim() : '';
      const zone = this._where(s); const place = zone !== 'Away' ? zone : town || 'Away';
      const bat = this._v(`${ph}_battery_level`); const bst = this._v(`${ph}_battery_state`); const ssid = this._v(`${ph}_ssid`); const ct = this._v(`${ph}_connection_type`); const audio = this._v(`${ph}_audio_output`);
      const inCar = car && car.state !== 'home' && ((ssid && /hyundai|santa ?fe/i.test(ssid)) || audio === 'CarPlay');
      return card({ more: p.person, pic: s.attributes.entity_picture, icon: 'mdi:account', name, status: a ? `${a[0]} · ${place}` : place, sicon: a ? a[1] : 'mdi:map-marker',
        sub: `Left home at ${clock(this._left(p.person, s))}`, link: maps(s), cells: [
          cell(bst === 'Charging' ? 'mdi:battery-charging' : 'mdi:battery', 'Phone', bat != null ? `${bat}%` : null, bat != null && Number(bat) <= 20 ? 'bad' : ''),
          cell(inCar ? 'mdi:car-connected' : ct === 'Wi-Fi' ? 'mdi:wifi' : 'mdi:signal-cellular-3', 'Connected', inCar ? (c.car.name || 'Car') : ct === 'Wi-Fi' && ssid ? ssid : ct),
          cell('mdi:clock-outline', 'Out for', since(this._left(p.person, s)).replace(' hr ', 'h ').replace(' min', 'm').replace(' hr', 'h'))] });
    });
    if (c.car && car) {
      const fuel = this._v(c.car.fuel); const rng = this._v(c.car.range); const upd = this._v(c.car.updated);
      const tires = (c.car.tires || []).map((t) => Number(this._v(t))).filter((x) => !isNaN(x) && x > 0); const lo = tires.length ? Math.min(...tires) : null;
      const awayC = car.state !== 'home';
      cards.push(card({ more: c.car.tracker, icon: 'mdi:car-side', name: c.car.name || 'Car', status: this._where(car), sicon: awayC ? 'mdi:map-marker' : 'mdi:home',
        sub: upd ? `Updated ${since(upd)} ago` : '', link: awayC ? maps(car) : null, cells: [
          cell('mdi:gas-station', 'Gas', fuel != null ? `${Math.round(fuel)}%` : null, fuel != null && fuel < 20 ? 'bad' : ''),
          cell('mdi:map-marker-distance', 'Range', rng != null ? `${Math.round(rng)} mi` : null),
          cell('mdi:car-tire-alert', 'Tires', lo != null ? `${lo}–${Math.max(...tires)} psi` : null, lo != null && lo < 28 ? 'bad' : '')] }));
    }
    const homeRow = home.length ? `<div class="hm"><em><ha-icon icon="mdi:home"></ha-icon>At home</em><div class="hp">${home.map(({ p, s }) => `<span data-more="${aesc(p.person)}"><i style="${s.attributes.entity_picture ? `background-image:url('${aesc(s.attributes.entity_picture)}')` : ''}"></i><div><b>${aesc(p.name || String(s.attributes.friendly_name || '').split(' ')[0])}</b><small>since ${aesc(clock(s.last_changed))}</small></div></span>`).join('')}</div></div>` : '';
    this.shadowRoot.innerHTML = `<style>
      :host { display:block; padding:2px 8px 8px 2px; font-family: Lexend, var(--paper-font-body1_-_font-family, sans-serif); color:${P.text}; container-type:inline-size; }
      * { box-sizing:border-box; }
      .grid { display:grid; grid-template-columns:1fr; gap:12px; }
      @container (min-width: 640px) { .grid { grid-template-columns:1fr 1fr; } .grid > .map { height:56vh; min-height:380px; max-height:none; } }
      .pc { background:${P.tile}; padding:12px; display:grid; grid-template-rows:auto auto; gap:12px; }
      .hd { display:grid; grid-template-columns:48px minmax(0,1fr) 40px; align-items:center; gap:12px; cursor:pointer; min-height:48px; }
      .av { width:48px; height:48px; background:${P.surf} center/cover no-repeat; display:flex; align-items:center; justify-content:center; box-shadow:3px 3px 0 ${P.sh}; --mdc-icon-size:28px; }
      .nm { min-width:0; display:flex; flex-direction:column; gap:1px; }
      .nm b { font-size:17px; font-weight:800; line-height:1.2; }
      .st { font-size:13px; font-weight:800; color:${P.gold}; display:flex; align-items:center; gap:4px; --mdc-icon-size:15px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      .sb { font-size:11.5px; font-weight:600; color:${P.muted}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      .go { width:40px; height:40px; display:flex; align-items:center; justify-content:center; background:${P.surf}; color:${P.text}; --mdc-icon-size:21px; text-decoration:none; }
      .cells { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:6px; }
      .c { background:${P.surf}; padding:8px 10px 9px; min-width:0; }
      .c small { display:flex; align-items:center; gap:4px; font-size:9.5px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:${P.muted}; --mdc-icon-size:13px; white-space:nowrap; }
      .c b { display:block; margin-top:3px; font-size:15px; font-weight:800; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      .c.bad b, .c.bad small { color:${P.red}; }
      .hm { grid-column:1 / -1; display:flex; flex-direction:column; gap:10px; background:${P.tile}; padding:10px 12px 12px; }
      .hm em { font-style:normal; display:flex; align-items:center; gap:6px; font-size:10.5px; font-weight:800; letter-spacing:.09em; text-transform:uppercase; color:${P.muted}; --mdc-icon-size:15px; }
      .hp { display:grid; grid-template-columns:repeat(auto-fill, minmax(150px, 1fr)); gap:10px 16px; }
      .hm span { display:grid; grid-template-columns:36px minmax(0,1fr); align-items:center; gap:10px; cursor:pointer; min-width:0; }
      .hm span div { display:flex; flex-direction:column; min-width:0; }
      .hm i { width:36px; height:36px; background:${P.surf} center/cover no-repeat; box-shadow:2px 2px 0 ${P.sh}; }
      .hm b { font-size:14.5px; font-weight:800; line-height:1.2; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; } .hm small { font-size:11.5px; font-weight:600; color:${P.muted}; line-height:1.3; }
      .map { grid-column:1 / -1; height:28vh; min-height:190px; max-height:260px; box-shadow:6px 6px 0 ${P.sh}; margin:0 4px 6px 0; background:${P.tile}; overflow:hidden; }
      .map > * { display:block; height:100%; --ha-card-border-radius:0; --ha-card-box-shadow:none; --ha-card-border-width:0; }
    </style><div class="grid">${c.map ? '<div class="map"></div>' : ''}${homeRow}${cards.join('')}</div>`;
    if (c.map) this._mountMap();
  }
  // the map is a regular HA map card, kept alive between re-renders and sized by this card
  async _mountMap() {
    const box = this.shadowRoot.querySelector('.map'); if (!box) return;
    if (!this._map) {
      if (this._mapLoading) return; this._mapLoading = true;
      const helpers = await window.loadCardHelpers();
      this._map = helpers.createCardElement(Object.assign({ type: 'map', theme_mode: 'auto' }, this._c.map));
      this._mapLoading = false;
    }
    this._map.hass = this._h;
    const b = this.shadowRoot.querySelector('.map'); if (b && this._map.parentNode !== b) b.appendChild(this._map);
    if (!this._mapStyled) {
      this._mapStyled = true;
      const fix = () => { const r = this._map.shadowRoot; if (!r) return setTimeout(fix, 200);
        const st = document.createElement('style'); st.textContent = 'ha-card, #root, ha-map { height:100% !important; padding-bottom:0 !important; border-radius:0 !important; }'; r.appendChild(st); };
      fix();
    }
  }
  getCardSize() { return 6; }
}
if (!customElements.get('bayside-away')) customElements.define('bayside-away', BaysideAway);
}

// ════════════════════════════════════════ Cast dashboard extras: Halloween palette, clock, calendar and recipe touches (cast-clock)
{
// Seasonal palette override for the cast panels (music, recipes, weather).
// Active while input_boolean.halloween_theme is on.
(() => {
  const HW = { bg: '#211a29', tile: '#3a2f45', text: '#f7eee2', muted: '#c4b3cf', red: '#e0731f', gold: '#8cff32', sh: '#0c0910', line: 'rgba(255,255,255,0.18)', rain: '#7fb2e5' };
  ['cast-music-panel', 'cast-recipe-panel', 'cast-weather-panel'].forEach((tag) => {
    customElements.whenDefined(tag).then(() => {
      const C = customElements.get(tag);
      if (!C || C.prototype.__hw) return;
      const orig = C.prototype._pal;
      C.prototype._pal = function () {
        const h = this._h && this._h.states['input_boolean.halloween_theme'];
        if (h && h.state === 'on') { const base = orig.call(this); return Object.assign({}, base, HW); }
        return orig.call(this);
      };
      C.prototype.__hw = true;
    });
  });
})();

// Music panel tweaks:
// - room around the speaker grid so the selected tile's lifted border and hard shadow are not clipped
// - no speakers / hide buttons on the home-screen player (tap the artwork to open the panel, swipe to hide)
// - home-screen player: top of the artwork lines up with the top of the Vacuum tab, the player
//   fills down to the bottom of the screen, and the artwork shrinks when the title needs two lines
// - minus / plus buttons either side of the volume slider (5% steps)
(() => {
  const TAB_TOP = (h) => h / 2 - 230; // same as the right-edge tabs: top: calc(50% - 230px)
  const BOTTOM_GAP = 18;
  const FIX = '.grid { padding: 10px 16px 16px 10px; } .right { overflow: visible !important; } .ctrls button.spk { display: none !important; }'
    + ' :host([compact]) .media { justify-content: flex-start !important; box-sizing: border-box; }'
    + ' :host([compact]) .art { flex: 1 1 0 !important; min-height: 0 !important; height: auto !important; width: auto !important; max-width: 100% !important; aspect-ratio: 1 / 1; }'
    + ' :host([compact]) .where { margin-top: 14px !important; }'
    + ' .vol { gap: 10px !important; } .vol .vb { flex: 0 0 auto; width: 42px; height: 42px; border-radius: 50%; background: var(--tile); color: var(--text); display: flex; align-items: center; justify-content: center; --mdc-icon-size: 24px; padding: 0; }'
    + ' .vol .vb:active { background: var(--gold); color: #1e1e1e; } :host([compact]) .vol .vn { display: none; }';
  const apply = (el) => {
    const r = el.shadowRoot;
    if (!r) return;
    if (!r.getElementById('fx')) { const s = document.createElement('style'); s.id = 'fx'; s.textContent = FIX; r.appendChild(s); }
    const vol = r.querySelector('.vol');
    if (vol && !vol.querySelector('.vb') && el._main) {
      const ent = el._main();
      const range = vol.querySelector('input[type=range]');
      const mk = (act, icon) => { const b = document.createElement('button'); b.className = 'vb'; b.dataset.act = act; b.dataset.ent = ent; b.innerHTML = `<ha-icon icon="${icon}"></ha-icon>`; return b; };
      if (range) { range.before(mk('vdn', 'mdi:minus')); range.after(mk('vup', 'mdi:plus')); }
    }
  };
  const place = (el) => {
    const compact = el._c && (el._c.mode || 'full') !== 'full';
    el.toggleAttribute('compact', !!compact);
    if (!compact || !el.isConnected) return;
    const media = el.shadowRoot && el.shadowRoot.querySelector('.media');
    if (!media) return;
    const H = window.innerHeight;
    const target = TAB_TOP(H);
    const prev = el.__dy || 0;
    const top = el.getBoundingClientRect().top - prev; // position without our shift
    if (!top && !el.getBoundingClientRect().height) return;
    const dy = Math.round(target - top);
    if (dy !== prev) { el.style.transform = `translateY(${dy}px)`; el.__dy = dy; }
    const h = Math.max(240, Math.round(H - target - BOTTOM_GAP));
    if (media.style.height !== h + 'px') media.style.height = h + 'px';
  };
  customElements.whenDefined('cast-music-panel').then(() => {
    const C = customElements.get('cast-music-panel');
    if (!C || C.prototype.__fx) return;
    const orig = C.prototype._render;
    C.prototype._render = function () {
      orig.call(this); apply(this); place(this);
      if (!this.__fxr) { this.__fxr = true; window.addEventListener('resize', () => place(this)); requestAnimationFrame(() => place(this)); setTimeout(() => place(this), 600); }
    };
    C.prototype.__fx = true;
    const walk = (root) => root.querySelectorAll('*').forEach((n) => { if (n.tagName === 'CAST-MUSIC-PANEL') { apply(n); place(n); } if (n.shadowRoot) walk(n.shadowRoot); });
    try { walk(document); } catch (e) {}
  });
})();

// Week planner calendar: show "72°" instead of "72 °F" next to each day, plus rain line items.
(() => {
  const fix = (root) => {
    root.querySelectorAll('.temperature span').forEach((s) => {
      const w = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
      let n; while ((n = w.nextNode())) { if (/\s*°[FC]/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/\s*°[FC]/g, '°'); }
    });
  };
  // Rain line item at the top of each day that has a >=30% chance of rain (from input_text.rain_days,
  // written hourly by automation.rain_outlook_rain_cover_alert): {"YYYY-MM-DD": [firstHour, lastHour, peak%]}
  const fmtH = (h) => { h = ((h % 24) + 24) % 24; return (h % 12 || 12) + (h < 12 ? ' AM' : ' PM'); };
  const rain = (r) => {
    const h = document.querySelector('home-assistant'); const st = h && h.hass && h.hass.states['input_text.rain_days'];
    let days = {}; try { days = JSON.parse(st ? st.state : '{}') || {}; } catch (e) {}
    r.querySelectorAll('.day').forEach((d) => {
      const key = `${d.dataset.year}-${String(d.dataset.month).padStart(2, '0')}-${String(d.dataset.date).padStart(2, '0')}`;
      const v = days[key], ev = d.querySelector('.events'); if (!ev) return;
      let el = ev.querySelector(':scope > .rainx');
      if (!v) { if (el) el.remove(); return; }
      const time = v[0] <= 0 && v[1] >= 23 ? 'All day' : v[0] === v[1] ? fmtH(v[0]) : `${fmtH(v[0])} – ${fmtH(v[1] + 1)}`;
      const sig = time + v[2];
      if (el && el.dataset.sig === sig && ev.firstElementChild === el) return;
      if (!el) { el = document.createElement('div'); el.className = 'event rainx'; el.style.setProperty('--border-color', '#5b9bd5'); }
      el.dataset.sig = sig;
      el.innerHTML = `<div class="inner"><div class="time">${time}</div><div class="title" style="display:flex;align-items:center;gap:8px;"><ha-icon icon="mdi:umbrella" style="--mdc-icon-size:26px;color:#5b9bd5;display:flex"></ha-icon>Rain · ${v[2]}%</div></div>`;
      ev.insertBefore(el, ev.firstChild);
    });
  };
  const roots = new Set();
  // Quiet days (2 events or fewer): fill the empty space under the events with that day's forecast.
  const ICO = 'https://bmcdn.nl/assets/weather-icons/v2.0/fill/';
  const ICOMAP = { 'clear-night': 'clear-night', cloudy: 'cloudy', exceptional: 'not-available', fog: 'fog-day', hail: 'hail', lightning: 'thunderstorms', 'lightning-rainy': 'thunderstorms-rain', partlycloudy: 'partly-cloudy-day', pouring: 'extreme-rain', rainy: 'rain', snowy: 'snow', 'snowy-rainy': 'sleet', sunny: 'clear-day', windy: 'wind', 'windy-variant': 'wind' };
  const COND = { 'clear-night': 'Clear', cloudy: 'Cloudy', exceptional: 'Unusual', fog: 'Foggy', hail: 'Hail', lightning: 'Lightning', 'lightning-rainy': 'Storms', partlycloudy: 'Partly cloudy', pouring: 'Heavy rain', rainy: 'Rain', snowy: 'Snow', 'snowy-rainy': 'Sleet', sunny: 'Sunny', windy: 'Windy', 'windy-variant': 'Windy' };
  let daily = null; let hourly = null; let subs = false;
  const subDaily = () => {
    const h = document.querySelector('home-assistant'); const hs = h && h.hass; if (subs || !hs || !hs.connection) return;
    subs = true;
    hs.connection.subscribeMessage((m) => { daily = (m && m.forecast) || []; roots.forEach((r) => fill(r)); }, { type: 'weather/subscribe_forecast', entity_id: 'weather.forecast_home', forecast_type: 'daily' });
    hs.connection.subscribeMessage((m) => { hourly = (m && m.forecast) || []; roots.forEach((r) => fill(r)); }, { type: 'weather/subscribe_forecast', entity_id: 'weather.pirateweather', forecast_type: 'hourly' });
  };
  const tm = (iso) => { if (!iso) return ''; const d = new Date(iso); let h = d.getHours(); const m = String(d.getMinutes()).padStart(2, '0'); return (h % 12 || 12) + ':' + m + (h < 12 ? 'a' : 'p'); };
  const ymd = (t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  const HOURS = [8, 11, 14, 17, 20];
  const hl = (h) => (h % 12 || 12) + (h < 12 ? 'a' : 'p');
  // Quiet days (2 events or fewer): a kid fun card rising from the bottom of the screen — jokes and animal facts, new ones every 2 minutes.
  const FUN = [
    ['j', 'What do you call a sleeping dinosaur?', 'A dino-snore!'],
    ['f', 'Octopuses have three hearts and blue blood.'],
    ['j', 'Why did the cookie go to the doctor?', 'It felt crummy.'],
    ['f', 'A group of flamingos is called a flamboyance.'],
    ['j', 'What do you call a bear with no teeth?', 'A gummy bear!'],
    ['f', 'Sea otters hold hands while they sleep so they don\'t drift apart.'],
    ['j', 'Why are fish so smart?', 'They live in schools.'],
    ['f', 'A snail can sleep for three years.'],
    ['j', 'What do you call a cow with no legs?', 'Ground beef!'],
    ['f', 'Cows have best friends and get sad when they\'re apart.'],
    ['j', 'Why did the banana go to the doctor?', 'It wasn\'t peeling well.'],
    ['f', 'A blue whale\'s heart is as big as a small car.'],
    ['j', 'What has ears but cannot hear?', 'A cornfield!'],
    ['f', 'Kangaroos can\'t walk backwards.'],
    ['j', 'Why can\'t a T. rex clap?', 'Its arms are too short!'],
    ['f', 'Butterflies taste with their feet.'],
    ['j', 'What do you call a dog magician?', 'A labracadabrador!'],
    ['f', 'Elephants are the only animals that can\'t jump.'],
    ['j', 'Why did the teddy bear skip dessert?', 'It was already stuffed.'],
    ['f', 'A shrimp\'s heart is in its head.'],
    ['j', 'What do you call a fish with no eyes?', 'A fsh!'],
    ['f', 'Penguins give pebbles to the penguin they like.'],
    ['j', 'How do you make an octopus laugh?', 'With ten-tickles!'],
    ['f', 'Sloths can hold their breath longer than dolphins.'],
    ['j', 'Why did the scarecrow win an award?', 'He was outstanding in his field.'],
    ['f', 'Hummingbirds are the only birds that can fly backwards.'],
    ['j', 'What does a cloud wear under its shorts?', 'Thunderwear!'],
    ['f', 'A cheetah can go from 0 to 60 mph in three seconds.'],
    ['j', 'What did the ocean say to the beach?', 'Nothing, it just waved.'],
    ['f', 'Dolphins give each other names using whistles.'],
    ['j', 'Why do bees have sticky hair?', 'They use honeycombs!'],
    ['f', 'A giraffe\'s tongue is purple and as long as your arm.'],
    ['j', 'What kind of tree fits in your hand?', 'A palm tree!'],
    ['f', 'Owls can turn their heads almost all the way around.'],
    ['j', 'What do you call a pig that does karate?', 'A pork chop!'],
    ['f', 'Starfish don\'t have brains — or blood.'],
    ['j', 'Why did the egg hide?', 'It was a little chicken.'],
    ['f', 'Frogs drink water through their skin.'],
    ['j', 'What do you call cheese that isn\'t yours?', 'Nacho cheese!'],
    ['f', 'A tiger\'s skin is striped, not just its fur.'],
    ['j', 'What\'s a shark\'s favorite sandwich?', 'Peanut butter and jellyfish!'],
    ['f', 'Pelicans can hold 3 gallons of water in their beaks.'],
    ['j', 'Why did the math book look sad?', 'It had too many problems.'],
    ['f', 'Gray whales swim down the California coast every winter on their way to Mexico.'],
    ['j', 'What do you call a sleeping bull?', 'A bulldozer!'],
    ['f', 'Koalas sleep up to 22 hours a day.'],
    ['j', 'Where do sheep get haircuts?', 'At the baa-baa shop!'],
    ['f', 'An ostrich\'s eye is bigger than its brain.'],
    ['j', 'What did one plate say to the other?', 'Dinner is on me!'],
    ['f', 'Bats always turn left when they fly out of a cave.'],
  ];
  // Quiet stretch on the calendar: a solid bar slides up from the bottom of the screen (like the timer drops from the top)
  // into the empty space under the events, cycling through a few bits of house info every 10 seconds.
  const nth = (y, m, wd, n) => { const d = new Date(y, m, 1); d.setDate(1 + ((wd - d.getDay() + 7) % 7) + (n - 1) * 7); return d; };
  const HOL = (y) => [[new Date(y, 0, 1), 'New Year\'s Day', 'mdi:party-popper'], [new Date(y, 1, 14), 'Valentine\'s Day', 'mdi:heart'], [new Date(y, 2, 17), 'St. Patrick\'s Day', 'mdi:clover'],
    [new Date(y, 6, 4), 'the Fourth of July', 'mdi:firework'], [new Date(y, 9, 31), 'Halloween', 'mdi:halloween'], [nth(y, 10, 4, 4), 'Thanksgiving', 'mdi:turkey'], [new Date(y, 11, 25), 'Christmas', 'mdi:pine-tree']];
  const LISTS = [['todo.grocery', 'Grocery'], ['todo.costco', 'Costco'], ['todo.target', 'Target'], ['todo.tjs', 'Trader Joe\'s']];
  const slides = (hs) => {
    const out = []; const now = new Date(); const t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    HOL(now.getFullYear()).concat(HOL(now.getFullYear() + 1)).filter((h) => h[0] > t0).sort((a, b) => a[0] - b[0]).slice(0, 2).forEach((up) => {
      const n = Math.round((up[0] - t0) / 864e5); out.push({ i: up[2], k: 'Countdown', v: n === 1 ? 'Tomorrow' : `${n} days`, s: n === 1 ? `is ${up[1]}` : `until ${up[1]}` }); });
    void LISTS;
    const sun = hs.states['sun.sun'];
    if (sun) { const up2 = sun.state === 'above_horizon'; const t = new Date(up2 ? sun.attributes.next_setting : sun.attributes.next_rising);
      const s = t.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); out.push({ i: up2 ? 'mdi:weather-sunset-down' : 'mdi:weather-sunset-up', k: up2 ? 'Sunset' : 'Sunrise', v: s.replace(/\s?[AP]M$/i, ''), s: up2 ? 'tonight' : (t.getDate() === now.getDate() ? 'this morning' : 'tomorrow morning') }); }
    const ye = new Date(now.getFullYear() + 1, 0, 1); const left = Math.round((ye - t0) / 864e5) - 1;
    out.push({ i: 'mdi:calendar-range', k: `${now.getFullYear()}`, v: `${left} days`, s: `left in the year` });
    return out;
  };
  let bn = null; let bi = 0;
  const bdraw = () => {
    const hs = document.querySelector('home-assistant').hass; if (!bn || !hs) return;
    const ss = slides(hs); if (!ss.length) return; const x = ss[bi % ss.length];
    const sig = JSON.stringify(x); if (bn.dataset.sig === sig) return; bn.dataset.sig = sig;
    const body = bn.querySelector('.b');
    body.classList.remove('in'); void body.offsetWidth;
    body.innerHTML = `<ha-icon icon="${x.i}"></ha-icon><div class="t"><div class="k">${x.k}</div><div class="v">${x.v}<span class="s">${x.s}</span></div></div>`;
    body.classList.add('in');
  };
  // Days with nothing on the calendar get a silly all-day entry instead of "No events" (same one all day, picked from the date).
  const LAZY = ['Do absolutely nothing', 'Be lazy all day', 'Pajamas: all day', 'Professional couch testing', 'Nap (championship round)', 'Build a blanket fort', 'Snack o\'clock, all day',
    'Stare at the ocean', 'Nothing. Glorious nothing.', 'Pancakes, then chaos', 'Find the TV remote', 'Hide from responsibilities', 'Beach? Maybe. Nap? Definitely.',
    'Leftovers & loafing', 'Official do-nothing day', 'Couch potato practice', 'Absolutely no plans', 'Wear sweatpants, ignore emails', 'Lounge like a sea lion', 'Dance party in the kitchen'];
  const fill = (r) => {
    r.querySelectorAll('.dayfx, #cast-banner').forEach((e) => e.remove());
    r.querySelectorAll('.day').forEach((d) => {
      const ev = d.querySelector('.events'); if (!ev) return;
      const n = ev.querySelectorAll(':scope > .event:not(.rainx):not(.funx)').length;
      let el = ev.querySelector(':scope > .funx'); const none = ev.querySelector(':scope > .none');
      if (n) { if (el) el.remove(); if (none) none.style.display = ''; return; }
      const key = `${d.dataset.year}-${d.dataset.month}-${d.dataset.date}`; let h = 7; for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
      const t = LAZY[h % LAZY.length];
      if (none && none.style.display !== 'none') none.style.display = 'none';
      if (el && el.dataset.sig === t) return;
      if (!el) { el = document.createElement('div'); el.className = 'event funx'; el.style.setProperty('--border-color', '#a7b59a'); ev.appendChild(el); }
      el.dataset.sig = t;
      el.innerHTML = `<div class="inner"><div class="time">All day</div><div class="title">${t}</div></div>`;
    });
  };
  // eslint-disable-next-line no-unused-vars
  const fillBanner = (r) => {
    r.querySelectorAll('.dayfx').forEach((e) => e.remove());
    const card = r.querySelector('ha-card'); if (!card || !location.pathname.endsWith('/purple-sage-wide')) { if (bn) bn.style.display = 'none'; return; }
    const cr = card.getBoundingClientRect(); if (!cr.width || !card.isConnected) return;
    const H = 150;
    if (!bn) {
      bn = document.createElement('div'); bn.id = 'cast-banner';
      bn.innerHTML = `<style>
          #cast-banner { position:absolute; z-index:3; box-sizing:border-box; height:${H}px; padding:0 40px; width:max-content; min-width:560px; justify-content:center; transform:translateX(-50%); display:flex; align-items:center; background:var(--bn-bg); color:#1e1e1e; font-family:Lexend, sans-serif; box-shadow:0 -12px 16px -10px rgba(0,0,0,.40); animation:bnup .4s ease-out; }
          @keyframes bnup { from { transform:translate(-50%,100%); } to { transform:translate(-50%,0); } }
          #cast-banner .b { display:flex; align-items:center; gap:22px; --mdc-icon-size:64px; }
          #cast-banner .b ha-icon { opacity:.8; }
          #cast-banner .b.in { animation:bnin .5s ease-out; }
          @keyframes bnin { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:none; } }
          #cast-banner .k { font-size:15px; font-weight:800; letter-spacing:.1em; text-transform:uppercase; opacity:.75; }
          #cast-banner .v { font-size:60px; font-weight:700; letter-spacing:-.02em; line-height:1.05; white-space:nowrap; }
          #cast-banner .s { font-size:24px; font-weight:600; letter-spacing:0; margin-left:14px; opacity:.75; }
        </style><div class="b"></div>`;
      setInterval(() => { bi++; bdraw(); }, 10000);
    }
    // Sits in the card, below the day columns, pushed down so its bottom meets the bottom of the screen.
    const host = r.querySelector('.card-content') || card;
    if (bn.parentNode !== host) host.appendChild(bn);
    if (card.style.getPropertyValue('overflow') !== 'visible') card.style.setProperty('overflow', 'visible', 'important');
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    // Span the widest run of side-by-side days whose events end above the bar.
    const lim = window.innerHeight - H - 24; let best = null; let run = null;
    r.querySelectorAll('.day').forEach((d) => {
      const ev = d.querySelector('.events'); const dr = d.getBoundingClientRect();
      if (ev && ev.getBoundingClientRect().bottom < lim) { run = run ? { l: run.l, r: dr.right } : { l: dr.left, r: dr.right }; if (!best || run.r - run.l > best.r - best.l) best = run; }
      else run = null;
    });
    if (!best || best.r - best.l < 480) { bn.style.display = 'none'; return; }
    const hr = host.getBoundingClientRect();
    // Content-width bar (like the timer), centred under the quiet days.
    const pos = [Math.round((best.l + best.r) / 2 - hr.left), Math.round(window.innerHeight - H - hr.top)];
    if (bn.style.left !== pos[0] + 'px') bn.style.left = pos[0] + 'px';
    if (bn.style.top !== pos[1] + 'px') bn.style.top = pos[1] + 'px';
    bn.style.maxWidth = Math.round(best.r - best.l) + 'px';
    const hs0 = document.querySelector('home-assistant').hass; const on = (id) => hs0 && hs0.states[id] && hs0.states[id].state === 'on';
    const bg = on('input_boolean.halloween_theme') ? '#8cff32' : on('binary_sensor.dashboard_night') ? '#93a582' : '#a7b59a'; // same sage as the timer
    bn.style.setProperty('--bn-bg', bg);
    if (bn.style.display === 'none') { bn.style.display = ''; bn.style.animation = 'none'; void bn.offsetWidth; bn.style.animation = ''; }
    bdraw();
  };
  // eslint-disable-next-line no-unused-vars
  const fillFun = (r) => {
    const card = r.querySelector('ha-card');
    const now = Date.now(); const slot = Math.floor(now / 120000);
    let k = 0;
    r.querySelectorAll('.day').forEach((d) => {
      const ev = d.querySelector('.events'); if (!ev) return;
      const n = ev.querySelectorAll(':scope > .event:not(.rainx)').length;
      let el = d.querySelector(':scope > .dayfx'); const col = k++;
      if (n > 2) { if (el) el.remove(); return; }
      const it = FUN[((slot * 7) + col * 13) % FUN.length]; const joke = it[0] === 'j';
      const sig = it[1];
      if (!el || el.dataset.sig !== sig) {
        if (!el) { el = document.createElement('div'); el.className = 'dayfx'; d.appendChild(el); }
        el.dataset.sig = sig;
        el.innerHTML = `<style>
            .dayfx { box-sizing:border-box; height:236px; padding:16px 16px 14px; background:color-mix(in srgb, currentColor 8%, transparent); border-radius:6px 6px 0 0; color:var(--d-text, inherit); font-family:Lexend, sans-serif; display:flex; flex-direction:column; gap:10px; overflow:hidden; }
            .dayfx .k { display:flex; align-items:center; gap:6px; font-size:13px; font-weight:800; letter-spacing:.12em; text-transform:uppercase; color:var(--fx-acc); --mdc-icon-size:20px; }
            .dayfx .q { font-size:21px; font-weight:700; line-height:1.25; }
            .dayfx .a { font-size:20px; font-weight:800; line-height:1.25; color:var(--fx-acc); opacity:0; transform:translateY(6px); animation:fxrv .6s ease-out 6s forwards; }
            @keyframes fxrv { to { opacity:1; transform:none; } }
          </style>
          <div class="k"><ha-icon icon="${joke ? 'mdi:emoticon-lol-outline' : 'mdi:paw'}"></ha-icon>${joke ? 'Joke' : 'Animal fact'}</div>
          <div class="q">${it[1]}</div>${joke ? `<div class="a">${it[2]}</div>` : ''}`;
        el.style.setProperty('--fx-acc', joke ? '#c0392b' : '#3f8f7a');
      }
      // A tab rising from the bottom edge of the screen, so the cards line up across days; hide if the events leave no room.
      if (card && card.style.getPropertyValue('overflow') !== 'visible') card.style.setProperty('overflow', 'visible', 'important');
      el.style.display = ''; const cur = parseFloat(el.style.marginTop) || 0; const top0 = el.getBoundingClientRect().top - cur;
      const mt = Math.floor(window.innerHeight - 236 - top0);
      if (mt < 10) { el.style.display = 'none'; el.style.marginTop = '0px'; }
      else { const v = mt + 'px'; if (el.style.marginTop !== v) el.style.marginTop = v; }
    });
  };
  // eslint-disable-next-line no-unused-vars
  const fillWx = (r) => {
    subDaily(); if (!daily) return;
    const card = r.querySelector('ha-card'); const cb = card ? card.getBoundingClientRect().bottom : 0;
    const now = new Date();
    const evs = r.querySelector('.event:not(.rainx)'); const bg = evs ? getComputedStyle(evs).backgroundColor : 'rgba(255,255,255,.9)';
    r.querySelectorAll('.day').forEach((d) => {
      const ev = d.querySelector('.events'); if (!ev) return;
      const n = ev.querySelectorAll(':scope > .event:not(.rainx)').length;
      const key = `${d.dataset.year}-${String(d.dataset.month).padStart(2, '0')}-${String(d.dataset.date).padStart(2, '0')}`;
      let el = d.querySelector(':scope > .dayfx');
      // Today: the next five 2-hour slots. Other days: 8a, 11a, 2p, 5p, 8p. Always five rows, so every box is the same height.
      let hrs;
      if (key === ymd(now)) { const h0 = new Date(now); h0.setMinutes(0, 0, 0); hrs = (hourly || []).filter((x) => { const t = new Date(x.datetime); return t > h0 && Math.round((t - h0) / 3600e3) % 2 === 1; }).slice(0, 5); }
      else hrs = (hourly || []).filter((x) => { const t = new Date(x.datetime); return ymd(t) === key && HOURS.includes(t.getHours()); });
      if (n > 2 || hrs.length < 5) { if (el) el.remove(); return; }
      const hrow = hrs.map((x) => { const t = new Date(x.datetime); const hh = t.getHours(); const p = Math.round(x.precipitation_probability || 0); const night = hh >= 18 || hh < 6;
        const ic = night && x.condition === 'partlycloudy' ? 'partly-cloudy-night' : night && x.condition === 'sunny' ? 'clear-night' : (ICOMAP[x.condition] || 'not-available');
        return `<div class="h"><span class="hh">${hl(hh)}</span><img src="${ICO}${ic}.svg" alt=""><b>${Math.round(x.temperature)}°</b><span class="hp">${p >= 20 ? '☂ ' + p + '%' : ''}</span></div>`; }).join('');
      const sig = [bg, hrow].join('|');
      if (!el || el.dataset.sig !== sig) {
        if (!el) { el = document.createElement('div'); el.className = 'dayfx'; d.appendChild(el); }
        el.dataset.sig = sig;
        el.innerHTML = `<style>
            .dayfx { box-sizing:border-box; height:236px; padding:12px 14px 14px; background:color-mix(in srgb, currentColor 8%, transparent); border-radius:6px 6px 0 0; color:var(--d-text, inherit); font-family:Lexend, sans-serif; display:flex; flex-direction:column; justify-content:space-between; }
            .dayfx .h { display:grid; grid-template-columns:38px 36px 1fr auto; align-items:center; gap:8px; font-size:19px; height:40px; }
            .dayfx .h img { width:36px; height:36px; }
            .dayfx .h b { font-weight:700; }
            .dayfx .hh { font-size:16px; font-weight:600; color:var(--d-muted, inherit); opacity:.75; }
            .dayfx .hp { font-size:14px; font-weight:700; color:#5b9bd5; }
          </style>${hrow}`;
      }
      el.style.setProperty('--fx-bg', bg);
      // A tab rising from the bottom edge of the screen, so the boxes line up across days; hide if the events leave no room.
      el.style.display = ''; const cur = parseFloat(el.style.marginTop) || 0; const top0 = el.getBoundingClientRect().top - cur;
      if (card && card.style.getPropertyValue('overflow') !== 'visible') card.style.setProperty('overflow', 'visible', 'important');
      const mt = Math.floor(window.innerHeight - 236 - top0);
      if (mt < 10) { el.style.display = 'none'; el.style.marginTop = '0px'; }
      else { el.style.display = ''; const v = mt + 'px'; if (el.style.marginTop !== v) el.style.marginTop = v; }
    });
  };
  // eslint-disable-next-line no-unused-vars
  const fillOld = (r) => {
    subDaily(); if (!daily) return;
    const hs = document.querySelector('home-assistant').hass; const sun = hs && hs.states['sun.sun'];
    const card = r.querySelector('ha-card'); const cb = card ? card.getBoundingClientRect().bottom : 0;
    const now = new Date();
    r.querySelectorAll('.day').forEach((d) => {
      const ev = d.querySelector('.events'); if (!ev) return;
      const n = ev.querySelectorAll(':scope > .event:not(.rainx)').length;
      const key = `${d.dataset.year}-${String(d.dataset.month).padStart(2, '0')}-${String(d.dataset.date).padStart(2, '0')}`;
      const f = daily.find((x) => ymd(new Date(x.datetime)) === key);
      let el = d.querySelector(':scope > .dayfx');
      if (n > 2 || !f) { if (el) el.remove(); return; }
      const today = key === ymd(now);
      const rainP = f.precipitation_probability != null ? Math.round(f.precipitation_probability) : null;
      const wind = f.wind_speed != null ? Math.round(f.wind_speed) : null;
      const hrs = (hourly || []).filter((x) => { const t = new Date(x.datetime); return ymd(t) === key && HOURS.includes(t.getHours()) && t > new Date(now.getTime() - 3600e3); });
      const hrow = hrs.map((x) => { const t = new Date(x.datetime); const p = Math.round(x.precipitation_probability || 0);
        return `<div class="h"><span class="hh">${hl(t.getHours())}</span><img src="${ICO}${(t.getHours() >= 18 || t.getHours() < 6) && x.condition === 'partlycloudy' ? 'partly-cloudy-night' : x.condition === 'sunny' && t.getHours() >= 18 ? 'clear-night' : (ICOMAP[x.condition] || 'not-available')}.svg" alt=""><b>${Math.round(x.temperature)}°</b><span class="hp">${p >= 20 ? '☂ ' + p + '%' : ''}</span></div>`; }).join('');
      const sunRow = today && sun ? `<div class="r"><span><b>↑</b> ${tm(sun.attributes.next_rising)}</span><span><b>↓</b> ${tm(sun.attributes.next_setting)}</span></div>` : '';
      const sig = [f.condition, f.temperature, f.templow, rainP, wind, n, sunRow, hrow].join('|');
      if (!el || el.dataset.sig !== sig) {
        if (!el) { el = document.createElement('div'); el.className = 'dayfx'; d.appendChild(el); }
        el.dataset.sig = sig;
        el.innerHTML = `<style>
            .dayfx { box-sizing:border-box; margin:12px 0 4px; padding:10px 12px; border:1px solid var(--d-border, rgba(0,0,0,.15)); color:var(--d-text, inherit); font-family:Lexend, sans-serif; display:flex; flex-direction:column; align-items:stretch; justify-content:space-evenly; gap:8px; text-align:center; }
            .dayfx .top { display:flex; flex-direction:column; align-items:center; gap:2px; }
            .dayfx .top img { width:84px; height:84px; margin:-8px 0 -8px; }
            .dayfx .c { font-size:18px; font-weight:700; }
            .dayfx .t { font-size:30px; font-weight:800; letter-spacing:-.02em; line-height:1.1; }
            .dayfx .t small { font-size:22px; font-weight:600; color:var(--d-muted, inherit); margin-left:6px; }
            .dayfx .hs { display:flex; flex-direction:column; gap:2px; border-top:1px solid var(--d-border, rgba(0,0,0,.15)); border-bottom:1px solid var(--d-border, rgba(0,0,0,.15)); padding:6px 0; }
            .dayfx .h { display:grid; grid-template-columns:36px 32px 1fr auto; align-items:center; gap:6px; font-size:17px; text-align:left; height:32px; }
            .dayfx .h img { width:32px; height:32px; }
            .dayfx .hh { font-weight:700; color:var(--d-muted, inherit); }
            .dayfx .hp { font-size:14px; font-weight:700; color:#5b9bd5; }
            .dayfx .r { display:flex; gap:16px; justify-content:center; font-size:16px; font-weight:600; color:var(--d-muted, inherit); }
            .dayfx .r b { color:var(--d-text, inherit); }
          </style>
          <div class="top"><img src="${ICO}${ICOMAP[f.condition] || 'not-available'}.svg" alt="">
          <div class="c">${COND[f.condition] || f.condition || ''}</div>
          <div class="t">${f.temperature != null ? Math.round(f.temperature) + '°' : ''}${f.templow != null ? `<small>${Math.round(f.templow)}°</small>` : ''}</div></div>
          ${hrow ? `<div class="hs">${hrow}</div>` : ''}
          <div class="r">${rainP != null ? `<span>☂ ${rainP}%</span>` : ''}${wind != null ? `<span>≋ ${wind} mph</span>` : ''}</div>
          ${sunRow}`;
      }
      // Stretch the forecast down to the bottom of the calendar so quiet days don't look empty.
      if (cb) { const want = Math.max(0, Math.floor(cb - el.getBoundingClientRect().top - 16)); const mh = want + 'px'; if (el.style.minHeight !== mh) el.style.minHeight = mh; }
    });
  };
  const hook = (el) => {
    const r = el.shadowRoot; if (!r || el.__unitHook) return;
    el.__unitHook = true; roots.add(r); fix(r); rain(r); fill(r);
    let busy = false;
    new MutationObserver(() => { if (busy) return; busy = true; fix(r); rain(r); fill(r); busy = false; }).observe(r, { subtree: true, childList: true, characterData: true });
  };
  setInterval(() => roots.forEach((r) => { rain(r); fill(r); }), 60000);
  const scan = () => {
    const walk = (root) => root.querySelectorAll('*').forEach((n) => { if (n.tagName === 'WEEK-PLANNER-CARD') hook(n); if (n.shadowRoot) walk(n.shadowRoot); });
    try { walk(document); } catch (e) {}
  };
  customElements.whenDefined('week-planner-card').then(() => { scan(); setInterval(scan, 5000); });
})();

// Simple Lexend clock for the cast dashboard: h:mm, updates every few seconds.
class CastClock extends HTMLElement {
  setConfig(c) { this._c = Object.assign({ size: '165px', weight: 700, color: 'var(--d-text, inherit)', font: 'Lexend, sans-serif', line_height: '1', letter_spacing: '-0.03em' }, c || {}); this._draw(); }
  set hass(h) { this._h = h; }
  getCardSize() { return 3; }
  connectedCallback() { this._draw(); this._t = setInterval(() => this._tick(), 5000); }
  disconnectedCallback() { clearInterval(this._t); }
  _draw() {
    if (!this._c) return;
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    const c = this._c;
    this.shadowRoot.innerHTML = `<style>:host{display:block}.t{font-family:${c.font};font-size:${c.size};font-weight:${c.weight};color:${c.color};line-height:${c.line_height};letter-spacing:${c.letter_spacing};white-space:nowrap;font-variant-numeric:tabular-nums}</style><div class="t"></div>`;
    this._tick();
  }
  _tick() {
    const el = this.shadowRoot && this.shadowRoot.querySelector('.t'); if (!el) return;
    const d = new Date(); let h = d.getHours() % 12 || 12;
    const s = h + ':' + String(d.getMinutes()).padStart(2, '0');
    if (el.textContent !== s) el.textContent = s;
  }
}
if (!customElements.get('cast-clock')) customElements.define('cast-clock', CastClock);

// Tap "Tonight's dinner is …" on the cast view → open the recipes pop-up straight to tonight's full recipe.
(() => {
  if (window.__dinnerTap) return; window.__dinnerTap = true;
  const hass = () => { const h = document.querySelector('home-assistant'); return h && h.hass; };
  window.addEventListener('click', (e) => {
    if (!location.pathname.endsWith('/purple-sage-wide')) return;
    const path = e.composedPath();
    const hit = path.some((n) => n && n.tagName === 'HUI-MARKDOWN-CARD') && path.some((n) => n && n.nodeType === 1 && /Tonight.s dinner/i.test(n.textContent || ''));
    if (!hit) return;
    const h = hass(); if (!h) return;
    window.__openTonight = Date.now();
    h.callService('input_boolean', 'turn_on', { entity_id: 'input_boolean.recipe_panel_open' });
  }, true);
  customElements.whenDefined('cast-recipe-panel').then(() => {
    const C = customElements.get('cast-recipe-panel');
    if (!C || C.prototype.__tonightHook) return;
    const orig = C.prototype._render;
    C.prototype._render = function () {
      const req = window.__openTonight;
      if (req && this._h && Date.now() - req < 15000) {
        window.__openTonight = 0;
        const tn = this._tonight();
        if (tn.recipe) {
          this._sel = null;
          this._h.callWS({ type: 'recipecards/recipe_get', recipe_id: tn.recipe.id })
            .then((r) => { this._det = r; this._key = null; orig.call(this); })
            .catch(() => { this._det = Object.assign({}, tn.recipe); this._key = null; orig.call(this); });
        }
      }
      return orig.call(this);
    };
    C.prototype.__tonightHook = true;
  });
})();
}

// ════════════════════════════════════════ Cast watch panel (cast-watch-panel)
{
// Cast Watch Panel — browse Plex and play on the Kitchen Hub
class CastWatchPanel extends HTMLElement {
  setConfig(c) {
    this._c = Object.assign({
      entity: 'media_player.kitchen_hub',
      panel_entity: 'input_boolean.watch_panel_open',
      server: '31dc250af547800d8e7571bd117794fb40f45fa3',
    }, c || {});
    const S = 'plex://' + this._c.server;
    this._tabs = [
      { k: 'cont', n: 'Continue Watching', icon: 'mdi:play-circle-outline', src: [[S + '/server/home.continue', 'hub'], [S + '/server/home.ondeck', 'hub']], resume: true },
      { k: 'new', n: 'Recently Added', icon: 'mdi:new-box', src: [[S + '/server/home.movies.recent', 'hub'], [S + '/server/home.television.recent', 'hub']] },
      { k: 'mov', n: 'Movies', icon: 'mdi:movie-open-outline', src: [[S + '/1', 'library']] },
      { k: 'tv', n: 'TV', icon: 'mdi:television-classic', src: [[S + '/2', 'library']] },
      { k: 'kid', n: 'Kids', icon: 'mdi:teddy-bear', src: [[S + '/3', 'library']] },
    ];
    this._tab = this._tab || 'cont';
    this._stack = this._stack || [];
    this._cache = this._cache || {};
    if (!this.shadowRoot) {
      this.attachShadow({ mode: 'open' });
      this.shadowRoot.addEventListener('click', (e) => this._click(e));
    }
  }
  set hass(h) {
    this._h = h;
    const p = h.states[this._c.panel_entity];
    const open = !p || p.state === 'on';
    if (open && !this._open) { this._cache = {}; this._stack = []; this._sel = null; this._load(); }  // fresh lists each time the panel opens
    this._open = open;
    this._render();
  }
  getCardSize() { return 8; }
  _st(id) { return this._h && this._h.states[id]; }
  _esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }
  _pal() {
    const n = this._st('binary_sensor.dashboard_night');
    return (!n || n.state === 'on')
      ? { bg: '#303237', tile: '#45484f', text: '#f3efe7', muted: '#bab6ae', red: '#d26b5f', gold: '#e8b84f', sh: '#151618', line: 'rgba(255,255,255,0.18)' }
      : { bg: '#f6f3ec', tile: '#e4e1d9', text: '#1e1e1e', muted: '#5d5a54', red: '#b5483d', gold: '#c08f22', sh: '#1e1e1e', line: 'rgba(0,0,0,0.15)' };
  }
  async _browse(id, type) {
    const key = type + '|' + id;
    if (this._cache[key]) return this._cache[key];
    const r = await this._h.callWS({ type: 'media_player/browse_media', entity_id: this._c.entity, media_content_type: type, media_content_id: id });
    const kids = (r.children || []).filter((x) => x.media_class !== 'directory' && (x.can_play || x.can_expand));
    const out = { title: r.title, items: kids };
    this._cache[key] = out;
    return out;
  }
  _cur() { return this._stack.length ? this._stack[this._stack.length - 1] : null; }
  async _load(force) {
    if (!this._h) return;
    const tok = (this._tok = (this._tok || 0) + 1);
    this._sel = null; this._err = null; this._items = null; this._key = null; this._render();
    try {
      let items;
      const cur = this._cur();
      if (cur) {
        if (force) delete this._cache[cur.type + '|' + cur.id];
        items = (await this._browse(cur.id, cur.type)).items;
      } else {
        const t = this._tabs.find((x) => x.k === this._tab);
        if (force) t.src.forEach(([id, ty]) => delete this._cache[ty + '|' + id]);
        let lastErr = null;
        const res = await Promise.all(t.src.map(([id, ty]) => this._browse(id, ty).catch((e) => { lastErr = e; return { items: [] }; })));
        if (res.length > 1) {
          const seen = new Set(); items = [];
          const L = Math.max(...res.map((r) => r.items.length));
          for (let i = 0; i < L; i++) res.forEach((r) => { const x = r.items[i]; if (x && !seen.has(x.media_content_id)) { seen.add(x.media_content_id); items.push(x); } });
        } else items = res[0].items;
        if (!items.length && lastErr) throw lastErr;
      }
      if (tok !== this._tok) return;
      this._items = items;
    } catch (e) {
      if (tok !== this._tok) return;
      this._err = (e && e.message) || 'Plex is not responding';
    }
    this._key = null; this._render();
  }
  _wide(x) { return x.media_class === 'episode' || x.media_content_type === 'episode'; }
  _playable(x) { return ['movie', 'episode', 'video', 'clip'].includes(x.media_content_type) || (x.can_play && !x.can_expand); }
  _render() {
    if (!this._h || !this._c) return;
    const P = this._pal();
    const key = JSON.stringify([P.bg, this._tab, this._stack.map((s) => s.id), this._items && this._items.length, this._err, this._sel, this._playing]);
    if (key === this._key) return; this._key = key;
    const cur = this._cur();
    const chips = this._tabs.map((t) => `<button class="chip ${t.k === this._tab && !cur ? 'on' : ''}" data-act="tab" data-k="${t.k}"><ha-icon icon="${t.icon}"></ha-icon>${t.n}</button>`).join('');
    let body;
    if (this._err) body = `<div class="msg"><ha-icon icon="mdi:alert-circle-outline"></ha-icon><div>Can't reach Plex right now.<br><small>${this._esc(this._err)}</small></div><button class="btn" data-act="retry">Try again</button></div>`;
    else if (!this._items) body = `<div class="msg"><div class="spin"></div><div>Loading…</div></div>`;
    else if (!this._items.length) body = `<div class="msg"><ha-icon icon="mdi:filmstrip-off"></ha-icon><div>Nothing here yet</div></div>`;
    else {
      const allWide = this._items.every((x) => this._wide(x));
      body = `<div class="grid ${allWide ? 'wide' : ''}">` + this._items.map((x, i) => {
        const w = this._wide(x);
        const sub = x.media_content_type === 'show' ? 'Show' : '';
        return `<div class="it ${w ? 'w' : ''} ${this._sel === i ? 'on' : ''}" data-act="item" data-i="${i}">
          <div class="pos"><span class="ph">${this._esc((x.title || '?').slice(0, 1))}</span>${x.thumbnail ? `<img loading="lazy" src="${this._esc(x.thumbnail)}" onerror="this.remove()">` : ''}
            ${this._playable(x) ? '<div class="pl"><ha-icon icon="mdi:play"></ha-icon></div>' : '<div class="pl ex"><ha-icon icon="mdi:chevron-right"></ha-icon></div>'}</div>
          <div class="tt">${this._esc(x.title)}</div>${sub ? `<div class="sb">${sub}</div>` : ''}
        </div>`;
      }).join('') + '</div>';
    }
    const sel = this._sel != null && this._items ? this._items[this._sel] : null;
    const bar = sel ? `<div class="bar"><div class="bt">${this._esc(sel.title)}</div>
        <button class="btn ghost" data-act="cancel">Cancel</button>
        <button class="btn go" data-act="play">${this._playing ? '<div class="spin s"></div>Starting…' : '<ha-icon icon="mdi:play"></ha-icon>Play on Kitchen Hub'}</button></div>` : '';
    const crumbs = cur ? `<button class="back" data-act="back"><ha-icon icon="mdi:arrow-left"></ha-icon></button><span class="h1">${this._esc(cur.title)}</span>`
      : `<span class="h1">Watch</span><span class="hint">Plex · plays on the Kitchen Hub</span>`;
    const css = `
      :host { display:block; position:fixed; top:0; left:0; width:100vw; height:100vh; z-index:20; font-family: Lexend, sans-serif;
        --bg:${P.bg}; --tile:${P.tile}; --text:${P.text}; --muted:${P.muted}; --red:${P.red}; --gold:${P.gold}; --sh:${P.sh}; --line:${P.line}; }
      * { box-sizing:border-box; }
      button { font:inherit; border:none; cursor:pointer; -webkit-tap-highlight-color:transparent; color:inherit; }
      .wrap { height:100%; background:var(--bg); color:var(--text); display:flex; flex-direction:column; padding:22px 34px 0; position:relative; }
      .hdr { display:flex; align-items:center; gap:16px; min-height:52px; }
      .h1 { font-size:32px; font-weight:800; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      .hint { font-size:15px; color:var(--muted); }
      .x, .back { width:52px; height:52px; border-radius:50%; background:var(--tile); display:flex; align-items:center; justify-content:center; --mdc-icon-size:28px; flex:none; }
      .x { margin-left:auto; }
      .chips { display:flex; gap:12px; margin:16px 0 6px; padding:6px 10px 12px 6px; overflow-x:auto; flex:none; }
      .chip { display:flex; align-items:center; gap:8px; padding:0 18px; height:52px; border-radius:4px; background:var(--tile); font-size:18px; font-weight:700; white-space:nowrap; --mdc-icon-size:24px; border:3px solid transparent; transition: transform .15s, box-shadow .15s; }
      .chip.on { background:var(--gold); color:#1e1e1e; border-color:var(--sh); transform:translate(-4px,-4px); box-shadow:6px 6px 0 var(--sh); }
      .scroll { flex:1 1 auto; min-height:0; overflow-y:auto; padding:14px 14px 120px 12px; -webkit-overflow-scrolling:touch; }
      .grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(150px, 1fr)); gap:22px 20px; }
      .grid.wide { grid-template-columns:repeat(auto-fill, minmax(280px, 1fr)); }
      .it { cursor:pointer; min-width:0; }
      .it.w { grid-column: span 2; }
      .grid.wide .it.w { grid-column:auto; }
      .pos { position:relative; aspect-ratio:2/3; border-radius:4px; overflow:hidden; background:var(--tile); border:3px solid transparent; transition: transform .15s, box-shadow .15s; }
      .it.w .pos { aspect-ratio:16/9; }
      .pos img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; z-index:1; }
      .ph { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-size:48px; font-weight:800; color:var(--muted); }
      .pl { position:absolute; right:8px; bottom:8px; z-index:2; width:40px; height:40px; border-radius:50%; background:rgba(0,0,0,.55); color:#fff; display:flex; align-items:center; justify-content:center; --mdc-icon-size:26px; opacity:0; transition:opacity .15s; }
      .pl.ex { opacity:.85; }
      .it.on .pos { border-color:var(--sh); transform:translate(-5px,-5px); box-shadow:9px 9px 0 var(--sh); }
      .it.on .pl { opacity:1; background:var(--gold); color:#1e1e1e; }
      .tt { font-size:16px; font-weight:700; margin-top:8px; line-height:1.2; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
      .sb { font-size:13px; color:var(--muted); margin-top:2px; }
      .msg { height:100%; min-height:300px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:16px; text-align:center; font-size:22px; font-weight:700; color:var(--muted); --mdc-icon-size:56px; }
      .msg small { font-size:14px; font-weight:400; }
      .btn { height:56px; padding:0 24px; border-radius:4px; background:var(--tile); font-size:19px; font-weight:800; display:flex; align-items:center; gap:10px; --mdc-icon-size:28px; white-space:nowrap; }
      .btn.go { background:var(--gold); color:#1e1e1e; border:3px solid var(--sh); box-shadow:6px 6px 0 var(--sh); }
      .btn.ghost { background:transparent; }
      .bar { position:absolute; left:0; right:0; bottom:0; z-index:5; display:flex; align-items:center; gap:14px; padding:16px 34px 20px; background:var(--bg); border-top:1px solid var(--line); box-shadow:0 -10px 30px rgba(0,0,0,.25); animation: up .2s ease-out; }
      @keyframes up { from { transform:translateY(100%); } to { transform:none; } }
      .bt { flex:1; min-width:0; font-size:22px; font-weight:800; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      .spin { width:44px; height:44px; border-radius:50%; border:5px solid var(--line); border-top-color:var(--gold); animation: rot .8s linear infinite; }
      .spin.s { width:24px; height:24px; border-width:3px; border-color:rgba(0,0,0,.2); border-top-color:#1e1e1e; }
      @keyframes rot { to { transform:rotate(360deg); } }
    `;
    const scroller = this.shadowRoot.querySelector('.scroll');
    const listKey = JSON.stringify([this._tab, this._stack.map((s) => s.id)]);
    const keepScroll = scroller && this._lastList === listKey ? scroller.scrollTop : 0;
    this.shadowRoot.innerHTML = `<style>${css}</style><div class="wrap">
      <div class="hdr">${crumbs}<button class="x" data-act="close"><ha-icon icon="mdi:close"></ha-icon></button></div>
      ${cur ? '' : `<div class="chips">${chips}</div>`}
      <div class="scroll">${body}</div>${bar}</div>`;
    this._lastList = listKey;
    const sc = this.shadowRoot.querySelector('.scroll'); if (sc && keepScroll) sc.scrollTop = keepScroll;
  }
  async _play(x) {
    if (this._playing) return;
    this._playing = true; this._key = null; this._render();
    const call = (id) => this._h.callService('media_player', 'play_media', { entity_id: this._c.entity, media_content_id: id, media_content_type: x.media_content_type });
    try {
      try { await call(x.media_content_id + (x.media_content_id.includes('?') ? '&' : '?') + 'resume=1'); }
      catch (e) { await call(x.media_content_id); }
      this._sel = null; this._stack = [];
      this._h.callService('input_boolean', 'turn_off', { entity_id: this._c.panel_entity });
    } catch (e) { this._err = 'Could not start playback: ' + ((e && e.message) || e); }
    this._playing = false; this._key = null; this._render();
  }
  _click(e) {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const a = el.dataset.act;
    if (a === 'close') { this._sel = null; this._stack = []; this._h.callService('input_boolean', 'turn_off', { entity_id: this._c.panel_entity }); }
    else if (a === 'tab') { this._stack = []; this._tab = el.dataset.k; this._load(); }
    else if (a === 'back') { this._stack.pop(); this._load(); }
    else if (a === 'retry') { this._load(true); }
    else if (a === 'cancel') { this._sel = null; this._key = null; this._render(); }
    else if (a === 'play') { const x = this._items && this._items[this._sel]; if (x) this._play(x); }
    else if (a === 'item') {
      const i = Number(el.dataset.i); const x = this._items[i]; if (!x) return;
      if (this._playable(x)) { this._sel = this._sel === i ? null : i; this._key = null; this._render(); }
      else if (x.can_expand) { this._stack.push({ id: x.media_content_id, type: x.media_content_type, title: x.title }); this._load(); }
    }
  }
}
if (!customElements.get('cast-watch-panel')) customElements.define('cast-watch-panel', CastWatchPanel);
window.customCards = window.customCards || [];
window.customCards.push({ type: 'cast-watch-panel', name: 'Cast Watch Panel', description: 'Browse Plex and play on the cast Hub' });
}

// ════════════════════════════════════════ Cast dashboard two-finger volume dial
{
// Cast dashboard: two-finger volume dial (Sonos-app style).
// Two fingers down anywhere on the cast view → the dial pops up straight away for the main speaker, with every Sonos
// speaker as a ring segment around it (curved labels), what's playing top-left and the album art top-right, over a blur.
// Twist to change volume. Slide onto a segment (or tap it) to switch speaker. + / ✓ on a segment adds it to (or drops it
// from) the music that's playing. The dial stays up 10 s after the last touch; tap outside to close.
(() => {
  if (window.__castDial3) return; window.__castDial3 = true;
  const VIEW = '/purple-sage-wide';
  const SPEAKERS = [
    { e: 'media_player.kitchen_sonos', n: 'Kitchen', i: 'mdi:countertop' },
    { e: 'media_player.backyard_sonos', n: 'Courtyard', i: 'mdi:grill' },
    { e: 'media_player.unnamed_room', n: 'Living Room', i: 'mdi:sofa' },
    { e: 'media_player.unnamed_room_unnamed_room', n: 'Den', i: 'mdi:television' },
    { e: 'media_player.unnamed_room_unnamed_room_2', n: 'Garage', i: 'mdi:garage' },
    { e: 'media_player.hallway_sonos', n: 'Hallway', i: 'mdi:door' },
  ];
  const TWIST = 300;        // degrees of twist for 0 → 100 %
  const LINGER_MS = 10000;  // dial stays up this long after the last touch
  const LOCK_MS = 350;      // after switching speaker, ignore twist briefly

  const RAD = Math.PI / 180;
  const hass = () => { const h = document.querySelector('home-assistant'); return h && h.hass; };
  const st = (id) => { const h = hass(); return h && h.states[id]; };
  const onView = () => location.pathname.endsWith(VIEW);
  const night = () => { const n = st('binary_sensor.dashboard_night'); return !n || n.state === 'on'; };
  const pal = () => night()
    ? { bg: '#303237', tile: '#45484f', text: '#f3efe7', muted: '#bab6ae', gold: '#e8b84f', sh: '#151618', track: 'rgba(255,255,255,0.13)' }
    : { bg: '#f6f3ec', tile: '#e4e1d9', text: '#1e1e1e', muted: '#5d5a54', gold: '#c08f22', sh: '#1e1e1e', track: 'rgba(0,0,0,0.10)' };
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const vol = (id) => { const s = st(id); return s ? (s.attributes.volume_level || 0) : 0; };
  const mainId = () => { const s = st('sensor.main_sonos'); const id = s && s.state; return SPEAKERS.find((x) => x.e === id) ? id : SPEAKERS[0].e; };
  const spk = (id) => SPEAKERS.find((x) => x.e === id) || { e: id, n: id, i: 'mdi:speaker' };
  const vib = (ms) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

  let g = null, host = null, swallowUntil = 0, lingerT = null;
  const pts = (t) => [{ x: t[0].clientX, y: t[0].clientY }, { x: t[1].clientX, y: t[1].clientY }];
  const ang = (p) => Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x) / RAD;
  const mid = (p) => ({ x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 });
  const span = (p) => Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y) / 2;

  // ---------- sending ----------
  const last = {}, timers = {};
  const call = (d, s, data) => { if (window.__castDialDry) { window.__castDialDry.push([d + '.' + s, data]); return; } const h = hass(); h && h.callService(d, s, data); };
  const send = (id, v, now) => {
    const go = () => { last[id] = Date.now(); timers[id] = null; call('media_player', 'volume_set', { entity_id: id, volume_level: Math.round(v * 100) / 100 }); };
    clearTimeout(timers[id]);
    if (now || !last[id] || Date.now() - last[id] > 220) go(); else timers[id] = setTimeout(go, 220 - (Date.now() - last[id]));
  };
  const setVol = (id, nv) => { nv = Math.max(0, Math.min(1, nv)); const ch = Math.round(nv * 100) !== Math.round(g.v[id] * 100); g.v[id] = nv; if (ch) send(id, nv); };

  // ---------- geometry ----------
  const layout = () => {
    const W = innerWidth, H = innerHeight, cx = W / 2, cy = H / 2;
    const ro = Math.min(H / 2 - 5, W / 2 - 10, 340);    // outer edge of the speaker ring (fills the screen height)
    const T = Math.round(Math.min(128, ro * 0.42));      // ring thickness
    const ri = ro - T;                                   // inner edge of the ring
    const D = Math.round(2 * (ri - 26));                 // centre dial, with a clear gap before the ring
    const n = g.list.length, sp = 360 / n, gapDeg = 40 / ri / RAD;
    g.segs = g.list.map((e, i) => { const c = -90 + i * sp; return { e, a0: c - sp / 2 + gapDeg / 2, a1: c + sp / 2 - gapDeg / 2, c }; });
    Object.assign(g, { W, H, cx, cy, ro, ri, T, D });
  };
  const pt = (r, deg) => [g.cx + r * Math.cos(deg * RAD), g.cy + r * Math.sin(deg * RAD)];
  const sector = (ri, ro, a0, a1) => {
    const L = a1 - a0 > 180 ? 1 : 0, [x1, y1] = pt(ro, a0), [x2, y2] = pt(ro, a1), [x3, y3] = pt(ri, a1), [x4, y4] = pt(ri, a0);
    return `M${x1} ${y1}A${ro} ${ro} 0 ${L} 1 ${x2} ${y2}L${x3} ${y3}A${ri} ${ri} 0 ${L} 0 ${x4} ${y4}Z`;
  };
  const arc = (r, a0, a1) => { const [x1, y1] = pt(r, a0), [x2, y2] = pt(r, a1); return `M${x1} ${y1}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x2} ${y2}`; };
  const segAt = (x, y) => {
    const r = Math.hypot(x - g.cx, y - g.cy); if (r < g.ri - 10 || r > g.ro + 60) return null;
    const a = Math.atan2(y - g.cy, x - g.cx) / RAD, sp = 360 / g.segs.length;
    return g.segs.find((s) => Math.abs((((a - s.c) % 360) + 540) % 360 - 180) <= sp / 2) || null;
  };
  const grouped = () => {
    if (g.grpLocal && Date.now() - g.grpT < 8000) return g.grpLocal;        // our own change, until HA catches up
    const m = st(g.main); return (m && m.attributes.group_members) || [g.main];
  };

  // ---------- overlay ----------
  const build = () => {
    const P = pal(), D = g.D;
    host = document.createElement('div'); host.id = 'cast-dial';
    const sh = host.attachShadow({ mode: 'open' });
    const side = Math.max(140, g.W / 2 - g.ro - 30);     // room either side of the ring for now-playing + art
    sh.innerHTML = `<style>
      :host { all: initial; position: fixed; inset: 0; z-index: 9999; font-family: Lexend, sans-serif; -webkit-tap-highlight-color: transparent; }
      * { box-sizing: border-box; }
      :host(.out) { opacity: 0; transition: opacity .25s; }
      @keyframes f { from { opacity: 0; } }
      @keyframes pop { from { transform: translate(-50%,-50%) scale(.86); opacity: 0; } }
      .bk { position: absolute; inset: 0; background: ${night() ? 'rgba(30,31,34,.35)' : 'rgba(246,243,236,.35)'}; -webkit-backdrop-filter: blur(18px) saturate(1.1); backdrop-filter: blur(18px) saturate(1.1); animation: f .15s ease-out; }
      .ring { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; animation: f .16s ease-out; }
      .seg { stroke-linejoin: round; stroke-width: 14; cursor: pointer; }
      .ring text { font-family: Lexend, sans-serif; font-weight: 800; pointer-events: none; }
      .ring .nm { font-size: 23px; } .ring .vl { font-size: 36px; } .ring .tg { font-size: 14px; letter-spacing: 1.4px; }
      .grp { position: absolute; transform: translate(-50%,-50%); width: 52px; height: 52px; border-radius: 50%; border: 3px solid ${P.sh}; padding: 0; cursor: pointer;
        background: ${P.bg}; color: ${P.text}; display: flex; align-items: center; justify-content: center; --mdc-icon-size: 32px; box-shadow: 4px 4px 0 ${P.sh}; }
      .grp.in { background: ${P.gold}; color: #1e1e1e; }
      .grp:active { transform: translate(-50%,-50%) scale(.9); }
      /* centre dial, Sonos style: one thick ring that fills clockwise from 12 o'clock, big number in the middle */
      .dial { position: absolute; left: ${g.cx}px; top: ${g.cy}px; width: ${D}px; height: ${D}px; transform: translate(-50%,-50%); border-radius: 50%;
        background: ${P.bg}; box-shadow: 0 0 0 3px ${P.sh}, 10px 10px 0 3px ${P.sh}; animation: pop .16s ease-out; }
      .dial svg { position: absolute; inset: 0; width: 100%; height: 100%; }
      .c { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; color: ${P.text}; padding-bottom: ${Math.round(D * 0.12)}px; }
      .c ha-icon { --mdc-icon-size: ${Math.round(D * 0.12)}px; color: ${P.muted}; }
      .v { font-size: ${Math.round(D * 0.42)}px; font-weight: 800; line-height: .92; letter-spacing: -.05em; font-variant-numeric: tabular-nums; }
      .n { font-size: ${Math.round(D * 0.085)}px; font-weight: 800; margin-top: 4px; white-space: nowrap; color: ${P.muted}; }
      .pm { position: absolute; left: 50%; bottom: ${Math.round(D * 0.07)}px; transform: translateX(-50%); display: flex; gap: ${Math.round(D * 0.2)}px; }
      .pm button { width: ${Math.round(D * 0.17)}px; height: ${Math.round(D * 0.17)}px; border-radius: 50%; border: none; background: transparent; color: ${P.muted};
        display: flex; align-items: center; justify-content: center; --mdc-icon-size: ${Math.round(D * 0.11)}px; cursor: pointer; padding: 0; }
      .pm button:active { background: ${P.tile}; color: ${P.text}; }
      /* now playing (top-left) and album art (top-right) */
      .np { position: absolute; left: 20px; top: 18px; width: ${side}px; color: ${P.text}; animation: f .2s ease-out; }
      .np .k { font-size: 16px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; opacity: .7; }
      .np .t { font-size: 40px; font-weight: 800; line-height: 1.05; margin-top: 8px; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
      .np .a { font-size: 25px; font-weight: 600; opacity: .85; margin-top: 8px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      .art { position: absolute; right: 20px; top: 18px; width: ${Math.min(260, side)}px; aspect-ratio: 1; border-radius: 4px; background: ${P.tile} center/cover no-repeat;
        box-shadow: 10px 10px 0 ${P.sh}; border: 3px solid ${P.sh}; animation: f .2s ease-out; }
    </style><div class="bk" data-act="close"></div><div class="np"></div><div class="art"></div><svg class="ring"></svg><div class="labs"></div>
      <div class="dial"><svg viewBox="0 0 ${D} ${D}"><circle class="tr"/><circle class="ar"/><circle class="kn"/></svg>
        <div class="c"><ha-icon class="si"></ha-icon><div class="v"></div><div class="n"></div></div>
        <div class="pm"><button data-act="dn"><ha-icon icon="mdi:minus"></ha-icon></button><button data-act="up"><ha-icon icon="mdi:plus"></ha-icon></button></div></div>`;
    sh.addEventListener('click', onTap);
    document.body.appendChild(host);
  };
  const draw = () => {
    if (!g || !host) return;
    const P = pal(), sh = host.shadowRoot, D = g.D, c = D / 2;
    // ---- centre dial ----
    const sw = Math.round(D * 0.095), R = c - sw / 2 - 8, v = g.v[g.target];
    const tr = sh.querySelector('.tr'), ar = sh.querySelector('.ar'), kn = sh.querySelector('.kn');
    for (const el of [tr, ar]) { el.setAttribute('cx', c); el.setAttribute('cy', c); el.setAttribute('r', R); el.setAttribute('fill', 'none'); el.setAttribute('stroke-width', sw); el.setAttribute('stroke-linecap', 'round'); el.setAttribute('transform', `rotate(-90 ${c} ${c})`); }
    const L = 2 * Math.PI * R;
    tr.setAttribute('stroke', P.track);
    ar.setAttribute('stroke', P.gold); ar.setAttribute('stroke-dasharray', `${Math.max(0.001, L * v)} ${L}`); ar.style.opacity = v > 0.004 ? 1 : 0;
    const ka = (-90 + 360 * v) * RAD;
    kn.setAttribute('cx', c + R * Math.cos(ka)); kn.setAttribute('cy', c + R * Math.sin(ka)); kn.setAttribute('r', sw * 0.62); kn.setAttribute('fill', P.text);
    const t = spk(g.target);
    sh.querySelector('.si').setAttribute('icon', t.i);
    sh.querySelector('.v').textContent = Math.round(v * 100);
    sh.querySelector('.n').textContent = t.n;
    // ---- ring of speakers ----
    const grp = grouped();
    let ring = '', defs = '', extra = '';
    g.segs.forEach((o) => {
      const on = o.e === g.target, d = sector(g.ri + 7, g.ro - 7, o.a0, o.a1);
      if (on) ring += `<path class="seg" d="${d}" fill="${P.sh}" stroke="${P.sh}" transform="translate(7 7)" pointer-events="none"/>`;
      ring += `<path class="seg" data-act="pick" data-e="${o.e}" d="${d}" fill="${on ? P.gold : P.tile}" stroke="${on ? P.gold : P.tile}"/>`;
      const pad = 5, a1 = o.a0 + pad + (o.a1 - o.a0 - 2 * pad) * g.v[o.e], rb = Math.sin(o.c * RAD) > 0.05 ? g.ro - 18 : g.ri + 18;
      ring += `<path d="${arc(rb, o.a0 + pad, o.a1 - pad)}" fill="none" stroke="${on ? 'rgba(0,0,0,.2)' : P.track}" stroke-width="7" stroke-linecap="round" pointer-events="none"/>`;
      if (g.v[o.e] > 0.005) ring += `<path d="${arc(rb, o.a0 + pad, Math.max(o.a0 + pad + 0.5, a1))}" fill="none" stroke="${on ? '#1e1e1e' : P.gold}" stroke-width="7" stroke-linecap="round" pointer-events="none"/>`;
      if (o.e !== g.main) {                               // join / leave button on the outer edge of the segment
        const [bx, by] = pt(g.ro - 2, o.a1 - 3);
        const inG = grp.includes(o.e);
        extra += `<button class="grp ${inG ? 'in' : ''}" data-act="grp" data-e="${o.e}" style="left:${bx}px;top:${by}px"><ha-icon icon="${inG ? 'mdi:check' : 'mdi:plus'}"></ha-icon></button>`;
      }
    });
    // curved labels that follow each segment; bottom-half segments are flipped so they read left-to-right
    g.segs.forEach((o, i) => {
      const on = o.e === g.target, inG = grp.includes(o.e), playing = (st(o.e) || {}).state === 'playing';
      const tag = o.e === g.main ? 'MAIN' : inG ? 'WITH MAIN' : playing ? 'PLAYING' : 'IDLE';
      const low = Math.sin(o.c * RAD) > 0.05;
      const col = on ? '#1e1e1e' : P.text, sub = on ? 'rgba(0,0,0,.6)' : P.muted, op = on || inG || playing ? 1 : 0.62;
      const path = (r) => low
        ? (() => { const [x1, y1] = pt(r, o.a1 - 2), [x2, y2] = pt(r, o.a0 + 2); return `M${x1} ${y1}A${r} ${r} 0 0 0 ${x2} ${y2}`; })()
        : arc(r, o.a0 + 2, o.a1 - 2);
      // top half: glyphs point outward, so the name sits near the outer edge; bottom half: the reverse
      const rName = low ? g.ri + 50 : g.ro - 36, rVal = low ? g.ri + 92 : g.ro - 78;
      defs += `<path id="cdn${i}" d="${path(rName)}"/><path id="cdv${i}" d="${path(rVal)}"/>`;
      ring += `<g opacity="${op}"><text class="nm" fill="${col}" text-anchor="middle"><textPath href="#cdn${i}" startOffset="50%">${esc(spk(o.e).n)}</textPath></text>
        <text text-anchor="middle"><textPath href="#cdv${i}" startOffset="50%"><tspan class="vl" fill="${col}">${Math.round(g.v[o.e] * 100)}</tspan><tspan class="tg" fill="${sub}" dx="9">${tag}</tspan></textPath></text></g>`;
    });
    sh.querySelector('.ring').innerHTML = `<defs>${defs}</defs>` + ring;
    sh.querySelector('.labs').innerHTML = extra;
    // ---- now playing + art ----
    const m = st(g.main), a = (m && m.attributes) || {};
    const others = grp.filter((e) => e !== g.main).map((e) => spk(e).n);
    const where = spk(g.main).n + (others.length ? ' + ' + (others.length > 1 ? others.length + ' more' : others[0]) : '');
    const state = m ? (m.state === 'playing' ? 'Now playing' : m.state === 'paused' ? 'Paused' : 'Not playing') : '';
    sh.querySelector('.np').innerHTML = a.media_title
      ? `<div class="k">${esc(state)} · ${esc(where)}</div><div class="t">${esc(a.media_title)}</div><div class="a">${esc(a.media_artist || a.media_album_name || '')}</div>`
      : `<div class="k">${esc(where)}</div><div class="t">Nothing playing</div>`;
    const art = sh.querySelector('.art'), pic = a.entity_picture || '';
    if (art.dataset.pic !== pic) { art.dataset.pic = pic; art.style.backgroundImage = pic ? `url("${pic}")` : 'none'; }
    art.style.display = pic ? 'block' : 'none';
  };
  const pick = (e) => { if (e && e !== g.target && g.v[e] != null) { if (timers[g.target]) send(g.target, g.v[g.target], true); g.target = e; g.lock = Date.now() + LOCK_MS; vib(8); } };

  // ---------- life cycle ----------
  const linger = () => { clearTimeout(lingerT); lingerT = setTimeout(close, LINGER_MS); };
  const open = () => {
    const main = mainId();
    const ok = (s) => st(s.e) && !['unavailable', 'unknown'].includes(st(s.e).state);
    const list = [main, ...SPEAKERS.filter((s) => s.e !== main && ok(s)).map((s) => s.e)];
    const v = {}; list.forEach((e) => { v[e] = vol(e); });
    g = { main, target: main, list, v, live: false };
    layout(); build(); draw();
    try { document.dispatchEvent(new Event('touchcancel')); } catch (e) {}   // cancel any button hold the first finger started
    vib(12);
  };
  const close = () => {
    clearTimeout(lingerT);
    if (g && timers[g.target]) send(g.target, g.v[g.target], true);
    const h = host; g = null; host = null;
    if (h) { h.classList.add('out'); setTimeout(() => h.remove(), 260); }
    swallowUntil = Date.now() + 400;
  };
  const startTwist = (p) => { if (!g) open(); clearTimeout(lingerT); g.live = true; g.a0 = ang(p); g.m0 = mid(p); g.mPrev = null; };
  const twist = (p) => {
    const a = ang(p); let d = a - g.a0; if (d > 180) d -= 360; if (d < -180) d += 360; g.a0 = a;
    const m = mid(p);
    const hit = segAt(g.cx + (m.x - g.m0.x) * 1.25, g.cy + (m.y - g.m0.y) * 1.25);   // slide onto a segment to switch
    if (hit) pick(hit.e);
    const wasPrev = !!g.mPrev, moved = wasPrev ? Math.hypot(m.x - g.mPrev.x, m.y - g.mPrev.y) : 0; g.mPrev = m;
    const arcPx = Math.abs(d) * RAD * Math.max(30, span(p));
    if (d && wasPrev && Date.now() > (g.lock || 0) && moved < arcPx * 0.9) setVol(g.target, g.v[g.target] + d / TWIST);
    draw();
  };
  const lift = () => { if (!g) return; if (timers[g.target]) send(g.target, g.v[g.target], true); g.live = false; g.mPrev = null; draw(); linger(); swallowUntil = Date.now() + 400; };
  function onTap(e) {
    const el = e.target.closest ? e.target.closest('[data-act]') : null; if (!el || !g) return;
    e.stopPropagation();
    if (Date.now() < swallowUntil) return;
    const a = el.dataset.act;
    if (a === 'close') { close(); return; }
    if (a === 'pick') pick(el.dataset.e);
    if (a === 'up' || a === 'dn') setVol(g.target, g.v[g.target] + (a === 'up' ? 0.02 : -0.02));
    if (a === 'grp') {
      const sp = el.dataset.e, gm = grouped();
      call('script', 'sonos_toggle_group', { speaker: sp });
      g.grpLocal = gm.includes(sp) ? gm.filter((x) => x !== sp) : [...gm, sp]; g.grpT = Date.now();   // show it right away
      vib(10);
    }
    draw(); linger();
  }

  // ---------- touch handling ----------
  const opts = { capture: true, passive: false };
  window.addEventListener('touchstart', (e) => {
    if (!onView()) return;
    if (e.touches.length === 2) { e.preventDefault(); startTwist(pts(e.touches)); draw(); }   // pops up the moment the 2nd finger lands
    else if (g && e.touches.length === 1) clearTimeout(lingerT);
  }, opts);
  window.addEventListener('touchmove', (e) => {
    if (!onView()) return;
    if (e.touches.length >= 2) e.preventDefault();
    if (g && g.live && e.touches.length >= 2) twist(pts(e.touches));
  }, opts);
  const up = (e) => {
    if (!e.touches) return;
    if (g && g.live && e.touches.length < 2) { e.preventDefault(); lift(); }
    else if (g && !g.live && e.touches.length === 0) { if (Date.now() < swallowUntil) e.preventDefault(); linger(); }
  };
  window.addEventListener('touchend', up, opts);
  window.addEventListener('touchcancel', up, opts);
  ['click', 'pointerup', 'mouseup'].forEach((t) => window.addEventListener(t, (e) => {
    if (host && e.composedPath().includes(host)) return;
    if ((g && g.live) || Date.now() < swallowUntil) { e.preventDefault(); e.stopPropagation(); }
  }, true));
})();
}

// ════════════════════════════════════════ Boys Room cast screen (boys-room-cast) — home-specific settings live in the card config
{
// Boys Room cast — kid-friendly home screen for the Boys Room Hub (Nest Hub Max).
// Same cast-panel style as the kitchen (Lexend, warm day / dark night palette, square corners, hard offset
// shadows), a little more playful: big colour tiles, emoji, animal of the day and joke of the day.
// Kids Movies / Kids TV open a full-screen Plex picker that plays on the Boys Room Hub.
(() => {
  if (customElements.get('boys-room-cast')) return;

  const ANIMALS = [
    ['Red_panda', 'Red Panda', '🐼', 'Red pandas use their big fluffy tails like a blanket when they sleep.'],
    ['Octopus', 'Octopus', '🐙', 'An octopus has three hearts and blue blood!'],
    ['Axolotl', 'Axolotl', '🦎', 'Axolotls can grow back their legs, and even parts of their heart.'],
    ['Giraffe', 'Giraffe', '🦒', "A giraffe's tongue is dark purple and about as long as your arm."],
    ['Sea_otter', 'Sea Otter', '🦦', "Sea otters hold hands while they sleep so they don't float away."],
    ['Emperor_penguin', 'Emperor Penguin', '🐧', 'Emperor penguin dads keep the egg warm on their feet all winter.'],
    ['Cheetah', 'Cheetah', '🐆', 'Cheetahs are the fastest animals on land — as fast as a car on the freeway!'],
    ['African_elephant', 'Elephant', '🐘', "An elephant's trunk has thousands of muscles and can pick up a single peanut."],
    ['Hummingbird', 'Hummingbird', '🐦', 'Hummingbirds can fly backwards!'],
    ['Sloth', 'Sloth', '🦥', 'Sloths move so slowly that tiny green plants grow in their fur.'],
    ['Koala', 'Koala', '🐨', 'Koalas sleep for most of the day — up to 20 hours!'],
    ['Platypus', 'Platypus', '🦆', 'The platypus has a bill like a duck, and it lays eggs.'],
    ['Chameleon', 'Chameleon', '🦎', 'Chameleons can look in two different directions at the same time.'],
    ['Blue_whale', 'Blue Whale', '🐋', 'The blue whale is the biggest animal ever — even bigger than the dinosaurs!'],
    ['Kangaroo', 'Kangaroo', '🦘', "Baby kangaroos are called joeys and ride around in mom's pouch."],
    ['Polar_bear', 'Polar Bear', '🐻', 'Polar bears have black skin under their white fur.'],
    ['Great_horned_owl', 'Owl', '🦉', 'Owls can turn their heads almost all the way around.'],
    ['Flamingo', 'Flamingo', '🦩', 'Flamingos turn pink from the shrimp and algae they eat.'],
    ['Common_bottlenose_dolphin', 'Dolphin', '🐬', 'Dolphins have their own special whistle, kind of like a name.'],
    ['Hippopotamus', 'Hippo', '🦛', 'Hippos can hold their breath underwater for about five minutes.'],
    ['Zebra', 'Zebra', '🦓', 'Every zebra has its very own stripe pattern, like a fingerprint.'],
    ['Snow_leopard', 'Snow Leopard', '🐆', 'Snow leopards wrap their long fluffy tails around themselves to stay warm.'],
    ['Western_honey_bee', 'Honey Bee', '🐝', 'Honey bees do a wiggle dance to tell their friends where the flowers are.'],
    ['Monarch_butterfly', 'Monarch Butterfly', '🦋', 'Monarch butterflies fly thousands of miles to Mexico for the winter.'],
    ['Tiger', 'Tiger', '🐅', 'Tigers love to swim — most other cats do not!'],
    ['Gorilla', 'Gorilla', '🦍', 'Gorillas build a brand-new nest to sleep in every night.'],
    ['Lion', 'Lion', '🦁', "A lion's roar can be heard about five miles away."],
    ['Green_sea_turtle', 'Sea Turtle', '🐢', 'Sea turtles go back to the beach where they hatched to lay their own eggs.'],
    ['Indian_peafowl', 'Peacock', '🦚', 'Only the boy peacocks have the giant, colourful tail feathers.'],
    ['Tetraodontidae', 'Pufferfish', '🐡', 'Pufferfish puff up like a spiky balloon when they get scared.'],
    ['Capybara', 'Capybara', '🐹', 'Capybaras are the biggest rodents in the world — like a giant guinea pig!'],
    ['Arctic_fox', 'Arctic Fox', '🦊', 'Arctic fox fur turns white in winter and brown in summer.'],
    ['Bald_eagle', 'Bald Eagle', '🦅', "Bald eagles aren't really bald — their heads have white feathers."],
    ['Jellyfish', 'Jellyfish', '🌊', 'Jellyfish have no brain, no heart and no bones!'],
    ['Starfish', 'Sea Star', '⭐', 'A sea star can grow back an arm it loses.'],
    ['Hedgehog', 'Hedgehog', '🦔', "A hedgehog rolls into a spiky ball when it's scared."],
    ['Bat', 'Bat', '🦇', 'Bats are the only mammals that can really fly.'],
    ['Rhinoceros', 'Rhino', '🦏', "A rhino's horn is made of the same stuff as your fingernails."],
    ['Dromedary', 'Camel', '🐪', "A camel's hump is full of fat, not water."],
    ['Giant_panda', 'Giant Panda', '🐼', 'Giant pandas spend about half of every day eating bamboo.'],
    ['Whale_shark', 'Whale Shark', '🦈', 'The whale shark is the biggest fish in the sea, and it eats teeny-tiny plankton.'],
    ['Moose', 'Moose', '🦌', 'A moose can swim, and even dive underwater to munch on plants.'],
    ['Narwhal', 'Narwhal', '🐳', "A narwhal's long tusk is really a super-long tooth!"],
    ['Toco_toucan', 'Toucan', '🐦', "A toucan's giant beak is very light and helps it stay cool."],
    ['Raccoon', 'Raccoon', '🦝', 'Raccoons have super-sensitive hands for feeling around for food.'],
    ['Agalychnis_callidryas', 'Red-Eyed Tree Frog', '🐸', 'Red-eyed tree frogs flash their bright eyes to surprise hungry animals.'],
    ['Seahorse', 'Seahorse', '🐴', 'With seahorses, the dads carry the babies!'],
    ['Common_ostrich', 'Ostrich', '🥚', 'Ostriches lay the biggest eggs of any bird.'],
    ['North_American_beaver', 'Beaver', '🌲', "A beaver's front teeth never stop growing, so it chews on wood."],
  ];
  const JOKES = [
    ['Why did the cookie go to the doctor?', 'It felt crummy!'],
    ['What do you call a sleeping dinosaur?', 'A dino-snore!'],
    ["Why can't Elsa have a balloon?", 'Because she will let it go!'],
    ['What do you call a bear with no teeth?', 'A gummy bear!'],
    ['Why did the banana go to the doctor?', "It wasn't peeling well!"],
    ['What do you call a sleeping cow?', 'A bull-dozer!'],
    ['Why did the teddy bear say no to dessert?', 'It was already stuffed!'],
    ['What has ears but cannot hear?', 'A cornfield!'],
    ['What do you call a fish with no eyes?', 'A fsh!'],
    ['Why are fish so smart?', 'They live in schools!'],
    ['How do you make an octopus laugh?', 'With ten-tickles!'],
    ['What do you call a pig that does karate?', 'A pork chop!'],
    ['Why did the scarecrow win an award?', 'He was outstanding in his field!'],
    ['What did the ocean say to the beach?', 'Nothing — it just waved!'],
    ['What kind of tree fits in your hand?', 'A palm tree!'],
    ['What do you call a train that sneezes?', 'An achoo-choo train!'],
    ['What do elves learn in school?', 'The elf-abet!'],
    ['What do snowmen eat for breakfast?', 'Frosted Flakes!'],
    ['Why was the math book sad?', 'It had too many problems!'],
    ['What do you call a dog magician?', 'A labracadabrador!'],
    ["Why don't eggs tell jokes?", "They'd crack each other up!"],
    ["What do you call cheese that isn't yours?", 'Nacho cheese!'],
    ["What's a cat's favorite color?", 'Purr-ple!'],
    ['Where do pencils go on vacation?', 'Pencil-vania!'],
    ['Why did the kid bring a ladder to school?', 'To go to high school!'],
    ['What does a cloud wear under its raincoat?', 'Thunderwear!'],
    ['How does a penguin build its house?', 'Igloos it together!'],
    ["What's a frog's favorite drink?", 'Croak-a-cola!'],
    ['What do you call a duck that gets all A’s?', 'A wise quacker!'],
    ['What did one plate say to the other plate?', "Dinner's on me!"],
    ['Why did the cow go to outer space?', 'To see the moooon!'],
    ['What do you call a shoe made from a banana?', 'A slipper!'],
    ['What kind of music do mummies like?', 'Wrap music!'],
    ["Why couldn't the pony sing?", 'It was a little hoarse!'],
    ['What do you call a lazy kangaroo?', 'A pouch potato!'],
    ["What is a tornado's favorite game?", 'Twister!'],
    ["What's brown and sticky?", 'A stick!'],
    ['Why did the tomato turn red?', 'It saw the salad dressing!'],
    ['What do you call an alligator in a vest?', 'An investigator!'],
    ["What's orange and sounds like a parrot?", 'A carrot!'],
    ['What do you call a dinosaur that crashes his car?', 'Tyrannosaurus wrecks!'],
    ['What did the left eye say to the right eye?', 'Between you and me, something smells!'],
    ['Why do bees have sticky hair?', 'Because they use honeycombs!'],
    ['What do you get when you cross a vampire and a snowman?', 'Frostbite!'],
  ];

  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const dayNum = () => { const d = new Date(); return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5); };
  const wiki = {};   // title -> { img, extract } cache, survives re-renders
  const SKULL = '<svg viewBox="0 0 100 100"><path d="M50 6C26 6 10 22 10 43c0 12 5 21 14 26v8c0 4 3 7 7 7h38c4 0 7-3 7-7v-8c9-5 14-14 14-26C90 22 74 6 50 6z" fill="#f7f3ea" stroke="#1e1e1e" stroke-width="5" stroke-linejoin="round"/><ellipse cx="34" cy="44" rx="11" ry="12" fill="#1e1e1e"/><ellipse cx="66" cy="44" rx="11" ry="12" fill="#1e1e1e"/><circle cx="38" cy="40" r="3.5" fill="#fff"/><circle cx="70" cy="40" r="3.5" fill="#fff"/><path d="M46 62l4-7 4 7z" fill="#1e1e1e"/><path d="M33 72h34" stroke="#1e1e1e" stroke-width="4" stroke-linecap="round"/><path d="M41 72v11M50 72v12M59 72v11" stroke="#1e1e1e" stroke-width="3.5" stroke-linecap="round"/><circle cx="22" cy="58" r="5" fill="#f2a7a0" opacity=".7"/><circle cx="78" cy="58" r="5" fill="#f2a7a0" opacity=".7"/></svg>';
  const JARCSS = `
    .jar { --cc:var(--gold); display:flex; flex-direction:column; align-items:center; }
    .jar.c-red { --cc:var(--red); } .jar.c-blue { --cc:var(--blue); } .jar.c-green { --cc:var(--green); } .jar.c-purple { --cc:var(--purple); }
    .jar .lid { width:268px; height:34px; background:var(--cc); border:5px solid var(--sh); border-radius:8px; margin-bottom:-3px; position:relative; z-index:2; box-shadow:4px 4px 0 var(--sh); }
    .jar .glass { position:relative; width:312px; height:352px; border:6px solid var(--sh); border-top:none; border-radius:0 0 56px 56px; overflow:hidden; box-shadow:8px 8px 0 var(--sh);
      background:linear-gradient(90deg, rgba(255,255,255,.26), rgba(255,255,255,.08) 40%, rgba(255,255,255,.18)); }
    .jar .fill { position:absolute; left:0; right:0; top:0; bottom:6px; }
    .jar .shine { position:absolute; left:18px; top:24px; width:16px; height:58%; border-radius:10px; background:rgba(255,255,255,.4); pointer-events:none; }
    .jar .itm { position:absolute; display:flex; align-items:center; justify-content:center; line-height:1; transform:rotate(var(--r)); }
    .jar .itm svg { width:100%; height:100%; }
    .jar .itm.drop { animation: jdrop 1.15s cubic-bezier(.35,1.5,.55,1) .35s both; }
    @keyframes jdrop { 0% { transform:translateY(-460px) rotate(calc(var(--r) - 240deg)); } 75% { transform:translateY(0) rotate(var(--r)); } 88% { transform:translateY(-22px) rotate(var(--r)); } 100% { transform:translateY(0) rotate(var(--r)); } }
    .party .jar .lid { animation: lidpop 1.8s ease-in-out both; }
    @keyframes lidpop { 0%, 100% { transform:none; } 12%, 70% { transform:translate(80px,-60px) rotate(28deg); } }
`;
  const PCSS = (P) => `
    .party { position:fixed; inset:0; background:rgba(14,14,16,.95); display:flex; flex-direction:column; align-items:center; justify-content:center; gap:16px; font-family:Lexend, sans-serif; color:#fff; overflow:hidden;
      --sh:#151618; --gold:${P.gold}; --red:${P.red}; --blue:${P.blue}; --green:${P.green}; --purple:${P.purple}; animation: pfade .3s ease-out; }
    .party.out { opacity:0; transition:opacity .5s; }
    .pt { font-size:62px; font-weight:800; text-shadow:4px 4px 0 #000; text-align:center; padding:0 40px; animation: ppop .6s cubic-bezier(.3,1.6,.5,1) both; }
    .party.goal .pt { color:var(--gold); }
    .ps { font-size:42px; font-weight:800; display:flex; align-items:center; gap:12px; animation: ppop .5s cubic-bezier(.3,1.6,.5,1) 1.2s both; }
    .ps svg { width:46px; height:46px; }
    .pj { transform:scale(.9); }
    .conf i { position:absolute; top:-30px; border-radius:2px; animation-name:pfall; animation-timing-function:linear; animation-fill-mode:forwards; }
    @keyframes pfall { to { transform:translate(var(--x), 112vh) rotate(var(--rot)); } }
    @keyframes ppop { 0% { transform:scale(.2) rotate(-8deg); opacity:0; } 100% { transform:scale(1) rotate(0); opacity:1; } }
    @keyframes pfade { from { opacity:0; } }
    ${JARCSS}`;
  const CID = 'boys-room-cast-hubmax';   // how this screen identifies itself to Plex
  let HLS = null;
  const loadHls = async () => HLS || (HLS = (await import('https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.mjs')).default);
  const VCSS = `
    .vp { position:fixed; inset:0; background:#000; font-family:Lexend, sans-serif; color:#fff; user-select:none; -webkit-user-select:none; -webkit-tap-highlight-color:transparent; }
    video, iframe { position:absolute; inset:0; width:100%; height:100%; border:0; background:#000; }
    button { font:inherit; border:none; cursor:pointer; color:inherit; background:none; padding:0; -webkit-tap-highlight-color:transparent; }
    .ui { position:absolute; inset:0; display:flex; flex-direction:column; justify-content:space-between; background:linear-gradient(rgba(0,0,0,.65), transparent 26%, transparent 68%, rgba(0,0,0,.75)); opacity:0; transition:opacity .3s; pointer-events:none; }
    .ui.show { opacity:1; pointer-events:auto; }
    .top { display:flex; align-items:center; gap:22px; padding:22px 26px; }
    .x { width:78px; height:78px; border-radius:4px; background:#f0c04a; color:#1e1e1e; border:3px solid #1e1e1e; box-shadow:5px 5px 0 #1e1e1e; display:flex; align-items:center; justify-content:center; --mdc-icon-size:48px; flex:none; }
    .x:active, .mid .pp:active { transform:translate(4px,4px); box-shadow:1px 1px 0 #1e1e1e; }
    .tt { flex:1; font-size:28px; font-weight:800; text-shadow:0 2px 6px #000; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .app { font-size:18px; font-weight:700; padding:12px 18px; border-radius:4px; background:rgba(255,255,255,.18); flex:none; }
    .mid { display:flex; justify-content:center; align-items:center; gap:80px; }
    .mid button { width:112px; height:112px; border-radius:50%; background:rgba(0,0,0,.45); display:flex; align-items:center; justify-content:center; --mdc-icon-size:64px; }
    .mid .pp { width:150px; height:150px; border-radius:4px; background:#8cc78a; color:#1e1e1e; border:4px solid #1e1e1e; box-shadow:6px 6px 0 #1e1e1e; --mdc-icon-size:92px; }
    .bot { display:flex; align-items:center; gap:22px; padding:0 34px 30px; font-size:22px; font-weight:700; font-variant-numeric:tabular-nums; text-shadow:0 2px 6px #000; }
    .pb { flex:1; height:48px; display:flex; align-items:center; position:relative; }
    .pb::before { content:''; position:absolute; left:0; right:0; height:12px; border-radius:6px; background:rgba(255,255,255,.3); }
    .pf { position:relative; height:12px; border-radius:6px; background:#f0c04a; width:0; pointer-events:none; }
    .msg { position:absolute; inset:0; display:none; align-items:center; justify-content:center; flex-direction:column; gap:26px; font-size:28px; font-weight:700; text-align:center; pointer-events:none; padding:0 80px; }
    .msg.on { display:flex; } .msg.err { pointer-events:auto; background:rgba(0,0,0,.8); }
    .msg .row { display:flex; gap:22px; }
    .msg .row button { padding:18px 28px; border-radius:4px; background:#f0c04a; color:#1e1e1e; border:3px solid #1e1e1e; font-size:22px; font-weight:800; }
    .msg .row button + button { background:#e4e1d9; }
    .spin { width:72px; height:72px; border-radius:50%; border:8px solid rgba(255,255,255,.25); border-top-color:#f0c04a; animation:sp 1s linear infinite; }
    @keyframes sp { to { transform:rotate(360deg); } }
    .ytbar { position:absolute; left:22px; top:22px; display:flex; gap:16px; align-items:center; }
  `;
  const SOUNDS = [["Cow", "🐄", "MOO!", "a/a5/Single_Cow_Moo.ogg", "gold"], ["Dog", "🐶", "WOOF!", "5/58/Barking_of_a_dog_2.ogg", "blue"], ["Cat", "🐱", "MEOW!", "0/0c/Meow_domestic_cat.ogg", "red"], ["Lion", "🦁", "ROAR!", "7/7d/Lion_raring-sound1TamilNadu178.ogg", "green"], ["Horse", "🐴", "NEIGH!", "d/db/Wiehern.ogg", "purple"], ["Duck", "🦆", "QUACK!", "f/fa/Anas_platyrhynchos_-_Mallard_-_XC62258.ogg", "green"], ["Pig", "🐷", "OINK!", "a/ac/Pig_grunt_-_Erdie.ogg", "red"], ["Sheep", "🐑", "BAA!", "1/13/Sheep_bleating.ogg", "purple"], ["Rooster", "🐓", "COCK-A-DOODLE!", "c/c5/Rooster_crowing.ogg", "gold"], ["Elephant", "🐘", "TOOT!", "4/40/Elephant_voice_-_trumpeting.ogg", "blue"], ["Frog", "🐸", "RIBBIT!", "9/9f/Single_Frog_Croak.oga", "blue"], ["Owl", "🦉", "HOO HOO!", "b/bf/Strix_aluco_male.oga", "gold"], ["Wolf", "🐺", "AWOOO!", "8/87/Wolf_howls.ogg", "purple"], ["Bear", "🐻", "GRRR!", "4/4e/Bear_growl.ogg", "red"], ["Monkey", "🐒", "OOH OOH!", "5/56/Pant-hoot_call_made_by_a_male_chimpanzee.ogg", "green"]];   // name, emoji, word, Wikimedia Commons path, colour

  // Terrazzo background, same recipe as the family collage: linen base + scattered chips in the dashboard palette
  const tzCache = {};
  const terrazzo = (night) => {
    if (tzCache[night]) return tzCache[night];
    let s = 5; const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const W = 1280, H = 800;
    const pal = night ? ['#e8b84f', '#6fa8dc', '#d26b5f', '#7fa8b0', '#8d8a84', '#cdb68a'] : ['#c08f22', '#4f7cac', '#b5483d', '#5d7f86', '#5d5a54', '#d8c39a'];
    let chips = '';
    for (let i = 0; i < 260; i++) {
      const x = rnd() * W, y = rnd() * H, r = rnd() < 0.75 ? 3 + rnd() * 5 : 8 + rnd() * 9, n = 4 + Math.floor(rnd() * 4), a0 = rnd() * 6.283;
      const pts = [];
      for (let k = 0; k < n; k++) { const rr = r * (0.55 + rnd() * 0.55), a = a0 + k * 6.283 / n; pts.push((x + rr * Math.cos(a)).toFixed(1) + ',' + (y + rr * Math.sin(a)).toFixed(1)); }
      chips += `<polygon points="${pts.join(' ')}" fill="${pal[Math.floor(rnd() * pal.length)]}" fill-opacity="${((night ? 0.16 : 0.2) + rnd() * 0.14).toFixed(2)}"/>`;
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">`
      + `<filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" stitchTiles="stitch"/>`
      + `<feColorMatrix values="0 0 0 0 ${night ? 1 : 0.35} 0 0 0 0 ${night ? 1 : 0.3} 0 0 0 0 ${night ? 1 : 0.25} 0 0 0 ${night ? 0.05 : 0.08} 0"/></filter>`
      + `<rect width="100%" height="100%" fill="${night ? '#2c2e32' : '#f6f3ec'}"/><rect width="100%" height="100%" filter="url(#n)"/>${chips}</svg>`;
    return (tzCache[night] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
  };

  // Big holidays for the countdown box (local dates; Easter and Thanksgiving are worked out each year)
  const easter = (y) => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    mo = Math.floor((h + l - 7 * m + 114) / 31), dy = ((h + l - 7 * m + 114) % 31) + 1; return new Date(y, mo - 1, dy); };
  const nthWeekday = (y, mo, wd, n) => { const d = new Date(y, mo, 1); const off = (wd - d.getDay() + 7) % 7; return new Date(y, mo, 1 + off + 7 * (n - 1)); };
  const holidays = (y) => [
    { n: "Valentine's Day", e: '💖', c: 'red', d: new Date(y, 1, 14) },
    { n: "St. Patrick's Day", e: '🍀', c: 'green', d: new Date(y, 2, 17) },
    { n: 'Easter', e: '🐰', c: 'purple', d: easter(y) },
    { n: 'the 4th of July', e: '🇺🇸', c: 'blue', d: new Date(y, 6, 4) },
    { n: 'Halloween', e: '🎃', c: 'gold', d: new Date(y, 9, 31) },
    { n: 'Thanksgiving', e: '🦃', c: 'gold', d: nthWeekday(y, 10, 4, 4) },
    { n: 'Christmas', e: '🎄', c: 'red', d: new Date(y, 11, 25) },
  ];
  // Every countdown for the pop-up: big holidays, fun kid days and family birthdays (next date for each, soonest first)
  const funDays = (y) => [
    { n: 'Earth Day', e: '🌎', c: 'green', d: new Date(y, 3, 22) },
    { n: "Mother's Day", e: '💐', c: 'purple', d: nthWeekday(y, 4, 0, 2) },
    { n: "Father's Day", e: '👔', c: 'blue', d: nthWeekday(y, 5, 0, 3) },
    { n: "New Year's Eve", e: '🎆', c: 'blue', d: new Date(y, 11, 31) },
  ];
  let BIRTHDAYS = []; // set from the card's birthdays config
  const birthdays = (y) => BIRTHDAYS.map((b) => ({ n: `${b.who}'s Birthday`, e: b.e, c: b.c, bday: true, d: new Date(y, b.m, b.d), age: y - b.y, kid: b.y > 2010 }));
  const allCountdowns = () => {
    const t = new Date(); const today = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    const best = {};
    [t.getFullYear(), t.getFullYear() + 1].forEach((y) => holidays(y).concat(funDays(y), birthdays(y)).forEach((h) => {
      if (h.d >= today && (!best[h.n] || h.d < best[h.n].d)) best[h.n] = h;
    }));
    return Object.values(best).map((h) => Object.assign({}, h, { days: Math.round((h.d - today) / 864e5) })).sort((a, b) => a.days - b.days);
  };
  const nextHoliday = () => {
    const t = new Date(); const today = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    const all = holidays(t.getFullYear()).concat(holidays(t.getFullYear() + 1));
    const h = all.find((x) => x.d >= today);
    return Object.assign({}, h, { days: Math.round((h.d - today) / 864e5) });
  };

  class BoysRoomCast extends HTMLElement {
    setConfig(c) {
      // Home-specific settings (speaker, Plex server, kids, music, birthdays, YouTube) come from the card's own config.
      this._c = Object.assign({
        entity: '',                 // the Cast hub this screen runs on
        room: 'Kids Room',
        server: '',                 // Plex server machine id
        tv_library: '',
        movie_library: '',
        movie_ratings: ['G', 'TV-Y', 'TV-Y7', 'TV-G', 'PG'],
        pg_genres: ['Animation', 'Family', 'Children', 'Kids'],   // PG movies only if they have one of these genres
        hide: ['Family Guy', 'The Simpsons', 'King of the Hill', "Bob's Burgers", 'The Critic', 'Futurama', 'The Ren & Stimpy Show', 'Creature Commandos'],
        idle_close_s: 180,
        timer_entity: '',
        kids: [],                   // [{ name, entity (input_number), item, color }]
        goal_entity: '',
        bedtime_entity: '',         // on = bedtime lock screen
        unlock_entity: '',          // on = parent override for tonight
        lock_entity: '',            // bedtime schedule + manual lock, combined
        speaker: '',
        speaker_name: 'Speaker',
        speaker_host: '',           // the speaker's address, which serves the album art for each song in the list
        max_volume: 0.35,      // the + button never goes past this
        start_volume: 0.2,     // starting volume if the speaker is louder than the cap
        music: [],                  // [{ name, emoji, type, id, color, art, ma (Music Assistant id, lists the songs) }]
        sonos_albums: true,    // also show every album saved in Sonos favorites
        ma_player: '',              // Music Assistant's player for the speaker
        weather_entity: 'weather.forecast_home',
        youtube: { app_name: 'youtube', playlist_id: '', videos: '' },
        birthdays: [],              // [{ who, y, m (0-11), d, e (emoji), c (colour) }]
      }, c || {});
      BIRTHDAYS = this._c.birthdays || [];
      if (!this._ddeBound) { this._ddeBound = true; window.addEventListener('ll-custom', (e) => { if (e.detail && e.detail.boys_weather) this._openWeather(); }); }
      const S = 'plex://' + this._c.server;
      this._tabs = [
        { k: 'cont', g: 'tv', n: 'Keep Watching', emoji: '⏯️', ondeck: true },
        { k: 'otv', g: 'tv', n: 'O TV', emoji: '🦖', coll: 'O TV' },
        { k: 'rtv', g: 'tv', n: 'Russ TV', emoji: '🚀', coll: 'Russ TV' },
        { k: 'yt', g: 'tv', n: 'Danny Go!', emoji: '🕺', youtube: true },
        { k: 'tv', g: 'tv', n: 'All Kids TV', emoji: '📺', src: [S + '/' + this._c.tv_library, 'library'] },
        { k: 'mov', g: 'mov', n: 'All Kids Movies', emoji: '🍿', movies: true },
        { k: 'ball', g: 'mov', n: 'Ball is Life', emoji: '🏀', coll: 'Ball is Life' },
        { k: 'anim', g: 'mov', n: 'Animated', emoji: '🎨', coll: 'Animation Studios' },
        { k: 'dance', g: 'mov', n: 'Dance Party', emoji: '🕺', coll: 'Dance Party' },
        { k: 'xmas', g: 'mov', n: 'Christmas', emoji: '🎄', coll: 'Christmas' },
        { k: 'hween', g: 'mov', n: 'Halloweeners', emoji: '🎃', coll: 'Halloweeners' },
      ];
      this._cache = this._cache || {};
      this._stack = this._stack || [];
      if (!this.shadowRoot) {
        this.attachShadow({ mode: 'open' });
        this.shadowRoot.addEventListener('click', (e) => this._click(e));
        this.shadowRoot.addEventListener('pointerdown', () => this._touch());
        this.shadowRoot.addEventListener('scroll', () => this._touch(), true);
      }
    }
    set hass(h) {
      this._h = h;
      const day = dayNum();
      if (day !== this._day) { this._day = day; this._reveal = false; this._loadAnimal(); }
      this._checkPoints();
      this._render();
    }
    getCardSize() { return 10; }
    connectedCallback() {
      clearInterval(this._clk);
      this._clk = setInterval(() => {
        this._render();
        const s = this.shadowRoot && this.shadowRoot.querySelector('.bsec');   // seconds tick without a full redraw
        if (s) s.textContent = String(new Date().getSeconds()).padStart(2, '0');
        const tn = this.shadowRoot && this.shadowRoot.querySelectorAll('.tnum');   // timer countdown ticks without a redraw
        if (tn && tn.length) { const ts = this._timers(); tn.forEach((n) => { const t = ts[Number(n.dataset.i)]; if (t) n.textContent = this._fmt(this._tRem(t)); }); }
      }, 1000);
    }   // keeps the bedtime clock current
    disconnectedCallback() { clearInterval(this._clk); }
    _locked() { const l = this._st(this._c.lock_entity); if (l) return l.state === 'on'; const b = this._st(this._c.bedtime_entity), u = this._st(this._c.unlock_entity); return !!(b && b.state === 'on' && !(u && u.state === 'on')); }
    _bedHtml2() {
      const d = new Date(), h = d.getHours() % 12 || 12, m = String(d.getMinutes()).padStart(2, '0');
      return `<div class="bed" data-act="wig">${this._sky()}<div class="bclock"><span class="btime">${h}:${m}</span><span class="bsec">${String(d.getSeconds()).padStart(2, '0')}</span></div>
        <div class="shoutwrap"></div><div class="block"><ha-icon icon="mdi:lock"></ha-icon></div></div>`;
    }
    // Taps on the bedtime screen work on the live DOM (no redraw), so the animations never restart or blink.
    _bedTap() {
      const R = this.shadowRoot, now = Date.now();
      const lock = R.querySelector('.block');
      if (lock) { lock.classList.remove('wig', 'fade'); void lock.offsetWidth; lock.classList.add('wig'); }
      clearTimeout(this._wigT); clearTimeout(this._wigT2);
      this._wigT = setTimeout(() => { const l = this.shadowRoot.querySelector('.block'); if (l) l.classList.add('fade'); }, 1600);          // lock lingers, then fades
      this._wigT2 = setTimeout(() => { const l = this.shadowRoot.querySelector('.block'); if (l) l.classList.remove('wig', 'fade'); }, 2200);
      this._taps = (this._taps || []).filter((t) => now - t < 2500).concat(now);
      if (this._taps.length < 3 || this._shout) return;
      this._taps = []; this._shout = true;
      const bed = R.querySelector('.bed'), wrap = R.querySelector('.shoutwrap');
      const cols = ['#e8b84f', '#d26b5f', '#6fa8dc', '#7fb77e'];
      if (wrap) wrap.innerHTML = `<div class="shout">${'GO TO BED!'.split('').map((c, i) => `<span style="animation-delay:${i * 45}ms, ${550 + i * 45}ms;color:${cols[i % 4]}">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</div><div class="zz">😴🛏️</div>`;
      if (bed) bed.classList.add('shouting');
      clearTimeout(this._shoutT); clearTimeout(this._shoutT2);
      this._shoutT = setTimeout(() => { const b = this.shadowRoot.querySelector('.bed'); if (b) b.classList.add('fading'); }, 3600);   // stays up ~4 s, then fades
      this._shoutT2 = setTimeout(() => {
        this._shout = false; const b = this.shadowRoot.querySelector('.bed'), w = this.shadowRoot.querySelector('.shoutwrap');
        if (b) b.classList.remove('shouting', 'fading'); if (w) w.innerHTML = ''; this._render();
      }, 4300);
    }
    _bedHtml() {
      const d = new Date(), h = d.getHours() % 12 || 12, m = String(d.getMinutes()).padStart(2, '0');
      const cols = ['#e8b84f', '#d26b5f', '#6fa8dc', '#7fb77e'];
      const shout = this._shout ? `<div class="shout">${'GO TO BED!'.split('').map((c, i) => `<span style="animation-delay:${i * 45}ms, ${500 + i * 45}ms;color:${cols[i % 4]}">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</div><div class="zz">😴🛏️</div>` : '';
      return `<div class="bed" data-act="wig">${shout || `<div class="bclock"><span class="btime">${h}:${m}</span><span class="bsec">${String(d.getSeconds()).padStart(2, '0')}</span></div>`}
        <div class="block ${this._wig ? 'wig' : ''}"><ha-icon icon="mdi:lock"></ha-icon></div></div>`;
    }
    _st(id) { return this._h && this._h.states[id]; }
    _pal() {
      const n = this._st('binary_sensor.dashboard_night');
      return (!n || n.state === 'on')
        ? { night: true, bg: '#303237', tile: '#45484f', text: '#f3efe7', muted: '#bab6ae', sh: '#151618', line: 'rgba(255,255,255,0.18)',
            gold: '#e8b84f', red: '#d26b5f', blue: '#6fa8dc', green: '#7fb77e', purple: '#b48ad6', ink: '#1e1e1e' }
        : { night: false, bg: '#f6f3ec', tile: '#e4e1d9', text: '#1e1e1e', muted: '#5d5a54', sh: '#1e1e1e', line: 'rgba(0,0,0,0.15)',
            gold: '#f0c04a', red: '#e3725f', blue: '#7db4e6', green: '#8cc78a', purple: '#c39be6', ink: '#1e1e1e' };
    }
    _animal() { return ANIMALS[(this._day * 7 + 3) % ANIMALS.length]; }
    _joke() { return JOKES[(this._day * 11 + 5) % JOKES.length]; }
    async _loadAnimal() {
      const a = this._animal(); if (wiki[a[0]]) return;
      wiki[a[0]] = { loading: true };
      try {
        const r = await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(a[0]));
        const j = await r.json();
        wiki[a[0]] = { img: (j.originalimage && j.originalimage.source) || (j.thumbnail && j.thumbnail.source) || '' };
      } catch (e) { wiki[a[0]] = { img: '' }; }
      this._key = null; this._render();
    }

    // ---------- Plex ----------
    async _browse(id, type) {
      const key = type + '|' + id;
      if (this._cache[key]) return this._cache[key];
      const r = await this._h.callWS({ type: 'media_player/browse_media', entity_id: this._c.entity, media_content_type: type, media_content_id: id });
      const hide = new Set(this._c.hide.map((x) => x.toLowerCase().trim()));
      const kids = (r.children || []).filter((x) => x.media_class !== 'directory' && (x.can_play || x.can_expand) && !hide.has(String(x.title || '').toLowerCase().trim())
        && !hide.has(String(x.title || '').split(' - ')[0].toLowerCase().trim()));
      const out = { title: r.title, items: kids, all: r.children || [] };
      this._cache[key] = out;
      return out;
    }
    async _plex() {       // server address + token, taken from a poster URL HA already hands out
      if (this._px) return this._px;
      const r = await this._browse('plex://' + this._c.server + '/' + this._c.tv_library, 'library');
      const t = (r.all.find((x) => x.thumbnail && x.thumbnail.startsWith('http')) || {}).thumbnail;
      if (!t) throw new Error('No Plex address found');
      const u = new URL(t);
      this._px = { base: u.origin, tok: u.searchParams.get('X-Plex-Token') };
      return this._px;
    }
    async _movies() {
      if (this._cache.movies) return this._cache.movies;
      const { base, tok } = await this._plex();
      const q = new URLSearchParams({ type: '1', contentRating: this._c.movie_ratings.join(','), sort: 'titleSort', 'X-Plex-Token': tok });
      const r = await fetch(`${base}/library/sections/${this._c.movie_library}/all?${q}`, { headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error('Plex said ' + r.status);
      const md = ((await r.json()).MediaContainer || {}).Metadata || [];
      const g = new RegExp(this._c.pg_genres.join('|'), 'i');
      const items = md
        .filter((m) => m.contentRating !== 'PG' || (m.Genre || []).some((x) => g.test(x.tag)))
        .map((m) => ({
          title: m.title, media_class: 'movie', media_content_type: 'movie', can_play: true, can_expand: false,
          media_content_id: 'plex://' + this._c.server + '/' + m.ratingKey,
          thumbnail: m.thumb ? `${base}/photo/:/transcode?width=320&height=480&minSize=1&upscale=1&url=${encodeURIComponent(m.thumb)}&X-Plex-Token=${tok}` : '',
        }));
      this._cache.movies = { items };
      return this._cache.movies;
    }
    _fromPlex(m, base, tok) {
      const tc = (p, w, h) => p ? `${base}/photo/:/transcode?width=${w}&height=${h}&minSize=1&upscale=1&url=${encodeURIComponent(p)}&X-Plex-Token=${tok}` : '';
      const show = m.type === 'show', ep = m.type === 'episode';
      return { title: m.title, sub: ep ? (m.grandparentTitle || '') + (m.parentIndex != null && m.index != null ? ` · S${m.parentIndex} E${m.index}` : '') : '',
        media_class: show ? 'tv_show' : m.type, media_content_type: show ? 'show' : m.type, can_play: true, can_expand: show || m.type === 'season',
        media_content_id: 'plex://' + this._c.server + '/' + m.ratingKey,
        thumbnail: ep ? tc(m.thumb || m.art, 480, 270) : tc(m.thumb, 320, 480),
        badge: ep ? tc(m.grandparentThumb, 120, 180) : '' };
    }
    async _onDeck() {     // Keep Watching: next-up and part-watched episodes from Kid TV, with the show's poster
      if (this._cache.ondeck) return this._cache.ondeck;
      const { base, tok } = await this._plex();
      const r = await fetch(`${base}/library/sections/${this._c.tv_library}/onDeck?X-Plex-Token=${tok}`, { headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error('Plex said ' + r.status);
      const hide = new Set(this._c.hide.map((x) => x.toLowerCase().trim()));
      const items = (((await r.json()).MediaContainer || {}).Metadata || [])
        .filter((m) => !hide.has(String(m.grandparentTitle || '').toLowerCase().trim())).map((m) => this._fromPlex(m, base, tok));
      return (this._cache.ondeck = { items });
    }
    async _collection(name, g) {     // a Plex collection by name, looked up in the Kid TV and Movies libraries
      const ck = 'coll|' + g + '|' + name; if (this._cache[ck]) return this._cache[ck];
      const { base, tok } = await this._plex();
      const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const H = { headers: { Accept: 'application/json' } };
      let hit = null;
      // movie tabs look in Movies first, TV tabs in Kid TV first (both libraries can have a "Christmas")
      for (const lib of g === 'mov' ? [this._c.movie_library, this._c.tv_library] : [this._c.tv_library, this._c.movie_library]) {
        const r = await fetch(`${base}/library/sections/${lib}/collections?X-Plex-Token=${tok}`, H);
        if (!r.ok) continue;
        const md = ((await r.json()).MediaContainer || {}).Metadata || [];
        hit = md.find((m) => norm(m.title) === norm(name)) || md.find((m) => norm(m.title).startsWith(norm(name))) || md.find((m) => norm(m.title).length > 4 && norm(name).startsWith(norm(m.title)));
        if (hit) break;
      }
      if (!hit) throw new Error(`No Plex collection called "${name}"`);
      const r2 = await fetch(`${base}/library/collections/${hit.ratingKey}/children?X-Plex-Token=${tok}`, H);
      if (!r2.ok) throw new Error('Plex said ' + r2.status);
      const items = (((await r2.json()).MediaContainer || {}).Metadata || []).map((m) => this._fromPlex(m, base, tok));
      return (this._cache[ck] = { items });
    }
    _cur() { return this._stack.length ? this._stack[this._stack.length - 1] : null; }
    async _load(force) {
      const tok = (this._tok = (this._tok || 0) + 1);
      this._sel = null; this._err = null; this._items = null; this._key = null; this._render();
      try {
        const cur = this._cur(), t = this._tabs.find((x) => x.k === this._tab);
        if (force) { if (cur) delete this._cache[cur.type + '|' + cur.id]; else if (t.movies) delete this._cache.movies; else if (t.coll) delete this._cache['coll|' + t.g + '|' + t.coll]; else if (t.ondeck) delete this._cache.ondeck; else delete this._cache[t.src[1] + '|' + t.src[0]]; }
        const res = cur ? await this._browse(cur.id, cur.type) : t.movies ? await this._movies() : t.coll ? await this._collection(t.coll, t.g) : t.ondeck ? await this._onDeck() : await this._browse(t.src[0], t.src[1]);
        if (tok !== this._tok) return;
        this._items = res.items;
      } catch (e) {
        if (tok !== this._tok) return;
        this._err = (e && e.message) || 'Plex is not responding';
      }
      this._key = null; this._render();
    }
    _wide(x) { return x.media_class === 'episode' || x.media_content_type === 'episode'; }
    _playable(x) { return ['movie', 'episode', 'video', 'clip'].includes(x.media_content_type) || (x.can_play && !x.can_expand); }
    async _play(x, shuffle) {
      if (this._playing) return;
      this._playing = true; this._key = null; this._render();
      const id = x.media_content_id;
      const call = (mid) => this._h.callService('media_player', 'play_media', { entity_id: this._c.entity, media_content_id: mid, media_content_type: x.media_content_type });
      try {
        if (shuffle) await call(id + (id.includes('?') ? '&' : '?') + 'shuffle=1');
        else { try { await call(id + (id.includes('?') ? '&' : '?') + 'resume=1'); } catch (e) { await call(id); } }
        this._closePanel();
      } catch (e) { this._err = 'Could not start: ' + ((e && e.message) || e); }
      this._playing = false; this._key = null; this._render();
    }
    // ---------- music (Sonos) ----------
    async _loadAlbums() {
      if (!this._c.sonos_albums || this._albums) return;
      this._albums = [];
      try {
        const fav = await this._h.callWS({ type: 'media_player/browse_media', entity_id: this._c.speaker, media_content_type: 'favorites', media_content_id: '' });
        const folder = (fav.children || []).find((x) => /album/i.test(x.media_content_id || '') || /^albums?$/i.test(x.title || ''));
        if (folder) {
          const r = await this._h.callWS({ type: 'media_player/browse_media', entity_id: this._c.speaker, media_content_type: folder.media_content_type, media_content_id: folder.media_content_id });
          const have = new Set(this._c.music.map((m) => m.name.toLowerCase()));
          this._albums = (r.children || []).filter((x) => x.can_play && !have.has(String(x.title).toLowerCase()))
            .map((x) => ({ name: x.title, emoji: '💿', type: x.media_content_type, id: x.media_content_id, art: x.thumbnail || '', color: 'green' }));
        }
      } catch (e) { /* no album favorites — fine */ }
      this._key = null; this._render();
    }
    _musicList() { return this._c.music.concat(this._albums || []); }
    _vol() { const s = this._st(this._c.speaker); return s ? (s.attributes.volume_level || 0) : 0; }
    async _playMusic(m) {
      if (this._playing) return;
      this._playing = m.name; this._key = null; this._render();
      const sp = this._c.speaker, s = this._st(sp);
      try {
        // play in the Hallway only: drop it out of any group with the kitchen / courtyard first
        const grp = (s && s.attributes.group_members) || [];
        if (grp.length > 1) { await this._h.callService('media_player', 'unjoin', { entity_id: sp }); await new Promise((r) => setTimeout(r, 1200)); }
        if (this._vol() > this._c.max_volume) await this._h.callService('media_player', 'volume_set', { entity_id: sp, volume_level: this._c.start_volume });
        await this._h.callService('media_player', 'play_media', { entity_id: sp, media_content_type: m.type, media_content_id: m.id, enqueue: 'replace' });
        this._qName = m.name; this._queue = null;
        [1500, 4500].forEach((t) => setTimeout(() => this._loadQueue(), t));   // the queue fills in over a few seconds
      } catch (e) { this._musicErr = 'Could not start: ' + ((e && e.message) || e); }
      this._playing = false; this._key = null; this._render();
    }
    async _loadQueue() {
      try {
        const r = await this._h.callService('sonos', 'get_queue', {}, { entity_id: this._c.speaker }, false, true);
        this._queue = ((r && r.response) || {})[this._c.speaker] || [];
      } catch (e) { this._queue = []; }
      this._key = null; this._render();
    }
    _volStep(d) {
      const cap = this._c.max_volume, v = Math.round(Math.max(0, Math.min(cap, this._vol() + d)) * 100) / 100;
      this._h.callService('media_player', 'volume_set', { entity_id: this._c.speaker, volume_level: v });
    }
    _musicHtml() {
      const s = this._st(this._ctlEnt()) || { state: 'unavailable', attributes: {} }, a = s.attributes;
      const on = ['playing', 'paused', 'buffering'].includes(s.state) && a.media_title;
      const cap = this._c.max_volume, v = Math.min(1, (a.volume_level || 0) / cap), bars = 8;
      const meter = Array.from({ length: bars }, (_, i) => `<span class="${i < Math.round(v * bars) ? 'f' : ''}" style="height:${30 + i * 8}%"></span>`).join('');
      const tiles = this._musicList().map((m, i) => `<button class="mt ${m.color || 'gold'} ${this._playing === m.name ? 'busy' : ''} ${this._msel === i ? 'sel' : ''}" data-act="music" data-i="${i}">
          <div class="mart">${m.art ? `<img src="${esc(m.art)}" onerror="this.remove()">` : ''}<span class="memo">${m.emoji || '🎵'}</span></div>
          <div class="mname">${esc(m.name)}</div></button>`).join('');
      const qp = a.queue_position != null ? a.queue_position - 1 : -1;   // Sonos reports this 1-based; play_queue is 0-based
      const ql = this._msel != null ? this._collHtml(a) : this._queue && this._queue.length ? `<div class="ql"><div class="qh">🎵 ${esc(this._qName || 'Up next')}</div><div class="qs">`
        + this._queue.map((t, i) => `<button class="qt ${qp === i ? 'on' : ''}" data-act="qt" data-i="${i}"><span class="qn">${qp === i ? '♪' : i + 1}</span>`
          + `<span class="qa"><img loading="lazy" src="http://${this._c.speaker_host}:1400/getaa?s=1&u=${encodeURIComponent(t.media_content_id || '')}" onerror="this.remove()"></span>`
          + `<span class="qx"><b>${esc(t.media_title)}</b><small>${esc(t.media_artist || '')}</small></span></button>`).join('') + '</div></div>' : '';
      const np = `<div class="np"><div class="nleft">
          <div class="nart">${on && a.entity_picture ? `<img src="${esc(a.entity_picture)}" onerror="this.remove()">` : '<span>🎵</span>'}</div>
          <div class="ntext"><div class="nk">${on ? (s.state === 'paused' ? 'Paused' : 'Now playing') : 'Nothing playing'} · ${esc(this._c.speaker_name)}</div>
            <div class="nt">${on ? esc(a.media_title) : 'Pick some music! 👇'}</div><div class="na">${on ? esc(a.media_artist || a.media_album_name || '') : ''}</div></div></div>
          <div class="ctl">
            <button class="cb sm ${a.shuffle ? 'on' : ''}" data-act="shuf" ${on ? '' : 'disabled'}><ha-icon icon="mdi:shuffle-variant"></ha-icon></button>
            <button class="cb" data-act="prev" ${on ? '' : 'disabled'}><ha-icon icon="mdi:skip-previous"></ha-icon></button>
            <button class="cb big" data-act="pp" ${on ? '' : 'disabled'}><ha-icon icon="${s.state === 'playing' ? 'mdi:pause' : 'mdi:play'}"></ha-icon></button>
            <button class="cb" data-act="next" ${on ? '' : 'disabled'}><ha-icon icon="mdi:skip-next"></ha-icon></button>
          </div>
          <div class="vol">
            <button class="cb" data-act="vdn"><ha-icon icon="mdi:volume-minus"></ha-icon></button>
            <div class="meter">${meter}</div>
            <button class="cb" data-act="vup" ${a.volume_level >= cap - 0.005 ? 'disabled' : ''}><ha-icon icon="mdi:volume-plus"></ha-icon></button>
          </div></div>`;
      return `<div class="panel music ${this._enter ? 'enter' : ''}"><div class="hdr"><span class="h1">Music 🎶</span><span class="hint">plays in the ${esc(this._c.speaker_name)}</span>
          <button class="x" data-act="close"><ha-icon icon="mdi:close"></ha-icon></button></div>
        ${this._musicErr ? `<div class="merr">${esc(this._musicErr)}</div>` : ''}
        <div class="mbody"><div class="scroll"><div class="mgrid" style="grid-template-columns:repeat(${ql ? 4 : Math.max(5, Math.ceil(this._musicList().length / 2))}, minmax(0, 1fr))">${tiles}</div></div>${ql}</div>${np}</div>`;
    }
    _ctlEnt() { const m = this._st(this._c.ma_player); return m && m.attributes.app_id === 'music_assistant' && m.state !== 'off' ? this._c.ma_player : this._c.speaker; }
    async _selectMusic(i) {
      const m = this._musicList()[i]; if (!m) return;
      if (!m.ma) { this._playMusic(m); return; }   // Sonos-only favorite: just play it
      this._msel = i; this._mtracks = null; this._mErr = null; this._key = null; this._render();
      const tok = (this._mtok = (this._mtok || 0) + 1);
      try {
        const r = await this._h.callWS({ type: 'media_player/browse_media', entity_id: this._c.ma_player, media_content_type: m.ma.includes('/album/') ? 'album' : 'playlist', media_content_id: m.ma });
        if (tok !== this._mtok) return;
        this._mtracks = (r.children || []).filter((x) => x.can_play);
      } catch (e) { if (tok === this._mtok) this._mErr = (e && e.message) || 'Could not load the songs'; }
      this._key = null; this._render();
    }
    async _maPlay(ids, shuffle, label) {
      if (this._playing) return;
      this._playing = label || true; this._musicErr = null; this._key = null; this._render();
      const sp = this._c.speaker, s = this._st(sp), mp = this._c.ma_player;
      try {
        const grp = (s && s.attributes.group_members) || [];   // Hallway only — leave the kitchen/courtyard group first
        if (grp.length > 1) { await this._h.callService('media_player', 'unjoin', { entity_id: sp }); await new Promise((r) => setTimeout(r, 1200)); }
        if (this._vol() > this._c.max_volume) await this._h.callService('media_player', 'volume_set', { entity_id: sp, volume_level: this._c.start_volume });
        // shuffle rides along with the play request (Music Assistant, HA 2026.12) instead of a separate shuffle_set first
        await this._h.callService('music_assistant', 'play_media', { entity_id: mp, media_id: ids, enqueue: 'replace', shuffle: !!shuffle });
      } catch (e) { this._musicErr = 'Could not start: ' + ((e && e.message) || e); }
      this._playing = false; this._key = null; this._render();
    }
    _collHtml(a) {
      const m = this._musicList()[this._msel] || {}, cur = String(a.media_title || '');
      const isCur = (t) => cur && (t.title === cur || String(t.title).endsWith(' - ' + cur));
      const split = (t) => { const s = String(t.title || ''), k = s.indexOf(' - '); return k > 0 ? [s.slice(k + 3), s.slice(0, k)] : [s, '']; };
      let rows;
      if (this._mErr) rows = `<div class="qmsg">${esc(this._mErr)}</div>`;
      else if (!this._mtracks) rows = `<div class="qmsg"><div class="spin"></div></div>`;
      else rows = this._mtracks.map((t, i) => { const [ti, ar] = split(t); return `<button class="qt ${isCur(t) ? 'on' : ''}" data-act="mtr" data-i="${i}"><span class="qn">${isCur(t) ? '♪' : i + 1}</span>`
        + `<span class="qa">${t.thumbnail ? `<img loading="lazy" src="${esc(t.thumbnail)}" onerror="this.remove()">` : ''}</span><span class="qx"><b>${esc(ti)}</b><small>${esc(ar)}</small></span></button>`; }).join('');
      return `<div class="ql"><div class="qhead"><div class="qh">${esc(m.emoji || '🎵')} ${esc(m.name || '')}</div>
        <div class="qbtns"><button class="qb go" data-act="mplay"><ha-icon icon="mdi:play"></ha-icon>Play</button><button class="qb" data-act="mshuf"><ha-icon icon="mdi:shuffle-variant"></ha-icon>Shuffle</button></div></div>
        <div class="qs">${rows}</div></div>`;
    }
    // ---------- weather pop-up ----------
    async _openWeather() {
      if (this._locked()) return;
      this._enter = true; this._panel = 'weather'; this._wx = this._wx || null; this._touch(); this._key = null; this._render();
      try {
        const get = async (type) => { const r = await this._h.callService('weather', 'get_forecasts', { type }, { entity_id: this._c.weather_entity }, false, true);
          return (((r && r.response) || {})[this._c.weather_entity] || {}).forecast || []; };
        const [hourly, daily] = await Promise.all([get('hourly'), get('daily')]);
        this._wx = { hourly, daily, t: Date.now() };
      } catch (e) { this._wx = { err: (e && e.message) || 'No forecast right now' }; }
      this._key = null; this._render();
    }
    _wxIcon(cond, night, size) {
      const m = { 'clear-night': 'clear-night', 'cloudy': 'cloudy', 'exceptional': 'not-available', 'fog': night ? 'fog-night' : 'fog-day', 'hail': 'hail', 'lightning': 'thunderstorms', 'lightning-rainy': 'thunderstorms-rain',
        'partlycloudy': night ? 'partly-cloudy-night' : 'partly-cloudy-day', 'pouring': 'extreme-rain', 'rainy': 'rain', 'snowy': 'snow', 'snowy-rainy': 'sleet', 'sunny': night ? 'clear-night' : 'clear-day', 'windy': 'wind', 'windy-variant': 'wind' };
      return `<img class="wxi" style="width:${size}px;height:${size}px" src="https://bmcdn.nl/assets/weather-icons/v2.0/fill/${m[cond] || 'not-available'}.svg" onerror="this.style.visibility='hidden'">`;
    }
    _weatherHtml() {
      const w = this._st(this._c.weather_entity) || { state: '', attributes: {} }, A = w.attributes, sun = this._st('sun.sun');
      const nightNow = sun && sun.state === 'below_horizon';
      const tNow = parseFloat(((this._c.station && this._st(this._c.station + 'temperature')) || {}).state); // optional weather station prefix
      const temp = Math.round(isNaN(tNow) ? A.temperature : tNow);
      const nice = (c) => ({ 'clear-night': 'Clear night', partlycloudy: 'Partly cloudy', 'lightning-rainy': 'Stormy', 'snowy-rainy': 'Sleet', 'windy-variant': 'Windy', pouring: 'Pouring rain' }[c] || (c ? c[0].toUpperCase() + c.slice(1) : ''));
      const X = this._wx;
      let body;
      if (!X) body = `<div class="msg"><div class="spin"></div><div>Checking the sky…</div></div>`;
      else if (X.err) body = `<div class="msg"><span class="bigmsg">🌫️</span><div>No forecast right now.<br><small>${esc(X.err)}</small></div></div>`;
      else {
        const hrs = X.hourly.slice(0, 12).map((h, i) => { const d = new Date(h.datetime), hr = d.getHours(), n = hr < 6 || hr >= 18;
          return `<div class="wh"><div class="wht">${i === 0 ? 'Now' : (hr % 12 || 12) + (hr < 12 ? 'am' : 'pm')}</div>${this._wxIcon(h.condition, n, 44)}<div class="whd">${Math.round(h.temperature)}°</div>`
            + `${h.precipitation_probability != null ? `<div class="whp">💧${Math.round(h.precipitation_probability)}%</div>` : ''}</div>`; }).join('');
        const lo = Math.min(...X.daily.slice(0, 7).map((d) => d.templow != null ? d.templow : d.temperature)), hi = Math.max(...X.daily.slice(0, 7).map((d) => d.temperature));
        const days = X.daily.slice(0, 7).map((d, i) => { const dt = new Date(d.datetime), l = d.templow != null ? d.templow : d.temperature;
          const L = ((l - lo) / Math.max(1, hi - lo)) * 100, H = ((d.temperature - lo) / Math.max(1, hi - lo)) * 100;
          return `<div class="wd"><div class="wdn">${i === 0 ? 'Today' : dt.toLocaleDateString('en-US', { weekday: 'short' })}</div>${this._wxIcon(d.condition === 'clear-night' ? 'sunny' : d.condition, false, 40)}`
            + `<div class="wdp">${d.precipitation_probability ? '💧' + Math.round(d.precipitation_probability) + '%' : ''}</div><div class="wdl">${Math.round(l)}°</div>`
            + `<div class="wdb"><span style="left:${L}%;width:${Math.max(4, H - L)}%"></span></div><div class="wdh">${Math.round(d.temperature)}°</div></div>`; }).join('');
        body = `<div class="wsec">⏰ Next hours</div><div class="whs">${hrs}</div><div class="wsec">📅 This week</div><div class="wds">${days}</div>`;
      }
      return `<div class="panel weather ${this._enter ? 'enter' : ''}"><div class="hdr"><div class="wnow">${this._wxIcon(w.state, nightNow, 72)}<span class="wt">${isNaN(temp) ? '—' : temp + '°'}</span>`
        + `<span class="wc">${esc(nice(w.state))}<small>${A.humidity != null ? '💧 ' + Math.round(A.humidity) + '% humidity' : ''}${A.wind_speed != null ? ' · 🌬️ ' + Math.round(A.wind_speed) + ' ' + (A.wind_speed_unit || 'mph') : ''}</small></span></div>`
        + `<button class="x" data-act="close"><ha-icon icon="mdi:close"></ha-icon></button></div><div class="scroll">${body}</div></div>`;
    }
    // ---------- in-dashboard video player: Plex (HLS stream) and YouTube (embed) ----------
    _hms(s) { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`; }
    _vMount(html) {
      if (!this._vHost) {   // lives on <body>, outside the card, so the card's redraws never interrupt the video
        const host = document.createElement('div'); host.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#000;';
        this._vRoot = host.attachShadow({ mode: 'open' }); document.body.appendChild(host); this._vHost = host;
        this._vRoot.addEventListener('click', (e) => this._vClick(e));
      }
      this._vRoot.innerHTML = `<style>${VCSS}</style>${html}`;
      return this._vRoot;
    }
    _vTeardown() {
      const s = this._vState; clearInterval(this._vTick); clearTimeout(this._vUiT);
      if (s && s.kind === 'plex' && s.md) { this._vTimeline('stopped'); fetch(`${s.base}/video/:/transcode/universal/stop?session=${s.sid}&X-Plex-Token=${s.tok}`).catch(() => {}); }
      if (this._hls) { try { this._hls.destroy(); } catch (x) {} this._hls = null; }
      const v = this._vRoot && this._vRoot.querySelector('video'); if (v) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (x) {} }
    }
    _vClose() { this._vTeardown(); if (this._vHost) this._vHost.remove(); this._vHost = this._vRoot = this._vState = null; this._touch(); }
    async _vPlex(x, shuffle) {
      if (this._playing) return;
      this._playing = true; this._key = null; this._render();
      try {
        const { base, tok } = await this._plex();
        const get = async (p) => { const r = await fetch(`${base}${p}${p.includes('?') ? '&' : '?'}X-Plex-Token=${tok}`, { headers: { Accept: 'application/json' } }); if (!r.ok) throw new Error('Plex said ' + r.status); return (await r.json()).MediaContainer || {}; };
        const rk = String(x.media_content_id || '').split('?')[0].split('/').pop();
        let md = ((await get('/library/metadata/' + rk)).Metadata || [])[0], leaves = null;
        if (!md) throw new Error('Could not find that one');
        if (md.type === 'show' || md.type === 'season') {
          leaves = (await get('/library/metadata/' + rk + '/allLeaves')).Metadata || [];
          if (!leaves.length) throw new Error('No episodes');
          md = shuffle ? leaves[Math.floor(Math.random() * leaves.length)] : (leaves.find((ep) => !ep.viewCount) || leaves[0]);
        }
        this._vTeardown();
        this._vState = { kind: 'plex', base, tok, get, shuffle, leaves };
        this._vPlay(md, shuffle ? 0 : null);
      } catch (e) { this._err = 'Could not play here: ' + ((e && e.message) || e); }
      this._playing = false; this._key = null; this._render();
    }
    async _vPlay(md, startSec, forceHls) {
      const s = this._vState; if (!s) return;
      this._vTeardown();
      const dur = (md.duration || 0) / 1000;
      let off = startSec != null ? startSec : (md.viewOffset || 0) / 1000;
      if (dur && off > dur * 0.95) off = 0;
      const start = Math.max(0, Math.floor(off)), part = md.Media && md.Media[0] && md.Media[0].Part && md.Media[0].Part[0], direct = !forceHls && !!(part && part.key);
      Object.assign(s, { md, dur, direct, off: direct ? 0 : start, sid: 'brc' + Date.now().toString(36) });
      const title = md.type === 'episode' ? `${md.grandparentTitle || ''} · ${md.title}` : md.title;
      const r = this._vMount(`<div class="vp"><video playsinline></video>
        <div class="msg on"><div class="spin"></div></div>
        <div class="ui"><div class="top"><button class="x" data-v="close"><ha-icon icon="mdi:close"></ha-icon></button><div class="tt">${esc(title)}</div><button class="app" data-v="app">Plex app</button></div>
          <div class="mid"><button data-v="back"><ha-icon icon="mdi:rewind-10"></ha-icon></button><button class="pp" data-v="pp"><ha-icon icon="mdi:pause"></ha-icon></button><button data-v="fwd"><ha-icon icon="mdi:fast-forward-30"></ha-icon></button></div>
          <div class="bot"><span class="cur">${this._hms(s.off)}</span><div class="pb" data-v="seek"><div class="pf"></div></div><span class="dur">${this._hms(dur)}</span></div></div></div>`);
      const v = r.querySelector('video');
      const q = new URLSearchParams({ path: '/library/metadata/' + md.ratingKey, mediaIndex: '0', partIndex: '0', protocol: 'hls', fastSeek: '1', directPlay: '0', directStream: '1',
        directStreamAudio: '1', videoQuality: '100', videoResolution: '1280x720', maxVideoBitrate: '4000', audioBoost: '100', location: 'lan', offset: String(s.off), session: s.sid,
        'X-Plex-Session-Identifier': s.sid, 'X-Plex-Client-Identifier': CID, 'X-Plex-Product': 'Boys Room Cast', 'X-Plex-Platform': 'Chrome', 'X-Plex-Device': 'Nest Hub Max', 'X-Plex-Token': s.tok });
      const url = `${s.base}/video/:/transcode/universal/start.m3u8?${q}`;
      v.addEventListener('playing', () => { this._vMsg(''); this._vIcon(); this._vUi(); });
      v.addEventListener('pause', () => { this._vIcon(); this._vUi(true); this._vTimeline('paused'); });
      v.addEventListener('waiting', () => this._vMsg('spin'));
      v.addEventListener('ended', () => this._vEnded());
      if (direct) {   // direct play: the original file straight from Plex, no converting
        v.addEventListener('loadedmetadata', () => { if (start > 5) v.currentTime = start; }, { once: true });
        v.addEventListener('error', () => { if (this._vState === s && s.md === md && s.direct) this._vPlay(md, start + (v.currentTime || 0) > start ? v.currentTime : start, true); }, { once: true });   // can't decode it: fall back to converting
        v.src = `${s.base}${part.key}?X-Plex-Token=${s.tok}`;
        v.play().catch(() => {});
      } else try {
        if (v.canPlayType('application/vnd.apple.mpegurl')) v.src = url;
        else {
          const Hls = await loadHls();
          if (!Hls.isSupported()) throw new Error("This screen can't play the stream");
          const h = new Hls({ maxBufferLength: 30 }); this._hls = h;
          h.on(Hls.Events.ERROR, (ev, d) => { if (d && d.fatal) this._vMsg('The video stopped (' + (d.details || 'error') + ')'); });
          h.loadSource(url); h.attachMedia(v);
        }
        v.play().catch(() => {});
      } catch (e) { this._vMsg((e && e.message) || 'The video would not start'); }
      let n = 0;
      this._vTick = setInterval(() => { this._vProg(); if (++n % 10 === 0 && !v.paused) this._vTimeline('playing'); }, 1000);
    }
    _vPos() { const s = this._vState, v = this._vRoot && this._vRoot.querySelector('video'); return s && v ? s.off + (v.currentTime || 0) : 0; }
    _vProg() {
      const s = this._vState, r = this._vRoot; if (!s || !r || s.kind !== 'plex') return;
      const p = this._vPos(), c = r.querySelector('.cur'), f = r.querySelector('.pf');
      if (c) c.textContent = this._hms(p); if (f && s.dur) f.style.width = Math.min(100, (p / s.dur) * 100) + '%';
    }
    _vTimeline(state) {
      const s = this._vState; if (!s || s.kind !== 'plex' || !s.md) return;
      const q = new URLSearchParams({ ratingKey: s.md.ratingKey, key: '/library/metadata/' + s.md.ratingKey, state, time: String(Math.round(this._vPos() * 1000)), duration: String(s.md.duration || 0),
        'X-Plex-Token': s.tok, 'X-Plex-Client-Identifier': CID, 'X-Plex-Product': 'Boys Room Cast', 'X-Plex-Session-Identifier': s.sid || '' });
      fetch(`${s.base}/:/timeline?${q}`).catch(() => {});
    }
    async _vEnded() {
      const s = this._vState; if (!s || s.kind !== 'plex') return;
      const md = s.md;
      fetch(`${s.base}/:/scrobble?identifier=com.plexapp.plugins.library&key=${md.ratingKey}&X-Plex-Token=${s.tok}`).catch(() => {});
      if (md.type === 'episode') {   // keep going: next episode (or another random one when shuffling)
        try {
          if (!s.leaves) s.leaves = (await s.get('/library/metadata/' + md.grandparentRatingKey + '/allLeaves')).Metadata || [];
          const L = s.leaves, i = L.findIndex((ep) => String(ep.ratingKey) === String(md.ratingKey));
          const nx = s.shuffle ? L[Math.floor(Math.random() * L.length)] : L[i + 1];
          if (nx) { s.md = null; return this._vPlay(nx, 0); }
        } catch (x) {}
      }
      s.md = null; this._vClose();
    }
    _vSeek(t) {
      const s = this._vState, v = this._vRoot && this._vRoot.querySelector('video'); if (!s || !v) return;
      t = Math.max(0, Math.min(t, (s.dur || 1e9) - 2)); const rel = t - s.off;
      if (rel >= 0 && v.duration && rel < v.duration - 1) v.currentTime = rel; else this._vPlay(s.md, t);   // before the stream's start: restart from there
    }
    _vMsg(t) {
      const m = this._vRoot && this._vRoot.querySelector('.msg'); if (!m) return;
      if (!t) { m.className = 'msg'; m.innerHTML = ''; return; }
      if (t === 'spin') { m.className = 'msg on'; m.innerHTML = '<div class="spin"></div>'; return; }
      m.className = 'msg on err'; m.innerHTML = `<div>🙈 ${esc(t)}</div><div class="row"><button data-v="app">Play in the Plex app</button><button data-v="close">Close</button></div>`;
    }
    _vIcon() { const r = this._vRoot, v = r && r.querySelector('video'), b = r && r.querySelector('.pp ha-icon'); if (b && v) b.setAttribute('icon', v.paused ? 'mdi:play' : 'mdi:pause'); }
    _vUi(stay) {
      const r = this._vRoot, u = r && r.querySelector('.ui'), v = r && r.querySelector('video'); if (!u) return;
      u.classList.add('show'); clearTimeout(this._vUiT);
      if (!stay && v && !v.paused) this._vUiT = setTimeout(() => u.classList.remove('show'), 4000);
    }
    _vClick(e) {
      const s = this._vState, b = e.target.closest('[data-v]'), v = this._vRoot && this._vRoot.querySelector('video');
      if (!b) { const u = this._vRoot && this._vRoot.querySelector('.ui'); if (u && u.classList.contains('show') && v && !v.paused) { u.classList.remove('show'); clearTimeout(this._vUiT); } else this._vUi(); return; }
      const a = b.dataset.v;
      if (a === 'close') { this._vClose(); return; }
      if (a === 'app') {
        if (!s) return this._vClose();
        if (s.kind === 'yt') { this._vClose(); this._ytCast(); return; }
        const md = s.md; this._vClose();
        if (md) this._play({ media_content_id: 'plex://' + this._c.server + '/' + md.ratingKey, media_content_type: md.type === 'episode' ? 'episode' : 'movie' });
        return;
      }
      if (!v) return;
      if (a === 'pp') { if (v.paused) v.play().catch(() => {}); else v.pause(); }
      else if (a === 'back') this._vSeek(this._vPos() - 10);
      else if (a === 'fwd') this._vSeek(this._vPos() + 30);
      else if (a === 'seek' && s) { const rc = b.getBoundingClientRect(); this._vSeek(Math.min(1, Math.max(0, (e.clientX - rc.left) / rc.width)) * s.dur); }
      this._vUi();
    }
    _vYT() {   // Danny Go! right in the dashboard, properly shuffled
      const y = this._c.youtube, ids = String(y.videos || '').split(',').filter(Boolean);
      for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
      const first = ids[0] || y.media_id, rest = ids.slice(1, 60).join(',');
      const src = `https://www.youtube.com/embed/${first}?autoplay=1&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&fs=0${rest ? '&playlist=' + rest : '&list=' + y.playlist_id}`;
      this._vTeardown(); this._vState = { kind: 'yt' };
      this._vMount(`<div class="vp"><iframe src="${src}" allow="autoplay; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin"></iframe>
        <div class="ytbar"><button class="x" data-v="close"><ha-icon icon="mdi:close"></ha-icon></button><button class="app" data-v="app">YouTube app</button></div></div>`);
    }
    _ytCast() {
      const y = this._c.youtube, v = String(y.videos || '').split(',').filter(Boolean), pick = v.length ? v[Math.floor(Math.random() * v.length)] : y.media_id;
      this._h.callService('media_player', 'play_media', { entity_id: this._c.entity, media_content_type: 'cast', media_content_id: JSON.stringify({ app_name: y.app_name, media_id: pick, playlist_id: y.playlist_id }) });
      this._closePanel();
    }
    // ---------- points jars (each kid's own item: footballs, skulls, …) ----------
    _kids() { return this._c.kids || []; }
    _num(id, d) { const s = this._st(id), n = s ? parseFloat(s.state) : NaN; return isNaN(n) ? d : n; }
    _goal() { return Math.max(1, Math.round(this._num(this._c.goal_entity, 10))); }
    _itemHtml(k) { return k.item === 'skull' ? SKULL : '<span>🏈</span>'; }
    _checkPoints() {
      const now = this._kids().map((k) => Math.round(this._num(k.entity, 0)));
      const was = this._pts; this._pts = now;
      if (!was) return;   // first load: just remember, no party
      now.forEach((n, i) => { if (n > was[i] && !this._locked()) this._celebrate(i, n, was[i]); });
    }
    _jarHtml(k, n, goal, drop) {
      const W = 300, H = 340, S = Math.max(34, Math.min(86, Math.floor(Math.sqrt((W * H) / goal) * 0.78))), cols = Math.max(1, Math.floor(W / S)), cw = W / cols;
      let items = '';
      for (let i = 0; i < Math.min(n, 60); i++) {
        const row = Math.floor(i / cols), col = i % cols;
        const x = Math.max(0, Math.min(W - S, col * cw + (cw - S) / 2 + (row % 2 ? S * 0.22 : -S * 0.12))), y = row * S * 0.8;
        const r = ((i * 47 + k.name.length * 13) % 50) - 25;
        items += `<div class="itm ${drop && i === n - 1 ? 'drop' : ''}" style="left:${x.toFixed(0)}px;bottom:${y.toFixed(0)}px;width:${S}px;height:${S}px;--r:${r}deg;font-size:${(S * 0.84).toFixed(0)}px">${this._itemHtml(k)}</div>`;
      }
      return `<div class="jar c-${k.color}"><div class="lid"></div><div class="glass"><div class="fill">${items}</div><div class="shine"></div></div></div>`;
    }
    _pointsTile() {
      const g = this._goal();
      return `<button class="tile pts" data-act="points">` + this._kids().map((k) => { const n = Math.round(this._num(k.entity, 0));
        return `<div class="pk"><span class="pi">${this._itemHtml(k)}</span><div class="pb"><div class="pn">${esc(k.name)} <b>${n}</b>/${g}${n >= g ? ' 🎁' : ''}</div><div class="pbar"><i style="width:${Math.min(100, (n / g) * 100).toFixed(0)}%"></i></div></div></div>`; }).join('') + '</button>';
    }
    _pointsHtml() {
      const g = this._goal();
      const cols = this._kids().map((k) => { const n = Math.round(this._num(k.entity, 0));
        return `<div class="pcol"><div class="pname">${esc(k.name)}</div>${this._jarHtml(k, n, g)}<div class="pcount"><b>${n}</b> / ${g}</div><div class="pmsg">${n >= g ? '🎁 Reward time!' : `${g - n} more to go!`}</div></div>`; }).join('');
      return `<div class="panel ppanel ${this._enter ? 'enter' : ''}"><div class="hdr"><span class="h1">Points Jars 🏆</span><button class="x" data-act="close"><ha-icon icon="mdi:close"></ha-icon></button></div><div class="pjars">${cols}</div></div>`;
    }
    _celebrate(i, n, was) {
      const k = this._kids()[i]; if (!k) return;
      const goal = this._goal(), done = n >= goal && was < goal, P = this._pal();
      clearTimeout(this._partyT);
      if (!this._partyHost) {   // on <body> so card redraws never restart the animation
        const h = document.createElement('div'); h.style.cssText = 'position:fixed;inset:0;z-index:9998;';
        this._partyRoot = h.attachShadow({ mode: 'open' }); document.body.appendChild(h); this._partyHost = h;
        this._partyRoot.addEventListener('click', () => this._partyClose());
      }
      const cols = ['#e8b84f', '#d26b5f', '#6fa8dc', '#7fb77e', '#b48ad6', '#ffffff'];
      const conf = Array.from({ length: done ? 110 : 50 }, (_, j) => `<i style="left:${(Math.random() * 100).toFixed(1)}%;background:${cols[j % cols.length]};animation-delay:${(Math.random() * (done ? 3 : 0.9)).toFixed(2)}s;animation-duration:${(2.2 + Math.random() * 1.8).toFixed(2)}s;--x:${(Math.random() * 200 - 100).toFixed(0)}px;--rot:${(Math.random() * 720).toFixed(0)}deg;width:${(8 + Math.random() * 10).toFixed(0)}px;height:${(10 + Math.random() * 12).toFixed(0)}px"></i>`).join('');
      this._partyRoot.innerHTML = `<style>${PCSS(P)}</style><div class="party ${done ? 'goal' : ''}"><div class="conf">${conf}</div>
        <div class="pt">${done ? `🎉 ${esc(k.name)} earned a reward! 🎁` : `Great job, ${esc(k.name)}!`}</div>
        <div class="pj">${this._jarHtml(k, n, goal, true)}</div>
        <div class="ps">${n} / ${goal} <span style="display:inline-flex;width:46px;height:46px;align-items:center;justify-content:center;font-size:40px">${this._itemHtml(k)}</span></div></div>`;
      this._chime(done);
      this._partyT = setTimeout(() => this._partyClose(), done ? 10000 : 6500);
    }
    _partyClose() {
      clearTimeout(this._partyT); const h = this._partyHost, p = this._partyRoot && this._partyRoot.querySelector('.party');
      this._partyHost = this._partyRoot = null; if (!h) return;
      if (p) p.classList.add('out'); setTimeout(() => h.remove(), 500);
    }
    _chime(big) {
      try {
        const A = this._ac || (this._ac = new (window.AudioContext || window.webkitAudioContext)()); if (A.state === 'suspended') A.resume();
        const tune = big ? [[523, 0], [659, .14], [784, .28], [1047, .42], [784, .62], [1047, .76], [1319, .9]] : [[659, 0], [784, .12], [1047, .24], [1319, 1.15], [1568, 1.27]];   // fanfare / "ding" + plink as it lands
        tune.forEach(([f, d]) => { const o = A.createOscillator(), g = A.createGain(), t = A.currentTime + d; o.type = 'triangle'; o.frequency.value = f;
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(g); g.connect(A.destination); o.start(t); o.stop(t + 0.55); });
      } catch (x) {}
    }
    // ---------- animal sounds board ----------
    _soundsHtml() {
      const tiles = SOUNDS.map((s, i) => `<button class="snd c-${s[4]}" data-act="snd" data-i="${i}"><span class="se">${s[1]}</span><span class="sn">${esc(s[0])}</span><span class="sw">${esc(s[2])}</span></button>`).join('');
      return `<div class="panel spanel ${this._enter ? 'enter' : ''}"><div class="hdr"><span class="h1">Animal Sounds 🔊</span><button class="x" data-act="close"><ha-icon icon="mdi:close"></ha-icon></button></div>
        <div class="scroll"><div class="sgrid">${tiles}</div></div></div>`;
    }
    _playSound(i) {
      const s = SOUNDS[i]; if (!s) return;
      try {
        if (this._aud) this._aud.pause();
        const au = new Audio('https://upload.wikimedia.org/wikipedia/commons/' + s[3]); au.volume = 1; au.play().catch(() => {});
        this._aud = au; clearTimeout(this._audT); this._audT = setTimeout(() => { try { au.pause(); } catch (x) {} }, 6000);   // long clips stop after 6 s
      } catch (x) {}
      const b = this.shadowRoot.querySelector(`.snd[data-i="${i}"]`);
      if (b) { b.classList.remove('boing'); void b.offsetWidth; b.classList.add('boing'); }
      this._touch();
    }
    // ---------- Google timers on this hub (same drop-down as the kitchen) ----------
    _timers() {
      const s = this._st(this._c.timer_entity), ts = (s && s.attributes && s.attributes.timers) || [];
      return ts.filter((t) => ['set', 'paused'].includes(t.status)).sort((a, b) => this._tEnd(a) - this._tEnd(b));
    }
    _secs(v) { const p = String(v || '0').split(':').map(Number); while (p.length < 3) p.unshift(0); return (p[0] || 0) * 3600 + (p[1] || 0) * 60 + (p[2] || 0); }
    _tEnd(t) { let f = Number(t.fire_time) || 0; if (f > 1e12) f /= 1000; if (!f && t.local_time_iso) f = Date.parse(t.local_time_iso) / 1000; return f; }
    _tRem(t) { if (t.status === 'paused') return this._secs(t.remaining || t.duration); return Math.max(0, Math.round(this._tEnd(t) - Date.now() / 1000)); }
    _fmt(s) { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`; }
    _timerHtml() {
      const ts = this._timers().slice(0, 2); if (!ts.length) return '';
      return `<div class="tdrop ${ts.length > 1 ? 'two' : ''}">` + ts.map((t, i) => {
        const tot = Math.max(1, this._secs(t.duration)), rem = this._tRem(t), el = Math.max(0, tot - rem), p = t.status === 'paused', mins = Math.round(tot / 60);
        const len = tot >= 3600 ? Math.floor(tot / 3600) + ' hr' + (mins % 60 ? ' ' + (mins % 60) + ' min' : '') : Math.max(1, mins) + ' min';
        return `<div class="tbox ${p ? 'paused' : ''}"><div class="tnum" data-i="${i}">${this._fmt(rem)}</div>
          <div class="tlbl"><ha-icon icon="mdi:timer-outline"></ha-icon>${esc(((t.label || 'Timer') + ' · ' + len).toUpperCase())}</div>
          <div class="tbar"><div style="animation-duration:${tot}s;animation-delay:-${el}s;animation-play-state:${p ? 'paused' : 'running'}"></div></div></div>`;
      }).join('') + '</div>';
    }
    // ---------- bedtime: moon travels across the sky until the 7am sunrise ----------
    _sky() {
      const d = new Date(), h = d.getHours(); if (h >= 7 && h < 19) return '';
      const st = new Date(d); if (h < 12) st.setDate(st.getDate() - 1);
      const dow = st.getDay(); st.setHours(20, dow === 5 || dow === 6 ? 30 : 0, 0, 0);
      const en = new Date(st); en.setDate(en.getDate() + 1); en.setHours(7, 0, 0, 0);
      const p = Math.max(0, Math.min(1, (d - st) / (en - st))), x = 50 - 50 * Math.cos(Math.PI * p), y = 100 * Math.sin(Math.PI * p), sun = p > 0.93;
      const left = Math.max(0, Math.round((en - d) / 60000)), hl = Math.floor(left / 60), ml = left % 60;
      return `<div class="sky" style="--glow:${(p * p * 0.5).toFixed(3)}"><div class="arc"></div><div class="goal">☀️</div>
        <div class="orb ${sun ? 'sun' : ''}" style="left:${x.toFixed(1)}%;bottom:${y.toFixed(1)}%">${sun ? '☀️' : '🌙'}</div>
        <div class="wake">${left ? `${hl ? hl + 'h ' : ''}${ml}m until wake up` : 'Good morning!'}</div></div>`;
    }
    _countHtml() {
      const list = allCountdowns(), cols = Math.max(4, Math.ceil(list.length / 3));   // everything on one screen, 3 rows
      const tiles = list.map((h) => {
        const when = h.d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
        const sub = h.bday && h.kid ? `turns ${h.age}!` : when;
        const num = h.days === 0 ? `<div class="cgtoday">TODAY! 🎉</div>` : `<div class="cgnum">${h.days}</div><div class="cgs">${h.days === 1 ? 'sleep' : 'sleeps'}</div>`;
        return `<div class="cg ${h.c} ${h.bday ? 'bd' : ''} ${h.days === 0 ? 'now' : ''}"><div class="cge">${h.e}</div><div class="cgn">${esc(h.n.replace(/^the /, ''))}</div>`
          + `<div class="cgw">${num}</div><div class="cgd">${esc(sub)}${h.bday && h.kid ? ` · ${esc(when)}` : ''}</div></div>`;
      }).join('');
      return `<div class="panel cpanel ${this._enter ? 'enter' : ''}"><div class="hdr"><span class="h1">How many sleeps? ⏳</span><button class="x" data-act="close"><ha-icon icon="mdi:close"></ha-icon></button></div>
        <div class="scroll"><div class="cgrid" style="grid-template-columns:repeat(${cols}, minmax(0, 1fr))">${tiles}</div></div></div>`;
    }
    _openMusic() { this._enter = true; this._panel = 'music'; this._musicErr = null; this._touch(); this._loadAlbums(); this._loadQueue(); this._key = null; this._render(); }

    _openPanel(k) { this._enter = true; this._panel = 'watch'; this._tab = k; this._stack = []; this._touch(); this._load(); }
    _closePanel() { this._panel = false; this._sel = null; this._stack = []; clearTimeout(this._idleT); this._key = null; this._render(); }
    _touch() { if (!this._panel) return; clearTimeout(this._idleT); this._idleT = setTimeout(() => this._closePanel(), this._c.idle_close_s * 1000); }

    // ---------- render ----------
    _home(P) {
      const a = this._animal(), w = wiki[a[0]] || {}, j = this._joke();
      const pic = w.img ? `<img src="${esc(w.img)}" onerror="this.remove()">` : `<div class="emo">${a[2]}</div>`;
      return `<div class="home">
        <button class="tile mov" data-act="open" data-k="cont"><span class="big">📺</span><span class="lbl">Watch</span></button>
        <button class="tile mus ${(this._st(this._c.speaker) || {}).state === 'playing' ? 'dancing' : ''}" data-act="openmusic"><span class="big">🎵</span><span class="lbl">Music</span></button>
        ${this._pointsTile()}
        <button class="card animal" data-act="sounds"><div class="tag">🐾 Animal of the Day <span class="tap">🔊 tap for sounds</span></div>
          <div class="pic">${pic}</div>
          <div class="an">${esc(a[1])} <span>${a[2]}</span></div><div class="af">${esc(a[3])}</div></button>
        ${(() => { const h = nextHoliday(); return `<button class="card count ${h.c}" data-act="counts"><div class="tag">⏳ Countdown</div><div class="cwrap">
          ${h.days === 0 ? `<div class="ctoday">It's ${esc(h.n)}! ${h.e}</div>` : `<div class="cnum">${h.days}</div><div class="ctext">${h.days === 1 ? 'sleep' : 'sleeps'} until<br><b>${esc(h.n)}</b></div><div class="cemo">${h.e}</div>`}</div></button>`; })()}
        <div class="date">${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</div>
        <button class="card joke" data-act="joke"><div class="tag">😂 Joke of the Day</div>
          <div class="jq">${esc(j[0])}</div>
          ${this._reveal ? `<div class="ja">${esc(j[1])}</div>` : `<div class="peek">Tap for the answer! 👆</div>`}</button>
      </div>`;
    }
    _panelHtml() {
      const cur = this._cur();
      const grp = (this._tabs.find((t) => t.k === this._tab) || {}).g;
      const chips = this._tabs.map((t, i, A) => (i && A[i - 1].g !== t.g ? '<span class="csep"></span>' : '') + `<button class="chip ${t.k === this._tab && !cur ? 'on' : ''} g-${t.g} ${t.k}" data-act="${t.youtube ? 'yt' : 'tab'}" data-k="${t.k}"><span>${t.emoji}</span>${t.n}</button>`).join('');
      let body;
      if (this._err) body = `<div class="msg"><span class="bigmsg">🙈</span><div>Uh oh, Plex isn't answering.<br><small>${esc(this._err)}</small></div><button class="btn" data-act="retry">Try again</button></div>`;
      else if (!this._items) body = `<div class="msg"><div class="spin"></div><div>Loading…</div></div>`;
      else if (!this._items.length) body = `<div class="msg"><span class="bigmsg">🫙</span><div>Nothing here yet</div></div>`;
      else {
        const allWide = this._items.every((x) => this._wide(x));
        const showThumb = (this._stack.find((s) => /show/i.test(s.type || '')) || this._stack[0] || {}).thumb || '';
        body = `<div class="grid ${allWide ? 'wide' : ''}">` + this._items.map((x, i) => {
          const wde = this._wide(x), bd = x.badge || (wde ? showThumb : '');
          return `<div class="it ${wde ? 'w' : ''} ${this._sel === i ? 'on' : ''}" data-act="item" data-i="${i}">
            <div class="pos"><span class="ph">${esc((x.title || '?').slice(0, 1))}</span>${x.thumbnail ? `<img loading="lazy" src="${esc(x.thumbnail)}" onerror="this.remove()">` : ''}
              ${this._playable(x) ? '<div class="pl"><ha-icon icon="mdi:play"></ha-icon></div>' : ''}${bd ? `<img class="badge" src="${esc(bd)}" onerror="this.remove()">` : ''}</div>
            <div class="tt">${esc(x.title)}</div>${x.sub ? `<div class="sb">${esc(x.sub)}</div>` : ''}</div>`;
        }).join('') + '</div>';
      }
      const sel = this._sel != null && this._items ? this._items[this._sel] : null;
      const showLevel = cur && cur.type === 'show';
      const bar = sel ? `<div class="bar"><div class="bt">${esc(sel.title)}</div>
          <button class="btn ghost" data-act="cancel">Back</button>
          <button class="btn go" data-act="play">${this._playing ? '<div class="spin s"></div>Starting…' : `▶&nbsp; Play in ${esc(this._c.room)}`}</button></div>`
        : showLevel ? `<div class="bar"><div class="bt">${esc(cur.title)}</div>
          <button class="btn go" data-act="shuffle">${this._playing ? '<div class="spin s"></div>Starting…' : '🎲&nbsp; Surprise me!'}</button></div>` : '';
      const hdr = cur ? `<button class="back" data-act="back"><ha-icon icon="mdi:arrow-left"></ha-icon></button><span class="h1">${esc(cur.title)}</span>`
        : `<span class="h1">What should we watch? 🎬</span>`;
      return `<div class="panel ${this._enter ? 'enter' : ''}"><div class="hdr">${hdr}<button class="x" data-act="close"><ha-icon icon="mdi:close"></ha-icon></button></div>
        ${cur ? '' : `<div class="chips">${chips}</div>`}<div class="scroll">${body}</div>${bar}</div>`;
    }
    _render() {
      if (!this._h || !this._c) return;
      const P = this._pal(), a = this._animal();
      const locked = this._locked();
      if (locked && this._vHost) this._vClose();   // bedtime stops any video
      if (locked && this._panel) { this._panel = false; this._sel = null; this._stack = []; clearTimeout(this._idleT); }
      const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
      if (locked && this._shout && this._key) return;   // don't redraw mid-shout
      const key = JSON.stringify([this._kids().map((k) => this._num(k.entity, 0)), this._goal(), this._timers().map((t) => [t.timer_id, t.status, t.fire_time, t.remaining, t.label]), (this._st(this._c.speaker) || {}).state === 'playing', locked, locked ? nowMin : 0, P.night, this._day, this._reveal, (wiki[a[0]] || {}).img, this._panel, this._tab, this._stack.map((s) => s.id),
        this._items && this._items.length, this._err, this._sel, this._playing,
        this._panel === 'weather' ? [this._wx && this._wx.t, this._wx && this._wx.err, (this._st(this._c.weather_entity) || {}).state] : this._panel === 'music' ? (() => { const s = this._st(this._ctlEnt()) || { attributes: {} }; const x = s.attributes;
          return [s.state, x.media_title, x.media_artist, x.entity_picture, x.volume_level, x.shuffle, x.queue_position, this._albums && this._albums.length, this._musicErr,
            this._queue && this._queue.length, this._queue && this._queue[0] && this._queue[0].media_content_id, this._qName, this._msel, this._mtracks && this._mtracks.length, this._mErr, this._playing]; })() : 0]);
      if (key === this._key) return; this._key = key;
      const css = `
        :host { display:block; font-family: Lexend, sans-serif; --bg:${P.bg}; --tile:${P.tile}; --text:${P.text}; --muted:${P.muted}; --sh:${P.sh}; --line:${P.line};
          --gold:${P.gold}; --red:${P.red}; --blue:${P.blue}; --green:${P.green}; --purple:${P.purple}; --ink:${P.ink}; }
        * { box-sizing:border-box; }
        button { font:inherit; border:none; cursor:pointer; -webkit-tap-highlight-color:transparent; color:inherit; padding:0; text-align:left; }
        .terrazzo { position:fixed; inset:0; z-index:0; background-size:cover; background-position:center; pointer-events:none; }
        .home { z-index:1; position:fixed; left:24px; right:24px; top:206px; bottom:24px; display:grid; grid-template-columns: 0.95fr 1.25fr 1fr; grid-template-rows: 1fr 1fr 1fr; gap:22px 26px; }
        .tile, .card { border:3px solid var(--sh); border-radius:4px; box-shadow:8px 8px 0 var(--sh); transition: transform .12s, box-shadow .12s; overflow:hidden; position:relative; }
        .tile:active, .joke:active { transform:translate(6px,6px); box-shadow:2px 2px 0 var(--sh); }
        .tile { display:flex; flex-direction:row; align-items:center; gap:16px; padding:10px 20px; color:var(--ink); }
        .tile.mov { background:var(--gold); transform:rotate(-1deg); } .tile.tv { background:var(--blue); transform:rotate(1deg); } .tile.mus { background:var(--green); transform:rotate(-1deg); }
        .tile.mov:active, .tile.mus:active { transform:rotate(-1deg) translate(6px,6px); } .tile.tv:active { transform:rotate(1deg) translate(6px,6px); }
        .tile.pts { background:var(--blue); transform:rotate(1deg); flex-direction:column; align-items:stretch; justify-content:center; gap:12px; padding:10px 20px; }
        .tile.pts:active { transform:rotate(1deg) translate(6px,6px); }
        .pk { display:flex; align-items:center; gap:12px; }
        .pi { width:48px; height:48px; font-size:40px; line-height:1; display:flex; align-items:center; justify-content:center; flex:none; } .pi svg { width:48px; height:48px; }
        .pb { flex:1; min-width:0; } .pn { font-size:20px; font-weight:800; white-space:nowrap; } .pn b { font-size:26px; }
        .pbar { height:12px; margin-top:4px; background:rgba(255,255,255,.35); border:2px solid var(--sh); border-radius:3px; overflow:hidden; } .pbar i { display:block; height:100%; background:var(--ink); }
        .csep { flex:none; width:3px; margin:8px 4px; background:var(--line); border-radius:2px; }
        .pjars { flex:1; display:flex; justify-content:center; align-items:center; gap:140px; padding-bottom:24px; }
        .pcol { display:flex; flex-direction:column; align-items:center; gap:10px; }
        .pname { font-size:40px; font-weight:800; } .pcount { font-size:30px; font-weight:700; margin-top:6px; } .pcount b { font-size:46px; } .pmsg { font-size:22px; font-weight:700; opacity:.75; }
        ${JARCSS}
        .tile .big { font-size:64px; line-height:1; flex:none; }
        .tile .lbl { font-size:34px; font-weight:800; line-height:1.05; letter-spacing:-.01em; }
        .card { background:var(--tile); color:var(--text); display:flex; flex-direction:column; padding:16px 20px; }
        .tag { font-size:16px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); flex:none; }
        .animal { grid-column:2; grid-row:1 / span 3; }
        .animal .pic { flex:1 1 auto; min-height:0; margin:12px 0 12px; border:3px solid var(--sh); border-radius:4px; background:var(--green); position:relative; overflow:hidden; }
        .animal .pic img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
        .emo { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-size:150px; }
        .an { font-size:34px; font-weight:800; line-height:1.1; flex:none; } .an span { font-size:30px; }
        .af { font-size:20px; font-weight:500; line-height:1.3; margin-top:6px; flex:none; display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; }
        .joke { grid-column:3; grid-row:1 / span 2; background:var(--red); color:var(--ink); }
        .count { grid-column:3; grid-row:3; padding:12px 18px; }
        .cwrap { flex:1; display:flex; align-items:center; justify-content:center; gap:14px; min-height:0; padding-bottom:6px; }
        .cemo { font-size:60px; line-height:1; flex:none; align-self:center; }
        .cnum { font-size:76px; font-weight:800; line-height:.9; letter-spacing:-.04em; color:var(--cc); text-shadow:3px 3px 0 var(--sh); }
        .ctext { font-size:20px; font-weight:700; line-height:1.2; } .ctext b { font-size:24px; font-weight:800; }
        .ctoday { font-size:30px; font-weight:800; line-height:1.15; color:var(--cc); }
        .count.red { --cc:var(--red); } .count.gold { --cc:var(--gold); } .count.green { --cc:var(--green); } .count.blue { --cc:var(--blue); } .count.purple { --cc:var(--purple); }
        .date { position:fixed; left:26px; top:142px; font-size:30px; font-weight:700; color:var(--text); letter-spacing:-.01em; pointer-events:none; }
        .joke .tag { color:rgba(0,0,0,.6); }
        .jq { font-size:30px; font-weight:800; line-height:1.2; margin-top:14px; }
        .ja { margin-top:auto; background:var(--bg); color:var(--text); border:3px solid var(--sh); border-radius:4px; padding:12px 16px; font-size:28px; font-weight:800; line-height:1.15;
          box-shadow:6px 6px 0 var(--sh); animation: pop .35s cubic-bezier(.2,1.6,.4,1); }
        .peek { margin-top:auto; font-size:22px; font-weight:700; opacity:.75; animation: bob 1.6s ease-in-out infinite; }
        @keyframes pop { from { transform:scale(.6) rotate(-4deg); opacity:0; } }
        @keyframes bob { 50% { transform:translateY(-6px); } }

        .panel { position:fixed; inset:0; z-index:20; background:var(--bg); color:var(--text); display:flex; flex-direction:column; padding:22px 34px 0; }
        .panel.enter { animation: sl .3s ease-out; }
        @keyframes sl { from { transform:translateX(100%); } to { transform:none; } }
        .hdr { display:flex; align-items:center; gap:16px; min-height:60px; }
        .h1 { font-size:34px; font-weight:800; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .x, .back { width:64px; height:64px; border-radius:4px; background:var(--tile); border:3px solid var(--sh); box-shadow:4px 4px 0 var(--sh);
          display:flex; align-items:center; justify-content:center; --mdc-icon-size:34px; flex:none; }
        .x:active, .back:active { transform:translate(3px,3px); box-shadow:1px 1px 0 var(--sh); }
        .x { margin-left:auto; }
        .chips { display:flex; gap:16px; margin:16px 0 6px; padding:6px 12px 14px 6px; flex:none; overflow-x:auto; -webkit-overflow-scrolling:touch; }
        .chip { display:flex; align-items:center; gap:10px; padding:0 22px; height:64px; border-radius:4px; background:var(--tile); font-size:22px; font-weight:800; white-space:nowrap;
          border:3px solid transparent; transition: transform .15s, box-shadow .15s; }
        .chip span { font-size:28px; }
        .chip.on { color:var(--ink); border-color:var(--sh); transform:translate(-4px,-4px); box-shadow:6px 6px 0 var(--sh); }
        .chip.on.g-tv { background:var(--blue); } .chip.on.g-mov { background:var(--gold); } .chip.on.cont { background:var(--green); }
        .scroll { flex:1 1 auto; min-height:0; overflow-y:auto; padding:14px 14px 130px 12px; -webkit-overflow-scrolling:touch; }
        .grid { display:grid; grid-template-columns:repeat(5, minmax(0, 1fr)); gap:26px 22px; }
        .grid.wide { grid-template-columns:repeat(3, minmax(0, 1fr)); }
        .badge { position:absolute; left:8px; top:8px; z-index:2; width:64px; aspect-ratio:2/3; object-fit:cover; border:3px solid var(--sh); border-radius:3px; box-shadow:3px 3px 0 var(--sh); background:var(--tile); }
        .sb { font-size:15px; font-weight:600; color:var(--muted); margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .it { cursor:pointer; min-width:0; }
        .it.w { grid-column: span 2; } .grid.wide .it.w { grid-column:auto; }
        .pos { position:relative; aspect-ratio:2/3; border-radius:4px; overflow:hidden; background:var(--tile); border:3px solid var(--sh); box-shadow:5px 5px 0 var(--sh); transition: transform .15s, box-shadow .15s; }
        .it.w .pos { aspect-ratio:16/9; }
        .pos img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; z-index:1; }
        .ph { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-size:56px; font-weight:800; color:var(--muted); }
        .pl { position:absolute; right:8px; bottom:8px; z-index:2; width:48px; height:48px; border-radius:50%; background:var(--gold); color:#1e1e1e; border:3px solid var(--sh);
          display:flex; align-items:center; justify-content:center; --mdc-icon-size:30px; opacity:0; transition:opacity .15s; }
        .it.on .pos { transform:translate(-5px,-5px) rotate(-1.5deg); box-shadow:11px 11px 0 var(--sh); outline:4px solid var(--gold); }
        .it.on .pl { opacity:1; }
        .tt { font-size:18px; font-weight:700; margin-top:10px; line-height:1.2; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
        .msg { height:100%; min-height:300px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:16px; text-align:center; font-size:24px; font-weight:700; color:var(--muted); }
        .msg small { font-size:14px; font-weight:400; } .bigmsg { font-size:80px; }
        .btn { height:68px; padding:0 28px; border-radius:4px; background:var(--tile); font-size:24px; font-weight:800; display:flex; align-items:center; gap:10px; white-space:nowrap; }
        .btn.go { background:var(--gold); color:#1e1e1e; border:3px solid var(--sh); box-shadow:6px 6px 0 var(--sh); }
        .btn.go:active { transform:translate(4px,4px); box-shadow:2px 2px 0 var(--sh); }
        .btn.here { background:var(--purple); color:#1e1e1e; border:3px solid var(--sh); box-shadow:6px 6px 0 var(--sh); }
        .btn.here:active { transform:translate(4px,4px); box-shadow:2px 2px 0 var(--sh); }
        .btn.ghost { background:transparent; }
        .bar { position:absolute; left:0; right:0; bottom:0; z-index:5; display:flex; align-items:center; gap:14px; padding:16px 34px 20px; background:var(--bg); border-top:1px solid var(--line);
          box-shadow:0 -10px 30px rgba(0,0,0,.25); animation: up .2s ease-out; }
        @keyframes up { from { transform:translateY(100%); } to { transform:none; } }
        .bt { flex:1; min-width:0; font-size:26px; font-weight:800; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .spin { width:48px; height:48px; border-radius:50%; border:6px solid var(--line); border-top-color:var(--gold); animation: rot .8s linear infinite; }
        .spin.s { width:26px; height:26px; border-width:3px; border-color:rgba(0,0,0,.2); border-top-color:#1e1e1e; }
        @keyframes rot { to { transform:rotate(360deg); } }
        .hint { font-size:18px; color:var(--muted); font-weight:600; }
        .merr { margin:8px 0 0; color:var(--red); font-weight:700; font-size:18px; }
        .music .scroll { padding-bottom:190px; }
        .mgrid { display:grid; grid-template-columns:repeat(auto-fill, minmax(200px, 1fr)); gap:26px 24px; margin-top:12px; }
        .mt { min-width:0; text-align:center; background:none; }
        .count { cursor:pointer; text-align:left; }
        .count:active { transform:translate(6px,6px); box-shadow:2px 2px 0 var(--sh); }
        .cgrid { display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:22px 20px; padding-top:8px; }
        .cg { background:var(--tile); border:3px solid var(--sh); border-radius:4px; box-shadow:6px 6px 0 var(--sh); padding:14px 16px 14px; display:flex; flex-direction:column; align-items:center; text-align:center; gap:2px; --cc:var(--gold); }
        .cg.red { --cc:var(--red); } .cg.blue { --cc:var(--blue); } .cg.green { --cc:var(--green); } .cg.purple { --cc:var(--purple); }
        .cg.bd { background:var(--cc); color:#1e1e1e; }
        .cg.now { outline:5px solid var(--gold); outline-offset:3px; animation: bob 1.6s ease-in-out infinite; }
        .cge { font-size:50px; line-height:1.1; }
        .cgn { font-size:19px; font-weight:800; line-height:1.15; min-height:44px; display:flex; align-items:center; }
        .cgw { display:flex; align-items:baseline; gap:6px; }
        .cgnum { font-size:60px; font-weight:800; line-height:1; letter-spacing:-.03em; color:var(--cc); text-shadow:3px 3px 0 var(--sh); }
        .cg.bd .cgnum { color:#fff; }
        .cgs { font-size:17px; font-weight:700; }
        .cgtoday { font-size:30px; font-weight:800; }
        .cgd { font-size:15px; font-weight:600; opacity:.7; margin-top:2px; }
        .cpanel .scroll { overflow:hidden; padding:12px 14px 26px 6px; }
        .cpanel .cgrid { height:100%; grid-template-rows:repeat(3, minmax(0, 1fr)); gap:18px 16px; padding-top:0; }
        .cpanel .cg { justify-content:center; padding:8px 8px; min-height:0; }
        .cpanel .cge { font-size:38px; }
        .cpanel .cgn { font-size:16px; min-height:0; margin:2px 0; }
        .cpanel .cgnum { font-size:46px; }
        .cpanel .cgs { font-size:15px; }
        .cpanel .cgd { font-size:13px; }
        .cpanel .cgtoday { font-size:24px; }
        .mt.sel .mart { outline:5px solid var(--green); outline-offset:3px; }
        .qhead { display:flex; flex-direction:column; gap:10px; padding:0 2px 12px; }
        .qhead .qh { padding:0; }
        .qbtns { display:flex; gap:12px; }
        .qb { flex:1; height:52px; border-radius:4px; background:var(--tile); border:3px solid var(--sh); box-shadow:4px 4px 0 var(--sh); display:flex; align-items:center; justify-content:center; gap:8px;
          font-size:19px; font-weight:800; --mdc-icon-size:26px; }
        .qb.go { background:var(--green); color:#1e1e1e; }
        .qb:active { transform:translate(3px,3px); box-shadow:1px 1px 0 var(--sh); }
        .qmsg { padding:30px; display:flex; justify-content:center; color:var(--muted); font-weight:700; }
        
        .weather .hdr { min-height:76px; }
        .weather .scroll { overflow:hidden; display:flex; flex-direction:column; padding:4px 14px 22px 12px; }
        .weather .wsec { margin:6px 0 8px; flex:none; }
        .weather .whs { flex:none; margin-bottom:12px; }
        .weather .wh { padding:6px 2px; }
        .weather .whd { font-size:21px; }
        .weather .wds { flex:1; min-height:0; gap:7px; }
        .weather .wd { flex:1; min-height:0; padding:0 18px; }
        .weather .wdn, .weather .wdh { font-size:21px; } .weather .wdl { font-size:19px; }
        .wnow { display:flex; align-items:center; gap:18px; }
        .wt { font-size:66px; font-weight:800; letter-spacing:-.03em; line-height:1; }
        .wc { display:flex; flex-direction:column; font-size:30px; font-weight:800; line-height:1.15; }
        .wc small { font-size:18px; font-weight:600; color:var(--muted); margin-top:6px; }
        .wsec { font-size:16px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); margin:10px 0 12px; }
        .whs { display:grid; grid-template-columns:repeat(12, minmax(0, 1fr)); gap:8px; margin-bottom:22px; }
        .wh { background:var(--tile); border:3px solid var(--sh); border-radius:4px; box-shadow:4px 4px 0 var(--sh); padding:10px 2px; display:flex; flex-direction:column; align-items:center; gap:2px; }
        .wht { font-size:15px; font-weight:800; color:var(--muted); } .whd { font-size:24px; font-weight:800; } .whp { font-size:13px; font-weight:700; color:var(--blue); }
        .wds { display:flex; flex-direction:column; gap:8px; }
        .wd { display:grid; grid-template-columns: 110px 56px 80px 60px 1fr 60px; align-items:center; gap:14px; background:var(--tile); border:3px solid var(--sh); border-radius:4px; box-shadow:4px 4px 0 var(--sh); padding:4px 18px; }
        .wdn { font-size:24px; font-weight:800; } .wdp { font-size:16px; font-weight:700; color:var(--blue); }
        .wdl { font-size:22px; font-weight:700; color:var(--muted); text-align:right; } .wdh { font-size:24px; font-weight:800; }
        .wdb { position:relative; height:12px; border-radius:6px; background:var(--line); }
        .wdb span { position:absolute; top:0; bottom:0; border-radius:6px; background:linear-gradient(90deg, var(--blue), var(--gold), var(--red)); }
        .np { display:grid !important; grid-template-columns: 1fr auto 1fr; }
        .nleft { display:flex; align-items:center; gap:20px; min-width:0; }
        .np .vol { justify-self:end; }
        .tile.mus.dancing .big { display:inline-block; animation: dance 2.6s ease-in-out infinite; transform-origin: 50% 90%; }
        @keyframes dance { 0%, 100% { transform:rotate(-10deg) translateY(0); } 25% { transform:rotate(0) translateY(-10px) scale(1.08); } 50% { transform:rotate(10deg) translateY(0); } 75% { transform:rotate(0) translateY(-10px) scale(1.08); } }
        .mbody { flex:1 1 auto; min-height:0; display:flex; gap:24px; }
        .mbody .scroll { flex:1 1 auto; }
        .ql { width:380px; flex:none; display:flex; flex-direction:column; min-height:0; margin-top:14px; padding-bottom:168px; }
        .qh { font-size:16px; font-weight:800; letter-spacing:.06em; text-transform:uppercase; color:var(--muted); padding:0 4px 10px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .qs { flex:1; min-height:0; overflow-y:auto; border:3px solid var(--sh); border-radius:4px; background:var(--tile); box-shadow:6px 6px 0 var(--sh); -webkit-overflow-scrolling:touch; }
        .qt { display:flex; align-items:center; gap:12px; width:100%; padding:8px 12px; border-bottom:1px solid var(--line); background:none; }
        .qt:active { background:var(--bg); }
        .qt.on { background:var(--green); color:var(--ink); }
        .qa { width:50px; height:50px; flex:none; border:2px solid var(--sh); border-radius:3px; background:var(--bg); overflow:hidden; position:relative; }
        .qa img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
        .qn { width:26px; flex:none; text-align:center; font-weight:800; color:var(--muted); font-size:16px; }
        .qt.on .qn { color:var(--ink); font-size:22px; }
        .qx { min-width:0; display:flex; flex-direction:column; }
        .qx b { font-size:18px; font-weight:800; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .qx small { font-size:14px; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .qt.on small { color:rgba(0,0,0,.6); }
        .bed { position:fixed; inset:0; z-index:50; background:#000; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:28px; }
        .bclock { position:relative; display:flex; align-items:flex-end; }
        .btime { font-size:330px; font-weight:800; line-height:.85; letter-spacing:-.04em; color:#3a3835; font-variant-numeric:tabular-nums; }
        .bsec { position:absolute; left:100%; bottom:10px; margin-left:14px; font-size:64px; font-weight:700; line-height:1; color:#2c2a27; font-variant-numeric:tabular-nums; }
        .shout { display:flex; justify-content:center; font-size:180px; font-weight:900; letter-spacing:-.02em; line-height:1; white-space:nowrap; }
        .shout span { display:inline-block; opacity:.9; text-shadow:6px 6px 0 #161616; animation: jump .55s cubic-bezier(.3,1.9,.5,1) both, shake .28s ease-in-out 4; }
        @keyframes jump { from { transform:translateY(90px) scale(.2) rotate(-25deg); opacity:0; } }
        @keyframes shake { 0%, 100% { transform:none; } 33% { transform:rotate(-7deg) translateY(-8px); } 66% { transform:rotate(6deg) translateY(4px); } }
        .zz { font-size:56px; opacity:.75; animation: jump .5s cubic-bezier(.3,1.9,.5,1) .5s both; }
        .block { position:absolute; left:50%; bottom:70px; transform:translateX(-50%); color:#5a5650; --mdc-icon-size:64px; display:flex; opacity:0; }
        .block.wig { opacity:1; animation: lw .6s ease-in-out; }
        .block.wig.fade { opacity:0; transition: opacity .6s ease-out; }
        .sky { position:absolute; top:72px; left:50%; transform:translateX(-50%); width:620px; height:120px; pointer-events:none; }
        .sky::before { content:''; position:absolute; right:-80px; bottom:-60px; width:260px; height:160px; background:radial-gradient(closest-side, rgba(232,184,79,var(--glow)), transparent); opacity:.5; }
        .sky .arc { position:absolute; inset:0; border:3px dashed #2a2825; border-bottom:none; border-radius:50% 50% 0 0 / 100% 100% 0 0; }
        .sky .goal { position:absolute; left:100%; bottom:0; transform:translate(-50%,50%); font-size:40px; opacity:.28; filter:saturate(.6); }
        .sky .orb { position:absolute; transform:translate(-50%,50%); font-size:60px; line-height:1; filter:brightness(.5) saturate(.7); }
        .sky .orb.sun { filter:brightness(.75); font-size:70px; }
        .sky .wake { position:absolute; left:0; right:0; top:calc(100% + 22px); text-align:center; font-size:22px; font-weight:700; color:#33312d; letter-spacing:.04em; }
        .card.animal { text-align:left; } .animal:active { transform:translate(6px,6px); box-shadow:2px 2px 0 var(--sh); }
        .animal .tag .tap { font-size:.8em; opacity:.6; margin-left:6px; }
        .spanel .scroll { overflow:hidden; padding:12px 14px 26px 6px; }
        .sgrid { height:100%; display:grid; grid-template-columns:repeat(5, minmax(0,1fr)); grid-template-rows:repeat(3, minmax(0,1fr)); gap:18px 16px; }
        .snd { --cc:var(--gold); background:var(--cc); color:#1e1e1e; border:3px solid var(--sh); border-radius:4px; box-shadow:6px 6px 0 var(--sh); display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2px; text-align:center; min-height:0; transition:transform .1s, box-shadow .1s; }
        .snd.c-red { --cc:var(--red); } .snd.c-blue { --cc:var(--blue); } .snd.c-green { --cc:var(--green); } .snd.c-purple { --cc:var(--purple); }
        .snd:active { transform:translate(5px,5px); box-shadow:1px 1px 0 var(--sh); }
        .snd .se { font-size:62px; line-height:1.05; } .snd .sn { font-size:20px; font-weight:800; } .snd .sw { font-size:15px; font-weight:800; opacity:.6; letter-spacing:.04em; }
        .snd.boing .se { animation: boing .7s ease-out; }
        @keyframes boing { 0% { transform:scale(1); } 25% { transform:scale(1.35) rotate(-10deg); } 50% { transform:scale(.9) rotate(8deg); } 75% { transform:scale(1.12) rotate(-4deg); } 100% { transform:scale(1); } }
        .tdrop { position:fixed; top:0; left:50%; transform:translateX(-50%); z-index:45; display:flex; background:var(--green); color:#1e1e1e; box-shadow:0 12px 16px -10px rgba(0,0,0,.4); animation: tdrop .35s ease-out; }
        @keyframes tdrop { from { transform:translate(-50%,-100%); } to { transform:translate(-50%,0); } }
        .tbox { position:relative; padding:8px 30px 16px; display:flex; flex-direction:column; align-items:center; gap:2px; }
        .tdrop.two .tbox { width:270px; padding:8px 22px 14px; } .tdrop.two .tbox + .tbox { border-left:2px solid rgba(30,30,30,.28); }
        .tnum { font-size:96px; font-weight:700; line-height:1; letter-spacing:-.02em; font-variant-numeric:tabular-nums; }
        .tdrop.two .tnum { font-size:66px; }
        .tlbl { display:flex; align-items:center; gap:7px; font-size:15px; font-weight:800; letter-spacing:.1em; opacity:.75; white-space:nowrap; --mdc-icon-size:18px; }
        .tbar { position:absolute; left:0; right:0; bottom:0; height:6px; background:rgba(0,0,0,.15); overflow:hidden; }
        .tbar div { height:100%; width:100%; background:#1e1e1e; transform-origin:left; animation-name:tfill; animation-timing-function:linear; animation-fill-mode:forwards; }
        @keyframes tfill { from { transform:scaleX(0); } to { transform:scaleX(1); } }
        .tbox.paused { background:var(--tile); color:var(--text); } .tbox.paused .tnum { animation: tpulse 1.6s ease-in-out infinite; }
        @keyframes tpulse { 50% { opacity:.45; } }
        .bed { touch-action:none; overscroll-behavior:none; user-select:none; -webkit-user-select:none; -webkit-tap-highlight-color:transparent; outline:none; }
        .shoutwrap { display:none; flex-direction:column; align-items:center; gap:18px; transition: opacity .7s ease-out; }
        .bed.shouting .bclock { display:none; }
        .bed.shouting .shoutwrap { display:flex; }
        .bed.fading .shoutwrap { opacity:0; }
        @keyframes lw { 0%, 100% { transform:translateX(-50%) rotate(0); } 20% { transform:translateX(-50%) rotate(-18deg); } 40% { transform:translateX(-50%) rotate(15deg); } 60% { transform:translateX(-50%) rotate(-10deg); } 80% { transform:translateX(-50%) rotate(6deg); } }
        .cb.sm { width:56px; height:56px; --mdc-icon-size:28px; }
        .cb.on { background:var(--green); color:#1e1e1e; }
        .mart { position:relative; aspect-ratio:1; border:3px solid var(--sh); border-radius:4px; box-shadow:7px 7px 0 var(--sh); overflow:hidden; background:var(--gold);
          display:flex; align-items:center; justify-content:center; transition: transform .12s, box-shadow .12s; }
        .mt.red .mart { background:var(--red); } .mt.blue .mart { background:var(--blue); } .mt.green .mart { background:var(--green); } .mt.purple .mart { background:var(--purple); }
        .mart img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; z-index:1; }
        .memo { font-size:80px; }
        .mt:active .mart { transform:translate(5px,5px); box-shadow:2px 2px 0 var(--sh); }
        .mt.busy .mart { outline:5px solid var(--gold); animation: wig .5s ease-in-out infinite; }
        @keyframes wig { 25% { transform:rotate(-2deg); } 75% { transform:rotate(2deg); } }
        .mname { font-size:21px; font-weight:800; margin-top:12px; line-height:1.15; }
        .np { position:absolute; left:0; right:0; bottom:0; z-index:5; display:flex; align-items:center; gap:22px; padding:16px 30px 18px; background:var(--tile);
          border-top:3px solid var(--sh); }
        .nart { width:110px; height:110px; flex:none; border:3px solid var(--sh); border-radius:4px; background:var(--bg) center/cover; position:relative; overflow:hidden;
          display:flex; align-items:center; justify-content:center; font-size:50px; }
        .nart img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
        .ntext { flex:1; min-width:0; }
        .nk { font-size:15px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:var(--muted); }
        .nt { font-size:28px; font-weight:800; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:4px; }
        .na { font-size:19px; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .ctl, .vol { display:flex; align-items:center; gap:12px; flex:none; }
        .cb { width:72px; height:72px; border-radius:4px; background:var(--bg); border:3px solid var(--sh); box-shadow:4px 4px 0 var(--sh);
          display:flex; align-items:center; justify-content:center; --mdc-icon-size:40px; }
        .cb.big { width:88px; height:88px; background:var(--gold); color:#1e1e1e; --mdc-icon-size:52px; }
        .cb:active { transform:translate(3px,3px); box-shadow:1px 1px 0 var(--sh); }
        .cb[disabled] { opacity:.35; box-shadow:none; }
        .meter { display:flex; align-items:flex-end; gap:5px; height:60px; }
        .meter span { width:12px; border-radius:2px; background:var(--line); }
        .meter span.f { background:var(--purple); }
      `;
      const old = this.shadowRoot.querySelector('.scroll'), qOld = this.shadowRoot.querySelector('.qs'), qKeep = qOld ? qOld.scrollTop : null;
      const listKey = JSON.stringify([this._tab, this._stack.map((s) => s.id)]);
      const keep = old && this._lastList === listKey ? old.scrollTop : 0;
      this.shadowRoot.innerHTML = `<style>${css}</style><div class="terrazzo" style="background-image:url('${terrazzo(P.night)}')"></div>${this._home(P)}${this._panel === 'watch' ? this._panelHtml() : this._panel === 'music' ? this._musicHtml() : this._panel === 'weather' ? this._weatherHtml() : this._panel === 'count' ? this._countHtml() : this._panel === 'sounds' ? this._soundsHtml() : this._panel === 'points' ? this._pointsHtml() : ''}${this._timerHtml()}${locked ? this._bedHtml2() : ''}`;
      this._lastList = listKey;
      if (this._panel) this._enter = false;   // slide in once, not on every update
      const sc = this.shadowRoot.querySelector('.scroll'); if (sc && keep) sc.scrollTop = keep;
      const qs = this.shadowRoot.querySelector('.qs');
      if (qs && qKeep != null) qs.scrollTop = qKeep;
      else if (qs) { const cur = qs.querySelector('.on'); if (cur) qs.scrollTop = Math.max(0, cur.offsetTop - 80); }
    }
    _click(e) {
      const el = e.target.closest('[data-act]'); if (!el) return;
      const a = el.dataset.act;
      if (a === 'wig') { this._bedTap(); return; }
      if (a === '__unused_wig') {
        const now = Date.now(); this._taps = (this._taps || []).filter((t) => now - t < 2500).concat(now);
        if (this._taps.length >= 3 && !this._shout) { this._shout = now; this._taps = []; clearTimeout(this._shoutT); this._shoutT = setTimeout(() => { this._shout = 0; this._render(); }, 2800); }
        this._wig = now; this._render(); clearTimeout(this._wigT); this._wigT = setTimeout(() => { this._wig = 0; this._render(); }, 700); return; }
      this._touch();
      if (a === 'open') this._openPanel(el.dataset.k);
      else if (a === 'openmusic') this._openMusic();
      else if (a === 'points') { this._enter = true; this._panel = 'points'; this._touch(); this._key = null; this._render(); }
      else if (a === 'sounds') { this._enter = true; this._panel = 'sounds'; this._touch(); this._key = null; this._render(); }
      else if (a === 'snd') { this._playSound(Number(el.dataset.i)); return; }
      else if (a === 'counts') { this._enter = true; this._panel = 'count'; this._touch(); this._key = null; this._render(); }
      else if (a === 'music') this._selectMusic(Number(el.dataset.i));
      else if (a === 'mtr') { const i = Number(el.dataset.i), t = this._mtracks || []; if (t[i]) this._maPlay(t.slice(i, i + 100).map((x) => x.media_content_id), false, (this._musicList()[this._msel] || {}).name); }
      else if (a === 'mplay' || a === 'mshuf') { const m = this._musicList()[this._msel]; if (m && m.ma) this._maPlay(m.ma, a === 'mshuf', m.name); }
      else if (a === 'yt') { this._ytCast(); }
      else if (a === 'playhere') { const x = this._items && this._items[this._sel]; if (x) this._vPlex(x, false); }
      else if (a === 'shufhere') { const cur = this._cur(); if (cur) this._vPlex({ media_content_id: cur.id }, true); }
      else if (a === 'ytcast') { const y = this._c.youtube; const v = String(y.videos || '').split(',').filter(Boolean); const pick = v.length ? v[Math.floor(Math.random() * v.length)] : y.media_id; this._h.callService('media_player', 'play_media', { entity_id: this._c.entity, media_content_type: 'cast', media_content_id: JSON.stringify({ app_name: y.app_name, media_id: pick, playlist_id: y.playlist_id }) }); this._closePanel(); }
      else if (a === 'pp') this._h.callService('media_player', 'media_play_pause', { entity_id: this._ctlEnt() });
      else if (a === 'next') this._h.callService('media_player', 'media_next_track', { entity_id: this._ctlEnt() });
      else if (a === 'prev') this._h.callService('media_player', 'media_previous_track', { entity_id: this._ctlEnt() });
      else if (a === 'vup') this._volStep(0.03);
      else if (a === 'vdn') this._volStep(-0.03);
      else if (a === 'shuf') { const ce = this._ctlEnt(), s = this._st(ce); this._h.callService('media_player', 'shuffle_set', { entity_id: ce, shuffle: !(s && s.attributes.shuffle) }); }
      else if (a === 'qt') this._h.callService('sonos', 'play_queue', { entity_id: this._c.speaker, queue_position: Number(el.dataset.i) });
      else if (a === 'joke') { this._reveal = !this._reveal; this._key = null; this._render(); }
      else if (a === 'close') this._closePanel();
      else if (a === 'tab') { this._stack = []; this._tab = el.dataset.k; this._load(); }
      else if (a === 'back') { this._stack.pop(); this._load(); }
      else if (a === 'retry') this._load(true);
      else if (a === 'cancel') { this._sel = null; this._key = null; this._render(); }
      else if (a === 'play') { const x = this._items && this._items[this._sel]; if (x) this._play(x); }
      else if (a === 'shuffle') { const cur = this._cur(); if (cur) this._play({ media_content_id: cur.id, media_content_type: cur.type }, true); }
      else if (a === 'item') {
        const i = Number(el.dataset.i); const x = this._items && this._items[i]; if (!x) return;
        if (this._playable(x)) { this._sel = this._sel === i ? null : i; this._key = null; this._render(); }
        else if (x.can_expand) { this._stack.push({ id: x.media_content_id, type: x.media_content_type, title: x.title, thumb: x.thumbnail }); this._load(); }
      }
    }
  }
  customElements.define('boys-room-cast', BoysRoomCast);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: 'boys-room-cast', name: 'Boys Room Cast', description: 'Kids home screen: Plex kids movies/TV on the Boys Room Hub, animal and joke of the day' });
})();
}
