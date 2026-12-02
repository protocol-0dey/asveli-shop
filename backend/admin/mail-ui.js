'use strict';
/* Asveli admin — «Почта»: the e-mail service (Brevo now, SES later), sender, write-only key, test mail, the webhook address for
   bounces/complaints, the suppression list and the send log. Owner only (secrets.mail). No innerHTML. */
(() => {
  const { h, api, state, loading, fail, fmtDate } = window.Asv;
  const { can, put, err } = window.Asv.ui;
  const REASON = { hard_bounce: 'адрес не существует', complaint: 'пожаловался на спам', unsubscribed: 'отписался', blocked: 'заблокирован сервисом', invalid: 'неверный адрес' };
  const STATUS = { sent: 'отправлено', failed: 'ошибка', suppressed: 'в стоп-листе', no_consent: 'нет согласия', daily_limit: 'дневной лимит' };
  const say = (m, ok, t) => { m.className = 'msg ' + (ok ? 'ok' : 'err'); m.textContent = t; };
  const tbl = (head, rows) => rows.length ? h('div', { class: 'tablewrap' }, h('table', null, h('thead', null, h('tr', null, head.map(x => h('th', null, x)))), h('tbody', null, rows.map(r => h('tr', null, r.map(c => h('td', null, c))))))) : h('p', { class: 'empty' }, 'Пусто.');

  async function page(el) {
    loading(el);
    let v, sup, log, ids; try { [v, sup, log, ids] = await Promise.all([api('/mail/settings'), api('/mail/suppressions'), api('/mail/log'), api('/mail/identities')]); } catch (e) { return fail(el, e); }
    const m = h('p', { class: 'msg', role: 'status' }), tm = h('p', { class: 'msg', role: 'status' });
    const prov = h('select', { class: 'input', 'aria-label': 'Сервис' }, ['none', ...v.providers].map(p => h('option', { value: p, selected: p === v.provider || null }, p === 'none' ? 'не отправлять' : p === 'brevo' ? 'Brevo (бесплатно 300 писем/день)' : p)));
    const from = h('input', { class: 'input', type: 'email', value: v.from_email, placeholder: 'orders@asveli.com', 'aria-label': 'Адрес отправителя' });
    const name = h('input', { class: 'input', type: 'text', value: v.from_name, maxlength: 60, 'aria-label': 'Имя отправителя' });
    const reply = h('input', { class: 'input', type: 'email', value: v.reply_to, placeholder: 'support@asveli.com', 'aria-label': 'Ответы на адрес' });
    const limit = h('input', { class: 'input', type: 'number', min: 1, value: v.daily_limit, 'aria-label': 'Лимит в сутки' });
    const key = h('input', { class: 'input', type: 'password', autocomplete: 'off', placeholder: v.key_set ? `ключ сохранён (${v.key_hint}) — вставьте новый, чтобы заменить` : 'вставьте API-ключ сервиса', 'aria-label': 'API-ключ' });
    const to = h('input', { class: 'input', type: 'email', placeholder: 'куда отправить тест', 'aria-label': 'Тестовый адрес' });
    const save = async () => {
      const body = { provider: prov.value, from_email: from.value.trim(), from_name: name.value.trim(), reply_to: reply.value.trim(), daily_limit: Number(limit.value) };
      if (key.value.trim()) body.apiKey = key.value.trim();
      try { await api('/mail/settings', { method: 'PUT', body }); key.value = ''; page(el); } catch (e) { say(m, false, err(e)); }
    };
    const test = async () => { try { const r = await api('/mail/test', { method: 'POST', body: { to: to.value.trim() } }); say(tm, r.status === 'sent', r.status === 'sent' ? 'Отправлено — проверьте почту (и папку «Спам»).' : `Не отправлено: ${STATUS[r.status] || r.status}${r.reason ? ' (' + (REASON[r.reason] || r.reason) + ')' : ''}.`); } catch (e) { say(tm, false, err(e)); } };
    put(el, h('div', { class: 'salespage' }, h('h2', null, 'Почта'),
      h('p', { class: 'sub' }, `Письма магазина уходят через сервис рассылки с вашего домена. За сутки отправлено ${v.sent_24h} из ${v.daily_limit}. В стоп-листе: ${v.suppressed}.`),
      h('div', { class: 'card form' }, h('h3', null, 'Сервис и отправитель'),
        h('div', { class: 'two' }, h('label', { class: 'field' }, h('span', null, 'Сервис'), prov), h('label', { class: 'field' }, h('span', null, 'Лимит писем в сутки'), limit)),
        h('div', { class: 'two' }, h('label', { class: 'field' }, h('span', null, 'Адрес отправителя (подтверждённый в сервисе)'), from), h('label', { class: 'field' }, h('span', null, 'Имя отправителя'), name)),
        h('label', { class: 'field' }, h('span', null, 'Ответы приходят на'), reply),
        h('label', { class: 'field' }, h('span', null, 'API-ключ сервиса'), key, h('small', { class: 'hint' }, 'Ключ хранится зашифрованным и больше нигде не показывается — ни вам, ни ИИ-агентам.')),
        h('div', { class: 'row' }, h('button', { class: 'btn primary sm', type: 'button', onclick: save }, 'Сохранить'),
          v.key_set ? h('button', { class: 'btn ghost sm', type: 'button', onclick: async () => { if (!confirm('Удалить ключ? Письма перестанут уходить.')) return; await api('/mail/settings/key', { method: 'DELETE' }); page(el); } }, 'Удалить ключ') : null), m),
      h('div', { class: 'card form' }, h('h3', null, 'Тестовое письмо'), h('div', { class: 'row' }, to, h('button', { class: 'btn sm', type: 'button', onclick: test }, 'Отправить тест')), tm),
      v.webhook_url ? h('div', { class: 'card' }, h('h3', null, 'Отказы и жалобы (webhook)'),
        h('p', { class: 'hint' }, 'Brevo → Transactional → Settings → Webhook → «Add a new webhook»: вставьте адрес ниже, отметьте события Hard bounce, Spam, Blocked, Invalid email, Unsubscribed. Тогда такие адреса автоматически попадают в стоп-лист. Адрес секретный — не публикуйте его.'),
        h('input', { class: 'input mono', readonly: true, value: v.webhook_url, 'aria-label': 'Адрес webhook' }),
        h('button', { class: 'btn ghost sm', type: 'button', onclick: async () => { if (!confirm('Сменить секретный адрес? Старый перестанет работать — замените его в Brevo.')) return; await api('/mail/settings/rotate-webhook', { method: 'POST' }); page(el); } }, 'Сменить секретный адрес')) : null,
      identitiesCard(el, ids.rows, to),
      h('div', { class: 'card' }, h('h3', null, 'Стоп-лист'), h('p', { class: 'hint' }, 'Сюда не уходят письма. Жалобы и отписки снять нельзя — только сам человек может подписаться снова.'),
        tbl(['Адрес', 'Причина', 'Откуда', 'Когда'], sup.rows.map(r => [r.email, REASON[r.reason] || r.reason, r.source || '', fmtDate(r.at)]))),
      h('div', { class: 'card' }, h('h3', null, 'Последние письма'), tbl(['Когда', 'Тип', 'Домен получателя', 'Тема', 'Статус'], log.rows.map(r => [fmtDate(r.at), r.kind, r.to_domain || '', r.subject, (STATUS[r.status] || r.status) + (r.error ? ' — ' + r.error : '')])))));
  }

  // Mailboxes: one job per address. The purpose and rules are what Argon/Claude read (MCP mail_identities) before writing.
  function identitiesCard(el, rows, toInput) {
    return h('div', { class: 'card' }, h('h3', null, 'Адреса и их назначение'),
      h('p', { class: 'hint' }, 'У каждого адреса одна задача. «Назначение» и «Правила для ИИ» читают Аргон и Claude перед тем, как писать письмо. Входящие на любой адрес @asveli.com пересылаются вам в Gmail (Cloudflare).'),
      rows.map(r => {
        const m = h('p', { class: 'msg', role: 'status' });
        const name = h('input', { class: 'input', value: r.name, maxlength: 60, 'aria-label': 'Имя отправителя ' + r.email });
        const purpose = h('textarea', { class: 'input', rows: 2, maxlength: 500, 'aria-label': 'Назначение ' + r.email }, r.purpose);
        const rules = h('textarea', { class: 'input', rows: 3, maxlength: 1000, 'aria-label': 'Правила для ИИ ' + r.email }, r.rules || '');
        const active = h('input', { type: 'checkbox', checked: r.active || null, 'aria-label': 'Включён ' + r.email });
        const save = async () => { try { await api('/mail/identities/' + r.key, { method: 'PUT', body: { name: name.value, purpose: purpose.value, rules: rules.value, active: active.checked } }); say(m, true, 'Сохранено.'); } catch (e) { say(m, false, err(e)); } };
        const test = async () => { if (!toInput.value.trim()) return say(m, false, 'Впишите адрес в «Тестовое письмо» выше.'); try { const x = await api('/mail/test', { method: 'POST', body: { to: toInput.value.trim(), from: r.key } }); say(m, x.status === 'sent', 'Тест: ' + x.status); } catch (e) { say(m, false, err(e)); } };
        return h('div', { class: 'card inner form' },
          h('p', null, h('b', { class: 'mono' }, r.email), ' · ', r.kinds.map(k => k === 'marketing' ? 'рассылка (только подписчикам)' : 'обычные письма').join(', ')),
          h('div', { class: 'two' }, h('label', { class: 'field' }, h('span', null, 'Имя отправителя'), name), h('label', { class: 'check' }, active, ' включён')),
          h('label', { class: 'field' }, h('span', null, 'Назначение'), purpose),
          h('label', { class: 'field' }, h('span', null, 'Правила для ИИ'), rules),
          h('div', { class: 'row' }, h('button', { class: 'btn primary sm', type: 'button', onclick: save }, 'Сохранить'),
            r.kinds.includes('transactional') ? h('button', { class: 'btn ghost sm', type: 'button', onclick: test }, 'Тест с этого адреса') : null), m);
      }));
  }

  const prev = window.Asv.navEntries;
  window.Asv.navEntries = () => {
    const out = prev();
    if (state.gated || !can('secrets.mail')) return out;
    out.push({ id: 'p_mail', label: 'Почта', group: 'Интеграции', render: page });
    return out;
  };
})();
