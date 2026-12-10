# Overview latency review evidence

## Current rendering

Continuous runs use plain lines, as on the IOPS and throughput charts. A round cap paints an isolated measurement even though the SVG subpath has zero length. There are no per-sample circles. Only synthetic data appears in this branch.

| 258 samples with per-sample circles (previous) | Same 258 samples with a plain line (current) |
| --- | --- |
| ![](line-style/previous-dense.png) | ![](line-style/line-dense.png) |

[Single sample](line-style/line-single.png) · [Gap and isolated write](line-style/line-gap.png) · [Input, paths and marker counts](line-style/line.json) · [Chromium assertions](line-style/browser.cjs) · [Pixel comparison](line-style/check_single.py)

The dense read path retains all 258 vertices. Two interrupted runs produce two move commands. For the isolated sample, a second screenshot with only its stroke hidden differs within a 3 × 2 pixel rectangle containing the sample coordinate. To repeat, run the browser script from line-style with the output label ‘line’ against the current harness, then run check_single.py. For the earlier implementation use ‘previous’. The following section documents the intermediate implementation.

## Initial sparse-data fix

Browser captures for [ceph/ceph#75051](https://github.com/ceph/ceph/pull/75051). Inputs are synthetic. The harness boots the actual Angular PerformanceCardComponent, PerformanceCardService, AreaChartComponent and Carbon renderer, replacing the PrometheusService range-query response. UTC and the evaluation step of 14 seconds are fixed. The isolated card is displayed on a white surface.

| Case | Before (e4d7134dbb9) | After (6d587e248ed) |
| --- | --- | --- |
| One read sample, 4 ms | ![](before-single.png) | ![](after-single.png) |
| Two read runs with an intervening write sample | ![](before-gap.png) | ![](after-gap.png) |
| Empty read and write arrays, populated IOPS and throughput | ![](before-empty.png) | ![](after-empty.png) |

In the gap case, read samples occur at offsets 0, 14, 84 and 98 seconds (4, 6, 3 and 5 ms). The only write sample occurs at 42 seconds (2 ms). Before the change the read path was continuous and there were no markers. Afterwards the read path contains two SVG move commands and there are five visible markers. The isolated read-only case changes from no marker to one. The empty case renders the message and no paths in both versions.

[Before input and SVG](before.json) · [After input and SVG](after.json) · [Browser assertions and input generator](browser.cjs)

## Reproduce the browser checks

In each Ceph checkout, install the locked Dashboard frontend dependencies and run its environment generation. Under the frontend directory, copy this evidence branch's main.ts and tsconfig.json to dist/review-75051/. Build the component harness:

    node node_modules/@angular/cli/bin/ng.js build --browser=dist/review-75051/main.ts --ts-config=dist/review-75051/tsconfig.json --output-path=dist/review --source-map=false --optimization=false

Serve dist/review/browser on localhost. With Playwright and Google Chrome available, run the evidence script for each revision:

    node browser.cjs http://127.0.0.1:8000/ before
    node browser.cjs http://127.0.0.1:8000/ after

PLAYWRIGHT_MODULE can override the module path. The script saves the screenshots, inputs, line paths and point coordinates alongside itself.

## Compare rate windows

[window.py](window.py) evaluates a synthetic counter with exactly one completed 4 ms operation against the supplied Prometheus query API. Both the counter sampling interval and evaluation step are 15 seconds. No cluster series are referenced. A 1-minute rate produces three 4 ms samples, the last 30 seconds after the operation; a 5-minute rate produces nineteen, the last 270 seconds after the operation. [Expressions and returned samples](window.json)

    python3 window.py http://localhost:9090
