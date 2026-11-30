# Vol-Scaled True-Anchor Washout Sniper V188-24h — BTC race bot (btc-race-24h-20261130-0200)

Vol-scaled true-anchor washout sniper for the 24h BTC race. It waits for a deep, volatility-scaled dip below a true anchor (the lower of the first open and the 360-bar SMA), latches the arming setup until the trough-plus-rebound trigger fires, then scales in one $169 chunk per bar over 3 stages. Exits use a positive-SL hard stop, a take-profit, and a trailing stop that arms at +130 bps peak gain. A $1.50 micro-buy at bar 1436 fires only if no trade filled yet.

## Parameters

- k_vol 3.8, anchor offset -79 bps, TP +248 bps, SL 145 bps (positive, exit at gain <= -SL)
- Staged entry: 3 stages x $169/bar, one chunk per bar, fills matched by explicit client_id
- Trigger: trough + 8 bars, rebound >= +20 bps, r5 > 0, r30 >= -40 bps
- Trailing: arms at peak gain +130 bps, exits on >= 80 bps giveback from peak
- Cooldown 120 bars after an exit, max 2 shots, entry window bars 60-1350
- Buy slippage 30 bps, sell slippage 100 bps

## Grade

- Net PnL: +$7.288480
- Trades: 4 (win rate 100%)
- Max drawdown: 0.47%
- Rejected: 0
