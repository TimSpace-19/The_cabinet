import { MINISTRY_POSTS, type Ministry } from '../posts';
import { MANAGEMENT, ORDERS } from './actions';
import { SMALL_TALK } from './content';
import { cardById } from './reports';
import type { World } from './world';

/**
 * Development test players: each game week they may stamp a report, use their ministry,
 * answer coup invitations (sometimes treacherously), plot a coup now and then, chat on the
 * cabinet line, and, as Leader, audit or purge. Crude on purpose: they exist so one person
 * can test a whole game.
 */
export function botsAct(w: World, rnd: () => number = Math.random): void {
  if (w.paused || w.over) return;
  for (const bot of w.players) {
    if (!bot.test) continue;
    if (bot.campWeeks > 0) {
      // In the mine: 0-4 ore a week, about two on average.
      for (let i = Math.floor(rnd() * 5); i > 0; i--) w.act(bot.id, { t: 'dig' });
      continue;
    }
    const others = w.players.filter((p) => p !== bot && p.role !== 'leader' && p.campWeeks === 0);
    const chance = (p: number) => rnd() < p;

    // Reports: stamp the oldest one sometimes, mostly the safe choices.
    if (bot.reports.length && chance(0.35)) {
      const r = bot.reports[0];
      const choices = cardById(r.card).choices;
      const choice = chance(0.25) ? Math.floor(rnd() * choices.length) : choices.findIndex((c) => !c.effects.money && (c.effects.suspicion ?? 0) <= 0);
      w.act(bot.id, { t: 'stamp', reportId: r.id, choice: Math.max(0, choice) });
    }

    // Answer invitations after a little thought.
    for (const c of w.coups) {
      if (c.answers[bot.id] !== 'invited' || !chance(0.5)) continue;
      // A blackmailed bot always joins; one that owes a favour usually does.
      const owes = w.player(c.instigator)?.favours[bot.id];
      const r = rnd();
      const answer = owes === 'forced' || (owes && r < 0.7) ? 'join' : r < 0.45 ? 'join' : r < 0.6 ? 'refuse' : r < 0.8 ? 'pretend' : r < 0.9 ? 'report' : 'join';
      w.act(bot.id, { t: 'answer', coupId: c.id, answer });
    }

    // The latest decrees: mostly applause, some grumbling.
    if (w.canReact(bot) && chance(0.3)) w.act(bot.id, { t: 'react', applaud: chance(0.75) });

    // Money: send cash to Zurich now and then, and change the skim once in a while.
    if (bot.cash >= 250 && chance(0.1)) w.act(bot.id, { t: 'wire', to: 'swiss' });
    if (chance(0.02)) w.act(bot.id, { t: 'skim', level: rnd() < 0.5 ? 0 : rnd() < 0.7 ? 1 : 2 });

    if (bot.role === 'leader') {
      // The bot Leader distrusts the most suspicious minister.
      const worst = [...others].sort((a, b) => b.suspicion - a.suspicion)[0];
      const purge = ORDERS.find((o) => o.name === 'PURGE')!;
      const audit = ORDERS.find((o) => o.name === 'AUDIT A MINISTER')!;
      const freeze = ORDERS.find((o) => o.name === 'FREEZE AN ACCOUNT')!;
      if (worst && worst.suspicion > 70 && w.capital >= w.orderCost(purge) && chance(0.3)) w.act(bot.id, { t: 'order', name: purge.name, target: worst.id });
      else if (w.capital >= 6 && chance(0.03)) {
        // Reward the least suspicious minister now and then.
        const best = [...others].sort((a, b) => a.suspicion - b.suspicion)[0];
        if (best && !best.medal) w.act(bot.id, { t: 'medal', target: best.id, rank: 0, name: '' });
      }
      else if (worst && worst.traces >= 3 && w.capital >= w.orderCost(freeze) + 4 && chance(0.04)) w.act(bot.id, { t: 'order', name: freeze.name, target: worst.id });
      else if (worst && w.capital >= w.orderCost(audit) + 4 && chance(0.08)) w.act(bot.id, { t: 'order', name: audit.name, target: worst.id });
      continue;
    }

    // Ministry work now and then.
    if (chance(0.15)) {
      const posts = MINISTRY_POSTS[bot.role as Ministry];
      const post = posts[Math.floor(rnd() * posts.length)];
      const actions = MANAGEMENT[post].actions;
      const index = Math.floor(rnd() * actions.length);
      const target = actions[index].target ? others.filter((o) => o !== bot)[0]?.id : undefined;
      if (!actions[index].target || target) w.act(bot.id, { t: 'manage', post, index, target });
    }

    // Plot: rarely start inviting; once two have said yes, start the countdown.
    const own = w.coupOf(bot);
    if (!own && chance(0.015)) {
      const target = others.filter((o) => o !== bot)[Math.floor(rnd() * Math.max(1, others.length - 1))];
      if (target) w.act(bot.id, { t: 'invite', target: target.id });
    } else if (own && own.weeks == null) {
      const yes = Object.values(own.answers).filter((a) => a === 'join' || a === 'pretend').length;
      if (yes >= 1 && chance(0.2)) w.act(bot.id, { t: 'countdown' });
      else if (chance(0.15)) {
        const next = others.find((o) => o !== bot && !own.answers[o.id]);
        if (next) w.act(bot.id, { t: 'invite', target: next.id });
      }
    }

    if (chance(0.02)) w.act(bot.id, { t: 'say', line: 'cabinet', text: SMALL_TALK[Math.floor(rnd() * SMALL_TALK.length)] });
  }
}
