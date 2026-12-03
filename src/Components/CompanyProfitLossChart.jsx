import { useState, useEffect, useRef } from "react";
import gsap from "gsap";

const DATASETS = {
  D: {
    rangeLabel: "$0 - $20,000",
    points: [
      { label: "09:00 AM", profit: 9400, loss: 3800, zone: "past" },
      { label: "09:30 AM", profit: 10800, loss: 4200, zone: "past" },
      { label: "10:00 AM", profit: 9900, loss: 3500, zone: "past" },
      { label: "10:30 AM", profit: 11200, loss: 4600, zone: "past" },
      { label: "11:00 AM", profit: 12100, loss: 4100, zone: "active", milestone: "green" },
      { label: "11:30 AM", profit: 10400, loss: 5200, zone: "active" },
      { label: "12:00 PM", profit: 13600, loss: 3900, zone: "active" },
      { label: "12:30 PM", profit: 12900, loss: 4400, zone: "active" },
      { label: "01:00 PM", profit: 15800, loss: 3400, zone: "active", milestone: "briefcase" },
      { label: "01:30 PM", profit: 13546, loss: 4254, zone: "active" },
      { label: "02:00 PM", profit: 14900, loss: 3800, zone: "active" },
      { label: "02:30 PM", profit: 12400, loss: 5600, zone: "active", milestone: "caret" },
      { label: "03:00 PM", profit: 14100, loss: 4100, zone: "active" },
      { label: "03:30 PM", profit: 13200, loss: 4700, zone: "active" },
      { label: "04:00 PM", profit: 16400, loss: 6900, zone: "active" },
      { label: "04:30 PM", profit: 15100, loss: 6200, zone: "active", milestone: "alert" },
      { label: "05:00 PM", profit: 13900, loss: 4500, zone: "active" },
      { label: "06:00 PM", profit: 14600, loss: 4800, zone: "forecast" },
      { label: "07:00 PM", profit: 15400, loss: 5100, zone: "forecast" },
      { label: "08:00 PM", profit: 16100, loss: 5300, zone: "forecast" },
    ],
  },
  M: {
    rangeLabel: "$0 - $20,000",
    points: [
      { label: "Day 01", profit: 10200, loss: 4400, zone: "past" },
      { label: "Day 03", profit: 11800, loss: 4900, zone: "past" },
      { label: "Day 05", profit: 10900, loss: 3700, zone: "past" },
      { label: "Day 07", profit: 12400, loss: 4100, zone: "active", milestone: "green" },
      { label: "Day 09", profit: 11100, loss: 5100, zone: "active" },
      { label: "Day 11", profit: 14800, loss: 3600, zone: "active", milestone: "briefcase" },
      { label: "Day 13", profit: 13200, loss: 4400, zone: "active" },
      { label: "Day 15", profit: 14500, loss: 3900, zone: "active" },
      { label: "Day 17", profit: 12800, loss: 6100, zone: "active", milestone: "caret" },
      { label: "Day 19", profit: 13900, loss: 4200, zone: "active" },
      { label: "Day 21", profit: 15300, loss: 4800, zone: "active" },
      { label: "Day 23", profit: 17100, loss: 7400, zone: "active", milestone: "alert" },
      { label: "Day 25", profit: 14200, loss: 5200, zone: "active" },
      { label: "Day 27", profit: 13600, loss: 4600, zone: "active" },
      { label: "Day 29", profit: 14400, loss: 4900, zone: "forecast" },
      { label: "Day 30", profit: 15200, loss: 5200, zone: "forecast" },
    ],
  },
  Y: {
    rangeLabel: "$0 - $20,000",
    points: [
      { label: "Jan 25", profit: 9800, loss: 4100, zone: "past" },
      { label: "Feb 25", profit: 11400, loss: 4600, zone: "past" },
      { label: "Mar 25", profit: 12600, loss: 3900, zone: "active", milestone: "green" },
      { label: "Apr 25", profit: 11200, loss: 4900, zone: "active" },
      { label: "May 25", profit: 15400, loss: 3500, zone: "active", milestone: "briefcase" },
      { label: "Jun 25", profit: 13900, loss: 4300, zone: "active" },
      { label: "Jul 25", profit: 14700, loss: 3800, zone: "active" },
      { label: "Aug 25", profit: 12900, loss: 5800, zone: "active", milestone: "caret" },
      { label: "Sep 25", profit: 14300, loss: 4500, zone: "active" },
      { label: "Oct 25", profit: 16900, loss: 7100, zone: "active", milestone: "alert" },
      { label: "Nov 25", profit: 14800, loss: 4700, zone: "active" },
      { label: "Dec 25", profit: 13700, loss: 4400, zone: "active" },
      { label: "Jan 26", profit: 14600, loss: 4800, zone: "forecast" },
      { label: "Mar 26", profit: 15600, loss: 5100, zone: "forecast" },
    ],
  },
  All: {
    rangeLabel: "$0 - $20,000",
    points: [
      { label: "2 May, 23", profit: 10400, loss: 4300, zone: "past" },
      { label: "18 Jun, 23", profit: 11900, loss: 5100, zone: "past" },
      { label: "04 Aug, 23", profit: 10600, loss: 3900, zone: "past" },
      { label: "21 Sep, 23", profit: 11500, loss: 4600, zone: "past" },
      { label: "08 Nov, 23", profit: 12400, loss: 4100, zone: "active", milestone: "green" },
      { label: "24 Nov, 23", profit: 10900, loss: 5300, zone: "active" },
      { label: "10 Dec, 23", profit: 12100, loss: 3800, zone: "active" },
      { label: "26 Dec, 23", profit: 11400, loss: 4900, zone: "active" },
      { label: "06 Jan, 24", profit: 15900, loss: 3600, zone: "active", milestone: "briefcase" },
      { label: "12 Jan, 24", profit: 13800, loss: 4400, zone: "active" },
      { label: "17 Jan, 24", profit: 13546, loss: 4254, zone: "active", milestone: "caret" },
      { label: "28 Jan, 24", profit: 14400, loss: 3900, zone: "active" },
      { label: "14 Feb, 24", profit: 13100, loss: 6400, zone: "active" },
      { label: "03 Mar, 24", profit: 11800, loss: 4300, zone: "active" },
      { label: "22 Apr, 24", profit: 13700, loss: 4800, zone: "active" },
      { label: "15 Jun, 24", profit: 12900, loss: 5400, zone: "active" },
      { label: "19 Aug, 24", profit: 16800, loss: 7200, zone: "active", milestone: "alert" },
      { label: "05 Sep, 24", profit: 15200, loss: 6800, zone: "active" },
      { label: "24 Sep, 24", profit: 14100, loss: 7600, zone: "active" },
      { label: "12 Oct, 24", profit: 12600, loss: 4900, zone: "active" },
      { label: "Today, Nov 6, 24", profit: 13400, loss: 4600, zone: "active" },
      { label: "15 Dec, 24", profit: 14100, loss: 4850, zone: "forecast" },
      { label: "30 Jan, 25", profit: 14800, loss: 5100, zone: "forecast" },
      { label: "Est. 15 Mar, 25", profit: 15600, loss: 5350, zone: "forecast" },
    ],
  },
  Custom: {
    rangeLabel: "$0 - $20,000",
    points: [
      { label: "Q1 W1", profit: 11000, loss: 4500, zone: "past" },
      { label: "Q1 W4", profit: 12200, loss: 4000, zone: "active", milestone: "green" },
      { label: "Q1 W8", profit: 14900, loss: 3700, zone: "active", milestone: "briefcase" },
      { label: "Q1 W12", profit: 13100, loss: 5400, zone: "active", milestone: "caret" },
      { label: "Q2 W4", profit: 16200, loss: 6700, zone: "active", milestone: "alert" },
      { label: "Q2 W8", profit: 13800, loss: 4400, zone: "active" },
      { label: "Q2 W12", profit: 14900, loss: 4900, zone: "forecast" },
    ],
  },
};

function CompanyProfitLossChart() {
  const [range, setRange] = useState("All");
  const [series, setSeries] = useState(DATASETS.All.points);
  const [hoveredIdx, setHoveredIdx] = useState(10); // Default focused point like Jan 17, 24 in image
  const [isLive, setIsLive] = useState(true);
  const svgRef = useRef(null);
  const profitLineRef = useRef(null);
  const lossLineRef = useRef(null);

  // Switch dataset smoothly when user clicks D, M, Y, All, Custom
  const handleSelectRange = (newRange) => {
    setRange(newRange);
    const nextPoints = DATASETS[newRange].points;
    setSeries(nextPoints);
    const activeMid = Math.floor(nextPoints.length * 0.45);
    setHoveredIdx(activeMid);
  };

  // GSAP line reveal animation whenever range changes
  useEffect(() => {
    [profitLineRef.current, lossLineRef.current].forEach((poly) => {
      if (!poly || typeof poly.getTotalLength !== "function") return;
      const len = poly.getTotalLength();
      gsap.fromTo(
        poly,
        { strokeDasharray: len, strokeDashoffset: len },
        { strokeDashoffset: 0, duration: 0.9, ease: "power2.out", clearProps: "strokeDasharray,strokeDashoffset" }
      );
    });
  }, [range]);

  // Continuous GSAP pulse on live data markers
  useEffect(() => {
    const pulse = gsap.to(".chart-live-dot", {
      scale: 1.45,
      opacity: 0.78,
      duration: 0.85,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
      transformOrigin: "center center",
    });
    return () => pulse.kill();
  }, []);

  // Regular continuous live stream
  useEffect(() => {
    if (!isLive) return;
    const interval = setInterval(() => {
      setSeries((prev) =>
        prev.map((pt, i) => {
          if (pt.zone !== "active") return pt;
          const pShift = Math.round((Math.random() - 0.48) * 650);
          const lShift = Math.round((Math.random() - 0.48) * 450);
          return {
            ...pt,
            profit: Math.max(5500, Math.min(19000, pt.profit + (i % 2 === 0 ? pShift : -pShift))),
            loss: Math.max(2200, Math.min(10500, pt.loss + lShift)),
          };
        })
      );
    }, 1500);
    return () => clearInterval(interval);
  }, [isLive]);

  const width = 880;
  const height = 248;
  const padLeft = 24;
  const padRight = 24;
  const padTop = 26;
  const padBottom = 42;
  const maxY = 20000;

  const coords = series.map((item, idx) => {
    const x = padLeft + (idx / Math.max(series.length - 1, 1)) * (width - padLeft - padRight);
    const py = height - padBottom - (item.profit / maxY) * (height - padTop - padBottom);
    const ly = height - padBottom - (item.loss / maxY) * (height - padTop - padBottom);
    return { ...item, idx, x, py, ly };
  });

  // Partition into past (faded), active (vivid), and forecast (straight dashed extension)
  const firstActiveIdx = Math.max(0, coords.findIndex((c) => c.zone === "active"));
  const lastActiveIdx = (() => {
    let idx = coords.length - 1;
    while (idx > 0 && coords[idx].zone === "forecast") idx--;
    return idx;
  })();

  const pastCoords = coords.slice(0, firstActiveIdx + 1);
  const activeCoords = coords.slice(firstActiveIdx, lastActiveIdx + 1);
  const forecastCoords = coords.slice(lastActiveIdx);

  const toLine = (arr, key) => arr.map((p) => `${p.x.toFixed(1)},${p[key].toFixed(1)}`).join(" ");
  const toArea = (arr, key) => {
    if (arr.length < 2) return "";
    const line = toLine(arr, key);
    const last = arr[arr.length - 1];
    const first = arr[0];
    return `${line} ${last.x.toFixed(1)},${height - padBottom} ${first.x.toFixed(1)},${height - padBottom}`;
  };

  const safeIdx = Math.min(hoveredIdx, coords.length - 1);
  const activePt = coords[safeIdx] || coords[0];
  const prevPt = coords[Math.max(0, safeIdx - 1)] || activePt;

  const netVal = activePt.profit - activePt.loss;
  const profitDiff = activePt.profit - prevPt.profit;
  const lossDiff = activePt.loss - prevPt.loss;
  const profitPct = ((profitDiff / Math.max(prevPt.profit, 1)) * 100).toFixed(1);
  const lossPct = ((lossDiff / Math.max(prevPt.loss, 1)) * 100).toFixed(1);

  // Mouse movement over SVG finds nearest X data point so moving mouse across graph lines shows exact details
  const handleSvgMouseMove = (e) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    let nearest = 0;
    let minDist = Infinity;
    coords.forEach((c, idx) => {
      const dist = Math.abs(c.x - relX);
      if (dist < minDist) {
        minDist = dist;
        nearest = idx;
      }
    });
    setHoveredIdx(nearest);
  };

  // Position tooltip dynamically next to the hovered vertical line
  const tooltipLeftPct = (activePt.x / width) * 100;
  const placeTooltipLeft = tooltipLeftPct > 62;

  const startBoundaryX = coords[firstActiveIdx]?.x ?? padLeft;
  const endBoundaryX = coords[lastActiveIdx]?.x ?? width - padRight;

  return (
    <section className="surface-card gsap-scroll-card gsap-parallax-card">
      <div className="card-header-row" style={{ marginBottom: "6px" }}>
        <div>
          <h2 className="card-title">Consolidated Company Profit &amp; Loss</h2>
          <div className="legend-row">
            <span className="legend-item">
              <span className="legend-dash" style={{ background: "var(--profit-line)" }} />
              Company Profit
            </span>
            <span className="legend-item">
              <span className="legend-dash" style={{ background: "var(--loss-line)" }} />
              Company Loss
            </span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "6px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <button
              type="button"
              className="icon-ghost-btn"
              onClick={() => handleSelectRange(range)}
              title="Reset Graph"
            >
              ↻
            </button>
            <button
              type="button"
              className="icon-ghost-btn"
              onClick={() => setIsLive((v) => !v)}
              title={isLive ? "Pause Live Stream" : "Enable Live Stream"}
              style={{ color: isLive ? "#10b981" : undefined }}
            >
              •••
            </button>

            <div className="segmented-tabs">
              {["D", "M", "Y", "All", "Custom"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  className={`seg-tab ${range === tab ? "active" : ""}`}
                  onClick={() => handleSelectRange(tab)}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 500 }}>
            ↑ {DATASETS[range].rangeLabel}
          </span>
        </div>
      </div>

      <div className="chart-stage" style={{ position: "relative" }}>
        {/* Interactive Floating Tooltip Card matching the uploaded image */}
        <div
          className="chart-floating-tooltip"
          style={{
            left: placeTooltipLeft ? `calc(${tooltipLeftPct}% - 220px)` : `calc(${tooltipLeftPct}% + 14px)`,
            right: "auto",
            top: "14px",
            transition: "left 0.14s ease-out",
          }}
        >
          <div className="tooltip-top">
            <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>{activePt.label}</span>
            <span
              className="net-pill"
              style={{
                background: "var(--bg-subtle)",
                color: "var(--text-primary)",
                border: "1px solid var(--border-color)",
              }}
            >
              {netVal >= 0 ? `+$${netVal.toLocaleString()}` : `-$${Math.abs(netVal).toLocaleString()}`}
            </span>
          </div>

          <div className="tooltip-metric">
            <div>
              <div style={{ fontWeight: 700, fontSize: "14px", color: "var(--text-primary)" }}>
                ${activePt.profit.toLocaleString()}
              </div>
              <div style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                {profitDiff >= 0 ? `+$${profitDiff.toLocaleString()}` : `-$${Math.abs(profitDiff).toLocaleString()}`}
              </div>
            </div>
            <span style={{ fontSize: "11.5px", fontWeight: 600, color: "var(--profit-line)" }}>
              {Number(profitPct) >= 0 ? `+${profitPct}%` : `${profitPct}%`}
            </span>
          </div>

          <div className="tooltip-metric loss">
            <div>
              <div style={{ fontWeight: 700, fontSize: "14px", color: "var(--text-primary)" }}>
                ${activePt.loss.toLocaleString()}
              </div>
              <div style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                {lossDiff >= 0 ? `+$${lossDiff.toLocaleString()}` : `-$${Math.abs(lossDiff).toLocaleString()}`}
              </div>
            </div>
            <span style={{ fontSize: "11.5px", fontWeight: 600, color: "var(--loss-line)" }}>
              {Number(lossPct) >= 0 ? `+${lossPct}%` : `${lossPct}%`}
            </span>
          </div>
        </div>

        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          onMouseMove={handleSvgMouseMove}
          style={{ width: "100%", height: "auto", display: "block", cursor: "crosshair" }}
        >
          <defs>
            <linearGradient id="profitActiveGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--profit-line)" stopOpacity="0.14" />
              <stop offset="100%" stopColor="var(--profit-line)" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="lossActiveGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--loss-line)" stopOpacity="0.18" />
              <stop offset="100%" stopColor="var(--loss-line)" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal dashed grid lines */}
          {[0.25, 0.5, 0.75, 1].map((step) => {
            const y = height - padBottom - step * (height - padTop - padBottom);
            return (
              <line
                key={step}
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="var(--border-color)"
                strokeDasharray="2 3"
              />
            );
          })}

          {/* Baseline timeline axis */}
          <line
            x1={padLeft}
            y1={height - padBottom}
            x2={width - padRight}
            y2={height - padBottom}
            stroke="var(--border-color)"
          />

          {/* Active window vertical dashed boundaries matching image */}
          <line
            x1={startBoundaryX}
            y1={padTop}
            x2={startBoundaryX}
            y2={height - padBottom}
            stroke="var(--text-muted)"
            strokeDasharray="3 3"
            opacity="0.7"
          />
          <line
            x1={endBoundaryX}
            y1={padTop}
            x2={endBoundaryX}
            y2={height - padBottom}
            stroke="var(--text-muted)"
            strokeDasharray="3 3"
            opacity="0.7"
          />

          {/* Past Faded Lines */}
          {pastCoords.length > 1 && (
            <>
              <polyline
                fill="none"
                stroke="var(--profit-line)"
                strokeOpacity="0.32"
                strokeWidth="1.8"
                strokeLinejoin="round"
                points={toLine(pastCoords, "py")}
              />
              <polyline
                fill="none"
                stroke="var(--loss-line)"
                strokeOpacity="0.32"
                strokeWidth="1.8"
                strokeLinejoin="round"
                points={toLine(pastCoords, "ly")}
              />
            </>
          )}

          {/* Active Window Shaded Fills & Vivid Zig-Zag Lines */}
          {activeCoords.length > 1 && (
            <>
              <polygon points={toArea(activeCoords, "py")} fill="url(#profitActiveGrad)" />
              <polygon points={toArea(activeCoords, "ly")} fill="url(#lossActiveGrad)" />
              <polyline
                ref={profitLineRef}
                fill="none"
                stroke="var(--profit-line)"
                strokeWidth="2.2"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={toLine(activeCoords, "py")}
              />
              <polyline
                ref={lossLineRef}
                fill="none"
                stroke="var(--loss-line)"
                strokeWidth="2.2"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={toLine(activeCoords, "ly")}
              />
            </>
          )}

          {/* Future Forecast Extension Lines */}
          {forecastCoords.length > 1 && (
            <>
              <polyline
                fill="none"
                stroke="var(--profit-line)"
                strokeOpacity="0.45"
                strokeWidth="1.8"
                points={toLine(forecastCoords, "py")}
              />
              <polyline
                fill="none"
                stroke="var(--loss-line)"
                strokeOpacity="0.45"
                strokeWidth="1.8"
                points={toLine(forecastCoords, "ly")}
              />
            </>
          )}

          {/* Interactive Hover Vertical Scrubber Line & Dots */}
          <line
            x1={activePt.x}
            y1={padTop}
            x2={activePt.x}
            y2={height - padBottom}
            stroke="var(--text-primary)"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />

          <circle
            className="chart-live-dot"
            cx={activePt.x}
            cy={activePt.py}
            r="5"
            fill="var(--profit-line)"
            stroke="var(--bg-surface)"
            strokeWidth="2"
          />
          <circle
            className="chart-live-dot"
            cx={activePt.x}
            cy={activePt.ly}
            r="5"
            fill="var(--loss-line)"
            stroke="var(--bg-surface)"
            strokeWidth="2"
          />

          {/* Invisible hover hit targets for every data point */}
          {coords.map((c) => (
            <circle
              key={`hit-${c.idx}`}
              cx={c.x}
              cy={c.py}
              r="14"
              fill="transparent"
              onMouseEnter={() => setHoveredIdx(c.idx)}
            />
          ))}

          {/* Timeline Milestone Badges along X-Axis matching image */}
          {coords.map((c) => {
            const baseY = height - padBottom;
            if (c.milestone === "green") {
              return (
                <g key={`ms-${c.idx}`} transform={`translate(${c.x}, ${baseY})`}>
                  <circle r="7" fill="#10b981" />
                  <text y="3.5" textAnchor="middle" fontSize="9" fill="#fff" fontWeight="700">
                    $
                  </text>
                </g>
              );
            }
            if (c.milestone === "briefcase") {
              return (
                <g key={`ms-${c.idx}`} transform={`translate(${c.x}, ${baseY})`}>
                  <circle r="7" fill="#92400e" />
                  <text y="3.5" textAnchor="middle" fontSize="8" fill="#fff">
                    ●
                  </text>
                </g>
              );
            }
            if (c.milestone === "alert") {
              return (
                <g key={`ms-${c.idx}`} transform={`translate(${c.x}, ${baseY})`}>
                  <circle r="7" fill="#e11d48" />
                  <text y="3.5" textAnchor="middle" fontSize="9" fill="#fff" fontWeight="700">
                    !
                  </text>
                  <text y="22" textAnchor="middle" fontSize="10.5" fill="#e11d48" fontWeight="600">
                    Peak Loss
                  </text>
                </g>
              );
            }
            return null;
          })}

          {/* Active Hovered Date/Time Label on X-Axis */}
          <polygon
            points={`${activePt.x},${height - padBottom - 5} ${activePt.x - 5},${height - padBottom + 3} ${activePt.x + 5},${height - padBottom + 3}`}
            fill="var(--text-primary)"
          />
          <text
            x={activePt.x}
            y={height - 14}
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fill="var(--text-primary)"
          >
            {activePt.label}
          </text>

          {/* Start & End Axis Labels */}
          <text x={padLeft} y={height - 14} textAnchor="start" fontSize="10.5" fill="var(--text-secondary)">
            {coords[0]?.label}
          </text>
          <text x={width - padRight} y={height - 14} textAnchor="end" fontSize="10.5" fill="var(--text-secondary)">
            {coords[coords.length - 1]?.label}
          </text>
        </svg>
      </div>
    </section>
  );
}

export default CompanyProfitLossChart;
