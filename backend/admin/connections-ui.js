'use strict';
/* Asveli admin — «Подключения»: the owner signs in to outside services once (OAuth button or a pasted token); Argon and Claude
   then work with them through the server. Changes an agent asks for wait here for the owner's yes. No innerHTML. */
(() => {
  const { h, api, state, loading, fail, fmtDate } = window.Asv;
  const { can, put, err } = window.Asv.ui;
  const WRITES = { approve: 'изменения — после моего подтверждения', allow: 'изменения — сразу, без подтверждения', deny: 'только чтение' };
  const STATUS = { new: 'не подключено', connected: 'подключено', expired: 'нужно войти заново' };
  const say = (m, ok, t) => { m.className = 'msg ' + (ok ? 'ok' : 'err'); m.textContent = t; };
  const field = (label, input, hint) => h('label', { class: 'field' }, h('span', null, label), input, hint ? h('small', { class: 'hint' }, hint) : null);
  const inp = (attrs) => h('input', { class: 'input', type: 'text', autocomplete: 'off', ...attrs });

  async function page(el) {
    loading(el);
    let v, rq; try { [v, rq] = await Promise.all([api('/connections'), api('/connections/requests?status=pending')]); } catch (e) { return fail(el, e); }
    const owner = can('secrets.connections');
    put(el, h('div', { class: 'salespage' }, h('h2', null, 'Подключения'),
      h('p', { class: 'sub' }, 'Войдите в сервис один раз — дальше Аргон и Claude работают с ним через сервер. Токены хранятся зашифрованными и никому не показываются. Чтение — сразу; изменения от ИИ ждут вашего подтверждения (можно переключить для каждого сервиса).'),
      rq.rows.length ? requestsCard(el, rq.rows, owner) : null,
      v.rows.map(c => card(el, c, v, owner)),
      owner ? addCard(el, v) : null));
  }

  function requestsCard(el, rows, owner) {
    return h('div', { class: 'card' }, h('h3', null, `Ждут вашего решения: ${rows.length}`),
      rows.map(q => {
        const m = h('p', { class: 'msg', role: 'status' });
        const act = async (ok) => { try { const r = await api(`/connections/requests/${q.id}/${ok ? 'approve' : 'reject'}`, { method: 'POST' }); say(m, true, ok ? `Выполнено, ответ сервиса: ${r.result ? r.result.status : '—'}` : 'Отклонено'); setTimeout(() => page(el), 1200); } catch (e) { say(m, false, err(e)); } };
        return h('div', { class: 'card inner' },
          h('p', null, h('b', null, `${q.method} `), h('span', { class: 'mono' }, q.host + q.path)),
          h('p', { class: 'hint' }, `${q.label} · просит ${q.requested_by} · ${fmtDate(q.created_at)}`),
          q.reason ? h('p', null, 'Зачем: ' + q.reason) : null,
          q.body ? h('pre', { class: 'mono', style: 'white-space:pre-wrap;max-height:220px;overflow:auto' }, q.body) : null,
          owner ? h('div', { class: 'row' }, h('button', { class: 'btn primary sm', type: 'button', onclick: () => act(true) }, 'Выполнить'), h('button', { class: 'btn ghost sm', type: 'button', onclick: () => act(false) }, 'Отклонить')) : null, m);
      }));
  }

  function card(el, c, v, owner) {
    const p = v.providers[c.provider] || {}, m = h('p', { class: 'msg', role: 'status' });
    const patch = async (body) => { try { await api(`/connections/${c.id}`, { method: 'PATCH', body }); page(el); } catch (e) { say(m, false, err(e)); } };
    const writes = h('select', { class: 'input', 'aria-label': 'Изменения', disabled: !owner || null, onchange: e => patch({ writes: e.target.value }) },
      Object.entries(WRITES).map(([k, t]) => h('option', { value: k, selected: k === c.writes || null }, t)));
    const test = async () => { try { const r = await api(`/connections/${c.id}/test`, { method: 'POST' }); say(m, r.ok, r.ok ? 'Работает.' : `Сервис ответил ${r.status || ''} ${r.note || ''}`); } catch (e) { say(m, false, err(e)); } };
    let auth = null;
    if (owner && c.kind === 'token') {
      const tok = inp({ type: 'password', placeholder: c.connected ? `токен сохранён (${c.secret_hint}) — вставьте новый, чтобы заменить` : 'вставьте токен из кабинета сервиса', 'aria-label': 'Токен' });
      auth = h('div', null, field('API-токен', tok, p.help), h('button', { class: 'btn primary sm', type: 'button', onclick: async () => { try { await api(`/connections/${c.id}/token`, { method: 'PUT', body: { token: tok.value.trim() } }); tok.value = ''; page(el); } catch (e) { say(m, false, err(e)); } } }, 'Сохранить токен'));
    } else if (owner && c.kind === 'oauth2') {
      const cid = inp({ value: c.oauth.client_id, placeholder: 'Client ID', 'aria-label': 'Client ID' });
      const csec = inp({ type: 'password', placeholder: c.oauth.client_secret_set ? 'секрет сохранён — вставьте новый, чтобы заменить' : 'Client secret', 'aria-label': 'Client secret' });
      const boxes = p.scopes ? Object.entries(p.scopes).map(([s, t]) => h('label', { class: 'check' }, h('input', { type: 'checkbox', value: s, checked: c.scopes.includes(s) || null }), ' ' + t)) : [];
      const scopesTxt = p.scopes ? null : inp({ value: c.scopes.join(' '), placeholder: 'scope1 scope2', 'aria-label': 'Scopes' });
      const saveApp = async () => {
        const body = { client_id: cid.value.trim(), scopes: p.scopes ? boxes.map(b => b.querySelector('input')).filter(i => i.checked).map(i => i.value) : scopesTxt.value.trim() };
        if (csec.value.trim()) body.client_secret = csec.value.trim();
        try { await api(`/connections/${c.id}`, { method: 'PATCH', body }); csec.value = ''; say(m, true, 'Сохранено. Теперь нажмите «Войти».'); } catch (e) { say(m, false, err(e)); }
      };
      const signIn = async () => { try { const r = await api(`/connections/${c.id}/oauth/start`, { method: 'POST' }); window.location.assign(r.url); } catch (e) { say(m, false, err(e)); } };
      auth = h('div', null, h('p', { class: 'hint' }, p.help || ''),
        field('Redirect URI (вставьте в настройки приложения у сервиса)', h('input', { class: 'input mono', readonly: true, value: v.redirect_uri, 'aria-label': 'Redirect URI' })),
        h('div', { class: 'two' }, field('Client ID', cid), field('Client secret', csec)),
        p.scopes ? h('div', { class: 'field' }, h('span', null, 'Что разрешить'), boxes) : field('Scopes', scopesTxt),
        h('div', { class: 'row' }, h('button', { class: 'btn sm', type: 'button', onclick: saveApp }, 'Сохранить'), h('button', { class: 'btn primary sm', type: 'button', onclick: signIn }, c.connected ? 'Войти заново' : 'Войти')));
    }
    return h('div', { class: 'card form' },
      h('h3', null, c.label), h('p', { class: 'hint' }, `${c.provider_label} · ${STATUS[c.status] || c.status}${c.secret_hint ? ' (' + c.secret_hint + ')' : ''}${c.last_used_at ? ' · последний вызов ' + fmtDate(c.last_used_at) : ''}${c.last_error ? ' · ошибка: ' + c.last_error : ''}`),
      h('p', { class: 'hint mono' }, 'Хосты API: ' + c.hosts.join(', ')),
      field('Что может ИИ', writes), auth,
      h('div', { class: 'row' }, c.connected ? h('button', { class: 'btn sm', type: 'button', onclick: test }, 'Проверить') : null,
        owner && c.connected ? h('button', { class: 'btn ghost sm', type: 'button', onclick: async () => { if (!confirm('Отключить «' + c.label + '»? Токен будет удалён.')) return; await api(`/connections/${c.id}/disconnect`, { method: 'POST' }); page(el); } }, 'Отключить') : null,
        owner ? h('button', { class: 'btn danger sm', type: 'button', onclick: async () => { if (!confirm('Удалить подключение «' + c.label + '»?')) return; await api(`/connections/${c.id}`, { method: 'DELETE' }); page(el); } }, 'Удалить') : null), m);
  }

  function addCard(el, v) {
    const m = h('p', { class: 'msg', role: 'status' });
    const prov = h('select', { class: 'input', 'aria-label': 'Сервис' }, Object.entries(v.providers).map(([k, p]) => h('option', { value: k }, p.label)));
    const label = inp({ placeholder: 'название (необязательно), напр. webePartners', maxlength: 80, 'aria-label': 'Название' });
    const hosts = inp({ placeholder: 'api.example.com', 'aria-label': 'Хосты API' }), header = inp({ value: 'Authorization', 'aria-label': 'Заголовок' }), prefix = inp({ value: 'Bearer ', 'aria-label': 'Префикс' });
    const aurl = inp({ placeholder: 'https://…/authorize', 'aria-label': 'Адрес авторизации' }), turl = inp({ placeholder: 'https://…/token', 'aria-label': 'Адрес токена' });
    const custom = h('div', null), help = h('p', { class: 'hint' });
    const sync = () => {
      const p = v.providers[prov.value]; help.textContent = p.help || '';
      custom.replaceChildren(...(p.custom ? [field('Хосты API (через пробел)', hosts), ...(p.kind === 'token' ? [h('div', { class: 'two' }, field('Заголовок', header), field('Префикс перед токеном', prefix))] : [h('div', { class: 'two' }, field('Адрес авторизации', aurl), field('Адрес токена', turl))])] : []));
    };
    prov.addEventListener('change', sync); sync();
    const add = async () => {
      const body = { provider: prov.value, label: label.value.trim() || undefined };
      if (v.providers[prov.value].custom) Object.assign(body, { hosts: hosts.value.trim(), header: header.value.trim(), prefix: prefix.value, auth_url: aurl.value.trim(), token_url: turl.value.trim() });
      try { await api('/connections', { method: 'POST', body }); page(el); } catch (e) { say(m, false, err(e)); }
    };
    return h('div', { class: 'card form' }, h('h3', null, 'Добавить сервис'), field('Сервис', prov), help, field('Название', label), custom,
      h('button', { class: 'btn primary sm', type: 'button', onclick: add }, 'Добавить'), m);
  }

  const prev = window.Asv.navEntries;
  window.Asv.navEntries = () => {
    const out = prev();
    if (state.gated || !can('connections.read')) return out;
    out.push({ id: 'p_connections', label: 'Подключения', group: 'Интеграции', render: page });
    return out;
  };
})();
