"""Fixed workload: one limit order per agent. Timings exclude imports."""
import json
import resource
import sys
import time

from market import OPEN, CLOSE, Kernel, ExchangeAgent, ScheduledOrder, Side, np

def benchmark(n):
    start = time.perf_counter()
    rng = np.random.RandomState
    stock = "MU"
    exchange = ExchangeAgent(0, OPEN, CLOSE, [stock], random_state=rng(1),
                             opening_prices={stock: 10000}, use_metric_tracker=False)
    agents = [exchange]
    for i in range(1, n + 1):
        sell = i <= n // 2
        a = ScheduledOrder(i, OPEN + i * 1000, 1, symbol=stock, order_type="LIMIT",
                           side=Side.ASK if sell else Side.BID, limit_price=10000,
                           starting_cash=20000, random_state=rng(i + 1))
        if sell:
            a.holdings[stock] = 1
        agents.append(a)
    k = Kernel(agents, random_state=rng(42), start_time=OPEN - 100000,
               stop_time=CLOSE + 1000000)
    k.run()
    elapsed = time.perf_counter() - start
    for i, a in enumerate(agents[1:], 1):
        assert a.holdings.get(stock, 0) == int(i > n // 2)
        assert a.holdings["CASH"] == (30000 if i <= n // 2 else 10000)
    return dict(traders=n, shares_transferred=n // 2, seconds=round(elapsed, 4),
                peak_MiB=round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 2**20, 2))


if __name__ == "__main__":
    print(json.dumps(benchmark(int(sys.argv[1]))))
