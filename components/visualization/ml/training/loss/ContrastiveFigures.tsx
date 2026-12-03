"use client";

import { useState } from "react";
import Slider from "@/components/visualization/ml/primitives/Slider";
import Tabs from "@/components/visualization/ml/primitives/Tabs";
import { CLIP_LABELS, CLIP_SIM, infoNce, symmetricInfoNce } from "@/lib/ml/lossFunctions";
import { C, LossFrame, MiniBar, Narr, SignedBar, Stats, f2, f3, f4, signed } from "./kit";

// ── Chapter 6.2: dual encoder and the similarity matrix ────────────────────

type MatrixMode = "sim" | "i2t" | "t2i";
const MATRIX_TABS: { key: MatrixMode; label: string }[] = [
  { key: "sim", label: "Similarity" },
  { key: "i2t", label: "按行 Softmax（Image → Text）" },
  { key: "t2i", label: "按列 Softmax（Text → Image）" },
];
const MATRIX_TAU = 0.1;
const CELL = { x: 400, y: 104, w: 84, h: 56, gap: 6 };

export function DualEncoderFigure() {
  const [mode, setMode] = useState<MatrixMode>("sim");
  const sym = symmetricInfoNce(CLIP_SIM, MATRIX_TAU);
  const value = (i: number, j: number) => (mode === "sim" ? CLIP_SIM[i][j] : mode === "i2t" ? sym.rowProbs[i][j] : sym.colProbs[i][j]);
  const cx = (j: number) => CELL.x + j * (CELL.w + CELL.gap);
  const cy = (i: number) => CELL.y + i * (CELL.h + CELL.gap);
  return (
    <LossFrame title="双塔与相似度矩阵" description="三张图、三段文字各过自己的 encoder，两两算 cosine similarity。对角线是匹配的 positive pair，其余六格在这个 batch 里当 negative。切换标签看同一个矩阵按行、按列做 softmax 之后的样子（τ = 0.1）。">
      <div className="viz-controls">
        <Tabs options={MATRIX_TABS} value={mode} onChange={setMode} ariaLabel="矩阵显示内容" />
      </div>
      <div className="viz-scroll">
        <svg viewBox="0 0 712 306" role="img" aria-label="CLIP 风格双塔结构与 3×3 相似度矩阵" style={{ minWidth: 600 }}>
          <defs>
            <marker id="de-blue" viewBox="0 0 6 6" refX={5} refY={3} markerWidth={6} markerHeight={6} orient="auto"><path d="M0 0 L6 3 L0 6 z" fill={C.blue} /></marker>
            <marker id="de-orange" viewBox="0 0 6 6" refX={5} refY={3} markerWidth={6} markerHeight={6} orient="auto"><path d="M0 0 L6 3 L0 6 z" fill={C.orange} /></marker>
          </defs>
          {/* text tower, along the top */}
          <rect x={14} y={14} width={150} height={44} rx={6} fill={C.surface} stroke={C.orange} strokeWidth={1.2} />
          <text x={89} y={32} fontSize={10.5} fontWeight={600} textAnchor="middle" fill={C.ink}>Texts</text>
          <text x={89} y={47} fontSize={9.5} textAnchor="middle" fill={C.sub}>“a cat” · “a dog” · “a car”</text>
          <path d="M164 36 L196 36" stroke={C.orange} strokeWidth={1.4} fill="none" markerEnd="url(#de-orange)" />
          <rect x={200} y={14} width={130} height={44} rx={6} fill={C.orangeFill} stroke={C.orange} strokeWidth={1.6} />
          <text x={265} y={40} fontSize={11.5} fontWeight={600} textAnchor="middle" fill={C.ink}>Text Encoder</text>
          <path d={`M330 36 L${cx(2) + CELL.w / 2} 36`} stroke={C.orange} strokeWidth={1.4} fill="none" />
          {CLIP_LABELS.map((name, j) => (
            <g key={name}>
              <path d={`M${cx(j) + CELL.w / 2} 36 L${cx(j) + CELL.w / 2} 62`} stroke={C.orange} strokeWidth={1.4} fill="none" markerEnd="url(#de-orange)" />
              <rect x={cx(j) + 8} y={66} width={CELL.w - 16} height={28} rx={5} fill={C.yellowFill} stroke={C.yellow} strokeWidth={1.2} />
              <text x={cx(j) + CELL.w / 2} y={84} fontSize={10.5} fontWeight={600} textAnchor="middle" fill={C.ink}>{name} Text</text>
            </g>
          ))}
          {/* image tower, down the left */}
          <rect x={14} y={cy(0)} width={96} height={CELL.h * 3 + CELL.gap * 2} rx={6} fill={C.surface} stroke={C.blue} strokeWidth={1.2} />
          <text x={62} y={cy(1) + 24} fontSize={10.5} fontWeight={600} textAnchor="middle" fill={C.ink}>Images</text>
          <text x={62} y={cy(1) + 39} fontSize={9.5} textAnchor="middle" fill={C.sub}>cat · dog · car</text>
          <path d={`M110 ${cy(1) + CELL.h / 2} L146 ${cy(1) + CELL.h / 2}`} stroke={C.blue} strokeWidth={1.4} fill="none" markerEnd="url(#de-blue)" />
          <rect x={150} y={cy(0)} width={120} height={CELL.h * 3 + CELL.gap * 2} rx={6} fill={C.blueFill} stroke={C.blue} strokeWidth={1.6} />
          <text x={210} y={cy(1) + CELL.h / 2 + 4} fontSize={11.5} fontWeight={600} textAnchor="middle" fill={C.ink}>Image Encoder</text>
          {CLIP_LABELS.map((name, i) => (
            <g key={name}>
              <path d={`M270 ${cy(i) + CELL.h / 2} L296 ${cy(i) + CELL.h / 2}`} stroke={C.blue} strokeWidth={1.4} fill="none" markerEnd="url(#de-blue)" />
              <rect x={300} y={cy(i) + 14} width={88} height={28} rx={5} fill={C.yellowFill} stroke={C.yellow} strokeWidth={1.2} />
              <text x={344} y={cy(i) + 32} fontSize={10.5} fontWeight={600} textAnchor="middle" fill={C.ink}>{name} Image</text>
            </g>
          ))}
          {/* matrix */}
          {CLIP_SIM.map((row, i) => row.map((_, j) => {
            const pos = i === j;
            const v = value(i, j);
            return (
              <g key={`${i}-${j}`}>
                <rect x={cx(j)} y={cy(i)} width={CELL.w} height={CELL.h} rx={6} fill={pos ? C.greenFill : C.redFill} stroke={pos ? C.green : C.red} strokeWidth={pos ? 2 : 1} opacity={pos ? 1 : 0.35 + 0.65 * Math.min(1, v)} />
                <text x={cx(j) + CELL.w / 2} y={cy(i) + 26} fontSize={14} fontWeight={700} textAnchor="middle" fill={C.ink} className="mono">{mode === "sim" ? v.toFixed(1) : v.toFixed(3)}</text>
                <text x={cx(j) + CELL.w / 2} y={cy(i) + 43} fontSize={9.5} textAnchor="middle" fill={pos ? C.green : C.red}>{pos ? "positive" : "negative"}</text>
              </g>
            );
          }))}
          {mode === "i2t" && CLIP_SIM.map((_, i) => <text key={i} x={cx(2) + CELL.w + 8} y={cy(i) + CELL.h / 2 + 4} fontSize={10} fill={C.sub}>Σ = 1</text>)}
          {mode === "t2i" && CLIP_SIM.map((_, j) => <text key={j} x={cx(j) + CELL.w / 2} y={cy(2) + CELL.h + 14} fontSize={10} textAnchor="middle" fill={C.sub}>Σ = 1</text>)}
        </svg>
      </div>
      <Stats items={[
        { k: "L(image → text)，三行平均", v: f4(sym.i2t), color: mode === "i2t" ? C.blue : undefined },
        { k: "L(text → image)，三列平均", v: f4(sym.t2i), color: mode === "t2i" ? C.orange : undefined },
        { k: "对称 loss = 两者平均", v: f4(sym.loss) },
      ]} />
      <Narr tone={mode === "sim" ? "warn" : "good"}>
        {mode === "sim" && <>这九个数是 cosine similarity，不是概率：Dog Image 那一行是 0.4、0.8、0.1，加起来 1.3；每个数的取值范围是 [−1, 1]，可以为负。要变成「在这些候选里选中谁」的概率，还得除以 temperature 再过 softmax。</>}
        {mode === "i2t" && <>每一行是一道分类题：给定这张图，三段文字里哪段是它的？除以 τ = 0.1 再按行 softmax 后，每行和为 1。Dog Image 这一行里，Dog Text 的概率是 {f3(sym.rowProbs[1][1])}，Cat Text 这个更像的 negative 拿走了 {f3(sym.rowProbs[1][0])}。三行各取 −ln(对角线概率) 再平均，就是 L(image → text) = {f4(sym.i2t)}。</>}
        {mode === "t2i" && <>换个方向，每一列也是一道分类题：给定这段文字，三张图里哪张是它的？按列 softmax 后每列和为 1，数值和按行算的不同（Cat Text 那一列的对角线是 {f3(sym.colProbs[0][0])}，按行是 {f3(sym.rowProbs[0][0])}）。CLIP 把两个方向的 loss 平均：({f4(sym.i2t)} + {f4(sym.t2i)}) / 2 = {f4(sym.loss)}。</>}
      </Narr>
    </LossFrame>
  );
}

// ── Chapter 6.4: InfoNCE for one anchor ────────────────────────────────────

const DEFAULT_SIMS = [0.4, 0.8, 0.1];
const POSITIVE = 1;
const TAU_PRESETS = [0.07, 0.1, 0.5, 1];

export function InfoNceFigure() {
  const [sims, setSims] = useState<number[]>(DEFAULT_SIMS);
  const [tau, setTau] = useState(0.1);
  const r = infoNce(sims, POSITIVE, tau);
  const maxGrad = Math.max(...r.grads.map(Math.abs), 0.001);
  const negs = [0, 2];
  const hard = negs.reduce((a, b) => (sims[a] >= sims[b] ? a : b));
  const easy = negs.find((j) => j !== hard) ?? hard;
  const falseNeg = sims[hard] >= sims[POSITIVE];
  const setSim = (i: number, v: number) => setSims(sims.map((s, k) => (k === i ? v : s)));
  return (
    <LossFrame title="InfoNCE：temperature 与每个候选拿到的梯度" description="Anchor 是 Dog Image，positive 是 Dog Text，另外两段文字是 negative。拖动 τ 和三个 similarity，看概率分布、loss 以及 loss 对每个 similarity 的梯度。">
      <Slider label="Temperature τ" min={0.02} max={1} step={0.01} value={tau} onChange={setTau} display={f2(tau)} />
      <div className="viz-controls">
        <span className="viz-k">τ 预设：</span>
        <div className="viz-chips">
          {TAU_PRESETS.map((t) => <button key={t} type="button" className={`viz-chip mono${Math.abs(tau - t) < 1e-9 ? " is-on" : ""}`} onClick={() => setTau(t)}>{t}</button>)}
        </div>
        <button type="button" className="viz-btn" onClick={() => { setSims(DEFAULT_SIMS); setTau(0.1); }}>重置</button>
      </div>
      <div className="loss-tablewrap">
        <table className="viz-table">
          <thead>
            <tr><th>候选</th><th style={{ minWidth: 170 }}>similarity s</th><th className="num">logit s / τ</th><th>Softmax 概率</th><th className="num">p</th><th>∂L/∂s = (p − y) / τ</th><th className="num">梯度</th></tr>
          </thead>
          <tbody>
            {CLIP_LABELS.map((name, j) => {
              const pos = j === POSITIVE;
              return (
                <tr key={name}>
                  <td style={{ color: pos ? C.green : C.red, fontWeight: 600 }}>{name} Text<small className="viz-k"> {pos ? "positive" : "negative"}</small></td>
                  <td>
                    <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <input type="range" min={-1} max={1} step={0.05} value={sims[j]} aria-label={`${name} Text 的 similarity`} onChange={(e) => setSim(j, Number(e.target.value))} style={{ width: 110, accentColor: "var(--bah-c1)" }} />
                      <span className="viz-mono">{f2(sims[j])}</span>
                    </label>
                  </td>
                  <td className="num">{f2(r.logits[j])}</td>
                  <td><MiniBar value={r.probs[j]} color={pos ? C.green : C.red} /></td>
                  <td className="num">{r.probs[j].toFixed(4)}</td>
                  <td><SignedBar value={r.grads[j]} max={maxGrad} /></td>
                  <td className="num">{signed(r.grads[j], 3)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="loss-gap">
        <Stats items={[
          { k: "Positive 的概率", v: r.probs[POSITIVE].toFixed(4), color: C.green },
          { k: "InfoNCE loss = −ln p₊", v: f4(r.loss) },
          { k: "三个 similarity 之和", v: f2(sims.reduce((s, v) => s + v, 0)) },
          { k: "三个概率之和", v: f2(r.probs.reduce((s, v) => s + v, 0)) },
        ]} />
      </div>
      <Narr tone={falseNeg ? "bad" : r.probs[POSITIVE] > 0.9 ? "good" : undefined}>
        τ = {f2(tau)}：similarity 先除以 τ 变成 logit（{r.logits.map(f2).join("、")}），再 softmax。positive 的概率是 {r.probs[POSITIVE].toFixed(4)}，loss = {f4(r.loss)}。
        {" "}梯度上，positive 是 {signed(r.grads[POSITIVE], 3)}（绿色：把它的 similarity 拉高）；{CLIP_LABELS[hard]} Text 这个更像的 negative 是 {signed(r.grads[hard], 3)}，{CLIP_LABELS[easy]} Text 只有 {signed(r.grads[easy], 3)}。negative 的梯度正比于它拿走的概率，所以 hard negative 被推得最用力。
        {falseNeg && <> 现在 {CLIP_LABELS[hard]} Text 的 similarity 已经不低于 positive：如果它其实也是对的描述（false negative），这个最大的梯度就在把正确的一对推开，τ 越小推得越狠。</>}
        {!falseNeg && tau <= 0.1 && <> τ 这么小时分布很尖，0.4 的 similarity 差距被放大成 {f2(r.logits[POSITIVE] - r.logits[hard])} 的 logit 差距。</>}
        {!falseNeg && tau >= 0.5 && <> τ 这么大时分布很平，positive 明明最像，概率却只有 {f2(r.probs[POSITIVE])}，loss 降不下去，模型分不清谁更像。</>}
      </Narr>
    </LossFrame>
  );
}
