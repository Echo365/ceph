"""Compare rate windows on a single synthetic 4 ms operation, using Prometheus."""
import json
import sys
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

event = 1767268800
results = {}
for window in ('1m', '5m'):
    counter = f'(vector(time()) >= bool {event})'
    duration = f'({counter} * 0.004)'
    expression = f'1000 * sum(rate({duration}[{window}:15s])) / (sum(rate({counter}[{window}:15s])) > 0)'
    params = dict(query=expression, start=event-60, end=event+360, step=15)
    with urlopen(sys.argv[1].rstrip('/')+'/api/v1/query_range?'+urlencode(params)) as response:
        rows = json.load(response)['data']['result']
    assert len(rows) == 1
    values = rows[0]['values']
    assert all(abs(float(v)-4) < 1e-9 for _,v in values)
    results[window] = dict(query=expression, start=params['start'], end=params['end'],
                           step=params['step'], values=values)
print({w: (len(r['values']),r['values'][-1][0]-event) for w,r in results.items()})
Path(__file__).with_name('window.json').write_text(json.dumps(results,indent=2)+'\n')
