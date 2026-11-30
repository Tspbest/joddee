# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static single-file HTML/CSS/JS (user's choice). Data lives in the browser's localStorage on the user's own phone. No backend, no login.

## Users

The owner themself: a Grab rider (motorbike, Thailand) who checks the app on their phone during and after a day of riding. Single user for now ("ใช้เองก่อน"); other riders may come later but are not designed for yet.

## Product Purpose

The rider's main problem is **spending more than they can afford** ("ใช้เงินเกินตัว"). The app exists to answer one question at any moment of the day: *how much am I actually allowed to spend today?* — after the costs of riding and after setting aside money for savings goals.

Success: the rider stops dipping into money meant for goals, because the daily spendable number is clear, honest, and always in view.

## Positioning

Not a general budgeting app. It is built around a rider's day: income arrives trip by trip, costs are fuel and other expenses, and savings goals (monthly, yearly, or a set number of months) are converted into a per-day amount that comes off the top before anything is "spendable".

## Operating Context

- Used on a phone, in Thai, often outdoors and between jobs; entries must be fast (one number + one tap).
- Daily costs: fuel (ค่าน้ำมัน), other. Typical amounts repeat daily, so presets/shortcuts matter.
- Grab wallet credit (เครดิต) is **not** a cost: it works like a job deposit. Grab deducts the order amount when the rider accepts a cash job and the rider collects the same amount from the customer. The app does not track credit at all (removed 2026-11-30 at the owner's request).
- Goals are monthly (e.g. bike installment), yearly (e.g. emergency fund), or a set number of months from when the goal is created, either one-time (e.g. a new phone in 6 months) or repeating every N months (e.g. insurance every 3 months). Daily amount = remaining ÷ days left in the current round (current rule, provisional).
- Today's summary lists how much to transfer into each savings pot, filled in goal order up to the day's profit.
- Daily spendable = income − riding costs − today's goal set-aside.

## Capabilities and Constraints

- Record income / fuel / other per day; browse previous days.
- Goals with monthly, yearly or N-month (one-time or repeating) periods; see per-pot transfer amounts; commit today's set-aside into goals.
- Daily progress visual with animation (user requested explicitly).
- Data is device-local; clearing browser data loses it (accepted for now).
- Open: whether "spendable" should ever be smoothed across the month instead of per-day; export/backup.

## Brand Commitments

Working name "จดดี" (JODDEE, project folder name). No logo or other assets yet.

## Evidence on Hand

None. No real usage data; do not fabricate numbers, testimonials or stats.

## Product Principles

1. The spendable number is the product. Everything else supports trusting it.
2. Honest over flattering: when the rider is behind, say so plainly, without shaming.
3. Logging must take seconds, one-handed.
4. Progress should feel rewarding — the day's ride toward the goal is visible and alive.
