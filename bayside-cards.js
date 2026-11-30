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
  disconnectedCallback() { this._pend(); }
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
        <span class="hint">Swipe · Tap · Hold</span>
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
    this._pad = { x: e.clientX, y: e.clientY, t: Date.now(), dir: null, id: e.pointerId };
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
        .day .none { margin:0; }`;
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
      .back, .go2 { height:46px !important; font-size:15px !important; }`,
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
        _render() { super._render(); this._inject(); }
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
        rows.push({ icon: 'mdi:home-account', v: val, s: sub, dots: ppl.map((p) => p.state === 'home') });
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
        .rows { flex:1; display:flex; flex-direction:column; justify-content:flex-start; gap:8px; margin-top:6px; min-height:0; overflow:hidden; }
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
        const lim = box.getBoundingClientRect().bottom + 0.5;
        [...box.children].forEach((k) => { if (k.getBoundingClientRect().bottom > lim) k.style.display = 'none'; });
        box.style.justifyContent = 'space-evenly';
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
          case 'art': if (!loaded) playLiked(); else this._np(true); break;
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
    const pic = loaded && at.entity_picture ? at.entity_picture : '';
    if (med) med.style.setProperty('--np-art', pic ? `url('${pic.replace(/'/g, '%27')}')` : 'none');
    const label = (playing && !tv ? 'Now playing' : tv ? 'TV audio' : s.state === 'paused' && loaded ? 'Paused' : 'Nothing playing') + ' · ' + where;
    const html = `<div class="ba" data-bnp="art" style="${pic ? `background-image:url('${esc(pic)}')` : ''}">${pic ? '' : '<ha-icon icon="mdi:music"></ha-icon>'}</div>
      <div class="bt" data-bnp="np"><div class="bl">${esc(label)}</div><div class="bn">${esc(loaded ? at.media_title : 'Play Liked Songs')}</div><div class="bar2">${esc(loaded ? (at.media_artist || '') : 'Tap play or pick a playlist')}</div></div>
      <div class="bc"><button class="sh ${at.shuffle ? 'on' : ''}" data-bnp="sh"><ha-icon icon="mdi:shuffle-variant"></ha-icon></button><button data-bnp="prev"><ha-icon icon="mdi:skip-previous"></ha-icon></button><button class="pp" data-bnp="pp"><ha-icon icon="${playing && loaded ? 'mdi:pause' : 'mdi:play'}"></ha-icon></button><button data-bnp="next"><ha-icon icon="mdi:skip-next"></ha-icon></button></div>`;
    let bar = wrap.querySelector(':scope > .bnp');
    if (!bar) { bar = document.createElement('div'); bar.className = 'bnp'; wrap.appendChild(bar); }
    if (bar.__h !== html) { bar.__h = html; bar.innerHTML = html; }
    return r;
  };
});
}

// ════════════════════════════════════════ Bayside patches, part 2
{
// Bayside patches, part 2 — cameras, page top / pop-up backdrop, calendar + swipe squares, points jars.
// 
// ───────── Cameras pop-up: one big live view with a recent picture behind it while the stream connects, and the other
// cameras as picture tiles below (tap one to make it the live view). Config: cameras: [{ entity, name, snapshot (a
// faster still-image camera entity), rotate (180 for an upside-down camera), light (a light to toggle from the view) }].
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
      if (!this._io) {
        this._io = new IntersectionObserver((en) => { const v = en.some((x) => x.isIntersecting); if (v !== this._vis) { this._vis = v; v ? this._start() : this._stop(); } });
      }
      this._io.observe(this);
    }
    disconnectedCallback() { if (this._io) this._io.disconnect(); this._vis = false; this._stop(); }
    set hass(h) {
      this._h = h;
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
      this.shadowRoot.innerHTML = `<style>
        :host { display:block; padding:4px 6px 8px 2px; font-family: Lexend, var(--paper-font-body1_-_font-family, sans-serif); container-type:inline-size; color:${P.text};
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
        .thumbs { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:12px; }
        .tl { position:relative; aspect-ratio:16/9; background:#111; overflow:hidden; cursor:pointer; outline:3px solid transparent; outline-offset:-3px; }
        .tl.cur { outline-color:var(--gold); box-shadow:4px 4px 0 var(--sh); }
        .tl .nm { position:absolute; left:0; right:0; bottom:0; z-index:2; padding:16px 9px 6px; background:linear-gradient(transparent, rgba(0,0,0,.65)); color:#fff; font-size:12.5px; font-weight:800; display:flex; align-items:center; gap:6px; }
        .tl .nm i { width:7px; height:7px; border-radius:50%; background:#e5483c; }
        .tl.off .pic { opacity:.35; }
        .tl .ic { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; color:#888; --mdc-icon-size:26px; }
        @container (min-width: 760px) { .thumbs { grid-template-columns:repeat(4, minmax(0,1fr)); } }
      </style>
      <div class="lay">
        <div class="feat">
          <div class="pic" id="fpic" style="${cached(cur.entity) ? `background-image:url('${cached(cur.entity)}')` : ''}"></div>
          ${off(cur) ? '<div class="msg"><ha-icon icon="mdi:video-off-outline"></ha-icon>Camera offline</div>' : `<div class="msg" id="fmsg" style="${cached(cur.entity) ? 'display:none' : ''}"><ha-icon icon="mdi:loading"></ha-icon>Connecting…</div><div class="live ${cur.rotate === 180 ? 'rot' : ''}" id="live"></div>`}
          <div class="chip"><i id="dot"></i>${esc(cur.name || cur.entity)}</div>
          <div class="acts">${lt ? `<button class="ab ${lt.state === 'on' ? 'on' : ''}" data-a="light" title="Light"><ha-icon icon="mdi:light-flood-down"></ha-icon></button>` : ''}<button class="ab" data-a="full" title="Full screen"><ha-icon icon="mdi:arrow-expand"></ha-icon></button></div>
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
    }
    async _start() {
      if (!this._h || !this.shadowRoot) return;
      const cams = this._cams(); const cur = cams[this._cur];
      const host = this.shadowRoot.getElementById('live');
      if (host && cur && this._liveFor !== cur.entity) {
        this._liveFor = cur.entity;
        const helpers = await window.loadCardHelpers();
        const card = helpers.createCardElement({ type: 'picture-entity', entity: cur.entity, camera_view: 'live', show_name: false, show_state: false, aspect_ratio: '16:9', tap_action: { action: 'none' }, hold_action: { action: 'none' } });
        card.hass = this._h; this._live = card; host.innerHTML = ''; host.appendChild(card);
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
    _tick() {
      const host = this.shadowRoot.getElementById('live'); if (!host) return;
      const v = findVideo(host); const ok = v && v.readyState >= 2 && v.videoWidth;
      host.classList.toggle('on', !!ok);
      const dot = this.shadowRoot.getElementById('dot'); if (dot) dot.classList.toggle('on', !!ok);
      const msg = this.shadowRoot.getElementById('fmsg'); if (msg && ok) msg.style.display = 'none';
      const fp = this.shadowRoot.getElementById('fpic'); if (fp) fp.style.opacity = ok ? '0' : '1';
      if (!ok) { this._okAt = 0; return; }
      if (!this._okAt) this._okAt = Date.now();
      const cur = this._cams()[this._cur];
      if (cur && Date.now() - this._okAt > 3000 && (!this._grab || Date.now() - this._grab > 15000)) {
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
      if (t) { const i = Number(t.dataset.i); if (i !== this._cur) { this._stop(); this._cur = i; this._grab = 0; this._key = null; this._render(); } return; }
      const b = e.target.closest('[data-a]'); if (!b) return;
      const cur = this._cams()[this._cur];
      this.dispatchEvent(new CustomEvent('haptic', { bubbles: true, composed: true, detail: 'light' }));
      if (b.dataset.a === 'light' && cur.light) this._h.callService('light', 'toggle', { entity_id: cur.light });
      if (b.dataset.a === 'full') this.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId: cur.entity } }));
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
    car: '#c2932f', points: '#6fa8dc', calendar: '#c75b4f', weather: '#6fa8dc' };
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
