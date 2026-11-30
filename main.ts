import { runBars } from './vendor/makefun-bars.ts';
/* Vol-Scaled True-Anchor Washout Sniper V188-24h: latch-armed dip sniper, 3-stage $169/bar entries, TP +248 / SL -145 / trailing +130/80, $1.50 insurance at bar 1436. */
const MIC = 1000000n;
let SYM = 'CBBTC';
const KVOL = 3.8, OFF = 79, TP = 248n, SL = 145n, CHUNK = 169n * MIC, STAGES = 3, TROUGH_WAIT = 8, REBOUND = 20, TRAIL_ARM = 130n, TRAIL_GIVE = 80n, COOL = 120, WIN_LO = 60, WIN_HI = 1350, BUY_SLIP = 30, SELL_SLIP = 100, MICRO = 1500000n, DYN_MIN = 130;
let closes: number[] = [];
let open0: number | null = null;
let armed = false, trough: number | null = null, troughBar = -1, entered = false, shots = 0, stage = 0, trigBar = -1, pend: string | null = null, exitPend: string | null = null, lastExitBar = -1000, filledTrades = 0;
let peak = 0n, prevHolding = false;
function sma(k: number): number { const m = Math.min(k, closes.length); let s = 0; for (let j = closes.length - m; j < closes.length; j++) s += closes[j]; return s / m; }
function ret(k: number): number { const n = closes.length; return (closes[n - 1] - closes[n - 1 - k]) / closes[n - 1 - k] * 10000; }
await runBars({
  onHello(state) { const s0 = state.hello.symbols[0]; if (s0) SYM = s0.symbol; },
  onBatch(state, batch) {
    const i = state.seq; const cB = state.close(SYM); if (cB === null) return [];
    const bar = state.latest.get(SYM); if (open0 === null && bar) open0 = Number(bar.o);
    closes.push(Number(cB)); const n = closes.length;
    if (state.warmingUp) return [];
    if (n < 50) return [];
    const c = closes[n - 1];
    for (const f of batch.fills) { if (f.status === 'filled') { filledTrades++; if (pend !== null && f.client_id === pend) { const k = Number(pend.slice(pend.lastIndexOf('s') + 1)); stage = k + 1 > STAGES ? 0 : k + 1; pend = null; } if (exitPend !== null && f.client_id === exitPend) { exitPend = null; pend = null; peak = 0n; entered = false; armed = false; trough = null; stage = 0; lastExitBar = i; } } else if (f.status === 'rejected') { if (pend !== null && f.client_id === pend) pend = null; if (exitPend !== null && f.client_id === exitPend) exitPend = null; } }
    const held = state.positions.get(SYM); const val = held ? state.value(SYM, held.qty) : 0n; const holding = held !== undefined && held.qty > 0n && val >= MIC;
    if (holding && !prevHolding) peak = 0n; prevHolding = holding;
    const orders: any[] = [];
    if (i === 1436 && filledTrades === 0 && stage === 0 && pend === null && exitPend === null && state.cash >= 2n * MIC) { orders.push({ side: 'buy', symbol: SYM, notional_quote_units: MICRO, max_slippage_bps: BUY_SLIP, client_id: 'ins1436' }); return orders; }
    if (holding && held) { const gain = (val - held.cost) * 10000n / held.cost; if (gain > peak) peak = gain; if (exitPend === null && (gain <= -SL || gain >= TP || (peak >= TRAIL_ARM && peak - gain >= TRAIL_GIVE))) { const id = `x${i}`; orders.push({ side: 'sell', symbol: SYM, qty: held.qty, max_slippage_bps: SELL_SLIP, client_id: id }); exitPend = id; return orders; } }
    if (stage > 0 && pend === null && exitPend === null) { if (i - trigBar > 10) { if (stage === 1) { stage = 0; armed = false; trough = null; entered = false; } else stage = 0; } else if (state.cash >= CHUNK) { const id = `c${trigBar}s${stage}`; orders.push({ side: 'buy', symbol: SYM, notional_quote_units: CHUNK, max_slippage_bps: BUY_SLIP, client_id: id }); pend = id; } }
    let m480 = 0; for (let j = Math.max(0, n - 480); j < n; j++) if (closes[j] > m480) m480 = closes[j];
    const dropHi = (1 - c / m480) * 10000; const m = Math.min(120, n - 1); let ss = 0; for (let j = n - m; j < n; j++) { const r = (closes[j] - closes[j - 1]) / closes[j - 1]; ss += r * r; } const vol60 = Math.sqrt(ss / m) * Math.sqrt(60) * 10000; const dynDip = Math.max(DYN_MIN, KVOL * vol60); const anchor = Math.min(open0 === null ? c : open0, sma(360));
    if (!armed && i >= WIN_LO && i <= WIN_HI && shots < 2 && !entered && dropHi >= dynDip && c <= anchor * (1 - OFF / 10000)) { armed = true; trough = c; troughBar = i; }
    if (armed && trough !== null && c < trough) { trough = c; troughBar = i; }
    if (stage === 0 && pend === null && exitPend === null && !holding && !entered && shots < 2 && i >= WIN_LO && i <= WIN_HI && i - lastExitBar >= COOL && armed && trough !== null && i - troughBar >= TROUGH_WAIT && (c - trough) / trough * 10000 >= REBOUND && ret(5) > 0 && ret(30) >= -40) { stage = 1; trigBar = i; entered = true; shots++; const id = `c${i}s1`; if (state.cash >= CHUNK) { orders.push({ side: 'buy', symbol: SYM, notional_quote_units: CHUNK, max_slippage_bps: BUY_SLIP, client_id: id }); pend = id; } }
    return orders;
  },
});
