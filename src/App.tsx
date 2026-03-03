import { useState } from "react";

import { COLORS, ARROW_COLORS, NODE_R } from "./constants";

function CommitNode({
  x,
  y,
  color,
  label,
  sub,
  highlight,
  subOffset = 13,
}: {
  x: number;
  y: number;
  color: string;
  label: string;
  sub?: string;
  highlight?: string | null;
  subOffset?: number;
}) {
  return (
    <g>
      {highlight && (
        <circle cx={x} cy={y} r={NODE_R + 7} fill={highlight} opacity={0.3} />
      )}
      <circle
        cx={x}
        cy={y}
        r={NODE_R}
        fill={color}
        stroke="#1e293b"
        strokeWidth={2}
      />
      <text
        x={x}
        y={y + 1}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={9}
        fontWeight="bold"
        fill="#0f172a"
      >
        {label}
      </text>
      {sub && (
        <text
          x={x}
          y={y + NODE_R + subOffset}
          textAnchor="middle"
          fontSize={9}
          fill="#94a3b8"
        >
          {sub}
        </text>
      )}
    </g>
  );
}

function Arrow({
  x1,
  y1,
  x2,
  y2,
  color = "#475569",
  dashed,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color?: string;
  dashed?: boolean;
}) {
  const dx = x2 - x1,
    dy = y2 - y1;
  const len = Math.sqrt(dx * dx + dy * dy);
  const ux = dx / len,
    uy = dy / len;
  const ex = x2 - ux * (NODE_R + 2),
    ey = y2 - uy * (NODE_R + 2);
  const sx = x1 + ux * (NODE_R + 2),
    sy = y1 + uy * (NODE_R + 2);
  return (
    <line
      x1={sx}
      y1={sy}
      x2={ex}
      y2={ey}
      stroke={color}
      strokeWidth={2}
      strokeDasharray={dashed ? "5,4" : undefined}
      markerEnd={`url(#arr-${color.replace("#", "")})`}
    />
  );
}

function BraceLabel({
  x1,
  x2,
  y,
  color,
  label,
  labelDy = -6,
}: {
  x1: number;
  x2: number;
  y: number;
  color: string;
  label: string;
  labelDy?: number;
}) {
  return (
    <g>
      <line x1={x1} y1={y} x2={x2} y2={y} stroke={color} strokeWidth={1.5} />
      <line
        x1={x1}
        y1={y}
        x2={x1}
        y2={y + 5}
        stroke={color}
        strokeWidth={1.5}
      />
      <line
        x1={x2}
        y1={y}
        x2={x2}
        y2={y + 5}
        stroke={color}
        strokeWidth={1.5}
      />
      <text
        x={(x1 + x2) / 2}
        y={y + labelDy}
        textAnchor="middle"
        fontSize={9}
        fill={color}
        fontWeight="bold"
      >
        {label}
      </text>
    </g>
  );
}

function Defs({ colors }: { colors: string[] }) {
  return (
    <defs>
      {colors.map((c) => (
        <marker
          key={c}
          id={`arr-${c.replace("#", "")}`}
          markerWidth="6"
          markerHeight="6"
          refX="5"
          refY="3"
          orient="auto"
        >
          <path d="M0,0 L0,6 L6,3 z" fill={c} />
        </marker>
      ))}
    </defs>
  );
}

function MergeViz() {
  const [step, setStep] = useState(0);
  const maxStep = 7;

  const mainY = 100,
    featY = 220;
  const xs = [70, 145, 220, 295, 370, 445, 520, 595];

  // step descriptions + what's shown + annotation mode
  const steps = [
    {
      desc: "Both branches start from C0. Feature branches off C1.",
      show: ["c0", "c1", "fA"],
      note: null,
    },
    {
      desc: "Main moves forward with C2 and C3 (refactors, deletions). Feature adds commits A and B — still based on C1's code structure.",
      show: ["c0", "c1", "c2", "c3", "fA", "fB"],
      note: null,
    },
    {
      desc: "You run 'git merge main'. Git must find the common ancestor to know what changed on each side.",
      show: ["c0", "c1", "c2", "c3", "fA", "fB"],
      ancestor: "c1",
      note: "find_ancestor_1",
    },
    {
      desc: "Git diffs C1→C3 (what main changed) and C1→B (what feature changed), then reconciles. C3 becomes a parent of MC1 for history — but the diff baseline is still the old C1.",
      show: ["c0", "c1", "c2", "c3", "fA", "fB", "mc1"],
      ancestor: "c1",
      note: "diff_1",
      highlight: "mc1",
    },
    {
      desc: "Main adds C4. Feature adds commit C on top of MC1. Now you need to merge again.",
      show: ["c0", "c1", "c2", "c3", "c4", "fA", "fB", "mc1", "fC"],
      note: null,
    },
    {
      desc: "For the 2nd merge, Git finds the new common ancestor — MC1. But MC1 was already a compromised reconciliation of stale code!",
      show: ["c0", "c1", "c2", "c3", "c4", "fA", "fB", "mc1", "fC"],
      ancestor: "mc1",
      note: "find_ancestor_2",
    },
    {
      desc: "Git diffs MC1→C4 and MC1→C. C4 becomes a parent of MC2. But the diff baseline is MC1 — itself built on stale C1 context. Drift compounds.",
      show: ["c0", "c1", "c2", "c3", "c4", "fA", "fB", "mc1", "fC", "mc2"],
      ancestor: "mc1",
      note: "diff_2",
      highlight: "mc2",
    },
    {
      desc: "Result: two merge commits, each built on an increasingly stale baseline. Every merge inherits the mistakes of the last.",
      show: ["c0", "c1", "c2", "c3", "c4", "fA", "fB", "mc1", "fC", "mc2"],
      note: "final",
      highlight: "both",
    },
  ];

  const s = steps[step];
  const vis = (id: string) => s.show.includes(id);

  const nodeX = {
    c0: xs[0],
    c1: xs[1],
    c2: xs[2],
    c3: xs[3],
    c4: xs[4],
    fA: xs[2],
    fB: xs[3],
    mc1: xs[4],
    fC: xs[5],
    mc2: xs[6],
  };
  const nodeY = {
    c0: mainY,
    c1: mainY,
    c2: mainY,
    c3: mainY,
    c4: mainY,
    fA: featY,
    fB: featY,
    mc1: featY,
    fC: featY,
    mc2: featY,
  };

  return (
    <div>
      <svg
        width="800"
        height="340"
        style={{ display: "block", margin: "0 auto" }}
      >
        <Defs colors={ARROW_COLORS} />

        <text
          x={35}
          y={mainY}
          textAnchor="end"
          dominantBaseline="middle"
          fontSize={11}
          fill={COLORS.main}
          fontWeight="bold"
        >
          main
        </text>
        <text
          x={52}
          y={featY}
          textAnchor="end"
          dominantBaseline="middle"
          fontSize={11}
          fill={COLORS.feature}
          fontWeight="bold"
        >
          feature
        </text>

        {/* main chain */}
        {vis("c1") && (
          <Arrow
            x1={xs[0]}
            y1={mainY}
            x2={xs[1]}
            y2={mainY}
            color={COLORS.main}
          />
        )}
        {vis("c2") && (
          <Arrow
            x1={xs[1]}
            y1={mainY}
            x2={xs[2]}
            y2={mainY}
            color={COLORS.main}
          />
        )}
        {vis("c3") && (
          <Arrow
            x1={xs[2]}
            y1={mainY}
            x2={xs[3]}
            y2={mainY}
            color={COLORS.main}
          />
        )}
        {vis("c4") && (
          <Arrow
            x1={xs[3]}
            y1={mainY}
            x2={xs[4]}
            y2={mainY}
            color={COLORS.main}
          />
        )}

        {/* feature chain */}
        {vis("fA") && (
          <Arrow
            x1={xs[1]}
            y1={mainY}
            x2={xs[2]}
            y2={featY}
            color={COLORS.feature}
          />
        )}
        {vis("fB") && (
          <Arrow
            x1={xs[2]}
            y1={featY}
            x2={xs[3]}
            y2={featY}
            color={COLORS.feature}
          />
        )}

        {/* 1st merge parent arrows */}
        {vis("mc1") && (
          <Arrow
            x1={xs[3]}
            y1={mainY}
            x2={xs[4]}
            y2={featY}
            color={COLORS.merge}
            dashed
          />
        )}
        {vis("mc1") && (
          <Arrow
            x1={xs[3]}
            y1={featY}
            x2={xs[4]}
            y2={featY}
            color={COLORS.merge}
          />
        )}

        {/* fC */}
        {vis("fC") && (
          <Arrow
            x1={xs[4]}
            y1={featY}
            x2={xs[5]}
            y2={featY}
            color={COLORS.feature}
          />
        )}

        {/* 2nd merge parent arrows */}
        {vis("mc2") && (
          <Arrow
            x1={xs[4]}
            y1={mainY}
            x2={xs[6]}
            y2={featY}
            color={COLORS.merge}
            dashed
          />
        )}
        {vis("mc2") && (
          <Arrow
            x1={xs[5]}
            y1={featY}
            x2={xs[6]}
            y2={featY}
            color={COLORS.merge}
          />
        )}

        {/* nodes */}
        {vis("c0") && (
          <CommitNode
            x={xs[0]}
            y={mainY}
            color={COLORS.main}
            label="C0"
            sub="base"
          />
        )}
        {vis("c1") && (
          <CommitNode
            x={xs[1]}
            y={mainY}
            color={COLORS.main}
            label="C1"
            highlight={s.ancestor === "c1" ? COLORS.ancestor : null}
          />
        )}
        {vis("c2") && (
          <CommitNode
            x={xs[2]}
            y={mainY}
            color={COLORS.main}
            label="C2"
            sub="refactor"
          />
        )}
        {vis("c3") && (
          <CommitNode
            x={xs[3]}
            y={mainY}
            color={COLORS.main}
            label="C3"
            sub="del fn"
          />
        )}
        {vis("c4") && (
          <CommitNode
            x={xs[4]}
            y={mainY}
            color={COLORS.main}
            label="C4"
            sub="new api"
          />
        )}
        {vis("fA") && (
          <CommitNode
            x={xs[2]}
            y={featY}
            color={COLORS.feature}
            label="A"
            sub="feat"
          />
        )}
        {vis("fB") && (
          <CommitNode
            x={xs[3]}
            y={featY}
            color={COLORS.feature}
            label="B"
            sub="feat"
          />
        )}
        {vis("mc1") && (
          <CommitNode
            x={xs[4]}
            y={featY}
            color={COLORS.merge}
            label="MC1"
            sub="merge 1"
            subOffset={20}
            highlight={
              s.highlight === "mc1" || s.highlight === "both"
                ? COLORS.conflict
                : s.ancestor === "mc1"
                  ? COLORS.ancestor
                  : null
            }
          />
        )}
        {vis("fC") && (
          <CommitNode
            x={xs[5]}
            y={featY}
            color={COLORS.feature}
            label="C"
            sub="feat"
            subOffset={20}
          />
        )}
        {vis("mc2") && (
          <CommitNode
            x={xs[6]}
            y={featY}
            color={COLORS.merge}
            label="MC2"
            sub="merge 2"
            subOffset={20}
            highlight={
              s.highlight === "mc2" || s.highlight === "both"
                ? COLORS.conflict
                : null
            }
          />
        )}

        {/* === ANNOTATIONS === */}

        {/* Ancestor label */}
        {s.ancestor === "c1" && (
          <g>
            <line
              x1={xs[1]}
              y1={mainY - NODE_R - 2}
              x2={xs[1]}
              y2={mainY - 68}
              stroke={COLORS.ancestor}
              strokeDasharray="3,3"
              strokeWidth={1.5}
            />
            <text
              x={xs[1]}
              y={mainY - 78}
              textAnchor="middle"
              fontSize={9}
              fill={COLORS.ancestor}
              fontWeight="bold"
            >
              common ancestor
            </text>
          </g>
        )}
        {s.ancestor === "mc1" && vis("mc1") && (
          <g>
            <line
              x1={xs[4]}
              y1={featY + NODE_R + 2}
              x2={xs[4]}
              y2={featY + 66}
              stroke={COLORS.ancestor}
              strokeDasharray="3,3"
              strokeWidth={1.5}
            />
            <text
              x={xs[4]}
              y={featY + 80}
              textAnchor="middle"
              fontSize={9}
              fill={COLORS.ancestor}
              fontWeight="bold"
            >
              common ancestor
            </text>
            <text
              x={xs[4]}
              y={featY + 92}
              textAnchor="middle"
              fontSize={9}
              fill={COLORS.ancestor}
            >
              (already stale!)
            </text>
          </g>
        )}

        {/* Diff braces for merge 1 */}
        {s.note === "diff_1" && (
          <g>
            <BraceLabel
              x1={xs[1] + NODE_R}
              x2={xs[3] - NODE_R}
              y={mainY - 48}
              color="#60a5fa"
              label="what main changed (C1→C3)"
            />
            <BraceLabel
              x1={xs[1] + NODE_R}
              x2={xs[3] - NODE_R}
              y={featY + 56}
              color={COLORS.feature}
              label="what feature changed (C1→B)"
            />
            <text
              x={(xs[1] + xs[4]) / 2}
              y={featY + 104}
              textAnchor="middle"
              fontSize={9}
              fill="#94a3b8"
            >
              Git reconciles both diffs — C3 is a parent of MC1, but diff
              baseline = C1
            </text>
          </g>
        )}

        {/* Diff braces for merge 2 */}
        {s.note === "diff_2" && vis("mc2") && (
          <g>
            <BraceLabel
              x1={xs[4] + NODE_R}
              x2={xs[4] - NODE_R + 75}
              y={mainY - 48}
              color="#60a5fa"
              label="MC1→C4"
            />
            <BraceLabel
              x1={xs[4] + NODE_R + 8}
              x2={xs[5] - NODE_R + 8}
              y={featY + 62}
              color={COLORS.feature}
              label="MC1→C"
            />
            <text
              x={(xs[4] + xs[6]) / 2}
              y={featY + 104}
              textAnchor="middle"
              fontSize={9}
              fill="#94a3b8"
            >
              Diff baseline = MC1 (stale reconciliation built on C1)
            </text>
          </g>
        )}

        {/* Final label */}
        {s.note === "final" && (
          <text
            x={350}
            y={featY + 80}
            textAnchor="middle"
            fontSize={10}
            fill={COLORS.conflict}
            fontWeight="bold"
          >
            ⚠ compounding stale context with every merge
          </text>
        )}
      </svg>

      <div
        style={{
          background: "#1e293b",
          borderRadius: 8,
          padding: "12px 16px",
          margin: "0 16px",
          minHeight: 52,
        }}
      >
        <span style={{ fontSize: 13, color: "#e2e8f0" }}>
          <b style={{ color: COLORS.merge }}>
            Step {step + 1}/{maxStep + 1}:
          </b>{" "}
          {s.desc}
        </span>
      </div>
      <div
        style={{
          display: "flex",
          gap: 8,
          justifyContent: "center",
          marginTop: 12,
        }}
      >
        <button
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
          style={{
            padding: "6px 18px",
            borderRadius: 6,
            border: "none",
            background: step === 0 ? "#334155" : "#60a5fa",
            color: "#0f172a",
            fontWeight: "bold",
            cursor: step === 0 ? "default" : "pointer",
          }}
        >
          ← Prev
        </button>
        <button
          onClick={() => setStep((s) => Math.min(maxStep, s + 1))}
          disabled={step === maxStep}
          style={{
            padding: "6px 18px",
            borderRadius: 6,
            border: "none",
            background: step === maxStep ? "#334155" : "#60a5fa",
            color: "#0f172a",
            fontWeight: "bold",
            cursor: step === maxStep ? "default" : "pointer",
          }}
        >
          Next →
        </button>
      </div>
    </div>
  );
}

// ---- REBASE SCENARIO ----
function RebaseViz() {
  const [step, setStep] = useState(0);
  const maxStep = 4;

  const mainY = 80,
    featY = 200;
  const xs = [60, 150, 240, 330, 420, 510];

  const steps = [
    {
      desc: "Same starting point — feature branches off C1.",
      show: ["c0", "c1", "fA"],
    },
    {
      desc: "Main progresses with C2 and C3.",
      show: ["c0", "c1", "c2", "c3", "fA", "fB"],
    },
    {
      desc: "Instead of merging, we rebase. Git replays commit A onto C3 — resolving conflicts in the context of the latest code.",
      show: ["c0", "c1", "c2", "c3", "rA"],
      replayA: true,
    },
    {
      desc: "Then commit B is replayed on top of A'. Each commit is applied to fresh, up-to-date context — no stale ancestor.",
      show: ["c0", "c1", "c2", "c3", "rA", "rB"],
    },
    {
      desc: "Result: a clean, linear history. A' and B' are fresh commits on top of main. No merge commits, no stale context, easy to read.",
      show: ["c0", "c1", "c2", "c3", "rA", "rB"],
      highlight: true,
    },
  ];

  const s = steps[step];
  const vis = (id: string) => s.show.includes(id);

  return (
    <div>
      <svg
        width="620"
        height="300"
        style={{ display: "block", margin: "0 auto" }}
      >
        <Defs colors={ARROW_COLORS} />

        <text
          x={10}
          y={mainY}
          dominantBaseline="middle"
          fontSize={11}
          fill={COLORS.main}
          fontWeight="bold"
        >
          main
        </text>
        <text
          x={10}
          y={featY}
          dominantBaseline="middle"
          fontSize={11}
          fill={COLORS.rebase}
          fontWeight="bold"
        >
          feature
        </text>

        {vis("c1") && (
          <Arrow
            x1={xs[0]}
            y1={mainY}
            x2={xs[1]}
            y2={mainY}
            color={COLORS.main}
          />
        )}
        {vis("c2") && (
          <Arrow
            x1={xs[1]}
            y1={mainY}
            x2={xs[2]}
            y2={mainY}
            color={COLORS.main}
          />
        )}
        {vis("c3") && (
          <Arrow
            x1={xs[2]}
            y1={mainY}
            x2={xs[3]}
            y2={mainY}
            color={COLORS.main}
          />
        )}

        {(vis("fA") || vis("fB")) && step < 2 && (
          <Arrow x1={xs[1]} y1={mainY} x2={xs[2]} y2={featY} color="#475569" />
        )}
        {vis("fA") && step < 2 && (
          <CommitNode
            x={xs[2]}
            y={featY}
            color="#475569"
            label="A"
            sub="old base"
          />
        )}
        {vis("fB") && step < 2 && (
          <Arrow x1={xs[2]} y1={featY} x2={xs[3]} y2={featY} color="#475569" />
        )}
        {vis("fB") && step < 2 && (
          <CommitNode
            x={xs[3]}
            y={featY}
            color="#475569"
            label="B"
            sub="old base"
          />
        )}

        {vis("rA") && (
          <Arrow
            x1={xs[3]}
            y1={mainY}
            x2={xs[4]}
            y2={featY}
            color={COLORS.rebase}
            dashed
          />
        )}
        {vis("rA") && (
          <CommitNode
            x={xs[4]}
            y={featY}
            color={COLORS.rebase}
            label="A'"
            sub="replayed"
            highlight={s.highlight ? "#a78bfa" : null}
          />
        )}
        {vis("rB") && (
          <Arrow
            x1={xs[4]}
            y1={featY}
            x2={xs[5]}
            y2={featY}
            color={COLORS.rebase}
          />
        )}
        {vis("rB") && (
          <CommitNode
            x={xs[5]}
            y={featY}
            color={COLORS.rebase}
            label="B'"
            sub="replayed"
            highlight={s.highlight ? "#a78bfa" : null}
          />
        )}

        {vis("c0") && (
          <CommitNode
            x={xs[0]}
            y={mainY}
            color={COLORS.main}
            label="C0"
            sub="base"
          />
        )}
        {vis("c1") && (
          <CommitNode x={xs[1]} y={mainY} color={COLORS.main} label="C1" />
        )}
        {vis("c2") && (
          <CommitNode
            x={xs[2]}
            y={mainY}
            color={COLORS.main}
            label="C2"
            sub="refactor"
          />
        )}
        {vis("c3") && (
          <CommitNode
            x={xs[3]}
            y={mainY}
            color={COLORS.main}
            label="C3"
            sub="deleted fn"
          />
        )}

        {s.highlight && (
          <text
            x={340}
            y={260}
            textAnchor="middle"
            fontSize={11}
            fill={COLORS.rebase}
            fontWeight="bold"
          >
            ✓ clean linear history — common ancestor always = tip of main
          </text>
        )}
      </svg>

      <div
        style={{
          background: "#1e293b",
          borderRadius: 8,
          padding: "12px 16px",
          margin: "0 16px",
          minHeight: 52,
        }}
      >
        <span style={{ fontSize: 13, color: "#e2e8f0" }}>
          <b style={{ color: COLORS.rebase }}>
            Step {step + 1}/{maxStep + 1}:
          </b>{" "}
          {s.desc}
        </span>
      </div>
      <div
        style={{
          display: "flex",
          gap: 8,
          justifyContent: "center",
          marginTop: 12,
        }}
      >
        <button
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
          style={{
            padding: "6px 18px",
            borderRadius: 6,
            border: "none",
            background: step === 0 ? "#334155" : "#a78bfa",
            color: "#0f172a",
            fontWeight: "bold",
            cursor: step === 0 ? "default" : "pointer",
          }}
        >
          ← Prev
        </button>
        <button
          onClick={() => setStep((s) => Math.min(maxStep, s + 1))}
          disabled={step === maxStep}
          style={{
            padding: "6px 18px",
            borderRadius: 6,
            border: "none",
            background: step === maxStep ? "#334155" : "#a78bfa",
            color: "#0f172a",
            fontWeight: "bold",
            cursor: step === maxStep ? "default" : "pointer",
          }}
        >
          Next →
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState("merge");

  return (
    <div
      style={{
        background: "#0f172a",
        minHeight: "100vh",
        padding: "24px 16px",
        fontFamily: "monospace",
      }}
    >
      <h2
        style={{
          textAlign: "center",
          color: "#f1f5f9",
          marginBottom: 4,
          fontSize: 18,
        }}
      >
        Merge vs Rebase — Visual Comparison
      </h2>
      <p
        style={{
          textAlign: "center",
          color: "#64748b",
          fontSize: 12,
          marginBottom: 20,
        }}
      >
        Step through each scenario to see how history evolves
      </p>

      <div
        style={{
          display: "flex",
          justifyContent: "center",
          gap: 8,
          marginBottom: 24,
        }}
      >
        {["merge", "rebase"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              padding: "8px 28px",
              borderRadius: 8,
              border: "none",
              fontWeight: "bold",
              fontSize: 13,
              cursor: "pointer",
              background:
                tab === t
                  ? t === "merge"
                    ? COLORS.merge
                    : COLORS.rebase
                  : "#1e293b",
              color: tab === t ? "#0f172a" : "#94a3b8",
            }}
          >
            {t === "merge" ? "🔀 Merge" : "♻️ Rebase"}
          </button>
        ))}
      </div>

      {tab === "merge" ? <MergeViz /> : <RebaseViz />}

      <div
        style={{
          display: "flex",
          gap: 16,
          justifyContent: "center",
          marginTop: 24,
          flexWrap: "wrap",
        }}
      >
        {[
          [COLORS.main, "main commits"],
          [COLORS.feature, "feature commits"],
          [COLORS.merge, "merge commit"],
          [COLORS.rebase, "rebased commits"],
          [COLORS.ancestor, "common ancestor"],
          ["#475569", "old/ghost commits"],
        ].map(([c, l]) => (
          <div
            key={l}
            style={{ display: "flex", alignItems: "center", gap: 6 }}
          >
            <div
              style={{
                width: 12,
                height: 12,
                borderRadius: "50%",
                background: c,
              }}
            />
            <span style={{ fontSize: 11, color: "#94a3b8" }}>{l}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
