import Phaser from 'phaser';
import { DECREE_LETTERS, DIRTY_DEALS, MANAGEMENT, MAX_DECREES, ORDERS, DECREE_WEEKS, SCORE_PER_WEEK_AS_LEADER, ministryInfo, type Action, type Ministry, type OtherPlayer, type Post } from '@cabinet/shared';
import { shortDateLabel } from '../game/calendar';
import { briefingFor } from '../game/briefing';
import type { Game } from '../game/game';
import { Sheet, textWidth, wrap } from './sheet';

/**
 * The panels behind the desk objects, all in style A (a sheet over a dimmed desk). Each
 * function opens one and returns it; the desk calls `render` after every change. They only
 * read your view of the game and send actions; the server decides what happens.
 */

type Close = () => void;
const n = (v: number) => v.toLocaleString('en');
const signed = (v: number) => (v > 0 ? `+${v}` : String(v));

/** A row of small buttons, one per minister, right-aligned at `right`; returns their left edge. */
function targetButtons(s: Sheet, right: number, y: number, people: OtherPlayer[], onPick: (p: OtherPlayer) => void, o: { shady?: boolean; selected?: string } = {}): number {
  let bx = right;
  for (const p of [...people].reverse()) {
    const bw = textWidth(p.name) + 12;
    bx -= bw + 4;
    s.button(bx, y, bw, 20, p.name, () => onPick(p), { shady: o.shady, align: 'center', disabled: p.inCamp, selected: o.selected === p.id });
  }
  return bx;
}

/**
 * An action row: name and effect on the left, and either the whole row or minister buttons
 * to click. An action used recently waits a few weeks ("AGAIN IN 2 WEEKS"), greyed out.
 */
function actionRow(s: Sheet, g: Game, y: number, a: Action, key: string, run: (target?: string) => void, disabled = false): void {
  const wait = g.view.waits[key] ?? 0;
  const off = disabled || wait > 0;
  const effect = wait > 0 ? `AGAIN IN ${wait} WEEK${wait === 1 ? '' : 'S'} · ${a.effect}` : a.effect;
  if (!a.target) {
    s.button(12, y, s.w - 24, 32, a.name, () => run(), { sub: effect, shady: a.shady, disabled: off });
    return;
  }
  s.box(12, y, s.w - 24, 32, 'paper', off ? 'stone' : a.shady ? 'red' : 'ink');
  s.text(18, y + 4, a.name, { c: off ? 'stone' : a.shady ? 'red' : 'ink' });
  s.text(18, y + 18, effect, { c: off ? 'stone' : 'iron' });
  if (!off) targetButtons(s, s.w - 14, y + 6, g.otherMinisters, (p) => run(p.id), { shady: a.shady });
}

// ---------------------------------------------------------------- telephone

/**
 * Phaser hands a scene every key event queued since the last frame, again on each new key,
 * until the frame ends: two keys within one frame would type the first twice. This lets
 * each key event through once.
 */
function onceEach(): (e: KeyboardEvent) => boolean {
  const seen = new WeakSet<KeyboardEvent>();
  return (e) => {
    if (seen.has(e)) return false;
    seen.add(e);
    return true;
  };
}

export function phonePanel(scene: Phaser.Scene, g: Game, onClose: Close): Sheet {
  let lineId = g.view.lines.find((l) => l.unread > 0)?.id ?? 'cabinet';
  let typed = '';
  let cursorOn = true;
  let lastRead = -1;
  /** The typed text on the input line; the blink only changes this, never the whole sheet. */
  let inputText: { setText(t: string): unknown } | null = null;
  let shownTyped = '';

  const fresh = onceEach();
  const onKey = (e: KeyboardEvent) => {
    if (!fresh(e)) return;
    const line = g.view.lines.find((l) => l.id === lineId);
    if (!line || line.readOnly || g.view.invitations.length) return;
    if (e.key === 'Enter') {
      if (typed.trim()) g.act({ t: 'say', line: lineId, text: typed.trim() });
      typed = '';
    } else if (e.key === 'Backspace') typed = typed.slice(0, -1);
    else if (e.key.length === 1 && typed.length < 120) typed += e.key;
    else return;
    sheet.render();
  };
  const blink = scene.time.addEvent({ delay: 450, loop: true, callback: () => {
    cursorOn = !cursorOn;
    inputText?.setText(shownTyped + (cursorOn ? '_' : ''));
  } });

  const sheet = new Sheet(scene, 580, 300, (s) => {
    const v = g.view;
    inputText = null;
    s.text(12, 9, 'TELEPHONE', { role: 'heading' });
    s.rule(26);
    let line = v.lines.find((l) => l.id === lineId);
    if (!line) {
      line = v.lines[0];
      lineId = line.id;
    }
    // Tell the server you have read this line (once per new message).
    if (line.unread > 0 && lastRead !== line.messages.length) {
      lastRead = line.messages.length;
      g.act({ t: 'read', line: line.id });
    }

    // Lines on the left.
    const bh = v.lines.length > 6 ? 26 : 32;
    v.lines.forEach((l, i) => {
      const unread = l.unread && l.id !== lineId ? `  (${l.unread})` : '';
      const kind = l.kind === 'cabinet' ? 'everyone' : l.kind === 'private' ? 'private' : l.kind === 'group' ? 'conspiracy' : 'listening only';
      s.button(12, 34 + i * (bh + 4), 176, bh, l.name + unread, () => { lineId = l.id; typed = ''; s.render(); }, { sub: bh > 26 ? kind : undefined, selected: l.id === lineId, shady: l.kind === 'group' || l.kind === 'tap' });
    });

    const x = 200, w = s.w - x - 12, top = 34, bottom = s.h - 42;
    s.box(x, top, w, bottom - top, 'paperShade');

    // An invitation to a coup takes over the phone until it is answered.
    const inv = v.invitations[0];
    if (inv) {
      s.text(x + 8, top + 8, 'AN INVITATION', { role: 'heading', c: 'red' });
      const from = g.name(inv.from);
      const bound = inv.favour === 'forced' ? ` ${from} has your file: you cannot say no.` : inv.favour === 'owes' ? ` You owe ${from}: saying no costs you 150.` : '';
      s.text(x + 8, top + 28, `${from} invites you to a birthday party. Everyone knows what kind of party.${bound}`, { wrap: w - 16, c: bound ? 'plum' : 'ink' });
      const no = inv.favour === 'owes' ? ' -150 to ' + from + '.' : '';
      const answers = [
        ['JOIN', 'Bring your ministry. Win: share the loot.', 'join'],
        ['REFUSE', `You are busy that day.${no}`, 'refuse'],
        ['PRETEND', 'Say yes. Do not come. The coup fails.', 'pretend'],
        ['REPORT', `Tell the Leader now. +200.${no}`, 'report'],
      ] as const;
      answers.forEach(([title, sub, answer], i) => {
        const disabled = inv.favour === 'forced' && (answer === 'refuse' || answer === 'report');
        s.button(x + 8, top + 72 + i * 36, w - 16, 32, title, () => g.act({ t: 'answer', coupId: inv.coupId, answer }), { sub, shady: answer === 'pretend' || answer === 'report', disabled });
      });
      return;
    }

    // Messages: the newest at the bottom.
    const rows: { text: string; c: 'ink' | 'plum' | 'steel' }[] = [];
    for (const m of line.messages) {
      const who = m.from === 'sys' ? '' : m.from === g.me ? 'YOU: ' : `${g.name(m.from)}: `;
      const c = m.from === 'sys' ? 'plum' : m.from === g.me ? 'steel' : 'ink';
      for (const r of wrap(who + m.text, w - 12).split('\n')) rows.push({ text: r, c });
    }
    if (!rows.length) rows.push({ text: line.kind === 'tap' ? 'Silence. For now.' : 'Nobody has said anything yet.', c: 'plum' });
    const fit = Math.floor((bottom - top - 8) / 14);
    rows.slice(-fit).forEach((r, i) => s.text(x + 6, top + 6 + i * 14, r.text, { c: r.c }));

    // The input line.
    s.box(x, s.h - 34, w, 22, 'paper', 'ink');
    if (line.readOnly) {
      s.text(x + 6, s.h - 28, 'YOU ARE ONLY LISTENING', { c: 'stone' });
      return;
    }
    let shown = typed;
    while (textWidth(shown) > w - 120) shown = shown.slice(1);
    shownTyped = shown;
    inputText = s.text(x + 6, s.h - 28, shown + (cursorOn ? '_' : ''), { c: 'ink' });
    s.text(x + w - 6, s.h - 28, 'ENTER: SEND', { c: 'stone', align: 'right' });
  }, () => {
    scene.input.keyboard?.off('keydown', onKey);
    blink.remove();
    onClose();
  });
  scene.input.keyboard?.on('keydown', onKey);
  return sheet;
}

// ---------------------------------------------------------------- ministry management

export function managementPanel(scene: Phaser.Scene, g: Game, onClose: Close, post: Post): Sheet {
  return new Sheet(scene, 480, 296, (s) => {
    const m = MANAGEMENT[post];
    s.text(12, 9, m.title, { role: 'heading' });
    s.rule(26);
    const hint = s.text(12, 34, m.hint, { c: 'iron', wrap: s.w - 24 });
    const stats = g.stats(post);
    let y = Math.round(34 + hint.height) + 4;
    // A post's meters read that post's stats; the cast only tells TypeScript the two match.
    if (stats) y = s.meters(y, (m.meters as (x: typeof stats) => [string, string][])(stats)) + 8;
    m.actions.forEach((a, index) => {
      actionRow(s, g, y, a, `manage:${post}:${index}`, (target) => g.act({ t: 'manage', post, index, target }));
      y += 36;
    });
  }, onClose);
}

// ---------------------------------------------------------------- drawer: coup plan, dirty deals, ledger

export function drawerPanel(scene: Phaser.Scene, g: Game, onClose: Close, startTab = 0): Sheet {
  let tab = startTab;
  return new Sheet(scene, 540, 296, (s) => {
    s.text(12, 9, 'SECRET DRAWER', { role: 'heading' });
    const tabsEnd = s.tabs(30, ['COUP PLAN', 'DIRTY DEALS', 'LEDGER'], tab, (i) => { tab = i; s.render(); });
    s.rule(tabsEnd + 5);
    const y = tabsEnd + 13;
    if (tab === 0) coupPage(s, g, y);
    else if (tab === 1) dealsPage(s, g, y);
    else ledgerPage(s, g, y);
  }, onClose, g.isLeader);
}

function coupPage(s: Sheet, g: Game, y: number): void {
  const v = g.view;
  if (g.isLeader) {
    s.text(12, y + 4, "You are the Great Leader. Coups are other people's business now. Watch them, and the rumours on your telephone.", { c: 'iron', wrap: s.w - 24 });
    return;
  }
  // Coups you joined (or pretended to join) come first.
  for (const c of v.inCoups) {
    s.text(12, y, `You are in ${g.name(c.instigator)}'s party${c.pretending ? ' (pretending)' : ''}: ${c.weeks != null ? `${c.weeks} weeks to go` : 'no date yet'}.`, { c: c.pretending ? 'plum' : 'red' });
    y += 16;
  }
  s.text(12, y, `"BIRTHDAY PARTY": invite ministers. Each brings their ministry's power. The Leader (${g.leaderName}) defends with every loyal minister and the palace guard. One traitor ruins everything.`, { c: 'iron', wrap: s.w - 24 });
  y += 48;
  const coup = v.coup;
  for (const m of g.otherMinisters) {
    const a = coup?.answers[m.id];
    const p = ministryInfo(m.role as Ministry);
    s.text(12, y + 5, m.name);
    s.text(90, y + 5, p.name, { c: 'iron' });
    s.text(200, y + 5, `${p.brings} +${p.power}`, { c: 'iron' });
    const owes = v.favours[m.id] === 'forced' ? 'blackmailed' : v.favours[m.id] ? 'owes you' : '';
    if (owes) s.text(352, y + 5, owes, { c: 'plum' });
    if (m.inCamp) s.text(s.w - 12, y + 5, 'in the camp', { c: 'stone', align: 'right' });
    else if (!a && coup?.weeks == null) s.button(s.w - 92, y, 80, 20, 'INVITE', () => g.act({ t: 'invite', target: m.id }), { align: 'center' });
    else {
      // A pretender says yes like everyone else; you only find out on the day.
      const status = a === 'invited' ? 'thinking' : a === 'refused' ? 'refused' : a ? 'joins' : 'not asked';
      s.text(s.w - 12, y + 5, status, { c: a === 'refused' ? 'red' : 'ink', align: 'right' });
    }
    y += 24;
  }
  y += 4;
  if (coup?.strength !== undefined && coup.defence !== undefined) {
    const x = 70, w = s.w - 214;
    s.text(12, y + 5, `YOU ${coup.strength}`, { role: 'heading', c: 'red' });
    s.box(x, y + 2, w, 16, 'paperShade', 'ink');
    s.box(x + 1, y + 3, Math.max(1, Math.round((w - 2) * coup.strength / (coup.strength + coup.defence + 2))), 14, 'red');
    s.text(s.w - 12, y + 5, `~${coup.defence - 1}-${coup.defence + 2} LEADER`, { role: 'heading', align: 'right' });
  } else {
    s.text(12, y + 5, 'Invite someone to start a plan.', { c: 'stone' });
  }
  if (v.backing) s.text(12, y + 24, `YOUR STAMPS HAVE WON YOU SUPPORT FOR A COUP: ${signed(v.backing)}`, { c: v.backing > 0 ? 'plum' : 'red' });
  const by = s.h - 34;
  if (!coup) return;
  if (coup.weeks != null) {
    s.button(12, by, 320, 22, `COUNTDOWN RUNNING · ${coup.weeks} WEEKS`, () => {}, { disabled: true, align: 'center' });
    s.button(340, by, s.w - 352, 22, 'CALL IT OFF', () => g.act({ t: 'callOff' }), { align: 'center' });
  } else s.button(12, by, s.w - 24, 22, 'START THE COUNTDOWN · 6 WEEKS', () => g.act({ t: 'countdown' }), { shady: true, align: 'center' });
}

function dealsPage(s: Sheet, g: Game, y: number): void {
  const v = g.view;
  s.text(12, y, `LEDGER ${n(v.ledger)}${v.abroad ? ` (${n(v.abroad)} ABROAD)` : ''}`);
  s.text(s.w / 2, y, `TRACES ${v.traces} / 10`, { c: v.traces >= 4 ? 'red' : 'ink', align: 'center' });
  if (!g.isLeader) s.text(s.w - 12, y, `SUSPICION ${v.suspicion}%`, { c: v.suspicion >= 60 ? 'red' : 'ink', align: 'right' });
  y += 18;
  DIRTY_DEALS.forEach((d, index) => {
    const disabled = g.isLeader && d.name === 'Tip off the Great Leader';
    actionRow(s, g, y, d, `deal:${index}`, (target) => g.act({ t: 'deal', index, target }), disabled);
    y += 35;
  });
}

function ledgerPage(s: Sheet, g: Game, y: number): void {
  const v = g.view;
  s.text(12, y + 2, 'SECRET LEDGER', { c: 'iron' });
  s.text(s.w - 12, y + 2, n(v.ledger), { role: 'heading', align: 'right' });
  if (v.weeksAsLeader > 0) s.text(s.w - 120, y + 2, `SCORE ${n(v.ledger + v.weeksAsLeader * SCORE_PER_WEEK_AS_LEADER)}`, { c: 'steel', align: 'right' });
  y += 22;
  s.rule(y);
  y += 6;
  if (!v.log.length) s.text(12, y, 'Nothing yet. An honest minister. How suspicious.', { c: 'stone' });
  for (const e of v.log.slice(0, 13)) {
    s.text(12, y, `WEEK ${e.week}`, { c: 'iron' });
    s.text(100, y, e.what);
    s.text(s.w - 12, y, `${e.amount > 0 ? '+' : ''}${n(e.amount)}`, { c: e.amount < 0 ? 'red' : 'ink', align: 'right' });
    y += 14;
  }
  if (v.abroad) s.text(12, s.h - 22, `${n(v.abroad)} live abroad: safe from the camp. The rest is at home.`, { c: 'steel' });
}

// ---------------------------------------------------------------- wall chart: state of the nation

export function statsPanel(scene: Phaser.Scene, g: Game, onClose: Close): Sheet {
  return new Sheet(scene, 600, 290, (s) => {
    const v = g.view;
    const leader = g.isLeader;
    s.text(12, 9, `STATE OF THE NATION · ${v.nation.toUpperCase()}`, { role: 'heading' });
    s.rule(26);
    s.text(12, 32, `${shortDateLabel(v.week)} · week ${v.week} of ${v.totalWeeks} · ${v.totalWeeks - v.week} weeks of the glorious era left`, { c: 'iron' });

    const col = (x: number, w: number) => {
      let y = 54;
      const head = (t: string) => {
        if (y > 54) y += 6;
        s.text(x, y, t, { role: 'heading' });
        y += 15;
        s.rule(y - 2, x, w, 'paperShade');
        y += 2;
      };
      const row = (k: string, val: string, warn = false) => {
        s.text(x, y, k, { c: 'iron' });
        s.text(x + w, y, val, { c: warn ? 'red' : val === 'classified' ? 'stone' : 'ink', align: 'right' });
        y += 14;
      };
      return { head, row };
    };

    const secret = 'classified';
    const army = g.stats('army'), police = g.stats('police'), treasury = g.stats('treasury');
    const left = col(12, 280);
    left.head('OFFICIAL FIGURES');
    left.row('Official mood', `${v.official.mood}% delighted`);
    left.row('Last election', `${v.official.election}%`);
    left.row('Harvest', 'record');
    left.row("Today's headline", v.official.headline);
    left.head('REAL FIGURES');
    left.row('Real mood', police ? `${police.realMood}%` : secret);
    left.row('Tanks · in the capital', army ? `${army.tanks} · ${army.divisions} of 3` : secret);
    left.row('Budget · inflation', treasury ? `${n(treasury.budget)} · ${treasury.inflation}%` : secret);
    left.row('Files · lines tapped', police && !leader ? `${police.files} · ${police.tapped}` : secret);
    left.row("Leader's capital", v.capital !== undefined ? String(v.capital) : secret);

    const right = col(308, 280);
    right.head('YOU');
    right.row('Your post', leader ? 'Great Leader' : ministryInfo(g.myMinistry).name);
    right.row('Secret ledger', n(v.ledger) + (v.abroad ? ` · ${n(v.abroad)} abroad` : ''));
    right.row('Score so far', `${n(v.ledger + v.weeksAsLeader * SCORE_PER_WEEK_AS_LEADER)} · ruled ${v.weeksAsLeader} wk`);
    if (leader) {
      right.row('Days in power', String(v.weeksAsLeader * 7));
      right.row('Political capital', String(v.capital ?? 0));
      right.row('Palace guard (stamps)', `+${v.guard ?? 0}`);
    } else {
      right.row('Traces of corruption', `${v.traces} / 10${v.traces >= 4 ? ' · audit risk' : ''}`, v.traces >= 4);
      right.row("Leader's suspicion", `${v.suspicion}%${v.suspicion >= 85 ? ' · purge near' : ''}`, v.suspicion >= 60);
      right.row('Support for your coup', signed(v.backing), v.backing < 0);
    }
    right.head('THE CABINET');
    for (const p of v.players) {
      if (p.id === g.me) continue;
      const a = v.coup?.answers[p.id];
      const tags = [
        p.inCamp ? 'in the camp' : '',
        leader && p.suspicion !== undefined && p.role !== 'leader' ? `suspicion ${p.suspicion}%` : '',
        v.favours[p.id] === 'forced' ? 'blackmailed' : v.favours[p.id] ? 'owes you' : '',
        v.files.includes(p.id) ? 'file' : '',
        a === 'joins' ? 'in your coup' : a === 'refused' ? 'refused' : '',
      ].filter(Boolean).join(' · ');
      right.row(`${p.name} · ${p.role === 'leader' ? 'Leader' : ministryInfo(p.role as Ministry).name}`, tags || '-');
    }
  }, onClose, g.isLeader);
}

// ---------------------------------------------------------------- the Great Leader's capital

export function capitalPanel(scene: Phaser.Scene, g: Game, onClose: Close): Sheet {
  let longPurge = false;
  /** First minister picked for a reshuffle. */
  let swapFirst: string | null = null;
  return new Sheet(scene, 624, 296, (s) => {
    const v = g.view;
    const capital = v.capital ?? 0;
    s.text(12, 9, 'POLITICAL CAPITAL', { role: 'heading' });
    s.text(s.w - 34, 9, `${capital} AVAILABLE`, { c: 'red', align: 'right' });
    if (v.guard) s.text(s.w / 2, 9, `PALACE GUARD +${v.guard}`, { c: 'plum', align: 'center' });
    s.rule(26);
    const hint = s.text(12, 34, 'Capital grows by 1 every 4 weeks. An order repeated within 12 weeks costs double: the paranoia tax.', { c: 'iron', wrap: s.w - 24 });
    let y = Math.round(34 + hint.height + 4);
    // Every minister's suspicion: only the Leader sees this.
    const ministers = v.players.filter((p) => p.role !== 'leader');
    s.text(12, y, 'SUSPICION:', { c: 'iron' });
    let sx = 100;
    for (const p of ministers) {
      const t = `${p.name} ${p.suspicion ?? '?'}%${p.inCamp ? ' (CAMP)' : ''}`;
      s.text(sx, y, t, { c: (p.suspicion ?? 0) >= 60 ? 'red' : 'ink' });
      sx += textWidth(t) + 14;
    }
    y += 20;
    for (const o of ORDERS) {
      const extra = o.name === 'PURGE' && longPurge ? 3 : 0;
      const base = v.orderCosts?.[o.name] ?? o.cost;
      const cost = base + extra;
      const sub = `${cost} CAPITAL${base > o.cost ? ' (PARANOIA TAX)' : ''} · ${o.effect}`;
      if (!o.target) {
        s.button(12, y, s.w - 24, 34, o.name, () => g.act({ t: 'order', name: o.name }), { sub, disabled: capital < cost });
        y += 40;
        continue;
      }
      const afford = capital >= cost;
      s.box(12, y, s.w - 24, 34, 'paper', 'ink');
      s.text(18, y + 4, o.name, { c: afford ? 'ink' : 'stone' });
      s.text(18, y + 19, sub, { c: 'iron' });
      if (o.name === 'RESHUFFLE') {
        targetButtons(s, s.w - 14, y + 7, ministers, (p) => {
          if (!afford) return;
          if (!swapFirst) swapFirst = p.id;
          else if (swapFirst === p.id) swapFirst = null;
          else {
            g.act({ t: 'order', name: o.name, target: swapFirst, target2: p.id });
            swapFirst = null;
          }
          s.render();
        }, { selected: swapFirst ?? undefined });
      } else {
        const left = targetButtons(s, s.w - 14, y + 7, ministers, (p) => {
          if (afford) g.act({ t: 'order', name: o.name, target: p.id, months: o.name === 'PURGE' && longPurge ? 2 : 1 });
        }, { shady: o.name === 'PURGE' });
        if (o.name === 'PURGE') s.button(left - 74, y + 7, 70, 20, longPurge ? '2 MONTHS' : '1 MONTH', () => { longPurge = !longPurge; s.render(); }, { align: 'center' });
      }
      y += 40;
    }
  }, onClose, true);
}

// ---------------------------------------------------------------- decree book

/**
 * The golden decree book: the Leader writes decree titles, and every half year THE DAILY TRUTH
 * prints them for everyone. Decrees are only words; they change no rule.
 */
export function decreePanel(scene: Phaser.Scene, g: Game, onClose: Close): Sheet {
  let typed = '';
  let cursorOn = true;
  let inputText: { setText(t: string): unknown } | null = null;

  const sign = () => {
    if (typed.trim()) g.act({ t: 'decree', title: typed.trim() });
    typed = '';
    sheet.render();
  };
  const fresh = onceEach();
  const onKey = (e: KeyboardEvent) => {
    if (!fresh(e)) return;
    if (e.key === 'Enter') return sign();
    if (e.key === 'Backspace') typed = typed.slice(0, -1);
    else if (e.key.length === 1 && typed.length < DECREE_LETTERS) typed += e.key.toUpperCase();
    else return;
    sheet.render();
  };
  const blink = scene.time.addEvent({ delay: 450, loop: true, callback: () => {
    cursorOn = !cursorOn;
    inputText?.setText(typed + (cursorOn ? '_' : ''));
  } });

  const sheet = new Sheet(scene, 480, 250, (s) => {
    const v = g.view;
    inputText = null;
    const weeks = DECREE_WEEKS - (v.week % DECREE_WEEKS);
    s.text(12, 9, 'THE BOOK OF DECREES', { role: 'heading' });
    s.text(s.w - 34, 9, `TO PRINT IN ${weeks} WEEK${weeks === 1 ? '' : 'S'}`, { c: 'red', align: 'right' });
    s.rule(26);
    s.text(12, 34, `Write what the nation must do. THE DAILY TRUTH prints it every half year. ${MAX_DECREES} per half year: the oldest makes room.`, { c: 'iron', wrap: s.w - 24 });

    const draft = v.draftDecrees ?? [];
    let y = 74;
    if (!draft.length) s.text(18, y + 8, 'No decrees yet. The nation waits.', { c: 'stone' });
    draft.forEach((d, i) => {
      s.box(12, y, s.w - 24, 28, 'paper', 'ink');
      s.text(20, y + 8, `${i + 1}. ${d}`);
      s.button(s.w - 108, y + 4, 88, 20, 'CROSS OUT', () => g.act({ t: 'undecree', index: i }), { align: 'center', shady: true });
      y += 32;
    });

    // The pen: type, then Enter or SIGN.
    const iy = s.h - 40;
    s.box(12, iy, s.w - 110, 26, 'paper', 'ink');
    inputText = s.text(18, iy + 8, typed + (cursorOn ? '_' : ''));
    s.text(s.w - 104, iy - 14, `${typed.length}/${DECREE_LETTERS} LETTERS · ENTER OR SIGN`, { c: 'stone', align: 'right' });
    s.button(s.w - 92, iy, 80, 26, 'SIGN', sign, { align: 'center', disabled: !typed.trim() });
  }, () => {
    scene.input.keyboard?.off('keydown', onKey);
    blink.remove();
    onClose();
  });
  scene.input.keyboard?.on('keydown', onKey);
  return sheet;
}

// ---------------------------------------------------------------- sealed orders (the briefing)

/** Your orders: who you are, how to win, what can go wrong. Opens on your first day in an office. */
export function briefingPanel(scene: Phaser.Scene, g: Game, onClose: Close): Sheet {
  return new Sheet(scene, 620, 314, (s) => {
    const b = briefingFor(g.myRole);
    s.text(12, 9, `SEALED ORDERS · ${b.title}`, { role: 'heading', c: g.isLeader ? 'goldDark' : 'ink' });
    s.rule(26);
    const column = (x: number, w: number, items: [string, string][]) => {
      let y = 34;
      for (const [head, body] of items) {
        s.text(x, y, head, { role: 'heading', c: 'red' });
        const t = s.text(x, y + 15, body, { wrap: w });
        y += 15 + Math.round(t.height) + 8;
      }
    };
    column(12, 290, b.left);
    column(318, 290, b.right);
    s.text(s.w - 12, s.h - 18, 'YOUR NAMEPLATE OPENS THIS AGAIN', { c: 'stone', align: 'right' });
  }, onClose, g.isLeader);
}
