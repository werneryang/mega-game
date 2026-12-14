"""Two funded trading agents, one synthetic stock, no external data or oracle."""
import numpy as np
from abides_core import Agent, Kernel
from abides_markets.agents.exchange_agent import ExchangeAgent
from abides_markets.agents.impact_order_agent import ImpactOrderAgent
from abides_markets.orders import Side

OPEN = 1_000_000_000
CLOSE = OPEN + 10_000_000


class ScheduledOrder(ImpactOrderAgent):
    # Upstream TradingAgent requests this offset on receipt of MarketHoursMsg.
    def get_wake_frequency(self):
        return self.order_time - self.mkt_open


class Boundary(Agent):
    """Pause at a reserved time with no other events scheduled at that timestamp."""
    def kernel_starting(self, start_time):
        self.set_wakeup(OPEN + 500000)

    def wakeup(self, current_time):
        super().wakeup(current_time)
        return True


def session(output, discount=0, cutoff=None, agent=ScheduledOrder, boundary=False):
    # Test fixture, not an economic estimate. A resting ask and a later bid.
    price = 10000 + int(output)
    cash = (price + 10) * 20
    rng = np.random.RandomState
    exchange = ExchangeAgent(0, OPEN, CLOSE, ["MU"], random_state=rng(1),
                             opening_prices={"MU": 10000}, use_metric_tracker=False)
    agents = [exchange]
    for i, side, qty, limit in [(1, Side.ASK, 10, price), (2, Side.BID, 6, price + 1 - discount)]:
        agents.append(agent(i, OPEN + i * 1000000, qty, symbol="MU",
                      side=side, order_type="LIMIT", limit_price=limit,
                      starting_cash=cash, random_state=rng(i + 1)))
    seller, buyer = agents[1:]
    seller.holdings["MU"] = 10
    if boundary:
        agents.append(Boundary(3, random_state=rng(10)))
    kernel = Kernel(agents, random_state=rng(42), start_time=OPEN - 1000000,
                    stop_time=cutoff or CLOSE + 1000000)
    if cutoff is not None:
        kernel.initialize()
        kernel.runner()
        return {"requested": cutoff, "actual": int(kernel.current_time), "seller": seller.state}
    if boundary:
        kernel.initialize()
        try:
            assert not kernel.runner()["done"]
            assert kernel.current_time == OPEN + 500000 and seller.state == "AWAITING_WAKEUP"
            assert kernel.runner()["done"]
        finally:
            kernel.terminate()
    else:
        kernel.run()
    filled = buyer.holdings.get("MU", 0)
    paid = cash - buyer.holdings["CASH"]
    assert seller.holdings["CASH"] == cash + paid
    assert seller.holdings.get("MU", 0) + filled == 10
    assert filled == (6 if discount <= 1 else 0) and paid == price * filled
    return {"ask": price, "bid": price + 1 - discount, "filled": filled,
            "transfer_cents": paid, "seller": seller.holdings, "buyer": buyer.holdings}


if __name__ == "__main__":
    print(session(112), session(112, 5), session(112, cutoff=OPEN + 500000))
