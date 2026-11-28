import Phaser from 'phaser';
import type { Post } from '@cabinet/shared';
import { MANAGEMENT, DIRTY_DEALS, ORDERS } from '../game/actions';
import { ministryInfo } from '../game/content';
import { shortDateLabel } from '../game/calendar';
import type { Game } from '../game/game';
import { Sheet, textWidth, wrap } from './sheet';

/**
 * The panels behind the desk objects, all in style A (a sheet over a dimmed desk).
 * Each function opens one and returns it; the desk calls `render` after every change.
 */

type Close = () => void;
const n = (v: number) => v.toLocaleString('en');

// ---------------------------------------------------------------- telephone

export function phonePanel(scene: Phaser.Scene, g: Game, onClose: Close): Sheet {
  let line = g.unread.findIndex((u) => u > 0);
  if (line < 0) line = 0;
  let typed = '';
  let cursorOn = true;

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter') {
      if (typed.trim()) g.send(line, typed.trim());
      typed = '';
    } else if (e.key === 'Backspace') typed = typed.slice(0, -1);
    else if (e.key.length === 1 && typed.length < 120) typed += e.key;
    else return;
    sheet.render();
  };
  const blink = scene.time.addEvent({ delay: 450, loop: true, callback: () => { cursorOn = !cursorOn; sheet.render(); } });

  const sheet = new Sheet(scene, 560, 300, (s) => {
    g.unread[line] = 0;
    s.text(12, 9, 'TELEPHONE', { role: 'heading' });
    s.rule(26);
    // Lines on the left.
    g.lines.forEach((l, i) => {
      const unread = g.unread[i] ? `  (${g.unread[i]})` : '';
      s.button(12, 34 + i * 38, 170, 34, l.name + unread, () => { line = i; typed = ''; s.render(); }, { sub: l.kind, selected: i === line });
    });
    s.text(12, 34 + 4 * 38 + 4, 'Voice chat runs on Discord.\nThe line may be tapped.', { c: 'stone', wrap: 170 });

    // Messages on the right: the newest at the bottom.
    const x = 194, w = s.w - x - 12, top = 34, bottom = s.h - 42;
    s.box(x, top, w, bottom - top, 'paperShade');
    const rows: { text: string; c: 'ink' | 'iron' | 'plum' | 'steel' }[] = [];
    for (const m of g.lines[line].messages) {
      const who = m.who === 'sys' ? '' : m.who === g.me ? 'YOU: ' : `${m.who.toUpperCase()}: `;
      const c = m.who === 'sys' ? 'plum' : m.who === g.me ? 'steel' : 'ink';
      for (const r of wrap(who + m.text, w - 12).split('\n')) rows.push({ text: r, c });
    }
    const fit = Math.floor((bottom - top - 8) / 14);
    rows.slice(-fit).forEach((r, i) => s.text(x + 6, top + 6 + i * 14, r.text, { c: r.c }));

    // The input line.
    s.box(x, s.h - 34, w, 22, 'paper', 'ink');
    let shown = typed;
    while (textWidth(shown) > w - 120) shown = shown.slice(1);
    s.text(x + 6, s.h - 28, shown + (cursorOn ? '_' : ''), { c: 'ink' });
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

export function managementPanel(scene: Phaser.Scene, g: Game, onClose: Close, post: Post = g.myPost): Sheet {
  return new Sheet(scene, 460, 296, (s) => {
    const m = MANAGEMENT[post];
    s.text(12, 9, m.title, { role: 'heading' });
    s.rule(26);
    const hint = s.text(12, 34, m.hint, { c: 'iron', wrap: s.w - 24 });
    let y = s.meters(Math.round(34 + hint.height), m.meters(g)) + 8;
    for (const a of m.actions) {
      s.button(12, y, s.w - 24, 32, a.name, () => g.toast(runAndSave(g, () => a.run(g))), { sub: a.effect, shady: a.shady });
      y += 36;
    }
  }, onClose);
}

/** Runs an action and tells everyone the game changed. */
function runAndSave(g: Game, run: () => string): string {
  const message = run();
  g.changed();
  return message;
}

// ---------------------------------------------------------------- drawer: coup plan, dirty deals, ledger

export function drawerPanel(scene: Phaser.Scene, g: Game, onClose: Close, startTab = 0): Sheet {
  let tab = startTab;
  return new Sheet(scene, 520, 296, (s) => {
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
  if (g.isLeader) {
    s.text(12, y + 4, 'You are the Great Leader. Coups are other people\'s business now. Watch them.', { c: 'iron', wrap: s.w - 24 });
    return;
  }
  s.text(12, y, `"BIRTHDAY PARTY": invite ministers. Each brings their ministry's power. The Leader (${g.leaderName}) defends with every loyal minister and the palace guard. One traitor ruins everything.`, { c: 'iron', wrap: s.w - 24 });
  y += 62;
  const answers = g.coup?.answers ?? {};
  for (const m of g.otherMinisters) {
    const a = answers[m.name];
    const p = ministryInfo(m.ministry);
    s.text(12, y + 5, m.name.toUpperCase());
    s.text(70, y + 5, p.name, { c: 'iron' });
    s.text(200, y + 5, `${p.brings} +${p.power}`, { c: 'iron' });
    const owes = g.favours[m.name] === 'forced' ? 'blackmailed' : g.favours[m.name] ? 'owes you' : '';
    if (owes) s.text(338, y + 5, owes, { c: 'plum' });
    if (!a && g.coup?.weeks == null) s.button(s.w - 92, y, 80, 20, 'INVITE', () => g.invite(m.name), { align: 'center' });
    else {
      // A traitor says yes like everyone else; you only find out on the day.
      const status = a === 'thinking' ? 'thinking' : a === 'refused' ? 'refused' : a ? 'joins' : 'not asked';
      s.text(s.w - 12, y + 5, status, { c: a === 'refused' ? 'red' : 'ink', align: 'right' });
    }
    y += 24;
  }
  y += 4;
  coupBar(s, g, y);
  y += 30;
  const own = ministryInfo(g.myMinistry);
  s.text(12, y, `Plus the real mood of the people, which nobody knows exactly. Your own ${own.brings} count +${own.power}${g.sees('army') ? `, divisions in the capital +${g.ministries.army.divisions}` : ''}.`, { c: 'stone', wrap: s.w - 24 });
  const by = s.h - 34;
  if (g.coup?.weeks != null) {
    s.button(12, by, 300, 22, `COUNTDOWN RUNNING · ${g.coup.weeks} WEEKS`, () => {}, { disabled: true, align: 'center' });
    s.button(320, by, s.w - 332, 22, 'CALL IT OFF', () => g.callOff(), { align: 'center' });
  } else s.button(12, by, s.w - 24, 22, 'START THE COUNTDOWN · 6 WEEKS', () => g.startCountdown(), { shady: true, align: 'center' });
}

/** "YOU 5 [bar] ~6-9 LEADER". */
function coupBar(s: Sheet, g: Game, y: number): void {
  const { strength, defence } = g.coupNumbers();
  const x = 70, w = s.w - 214;
  s.text(12, y + 5, `YOU ${strength}`, { role: 'heading', c: 'red' });
  s.box(x, y + 2, w, 16, 'paperShade', 'ink');
  s.box(x + 1, y + 3, Math.max(1, Math.round((w - 2) * strength / (strength + defence + 2))), 14, 'red');
  s.text(s.w - 12, y + 5, `~${defence - 1}-${defence + 2} LEADER`, { role: 'heading', align: 'right' });
}

function dealsPage(s: Sheet, g: Game, y: number): void {
  // Your risks in one line: ledger, traces, suspicion.
  s.text(12, y, `LEDGER ${n(g.ledger)}${g.moneyAbroad ? ' (ABROAD)' : ''}`);
  s.text(s.w / 2, y, `TRACES ${g.traces} / 10`, { c: g.traces >= 4 ? 'red' : 'ink', align: 'center' });
  s.text(s.w - 12, y, `SUSPICION ${g.suspicion}%`, { c: g.suspicion >= 60 ? 'red' : 'ink', align: 'right' });
  y += 18;
  const targets = g.otherMinisters;
  for (const d of DIRTY_DEALS) {
    const disabled = g.isLeader && d.name === 'Tip off the Great Leader';
    if (d.target) {
      s.box(12, y, s.w - 24, 32, 'paper', 'red');
      s.text(18, y + 4, d.name, { c: 'red' });
      s.text(18, y + 18, d.effect, { c: 'iron' });
      let bx = s.w - 14;
      for (const t of [...targets].reverse()) {
        const bw = textWidth(t.name.toUpperCase()) + 12;
        bx -= bw + 4;
        s.button(bx, y + 6, bw, 20, t.name.toUpperCase(), () => g.toast(runAndSave(g, () => d.run(g, t.name))), { shady: true, align: 'center' });
      }
    } else {
      s.button(12, y, s.w - 24, 32, d.name, () => g.toast(runAndSave(g, () => d.run(g))), { sub: d.effect, shady: d.shady, disabled });
    }
    y += 35;
  }
}

function ledgerPage(s: Sheet, g: Game, y: number): void {
  s.text(12, y + 2, 'SECRET LEDGER · FOREIGN ACCOUNT', { c: 'iron' });
  s.text(s.w - 12, y + 2, n(g.ledger), { role: 'heading', align: 'right' });
  y += 22;
  s.rule(y);
  y += 6;
  for (const e of g.log.slice(0, 13)) {
    s.text(12, y, `WEEK ${e.week}`, { c: 'iron' });
    s.text(100, y, e.what);
    s.text(s.w - 12, y, `${e.amount > 0 ? '+' : ''}${n(e.amount)}`, { c: e.amount < 0 ? 'red' : 'ink', align: 'right' });
    y += 14;
  }
  if (g.moneyAbroad) s.text(12, s.h - 22, 'Your money lives abroad: safe from confiscation.', { c: 'steel' });
}

// ---------------------------------------------------------------- wall chart: state of the nation

export function statsPanel(scene: Phaser.Scene, g: Game, onClose: Close): Sheet {
  return new Sheet(scene, 600, 290, (s) => {
    const leader = g.isLeader, police = g.sees('police');
    s.text(12, 9, `STATE OF THE NATION · ${g.nation.toUpperCase()}`, { role: 'heading' });
    s.rule(26);
    s.text(12, 32, `${shortDateLabel(g.week)} · week ${g.week} of ${g.totalWeeks} · ${g.totalWeeks - g.week} weeks of the glorious era left`, { c: 'iron' });

    const col = (x: number, w: number) => {
      let y = 54;
      const head = (t: string, sub = '') => {
        if (y > 54) y += 6;
        s.text(x, y, t, { role: 'heading' });
        if (sub) s.text(x + w, y, sub, { c: 'stone', align: 'right' });
        y += 15;
        s.rule(y - 2, x, w, 'paperShade');
        y += 2;
      };
      const row = (k: string, v: string, warn = false) => {
        s.text(x, y, k, { c: 'iron' });
        s.text(x + w, y, v, { c: warn ? 'red' : v === 'classified' ? 'stone' : 'ink', align: 'right' });
        y += 14;
      };
      return { head, row, get y() { return y; } };
    };

    const secret = 'classified';
    const p = g.ministries;
    const left = col(12, 280);
    left.head('OFFICIAL FIGURES');
    left.row('Official mood', `${p.propaganda.mood}% delighted`);
    left.row('Last election', `${p.propaganda.election}%`);
    left.row('Harvest', 'record');
    left.row("Today's headline", p.propaganda.headline);
    left.head('REAL FIGURES');
    left.row('Real mood', police || leader ? `${p.police.realMood}%` : secret);
    left.row('Tanks · in the capital', g.sees('army') || leader ? `${p.army.tanks} · ${p.army.divisions} of 3` : secret);
    left.row('Budget · inflation', g.sees('treasury') || leader ? `${n(p.treasury.budget)} · ${p.treasury.inflation}%` : secret);
    left.row('Files · lines tapped', police ? `${p.police.files} · ${p.police.tapped}` : secret);
    left.row("Leader's capital", leader ? String(g.capital) : secret);

    const right = col(308, 280);
    right.head('YOU');
    right.row('Your post', leader ? 'Great Leader' : ministryInfo(g.myMinistry).name);
    right.row('Secret ledger', n(g.ledger) + (g.moneyAbroad ? ' · safe abroad' : ''));
    if (leader) {
      right.row('Days in power', String(g.daysInPower));
      right.row('Political capital', String(g.capital));
    } else {
      right.row('Traces of corruption', `${g.traces} / 10${g.traces >= 4 ? ' · audit risk' : ''}`, g.traces >= 4);
      right.row("Leader's suspicion", `${g.suspicion}%${g.suspicion >= 85 ? ' · purge near' : ''}`, g.suspicion >= 60);
    }
    right.head('THE CABINET');
    for (const name of g.players) {
      if (name === g.me) continue;
      const r = g.roles[name];
      const a = g.coup?.answers[name];
      const tags = [
        g.favours[name] === 'forced' ? 'blackmailed' : g.favours[name] ? 'owes you' : '',
        g.files[name] ? 'file' : '',
        a === 'joins' || a === 'traitor' ? 'in your coup' : a === 'refused' ? 'refused' : '',
      ].filter(Boolean).join(' · ');
      right.row(`${name} · ${r === 'leader' ? 'Great Leader' : ministryInfo(r).name}`, tags || '-');
    }
    if (!leader) {
      right.head('COUP');
      if (g.coup && (g.coup.weeks != null || Object.keys(g.coup.answers).length)) {
        const { strength, defence } = g.coupNumbers();
        right.row('Countdown', g.coup.weeks != null ? `${g.coup.weeks} weeks` : 'not started');
        right.row('You against the Leader', `${strength} vs ~${defence - 1}-${defence + 2}`);
      } else right.row('No coup planned.', 'Yet.');
    }
  }, onClose, g.isLeader);
}

// ---------------------------------------------------------------- the Great Leader's capital

export function capitalPanel(scene: Phaser.Scene, g: Game, onClose: Close): Sheet {
  return new Sheet(scene, 380, 270, (s) => {
    s.text(12, 9, 'POLITICAL CAPITAL', { role: 'heading' });
    s.text(s.w - 34, 9, `${g.capital} AVAILABLE`, { c: 'red', align: 'right' });
    s.rule(26);
    const hint = s.text(12, 34, 'Capital grows by 1 every 4 weeks. Repeating an order doubles its price: the paranoia tax.', { c: 'iron', wrap: s.w - 24 });
    let y = Math.round(34 + hint.height + 6);
    for (const o of ORDERS) {
      const cost = g.orderCost(o.name, o.cost);
      s.button(12, y, s.w - 24, 34, o.name, () => {
        if (g.capital < cost) return g.toast('Not enough political capital');
        g.capital -= cost;
        g.usedOrders.add(o.name);
        g.changed();
        g.toast(o.result);
      }, { sub: `${cost} CAPITAL${cost > o.cost ? ' (PARANOIA TAX)' : ''}`, disabled: g.capital < cost });
      y += 40;
    }
  }, onClose, true);
}
