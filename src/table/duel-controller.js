// A duel at the table: owns the rules state, turns pointer input into moves (drag or tap a card to a
// lane, tap a dark lamp, drag onto the deck box, tap the lantern), and plays the rules' events back
// as animation and sound, one after another.
import {
  createDuel,
  playCard,
  tend,
  endTurn,
  takeEvents,
  whyNot,
  strikeOf,
  isNight,
  LANES,
  RELIGHT_COST,
} from "../rules/duel.js";
import { CardView, CARD_W, CARD_D } from "./card-view.js";
import {
  LANE_X,
  FOE_Z,
  YOU_Z,
  LAMP_Z,
  PUPPET_Z,
  DECK_POS,
  LANTERN_POS,
  WICK_POS,
  DISH_POS,
  HEARTH_POS,
} from "./board-view.js";
import { CARDS } from "../content/cards.js";
import { anim, wait } from "./tween.js";
import { ease, lerp } from "./kit.js";
import { Vec3 } from "../engine/math.js";
import { REASONS } from "../ui/hud.js";
import { forecast } from "../rules/forecast.js";

const slotPos = (side, lane) => ({
  x: LANE_X[lane],
  y: 0.13,
  z: side === "you" ? YOU_Z : FOE_Z,
  rx: 0,
  ry: 0,
  rz: 0,
  s: 1,
});
const panOf = (lane) => (LANE_X[lane] ?? 0) / 6;
/** Where a node sits in the room (for effects that start at a moving piece: a flame, a lamp). */
const worldOf = (node, dy = 0) => {
  const p = node.getWorldPosition();
  return { x: p.x, y: p.y + dy, z: p.z };
};
const landOf = (inst) => CARDS[inst?.id]?.land || "neutral";
const _v = new Vec3();

export class DuelController {
  constructor({ table, hud, audio, music, opts }) {
    this.ts = table;
    this.hud = hud;
    this.audio = audio;
    this.music = music;
    this.opts = opts;
    this.views = new Map();
    this.hand = [];
    this.board = { you: Array(LANES).fill(null), foe: Array(LANES).fill(null) };
    this.queue = Array(LANES).fill(null);
    this.busy = true;
    this.hover = -1;
    this.selected = -1;
    this.drag = null;
    this.choosing = null;
    // every card that showed itself at this table, for the Almanac
    this.seen = new Set();
    this.done = new Promise((res) => (this._resolve = res));
  }

  // ---------- setup ----------
  async start() {
    const { opts, ts } = this;
    this.state =
      opts.resume ||
      createDuel({
        deck: opts.deck,
        hearth: opts.hearth,
        foe: opts.foe,
        seed: opts.seed,
        lamps: opts.lamps,
        lantern: opts.lantern,
      });
    const st = this.state;
    ts.setLand(opts.foe.land);
    ts.board.sync(st, true);
    ts.board.wickNow = 1;
    // the Keeper's lantern sinks to an ember and kindles up again: the duel begins in its fresh light
    if (!opts.resume) {
      ts.room.kindle(false, true);
      setTimeout(() => {
        ts.room.kindle(true);
        this.audio?.play("kindle");
      }, 450);
    }
    // the Wayfarer unfolds its puppet screen
    ts.board.screenUp = 1;
    this.audio?.play("puppet", { pan: 0 });
    ts.nightTarget = isNight(st) ? 1 : 0;
    this.music?.play(opts.foe.guardian ? "guardian_" + opts.foe.guardian : "battle_" + opts.foe.land);
    this.music?.setNight(isNight(st));
    this.audio?.setRoom(opts.foe.land, { guardian: !!opts.foe.guardian });
    // a Hushed duel: the lantern dims, violet light and mist rise out of the dark, the screen darkens and the music
    // draws back
    const hushed = opts.foe.kind === "elite";
    ts.setHushed(hushed);
    this.audio?.setHushed(hushed);
    if (st.foe.phaseIndex > 0) {
      this.music?.setPhase(st.foe.phaseIndex + 1);
      this.audio?.setStorm(true);
    }
    this.hud.show();
    this.hud.update(st);
    this.bindInput();
    this._tags = () => this.placeTags();
    ts.updaters.add(this._tags);
    if (opts.foe.guardian) {
      this.hud.say(opts.foe.name, opts.foe.kind === "guardian" ? "A Guardian takes the seat across from you" : "");
      await ts.opponent.setGuardian(opts.foe.guardian);
    } else {
      await ts.opponent.setGuardian(null, true);
      this.hud.say(opts.foe.name, opts.foe.kind === "elite" ? "A Hushed duel" : "The Wayfarer deals the land's folk");
    }
    if (!opts.resume)
      this.line(
        opts.foe.guardian
          ? "slip_guardian"
          : opts.foe.kind === "elite"
            ? "slip_hushed"
            : opts.foe.land === "snowRidge"
              ? "slip_snowRidge"
              : "slip_hello",
      );
    if (opts.resume) this.rebuild();
    else await this.playEvents(takeEvents(st));
    this.reconcile();
    this.busy = false;
    this.fc = forecast(st);
    if (opts.onTurn) opts.onTurn(this.state);
    return this.done;
  }

  /** A once-only line at the table (main keeps track of what was heard). The Wayfarer slides its slips over. */
  line(id) {
    if (!this.opts.tell?.(id)) return;
    if (id.startsWith("slip_")) {
      this.ts.opponent.reachTo(1);
      this.audio?.play("draw");
    } else this.audio?.play("page");
  }

  /** Lay out every view straight from the state (used when a saved duel resumes). */
  rebuild() {
    const st = this.state;
    for (const side of ["you", "foe"])
      st[side].board.forEach((c, lane) => {
        if (!c) return;
        const cv = this.makeView(c, side);
        cv.target = slotPos(side, lane);
        cv.snap();
        this.board[side][lane] = cv;
      });
    for (const c of st.you.hand) this.hand.push(this.makeView(c, "hand"));
    this.queue = st.foe.queue.slice();
    this.ts.board.setPuppets(this.queue, false);
    this.layoutHand(true);
  }

  makeView(inst, side) {
    const cv = this.ts.addCard(
      new CardView(inst, { side: side === "hand" ? "you" : side, night: isNight(this.state) }),
    );
    this.views.set(inst.uid, cv);
    if (side === "hand") cv.figBob.scale.multiplyScalar(0.62);
    return cv;
  }
  dropView(cv) {
    if (!cv) return;
    this.views.delete(cv.inst.uid);
    this.hand = this.hand.filter((h) => h !== cv);
    for (const s of ["you", "foe"]) this.board[s] = this.board[s].map((b) => (b === cv ? null : b));
    this.ts.removeCard(cv);
  }

  layoutHand(instant = false) {
    const lay = this.ts.handLayout(this.hand.length, this.drag ? -1 : this.hover);
    this.hand.forEach((cv, i) => {
      cv.target = lay[i];
      if (instant) cv.snap();
    });
  }

  // ---------- event playback ----------
  async playEvents(events) {
    for (const ev of events) {
      try {
        await this.handle(ev);
      } catch (err) {
        console.error("event", ev.t, err);
      }
    }
  }

  screenOf(side, lane, y = 1.6) {
    const p = slotPos(side, lane);
    return this.ts.toScreen(p.x, y, p.z);
  }

  async handle(ev) {
    const { ts, audio: A } = this;
    const B = ts.board;
    const st = this.state;
    if (ev.card?.id) this.seen.add(ev.card.id);
    switch (ev.t) {
      case "draw":
      case "gift": {
        const cv = this.makeView(ev.card, "hand");
        cv.root.position.set(DECK_POS.x, 1.2, DECK_POS.z);
        cv.root.rotation.set(Math.PI, 0, 0);
        this.hand.push(cv);
        this.layoutHand();
        A?.play("draw", { pan: -0.6 });
        B.setDeck(st.you.deck.length);
        await wait(ev.quiet ? 0.12 : 0.28);
        break;
      }
      case "overdraw": {
        const cv = this.makeView(ev.card, "hand");
        cv.anim = true;
        cv.root.position.set(DECK_POS.x, 1.2, DECK_POS.z);
        this.hud.toast("Your hand is full: the card drifts away.");
        A?.play("overdraw");
        await anim(0.6, (t) => {
          cv.root.position.y = 1.2 + t * 3;
          cv.root.rotation.z = t * 2;
          cv.root.scale.set(1 - t, 1 - t, 1 - t);
        });
        this.dropView(cv);
        break;
      }
      case "blank":
        A?.play("blank");
        this.hud.say("A blank page", "Your deck is empty: the Hearth loses 1.");
        B.setHearth(ev.hearth);
        ts.shake = 0.5;
        await wait(0.6);
        break;
      case "dial": {
        B.dialTarget = ev.dial;
        A?.play("dial");
        const wasNight = ts.nightTarget > 0.5;
        ts.nightTarget = ev.night ? 1 : 0;
        if (wasNight !== ev.night) {
          A?.play(ev.night ? "night" : "dawn");
          this.music?.setNight(ev.night);
          this.hud.say(
            ev.night ? "Night falls" : "Morning",
            ev.night
              ? "Moonlit folk grow bold, and some lights grow shy."
              : "The sun is up: sunlit folk strike harder.",
          );
          if (ev.night) this.line("moth_night");
          for (const cv of this.views.values()) cv.repaint({ night: ev.night });
        }
        await wait(0.35);
        break;
      }
      case "dawn": {
        B.setGlow(0);
        // each Glow is a mote of light that leaves a lit lamp (or a glowing creature) and drops into the dish
        const lit = B.lamps.filter((L) => L.lit);
        const dish = { x: DISH_POS.x, y: 0.45, z: DISH_POS.z };
        for (let i = 0; i < ev.glow; i++) {
          const src = lit.length ? worldOf(lit[i % lit.length].node, 0.5) : { x: 0, y: 1, z: YOU_Z };
          ts.fx.glowTo(src, dish, i * 0.09);
        }
        if (ev.glow) await wait(0.6);
        for (let i = 0; i < ev.glow; i++) {
          B.setGlow(i + 1);
          A?.play("glow", { pitch: i * 2 });
          await wait(0.09);
        }
        this.hud.update(st);
        break;
      }
      case "spend":
        B.setGlow(ev.glow);
        A?.play("spend", { pitch: ev.amount });
        break;
      case "discard": {
        const cv = this.views.get(ev.card.uid);
        if (!cv) break;
        this.hand = this.hand.filter((h) => h !== cv);
        cv.anim = true;
        A?.play("page");
        const p0 = { ...cv.root.position };
        await anim(0.4, (t) => {
          cv.root.position.set(lerp(p0.x, -10, t), p0.y + Math.sin(t * Math.PI) * 1.5, lerp(p0.z, 5, t));
          cv.root.rotation.z = t * 1.5;
        });
        this.dropView(cv);
        this.layoutHand();
        break;
      }
      case "play":
      case "step": {
        let cv = this.views.get(ev.card.uid);
        const side = ev.side;
        if (cv && this.board[side][ev.lane] === cv) break; // already placed by "play"
        const to = slotPos(side, ev.lane);
        if (side === "you") {
          const fromHand = cv && this.hand.includes(cv);
          if (!cv) {
            cv = this.makeView(ev.card, "you");
            cv.root.position.set(to.x, to.y + 1.5, to.z);
            cv.root.scale.set(0.01, 0.01, 0.01);
          }
          this.hand = this.hand.filter((h) => h !== cv);
          this.board.you[ev.lane] = cv;
          this.resetFigure(cv);
          cv.side = "you";
          cv.faceDir();
          cv.anim = true;
          if (fromHand) ts.hands.reach(to.x, to.z, { dur: 0.32, hold: 0 });
          const p0 = {
            x: cv.root.position.x,
            y: cv.root.position.y,
            z: cv.root.position.z,
            rx: cv.root.rotation.x,
            ry: cv.root.rotation.y,
            rz: cv.root.rotation.z,
            s: cv.root.scale.x,
          };
          await anim(
            0.38,
            (t) => {
              cv.root.position.set(
                lerp(p0.x, to.x, t),
                lerp(p0.y, to.y, t) + Math.sin(t * Math.PI) * 0.9,
                lerp(p0.z, to.z, t),
              );
              cv.root.rotation.set(lerp(p0.rx, 0, t), lerp(p0.ry, 0, t), lerp(p0.rz, 0, t));
              const s = lerp(p0.s, 1, t);
              cv.root.scale.set(s, s, s);
            },
            ease.inOut,
          );
          A?.play("place", { pan: panOf(ev.lane) });
          ts.fx.place(to.x, to.z, landOf(ev.card));
          this.voice(ev.card, ev.lane, "play");
          this.layoutHand();
          ts.hands.rest();
        } else {
          if (!cv) cv = this.makeView(ev.card, "foe");
          this.board.foe[ev.lane] = cv;
          this.queue[ev.lane] = null;
          B.setPuppets(this.queue);
          cv.anim = true;
          ts.opponent.reachTo(ev.lane);
          A?.play("step", { pan: panOf(ev.lane) });
          await anim(
            0.42,
            (t) => {
              cv.root.position.set(
                to.x,
                lerp(1.1, to.y, t) + Math.sin(t * Math.PI) * 0.4,
                lerp(PUPPET_Z + 0.4, to.z, t),
              );
              const s = lerp(0.6, 1, t);
              cv.root.scale.set(s, s, s);
            },
            ease.out,
          );
          A?.play("place", { pan: panOf(ev.lane) });
          ts.fx.place(to.x, to.z, landOf(ev.card));
          this.voice(ev.card, ev.lane, "play");
        }
        cv.target = to;
        cv.anim = false;
        await this.hop(cv);
        break;
      }
      case "puppet":
        this.queue[ev.lane] = ev.card;
        B.setPuppets(this.queue);
        ts.opponent.reachTo(ev.lane);
        A?.play("puppet", { pan: panOf(ev.lane) });
        await wait(0.25);
        break;
      case "lamp":
        if (ev.why === "tend") await ts.hands.tap(LANE_X[ev.lane], LAMP_Z, 1.3);
        B.setLamp(ev.lane, ev.lit);
        A?.play(ev.lit ? "light" : "snuff", { pan: panOf(ev.lane), pitch: ev.lane * 2 });
        {
          const at = worldOf(B.lamps[ev.lane].node, 0.45);
          if (ev.lit) ts.fx.lampLit(at.x, at.y, at.z);
          else ts.fx.lampOut(at.x, at.y, at.z);
        }
        if (!ev.lit && ev.why === "strike") {
          this.hud.float("lamp out", ts.toScreen(LANE_X[ev.lane], 1.6, LAMP_Z), "bad");
          this.line("moth_lamp_out");
        }
        await wait(ev.lit ? 0.25 : 0.35);
        break;
      case "strike":
        await this.strike(ev);
        break;
      case "damage": {
        const cv = this.board[ev.side][ev.lane];
        if (cv) {
          cv.repaint({ heart: ev.heart });
          this.shakeCard(cv);
        }
        A?.play("damage", { pan: panOf(ev.lane) });
        this.hud.float("−" + ev.amount, this.screenOf(ev.side, ev.lane), "dmg");
        await wait(0.18);
        break;
      }
      case "heal": {
        const cv = this.board[ev.side][ev.lane];
        if (cv) cv.repaint({ heart: ev.heart });
        A?.play("heal", { pan: panOf(ev.lane) });
        ts.fx.heal(LANE_X[ev.lane], slotPos(ev.side, ev.lane).z);
        this.hud.float("+" + ev.amount, this.screenOf(ev.side, ev.lane), "heal");
        await wait(0.2);
        break;
      }
      case "coat":
        A?.play("freeze", { pan: panOf(ev.lane) });
        ts.fx.coat(LANE_X[ev.lane], 0.8, slotPos(ev.side, ev.lane).z);
        this.hud.float("snowcoat", this.screenOf(ev.side, ev.lane), "info");
        await wait(0.2);
        break;
      case "fall":
        await this.fall(ev);
        break;
      case "wick":
        B.wickTarget = Math.max(0, ev.wick / Math.max(1, ev.max));
        this.hud.update(st);
        break;
      case "hearth":
        B.setHearth(ev.hearth);
        this.hud.update(st);
        if (ev.hearth > 0 && ev.hearth <= 3) this.line("moth_low_hearth");
        break;
      case "phase": {
        A?.play("phase");
        ts.opponent.setPhase(ev.index + 1);
        ts.fx.rise(0, 2.6, -5.6, this.opts.foe.land);
        this.music?.setPhase(ev.index + 1);
        this.audio?.setStorm(true);
        B.wickNow = 0;
        B.wickTarget = 1;
        this.hud.say(
          "The Guardian rises again",
          `Phase ${ev.index + 1}: ${PHASE_RULE_TEXT[ev.rule] || "the table changes"}`,
          3400,
        );
        ts.shake = 0.6;
        await wait(1.4);
        break;
      }
      case "move": {
        const cv = this.board[ev.side][ev.from];
        this.board[ev.side][ev.from] = null;
        this.board[ev.side][ev.to] = cv;
        if (cv) cv.target = slotPos(ev.side, ev.to);
        A?.play("swap", { pan: panOf(ev.to) });
        await wait(0.3);
        break;
      }
      case "swap": {
        const row = this.board.you;
        [row[ev.a], row[ev.b]] = [row[ev.b], row[ev.a]];
        if (row[ev.a]) row[ev.a].target = slotPos("you", ev.a);
        if (row[ev.b]) row[ev.b].target = slotPos("you", ev.b);
        A?.play("swap", { pan: panOf(ev.a) });
        await wait(0.35);
        break;
      }
      case "tuck": {
        const cv = this.views.get(ev.card.uid);
        if (cv) {
          this.hand = this.hand.filter((h) => h !== cv);
          cv.anim = true;
          const p0 = { ...cv.root.position };
          A?.play("draw", { pan: -0.6 });
          await anim(0.4, (t) => {
            cv.root.position.set(
              lerp(p0.x, DECK_POS.x, t),
              lerp(p0.y, 0.9, t) + Math.sin(t * Math.PI),
              lerp(p0.z, DECK_POS.z, t),
            );
            cv.root.rotation.x = lerp(cv.root.rotation.x, Math.PI, t);
          });
          this.dropView(cv);
          B.setDeck(st.you.deck.length + 1);
          this.layoutHand();
        }
        break;
      }
      case "chill":
        ts.fx.frost(LANE_X[ev.lane], 0.7, slotPos(ev.side, ev.lane).z);
        this.hud.float("chilled", this.screenOf(ev.side, ev.lane), "info");
        A?.play("freeze", { pan: panOf(ev.lane) });
        await wait(0.2);
        break;
      case "burn":
      case "burnTick":
        A?.play("burn", { pan: panOf(ev.lane) });
        this.hud.float(ev.t === "burn" ? "smoulders" : "burn", this.screenOf(ev.side, ev.lane), "bad");
        break;
      case "frozenSkip":
      case "skip":
        A?.play("skip", { pan: panOf(ev.lane) });
        this.hud.float(ev.t === "skip" ? "skips" : "frozen", this.screenOf(ev.side, ev.lane), "info");
        await wait(0.2);
        break;
      case "freeze":
        B.laneSign("frost", ev.lane, true);
        ts.fx.frost(LANE_X[ev.lane], 0.5, YOU_Z);
        A?.play("freeze", { pan: panOf(ev.lane) });
        this.hud.float("frozen lane", this.screenOf("you", ev.lane), "info");
        await wait(0.4);
        break;
      case "thaw":
        for (let l = 0; l < LANES; l++) B.laneSign("frost", l, st.foe.frozen.includes(l));
        break;
      case "mark":
        B.laneSign("mark", ev.lane, true);
        A?.play("mark", { pan: panOf(ev.lane) });
        this.hud.float("the Stag lowers its antlers", this.screenOf("you", ev.lane, 2.2), "bad");
        await wait(0.5);
        break;
      case "charge":
        B.laneSign("mark", ev.lane, false);
        A?.play("charge", { pan: panOf(ev.lane) });
        ts.fx.hit(LANE_X[ev.lane], 0.8, YOU_Z, { land: this.opts.foe.land, power: 4, dirZ: 1 });
        ts.shake = 0.8;
        ts.opponent.hurt();
        await wait(0.5);
        break;
      case "hush":
        A?.play("hush");
        this.hud.say("The Hush creeps in", "Each dusk now a lamp goes out and the Wick burns low.");
        await wait(0.8);
        break;
      case "flip": {
        const cv = this.board[ev.side][ev.lane];
        if (cv) {
          cv.repaint({ heart: ev.card.heart, strike: ev.card.strike });
          await this.hop(cv);
        }
        break;
      }
      case "stargaze":
        this.hud.toast("The stars sort the top of your deck.");
        A?.play("stargaze");
        break;
      case "foeTurn":
        await wait(0.2);
        break;
      default:
        break;
    }
  }

  /** Back to its board size (a little smaller than the Wayfarer's folk, so they never hide the far row). */
  resetFigure(cv) {
    if (cv.figBob) cv.figBob.scale.setScalar(cv.figScale * 0.82);
  }

  async hop(cv) {
    if (!cv.figNode) return;
    this.audio?.play("hop", { pan: cv.root.position.x / 6 });
    await anim(0.28, (t) => (cv.figNode.position.y = 0.03 + Math.sin(t * Math.PI) * 0.45));
    // it lands with a clack and wobbles on its stand
    this.audio?.play("clack", { pan: cv.root.position.x / 6 });
    cv.knock(0.6, Math.random() < 0.5 ? 1 : -1);
  }
  shakeCard(cv) {
    const x0 = cv.target ? cv.target.x : cv.root.position.x;
    anim(0.3, (t) => {
      if (!cv.anim) cv.root.position.x = x0 + Math.sin(t * 30) * 0.08 * (1 - t);
    });
  }

  async strike(ev) {
    const { ts, audio: A } = this;
    const cv = this.board[ev.side][ev.lane];
    if (!cv) return;
    const dir = ev.side === "you" ? -1 : 1;
    cv.anim = true;
    const home = slotPos(ev.side, ev.lane);
    // the figure turns to face across the lane, crouches and lunges
    if (cv.figSpin) cv.faceDir(ev.side === "you" ? Math.PI / 2 : -Math.PI / 2);
    const reach = ev.at === "card" ? 1.2 : 2.2;
    A?.play(ev.miss ? "miss" : "strike", { pan: panOf(ev.lane), big: ev.amount >= 3 });
    this.voice(cv.inst, ev.lane, "strike");
    await anim(0.1, (t) => cv.root.position.set(home.x, home.y - t * 0.05, home.z - dir * 0.18 * t), ease.out);
    await anim(
      0.14,
      (t) => cv.root.position.set(home.x, home.y + t * 0.5, home.z + dir * (reach * t - 0.18 * (1 - t))),
      ease.in,
    );
    if (!ev.miss) {
      const land = landOf(cv.inst);
      const power = ev.amount || 1;
      if (ev.at === "wick") {
        A?.play("wick");
        ts.board.drip();
        ts.opponent.hurt();
        const at = worldOf(ts.board.wickFlame);
        ts.fx.wickHit(at.x, at.y, at.z, power);
        this.hud.float("−" + ev.amount + " Wick", ts.toScreen(WICK_POS.x, 3.4, WICK_POS.z), "dmg");
      } else if (ev.at === "hearth") {
        A?.play("hearth");
        ts.shake = 1;
        ts.fx.hearthHit(HEARTH_POS.x, 0.6, HEARTH_POS.z);
        this.hud.float("−" + ev.amount + " Hearth", ts.toScreen(-6.6, 1.4, 0.7), "bad");
      } else if (ev.at === "lamp") {
        A?.play("block", { pan: panOf(ev.lane) });
        ts.fx.hit(home.x, 0.9, LAMP_Z - 0.3, { land, power });
      } else {
        A?.play("block", { pan: panOf(ev.lane) });
        const other = ev.side === "you" ? "foe" : "you";
        const target = this.board[other][ev.lane];
        ts.fx.hit(home.x, 0.75, slotPos(other, ev.lane).z - dir * 0.2, { land, power, dirZ: -dir });
        if (target) this.knock(target, power);
      }
      // a heartbeat of stillness on contact makes the blow land
      await wait(power >= 3 ? 0.09 : 0.05);
    }
    await anim(
      0.22,
      (t) => cv.root.position.set(home.x, home.y + (1 - t) * 0.5, home.z + dir * reach * (1 - t)),
      ease.out,
    );
    cv.faceDir();
    cv.anim = false;
    await wait(0.08);
  }

  /** The struck figure rocks back on its stand, wooden chips and paint flecks flying. */
  knock(cv, power = 1) {
    if (!cv.figNode) return;
    cv.knock(power, 1);
    const p = cv.root.position;
    this.ts.fx.chips(p.x, 0.7, p.z, 3 + Math.min(4, power) * 2);
  }

  /** The little voice of a creature: a squeak, a hum, a growl, by kind (src/sound/audio.js voices). */
  voice(inst, lane, why) {
    const def = CARDS[inst?.id];
    if (def) this.audio?.voice(def.model, { pan: panOf(lane), why });
  }

  async fall(ev) {
    const cv = this.views.get(ev.card.uid) || this.board[ev.side][ev.lane];
    if (!cv) return;
    this.board[ev.side] = this.board[ev.side].map((b) => (b === cv ? null : b));
    this.audio?.play("fall", { pan: panOf(ev.lane) });
    this.ts.fx.fall(cv.root.position.x, cv.root.position.z, landOf(cv.inst));
    cv.anim = true;
    const p0 = { x: cv.root.position.x, y: cv.root.position.y, z: cv.root.position.z };
    // the figure tips over, then the card folds up and drifts off the table edge
    if (cv.figSpin) {
      await anim(0.3, (t) => (cv.figSpin.rotation.z = (Math.PI / 2) * t), ease.in);
      // it clatters onto its side and bounces once, shedding a few shavings
      const p = cv.root.position;
      this.ts.fx.chips(p.x, 0.4, p.z, 6);
      await anim(0.18, (t) => (cv.figSpin.rotation.z = Math.PI / 2 - Math.sin(t * Math.PI) * 0.22));
    }
    await anim(0.45, (t) => {
      cv.root.position.set(
        p0.x + t * (ev.side === "you" ? -0.5 : 0.5),
        p0.y + Math.sin(t * Math.PI) * 1.2,
        p0.z + (ev.side === "you" ? 2 : -2) * t,
      );
      cv.root.rotation.set(t * 1.2, 0, t * 0.6);
      const s = 1 - t * 0.95;
      cv.root.scale.set(s, s, s);
    });
    this.dropView(cv);
  }

  /** Keep the strike and heart tags beside every card on the board, wherever the card is right now. */
  placeTags() {
    const ts = this.ts;
    if (ts.viewBlend > 0.3) return this.hud.clearTags();
    for (const side of ["you", "foe"])
      this.board[side].forEach((cv) => {
        if (!cv || !cv.root.visible) return;
        const p = cv.root.position,
          k = cv.root.scale.x;
        if (k < 0.5) return;
        const dz = (CARD_D / 2 - 0.3) * k,
          dx = (CARD_W / 2 - 0.22) * k;
        const l = ts.toScreen(p.x - dx, p.y + 0.06, p.z + dz),
          r = ts.toScreen(p.x + dx, p.y + 0.06, p.z + dz);
        const def = CARDS[cv.inst.id];
        const told = cv.inst.told ? 1 : 0;
        this.hud.tag(
          cv.inst.uid,
          { l, r },
          Math.hypot(r.x - l.x, r.y - l.y) / 0.73,
          cv.liveStrike ?? cv.inst.strike,
          cv.liveHeart ?? cv.inst.heart,
          { strike: def.strike + told, heart: def.heart + told },
        );
      });
    this.handTags();
    this.forecastMarks();
    this.hud.sweepTags();
    // a card raised from the hand covers the board: the tags behind it step back so they never sit on its face
    this.hud.statLayer.classList.toggle("behind", this.hover >= 0 && !this.drag);
  }

  /** A point on a card, in its own flat space (x across, z down the face), on the screen. */
  cardPoint(cv, x, z) {
    cv.root.updateWorldMatrix(true);
    _v.set(x, 0.06, z).applyMatrix4(cv.root.worldMatrix);
    return this.ts.toScreen(_v.x, _v.y, _v.z);
  }

  /**
   * Held cards whose lower half runs off the screen (a wide window shows only the top of the fan) carry their
   * strike and heart at the top of the art window, so the numbers are always in view.
   */
  handTags() {
    const ts = this.ts;
    const h = ts.height;
    this.hand.forEach((cv) => {
      if (cv.dragging || cv.root.scale.x < 0.3 || this.hand[this.hover] === cv) return;
      const foot = this.cardPoint(cv, 0, CARD_D / 2 - 0.25);
      if (foot.y < h - 4) return; // the whole card is in view: its own badges show
      const z = -CARD_D / 2 + CARD_D * 0.3;
      const l = this.cardPoint(cv, -CARD_W / 2 + 0.28, z),
        r = this.cardPoint(cv, CARD_W / 2 - 0.28, z);
      const def = CARDS[cv.inst.id];
      const told = cv.inst.told ? 1 : 0;
      this.hud.tag(
        "h" + cv.inst.uid,
        { l, r },
        Math.hypot(r.x - l.x, r.y - l.y) / 0.66,
        cv.inst.strike,
        cv.inst.heart,
        {
          strike: def.strike + told,
          heart: def.heart + told,
        },
      );
    });
  }

  /** Little ink tags over the lamps and the Wick that say what ending the turn will do. */
  forecastMarks() {
    const fc = this.fc;
    if (!fc || this.busy || this.state.phase !== "you" || this.choosing || (this.hover >= 0 && !this.drag)) return;
    const ts = this.ts;
    fc.lanes.forEach((l, lane) => {
      if (!l) return;
      const at = ts.toScreen(LANE_X[lane], 1.55, LAMP_Z);
      if (l.lamp && !l.hearth) this.hud.mark("lane" + lane, at, "snuffed", "warn");
      else this.hud.mark("lane" + lane, at, `−${l.hearth} Hearth`, "danger");
    });
    if (fc.wick) {
      const at = ts.toScreen(WICK_POS.x, 3.9, WICK_POS.z);
      this.hud.mark("wick", at, fc.wickOut ? "Wick out!" : `−${fc.wick} Wick`, fc.wickOut ? "win" : "gold");
    }
  }

  /** Bring every view in line with the state: numbers on faces, hand order, highlights, HUD. */
  reconcile() {
    const st = this.state;
    const night = isNight(st);
    for (const side of ["you", "foe"]) {
      st[side].board.forEach((c, lane) => {
        let cv = this.board[side][lane];
        if (c && (!cv || cv.inst.uid !== c.uid)) {
          if (cv) this.dropView(cv);
          cv = this.views.get(c.uid) || this.makeView(c, side);
          this.board[side][lane] = cv;
          this.hand = this.hand.filter((h) => h !== cv);
        }
        if (!c && cv) {
          this.dropView(cv);
          cv = null;
        }
        if (cv) {
          cv.target = slotPos(side, lane);
          cv.anim = false;
          const s = strikeOf(st, side, lane);
          if (cv.liveStrike !== s || cv.liveHeart !== c.heart || cv.night !== night)
            cv.repaint({ strike: s, heart: c.heart, night });
        }
      });
    }
    const handUids = st.you.hand.map((c) => c.uid);
    for (const cv of [...this.hand]) if (!handUids.includes(cv.inst.uid)) this.dropView(cv);
    this.hand = st.you.hand.map((c) => this.views.get(c.uid) || this.makeView(c, "hand"));
    for (const [uid, cv] of [...this.views]) {
      const onBoard = this.board.you.includes(cv) || this.board.foe.includes(cv);
      if (!onBoard && !this.hand.includes(cv)) this.dropView(cv);
      else if (!this.views.has(uid)) this.views.set(uid, cv);
    }
    this.queue = st.foe.queue.slice();
    this.ts.board.setPuppets(this.queue);
    this.ts.board.sync(st);
    for (let l = 0; l < LANES; l++) this.ts.board.laneSign("frost", l, st.foe.frozen.includes(l));
    this.layoutHand();
    this.highlight();
    this.hud.update(st);
  }

  playableLanes(i) {
    const out = [];
    for (let l = 0; l < LANES; l++) if (!whyNot(this.state, i, l)) out.push(l);
    return out;
  }
  highlight() {
    const st = this.state;
    const mine = st.phase === "you" && !st.result && !this.busy;
    this.hand.forEach((cv, i) =>
      cv.setHighlight(mine && this.playableLanes(i).length ? (i === this.selected ? "select" : "play") : null),
    );
    for (const side of ["you", "foe"]) this.board[side].forEach((cv) => cv && cv.setHighlight(null));
    this.ts.board.lanternReady = mine && !this.hand.some((_, i) => this.playableLanes(i).length);
  }

  // ---------- input ----------
  bindInput() {
    const c = this.ts.canvas;
    this._down = (e) => this.onDown(e);
    this._move = (e) => this.onMove(e);
    this._up = (e) => this.onUp(e);
    this._end = () => this.tryEnd();
    c.addEventListener("pointerdown", this._down);
    window.addEventListener("pointermove", this._move);
    window.addEventListener("pointerup", this._up);
    this.hud.endBtn.addEventListener("click", this._end);
    this._menu = () => !this.busy && !this.drag && this.opts.onMenu?.();
    this.hud.menuBtn.addEventListener("click", this._menu);
    this._key = (e) => {
      if (e.key === "Enter" || e.key === " ") this.tryEnd();
      if (e.key === "Escape") this.cancel();
    };
    window.addEventListener("keydown", this._key);
  }
  unbind() {
    const c = this.ts.canvas;
    c.removeEventListener("pointerdown", this._down);
    window.removeEventListener("pointermove", this._move);
    window.removeEventListener("pointerup", this._up);
    window.removeEventListener("keydown", this._key);
    this.hud.endBtn.removeEventListener("click", this._end);
    this.hud.menuBtn.removeEventListener("click", this._menu);
  }

  /** Get up from the table mid-duel (from the menu): the duel stays saved and resumes from the title. */
  leave() {
    if (this.busy || this.state.result) return false;
    this.busy = true;
    this.cancel();
    this.unbind();
    this.hud.read(null);
    this.clear();
    this._resolve({ left: true, state: this.state, seen: [...this.seen] });
    return true;
  }

  pick(e) {
    const ts = this.ts;
    const ray = ts.ray(e.clientX, e.clientY);
    let best = { d: Infinity };
    const test = (node, hx, hy, hz, what) => {
      const d = ts.hitBox(ray, node, hx, hy, hz);
      if (d < best.d) best = { d, ...what };
    };
    this.hand.forEach((cv, i) =>
      test(cv.root, CARD_W / 2, 0.15, CARD_D / 2 + (i === this.hover ? 0.9 : 0), { kind: "hand", i, cv }),
    );
    for (const side of ["you", "foe"])
      this.board[side].forEach(
        (cv, lane) => cv && test(cv.root, CARD_W / 2, 0.6, CARD_D / 2, { kind: "board", side, lane, cv }),
      );
    ts.board.lamps.forEach((L, lane) => test(L.node, 0.6, 1.6, 0.6, { kind: "lamp", lane }));
    test(ts.board.lanternNode, 0.8, 2.0, 0.8, { kind: "lantern" });
    test(ts.board.deckNode, 1.1, 0.8, 1.4, { kind: "deck" });
    if (best.d === Infinity) {
      const p = ts.onTable(ray, 0.1);
      if (p) {
        const lane = this.laneAt(p);
        if (lane) return { kind: "slot", ...lane, p };
      }
      return { kind: "none", p };
    }
    return best;
  }
  laneAt(p) {
    let lane = -1;
    for (let l = 0; l < LANES; l++) if (Math.abs(p.x - LANE_X[l]) < 1.1) lane = l;
    if (lane < 0) return null;
    if (Math.abs(p.z - YOU_Z) < 1.5) return { side: "you", lane };
    if (Math.abs(p.z - FOE_Z) < 1.5) return { side: "foe", lane };
    return null;
  }

  onDown(e) {
    this.audio?.unlock();
    if (this.busy || this.state.result) return;
    const hit = this.pick(e);
    if (this.choosing) return this.choose(hit);
    if (hit.kind === "hand") {
      this.drag = { cv: hit.cv, i: hit.i, x: e.clientX, y: e.clientY, moved: false, from: "hand" };
      this.audio?.play("pick");
    } else if (hit.kind === "board" && hit.side === "you") {
      this.drag = { cv: hit.cv, lane: hit.lane, x: e.clientX, y: e.clientY, moved: false, from: "board" };
    } else if (hit.kind === "lamp") {
      if (!this.state.you.lamps[hit.lane]) this.doTend({ kind: "relight", lane: hit.lane });
    } else if (hit.kind === "lantern") this.tryEnd();
    else if ((hit.kind === "slot" && hit.side === "you") || (hit.kind === "board" && hit.side === "foe")) {
      if (this.selected >= 0 && hit.kind === "slot") this.tryPlay(this.selected, hit.lane);
      // touch has no hover: a tap on the Wayfarer's folk reads them
      if (hit.kind === "board" && e.pointerType !== "mouse") this.readAt(hit, e);
    } else {
      if (e.pointerType !== "mouse") this.hud.read(null);
      this.selected = -1;
      this.highlight();
    }
  }

  onMove(e) {
    const ts = this.ts;
    const r = ts.rect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1,
      ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    if (!this.drag) ts.look = { x: nx * 0.18, y: -ny * 0.1 };
    if (this.drag) {
      const d = this.drag;
      if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) {
        d.moved = true;
        d.cv.dragging = true;
        this.hud.read(null);
      }
      if (d.moved) {
        const p = ts.onTable(ts.ray(e.clientX, e.clientY), 0.9);
        if (p) {
          const cv = d.cv;
          cv.root.position.set(p.x, 1.0, p.z);
          cv.root.rotation.set(0.15, 0, -0.05);
          const s = cv.root.scale.x + (1 - cv.root.scale.x) * 0.3;
          cv.root.scale.set(s, s, s);
          const lane = this.laneAt(p);
          this.dropHint(lane);
        }
      }
      return;
    }
    if (this.busy) return;
    const hit = this.pick(e);
    const hov = hit.kind === "hand" ? hit.i : -1;
    if (hov !== this.hover) {
      this.hover = hov;
      this.layoutHand();
    }
    this.readAt(hit, e);
    ts.canvas.style.cursor =
      ["hand", "lantern"].includes(hit.kind) ||
      (hit.kind === "lamp" && !this.state.you.lamps[hit.lane]) ||
      (hit.kind === "board" && hit.side === "you")
        ? "pointer"
        : "";
  }

  /** Show the card under the pointer in the reader (hover with a mouse, a tap on touch), or hide the reader. */
  readAt(hit, e) {
    if (hit.kind !== "hand" && hit.kind !== "board") return this.hud.read(null);
    const r = this.ts.rect();
    const live =
      hit.kind === "board" ? { strike: strikeOf(this.state, hit.side, hit.lane), heart: hit.cv.inst.heart } : {};
    this.hud.read(hit.cv.inst, live, e.clientX > r.left + r.width / 2 ? "left" : "right");
  }

  dropHint(lane) {
    this.ts.board.slots.you.forEach((s, l) => {
      const on = lane && lane.side === "you" && lane.lane === l;
      s.position.y = on ? 0.13 : 0.085;
      s.scale.y = on ? 0.06 : 0.03;
    });
  }

  onUp(e) {
    const d = this.drag;
    if (!d) return;
    this.drag = null;
    d.cv.dragging = false;
    this.dropHint(null);
    if (!d.moved) {
      // touch has no hover: a tap on one of your cards also opens it in the reader
      if (e.pointerType !== "mouse") this.readAt({ kind: d.from, cv: d.cv, side: "you", lane: d.lane }, e);
      if (d.from === "hand") {
        this.selected = this.selected === d.i ? -1 : d.i;
        if (this.selected >= 0) {
          const lanes = this.playableLanes(d.i);
          if (!lanes.length) this.explain(d.i);
          else this.hud.toast("Now tap one of your lanes.");
        }
        this.highlight();
      }
      return;
    }
    const p = this.ts.onTable(this.ts.ray(e.clientX, e.clientY), 0.9);
    const lane = p && this.laneAt(p);
    const overDeck = p && Math.abs(p.x - DECK_POS.x) < 1.5 && Math.abs(p.z - DECK_POS.z) < 1.8;
    if (d.from === "hand") {
      if (overDeck) this.doTend({ kind: "tuck", hand: d.i });
      else if (lane && lane.side === "you") this.tryPlay(d.i, lane.lane);
      else this.layoutHand();
    } else if (d.from === "board") {
      if (lane && lane.side === "you" && Math.abs(lane.lane - d.lane) === 1)
        this.doTend({ kind: "swap", a: d.lane, b: lane.lane });
      else if (lane && lane.side === "you" && lane.lane !== d.lane) this.hud.toast(REASONS.notNeighbours);
    }
  }

  explain(i) {
    const st = this.state;
    let reason = null;
    for (let l = 0; l < LANES; l++) {
      reason = whyNot(st, i, l);
      if (!reason) return;
      if (reason !== "occupied") break;
    }
    this.audio?.play("deny");
    this.hud.toast(REASONS[reason] || "Not now.");
  }

  async tryPlay(i, lane) {
    const st = this.state;
    const reason = whyNot(st, i, lane);
    if (reason) {
      this.audio?.play("deny");
      this.hud.toast(REASONS[reason] || "Not now.");
      this.layoutHand();
      return;
    }
    const card = st.you.hand[i];
    const lit = st.you.lamps.filter(Boolean).length;
    if (card.cost.snuff && lit > card.cost.snuff) {
      this.choosing = { kind: "snuff", need: card.cost.snuff, picks: [], i, lane };
      this.hud.ask(
        `Snuff ${card.cost.snuff} lamp${card.cost.snuff > 1 ? "s" : ""}: tap the lit lamp${card.cost.snuff > 1 ? "s" : ""} to put out.`,
        () => this.cancel(),
      );
      this.layoutHand();
      return;
    }
    if (card.cost.page && st.you.hand.length - 1 > card.cost.page) {
      this.choosing = { kind: "page", need: card.cost.page, picks: [], i, lane };
      this.hud.ask(
        `Tear ${card.cost.page} page${card.cost.page > 1 ? "s" : ""}: tap the card${card.cost.page > 1 ? "s" : ""} to discard.`,
        () => this.cancel(),
      );
      this.hand.forEach((cv, k) => cv.setHighlight(k === i ? "select" : "danger"));
      return;
    }
    await this.act(() => playCard(st, i, lane));
  }
  choose(hit) {
    const ch = this.choosing;
    if (ch.kind === "snuff" && hit.kind === "lamp" && this.state.you.lamps[hit.lane] && !ch.picks.includes(hit.lane))
      ch.picks.push(hit.lane);
    else if (ch.kind === "page" && hit.kind === "hand" && hit.i !== ch.i && !ch.picks.includes(hit.i)) {
      ch.picks.push(hit.i);
      hit.cv.setHighlight("dim");
    } else return;
    this.audio?.play("ui");
    if (ch.picks.length >= ch.need) {
      this.choosing = null;
      this.hud.unask();
      const choice = ch.kind === "snuff" ? { snuff: ch.picks } : { discard: ch.picks };
      this.act(() => playCard(this.state, ch.i, ch.lane, choice));
    }
  }
  cancel() {
    if (!this.choosing) return;
    this.choosing = null;
    this.hud.unask();
    this.layoutHand();
    this.highlight();
  }

  async doTend(action) {
    const st = this.state;
    if (st.tendUsed) {
      this.audio?.play("deny");
      this.hud.toast(REASONS.tendUsed);
      this.layoutHand();
      return;
    }
    if (action.kind === "relight" && st.you.glow < RELIGHT_COST) {
      this.audio?.play("deny");
      this.hud.toast(`Relighting a lamp costs ${RELIGHT_COST} Glow.`);
      return;
    }
    await this.act(() => tend(st, action));
  }

  async act(fn) {
    if (this.busy) return;
    this.busy = true;
    this.selected = -1;
    this.hover = -1;
    this.highlight();
    const res = fn();
    if (res && res.ok === false) {
      this.audio?.play("deny");
      this.hud.toast(REASONS[res.reason] || "Not now.");
      this.layoutHand();
    }
    this.fc = null;
    await this.playEvents(takeEvents(this.state));
    this.reconcile();
    this.busy = false;
    this.fc = forecast(this.state);
    this.highlight();
    this.opts.onTurn?.(this.state);
    if (this.state.result) await this.finish();
  }

  async tryEnd() {
    if (this.busy || this.state.result || this.state.phase !== "you") return;
    this.cancel();
    this.busy = true;
    this.hud.read(null);
    this.audio?.play("endTurn");
    this.ts.board.lanternLean = 1;
    this.hud.turn(false);
    await this.ts.hands.tap(LANTERN_POS.x, LANTERN_POS.z, 2.2);
    this.busy = false;
    await this.act(() => endTurn(this.state));
    if (!this.state.result) {
      this.hud.turn(true);
      this.audio?.play("yourTurn");
    }
  }

  async finish() {
    const st = this.state;
    const won = st.result === "win";
    this.busy = true;
    this.unbind();
    this.hud.read(null);
    this.audio?.play(won ? "win" : "lose");
    if (won) {
      this.ts.board.wickTarget = 0;
      this.ts.fx.win(this.opts.foe.land, !!this.opts.foe.guardian);
      this.hud.say(
        this.opts.foe.guardian ? "The Guardian is calmed" : "The Wick is out",
        this.opts.foe.guardian ? "Its light no longer burns wild." : "The Wayfarer bows and gathers the cards.",
        2600,
      );
      if (!this.opts.foe.guardian) this.line("slip_won");
    } else this.hud.say("The lantern gutters", "The tale pauses here.", 3000);
    await wait(2.4);
    this.clear();
    this._resolve({ won, hearth: Math.max(0, st.you.hearth), turns: st.turn, state: st, seen: [...this.seen] });
  }

  clear() {
    this.ts.updaters.delete(this._tags);
    this.hud.clearTags();
    for (const cv of [...this.views.values()]) this.dropView(cv);
    this.ts.board.setPuppets([], false);
    this.ts.board.screenUp = 0;
    this.ts.setHushed(false);
    this.audio?.setHushed(false);
    this.hud.hide();
  }
}

const PHASE_RULE_TEXT = {
  stagCharge: "every second turn it charges the lane it marks",
  stagBloom: "it charges, and by day its folk strike harder",
  iceFreeze: "it freezes your strongest lane, and by night its folk strike harder",
  iceTable: "the table turns to ice: creatures glide after striking, and the night still bites",
};
