"""Run diagnostic counterchecks without changing upstream files."""
import json
from pathlib import Path
import sys
from unittest.mock import patch
import numpy as np

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / ".lab/abides/abides-markets"))
from tests import orderbook
from tests.orderbook.test_data_methods import test_get_transacted_volume
from tests.orderbook.test_limit_orders import test_handle_matching_limit_orders
from tests.test_replace_order_regression import TestOrderBookReplaceCrossingSpread
from tests.test_metrics import TestComputeRichMetricsQuant
from abides_markets.simulation.result import EquityCurve
from abides_markets.simulation.metrics import compute_sharpe_ratio

def attempt(test):
    try:
        test()
    except AssertionError:
        return 'assertion_failed'
    return 'pass'


tests = [test_get_transacted_volume, test_handle_matching_limit_orders,
         TestOrderBookReplaceCrossingSpread().test_crossing_replacement_generates_execution_then_replaced]
data = {t.__name__: {'default': attempt(t)} for t in tests}
constructor = orderbook.OrderBook
# Diagnostic only. Do not disable self-trade prevention in the market bridge.
with patch.object(orderbook, "OrderBook", lambda *a: constructor(*a, stp_mode="none")):
    for t in tests:
        data[t.__name__]['fixture_only_without_self_trade_prevention'] = attempt(t)
for row in data.values():
    assert list(row.values()) == ['assertion_failed', 'pass']
test = TestComputeRichMetricsQuant().test_agent_with_equity_curve
nav = np.array([10000000 + i * 10 for i in range(40)])
curve = EquityCurve(times_ns=list(range(0,40000,1000)), nav_cents=nav.tolist(), peak_nav_cents=nav.tolist())
data[test.__name__] = dict(default=attempt(test), std=float(np.std(nav[1:]/nav[:-1]-1,ddof=1)),
                           floor=1e-9, sharpe=compute_sharpe_ratio(curve))
assert data[test.__name__]['default']=='assertion_failed' and data[test.__name__]['std'] < 1e-9
assert data[test.__name__]['sharpe'] is None
print(json.dumps(data, indent=2))
