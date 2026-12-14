"""One ABIDES-NG kernel per simulated day. Agents have no access to future fills."""

from collections import Counter

import numpy as np
from abides_core import Agent, Kernel
from abides_markets.agents.exchange_agent import ExchangeAgent
from abides_markets.messages.order import CancelOrderMsg, LimitOrderMsg
from abides_markets.messages.orderbook import (
    OrderCancelledMsg,
    OrderExecutedMsg,
    OrderRejectedMsg,
)
from abides_markets.orders import LimitOrder, Side, TimeInForce

STOCKS = ["MILL", "LINK"]
OPEN, CLOSE = 570, 960  # minutes since midnight
NS = 10**9
MIN = 60 * NS
RESERVE = 50000  # cash kept for living costs, in cents


def band(prev):
    return [prev - prev // 10, prev + prev // 10]


class Resident(Agent):
    def kernel_starting(self, start_time):
        for when in self.schedule:
            self.set_wakeup(when)

    def wakeup(self, current_time):
        super().wakeup(current_time)
        spec, cancel = self.schedule[current_time]
        order = LimitOrder(
            self.id,
            current_time,
            STOCKS[spec["j"]],
            spec["qty"],
            Side.BID if spec["buy"] else Side.ASK,
            spec["limit"],
            order_id=spec["id"],
            time_in_force=TimeInForce.DAY,
        )
        self.send_message(
            0, CancelOrderMsg(order, "user", {}) if cancel else LimitOrderMsg(order)
        )

    def receive_message(self, current_time, sender_id, message):
        super().receive_message(current_time, sender_id, message)
        assert sender_id == 0
        if isinstance(message, OrderRejectedMsg):
            raise RuntimeError(f"交易所拒单 {message.order_id} · {message.reason}")  # noqa: TRY004 - a rejected order is a runtime event
        if isinstance(message, (OrderExecutedMsg, OrderCancelledMsg)):
            o = message.order
            assert o.agent_id == self.id
            self.receipts.append(
                (
                    o.order_id,
                    o.quantity,
                    o.fill_price if isinstance(message, OrderExecutedMsg) else None,
                )
            )


class Clock(Agent):
    """Return control only at a quiet point after all earlier reports have arrived."""

    def kernel_starting(self, start_time):
        self.set_wakeup(self.until)

    def wakeup(self, current_time):
        super().wakeup(current_time)
        return True


class Venue(ExchangeAgent):
    def send_message(self, recipient_id, message):
        # Capture paired fills in the matching engine's original order. Incoming
        # notifications to different agents need not be delivered in this order.
        if isinstance(message, (OrderExecutedMsg, OrderCancelledMsg)):
            o = message.order
            assert recipient_id == o.agent_id
            price = o.fill_price if isinstance(message, OrderExecutedMsg) else None
            self.sent.append((o.order_id, o.quantity, price))
            spec = self.by_id[o.order_id]
            assert spec["who"] + 1 == recipient_id and STOCKS[spec["j"]] == o.symbol
            assert spec["buy"] == o.side.is_bid()
            if price is None:
                assert o.quantity == spec["left"]
                spec["state"] = (
                    "已过期" if self.current_time >= CLOSE * MIN else "已撤单"
                )
                spec["left"] = 0
            else:
                assert 0 < o.quantity <= spec["left"]
                assert price <= spec["limit"] if spec["buy"] else price >= spec["limit"]
                spec["left"] -= o.quantity
                spec["filled"] += o.quantity
                spec["amount"] += price * o.quantity
                spec["state"] = "部分成交" if spec["left"] else "已成交"
                self.executions.append(
                    (spec, o.quantity, price, int(self.current_time // NS))
                )
        super().send_message(recipient_id, message)


def execute(s, plan, pay, session=None):
    day, prices = s["day"], s["prices"]
    minute = session["minute"] if session else CLOSE
    rng = np.random.RandomState
    venue = Venue(
        0,
        OPEN * MIN,
        CLOSE * MIN,
        STOCKS,
        opening_prices=dict(zip(STOCKS, prices)),
        random_state=rng(0),
        use_metric_tracker=False,
        book_logging=False,
    )
    venue.by_id, venue.sent, venue.executions = {}, [], []
    agents = [venue]
    receipts = []
    for i, person in enumerate(s["people"]):
        a = Resident(
            i + 1, name=person["name"], random_state=rng(1 + i), log_events=False
        )
        a.schedule, a.receipts = {}, receipts
        agents.append(a)

    def submit(when, who, spec):
        oid = spec["id"]
        assert oid not in venue.by_id and when not in agents[who + 1].schedule
        rec = dict(
            spec,
            who=who,
            time=when // NS,
            filled=0,
            left=spec["qty"],
            amount=0,
            state="已挂单",
        )
        venue.by_id[oid] = rec
        agents[who + 1].schedule[when] = (rec, False)

    # Use distinct slots for automatic orders. The first second at each
    # minute boundary is reserved for manual commands and the pause event.
    for rank, i, j, buy, limit, qty in plan:
        second = OPEN * 60 + (rank * 2 + j) * 117 + 2
        if second < minute * 60:
            submit(
                second * NS,
                i,
                {
                    "id": day * 1000 + j * 100 + i,
                    "j": j,
                    "buy": buy,
                    "limit": limit,
                    "qty": qty,
                },
            )
    actor = s.get("role", {}).get("id", 0)
    commands = session["commands"] if session else []
    for k, cmd in enumerate(commands):
        when = cmd["minute"] * MIN + (k + 1) * 1_000_000
        if "cancel" in cmd:
            agents[actor + 1].schedule[when] = (venue.by_id[cmd["cancel"]], True)
        else:
            submit(when, actor, cmd)

    if minute < CLOSE:
        clock = Clock(len(agents), random_state=rng(101))
        clock.until = minute * MIN + NS // 2
        agents.append(clock)
    kernel = Kernel(
        agents,
        random_state=rng((day + s["seed"]) % 2**32),
        start_time=OPEN * MIN - NS,
        stop_time=CLOSE * MIN + NS,
    )
    kernel.initialize()
    try:
        done = kernel.runner()["done"]
        assert done == (minute == CLOSE)
        if not done:
            assert kernel.current_time == clock.until
    finally:
        kernel.terminate()
    assert Counter(venue.sent) == Counter(receipts)
    assert len(venue.executions) % 2 == 0
    fills = []
    for x, y in zip(venue.executions[::2], venue.executions[1::2]):
        a, b = x[0], y[0]
        assert x[1:] == y[1:] and a["buy"] != b["buy"] and a["j"] == b["j"]
        bid, ask = (a, b) if a["buy"] else (b, a)
        buyer, seller, j = bid["who"], ask["who"], bid["j"]
        qty, price, time = x[1:]
        assert buyer != seller and s["people"][seller]["shares"][j] >= qty
        pay(buyer, seller, qty * price, STOCKS[j])
        s["people"][seller]["shares"][j] -= qty
        s["people"][buyer]["shares"][j] += qty
        fills.append([j, buyer, seller, qty, price, time, bid["id"], ask["id"]])

    orders = sorted(venue.by_id.values(), key=lambda x: x["time"])
    stats = []
    for j, symbol in enumerate(STOCKS):
        book = venue.order_books[symbol]
        bid = [list(x) for x in book.get_l2_bid_data()]
        ask = [list(x) for x in book.get_l2_ask_data()]
        for buy, levels in [(True, bid), (False, ask)]:
            expected = Counter()
            for o in orders:
                if o["j"] == j and o["buy"] == buy and o["left"]:
                    expected[o["limit"]] += o["left"]
            assert levels == [list(x) for x in sorted(expected.items(), reverse=buy)]
            assert not done or not levels
        tape = [x for x in fills if x[0] == j]
        values = [x[4] for x in tape] or [prices[j]]
        volume = sum(x[3] for x in tape)
        amount = sum(x[3] * x[4] for x in tape)
        stats.append(
            {
                "prev": prices[j],
                "band": band(prices[j]),
                "open": values[0],
                "high": max(values),
                "low": min(values),
                "last": values[-1],
                "volume": volume,
                "amount": amount,
                "bids": bid[:5],
                "asks": ask[:5],
            }
        )
        prices[j] = values[-1]

    mine = [o for o in orders if o["who"] == actor]
    frozen = sum(o["limit"] * o["left"] for o in mine if o["buy"])
    shares = s["people"][actor]["shares"].copy()
    available = [
        q - sum(o["left"] for o in mine if o["j"] == j and not o["buy"])
        for j, q in enumerate(shares)
    ]
    cash = s["cash"][actor]
    assert cash >= frozen and min(available) >= 0
    account = {
        "cash": cash,
        "frozen": frozen,
        "free": max(0, cash - frozen - RESERVE),
        "shares": shares,
        "available": available,
    }
    account["value"] = sum(x * y for x, y in zip(shares, prices))
    account["pnl"] = (
        account["value"]
        - s["investor"]["basis"]
        + sum((-1 if o["buy"] else 1) * o["amount"] for o in mine)
    )
    s["investor"]["basis"] = account["value"]
    s["investor"]["gain"] += account["pnl"]
    if s["investor"]["manual"]:
        for j in range(2):
            group = [o for o in mine if o["j"] == j]
            s["people"][actor]["reason"][j] = (
                f"手动 · {len(group)} 笔委托，成交 {sum(o['filled'] for o in group)} 股"
            )
    s["exchange"] = {
        "day": day,
        "minute": minute,
        "quotes": stats,
        "fills": fills,
        "orders": orders,
        "account": account,
        "manual": s["investor"]["manual"],
        "gain": s["investor"]["gain"],
    }
    s["trades"] = [x[:5] for x in fills]
    return [x["volume"] for x in stats]
