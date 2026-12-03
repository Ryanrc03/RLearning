"use client";

import { useState } from "react";
import Slider from "@/components/visualization/ml/primitives/Slider";
import Tabs from "@/components/visualization/ml/primitives/Tabs";
import {
  AD_CLICK,
  bce,
  bceLogitGrad,
  ceLogitGrad,
  correctProb,
  crossEntropy,
  focal,
  focalShares,
  logit,
  mseLogitGrad,
  sigmoid,
  softmax,
  squaredError,
} from "@/lib/ml/lossFunctions";
import { C, Chart, Dot, Legend, Line, LossFrame, MiniBar, Narr, SignedBar, Stats, compact, f2, f3, f4, pct, sample, signed } from "./kit";

const P_TICKS = [0, 0.25, 0.5, 0.75, 1];

// ── Chapter 4.1 – 4.2: MSE vs CE on a positive sample, loss and logit gradient ─

const P_PRESETS = [0.001, 0.01, 0.1, 0.5, 0.9, 0.99];

export function CeVsMseFigure() {
  const [z, setZ] = useState(logit(0.1));
  const p = sigmoid(z);
  const mse = squaredError(p - 1);
  const ce = bce(p, 1);
  const gMse = mseLogitGrad(p, 1);
  const gCe = bceLogitGrad(p, 1);
  const ratio = gCe / gMse;
  return (
    <LossFrame title="真实标签 y = 1：MSE 与 Cross-Entropy 的 loss 和梯度" description="滑块调的是 logit z，p = σ(z) 是模型给正确类别的概率。左图是 loss 随 p 的变化，右图是 loss 对 logit 的梯度大小随 z 的变化。">
      <Slider label="logit z" min={-7} max={7} step={0.1} value={z} onChange={setZ} display={`${signed(z, 1)} → p = ${p < 0.01 || p > 0.99 ? p.toFixed(4) : p.toFixed(2)}`} />
      <div className="viz-controls">
        <span className="viz-k">正确类别概率 p：</span>
        <div className="viz-chips">
          {P_PRESETS.map((v) => (
            <button key={v} type="button" className={`viz-chip mono${Math.abs(p - v) < 1e-9 ? " is-on" : ""}`} onClick={() => setZ(logit(v))}>{v}</button>
          ))}
        </div>
      </div>
      <div className="viz-grid2">
        <Chart id="cevm-loss" label="MSE 与 CE 的 loss 曲线" w={360} h={270} minWidth={260} xDomain={[0, 1]} yDomain={[0, 7]} xTicks={P_TICKS} yTicks={[0, 1, 2, 3, 4, 5, 6, 7]} xLabel="正确类别概率 p" yLabel="loss">
          {(f) => (
            <>
              <Line f={f} points={sample((x) => squaredError(x - 1), 0, 1)} color={C.blue} />
              <Line f={f} points={sample((x) => bce(x, 1), 0.0008, 1, 400)} color={C.orange} />
              <line x1={f.x(p)} y1={f.y1} x2={f.x(p)} y2={f.y0} stroke={C.sub} strokeWidth={1} strokeDasharray="3 3" />
              <Dot f={f} x={p} y={mse} color={C.blue} r={4} />
              <Dot f={f} x={p} y={ce} color={C.orange} r={4} label={f2(ce)} side={p > 0.7 ? "left" : "right"} />
            </>
          )}
        </Chart>
        <Chart id="cevm-grad" label="对 logit 的梯度大小" w={360} h={270} minWidth={260} xDomain={[-7, 7]} yDomain={[0, 1]} xTicks={[-6, -3, 0, 3, 6]} yTicks={P_TICKS} xLabel="logit z（越左越自信地错）" yLabel="|∂L/∂z|">
          {(f) => (
            <>
              <Line f={f} points={sample((x) => Math.abs(mseLogitGrad(sigmoid(x), 1)), -7, 7)} color={C.blue} />
              <Line f={f} points={sample((x) => Math.abs(bceLogitGrad(sigmoid(x), 1)), -7, 7)} color={C.orange} />
              <line x1={f.x(z)} y1={f.y1} x2={f.x(z)} y2={f.y0} stroke={C.sub} strokeWidth={1} strokeDasharray="3 3" />
              <Dot f={f} x={z} y={Math.abs(gMse)} color={C.blue} r={4} />
              <Dot f={f} x={z} y={Math.abs(gCe)} color={C.orange} r={4} />
            </>
          )}
        </Chart>
      </div>
      <Legend items={[{ color: C.blue, label: "Sigmoid + MSE：(p − 1)²，梯度 2(p − y)p(1 − p)" }, { color: C.orange, label: "Sigmoid + BCE：−ln p，梯度 p − y" }]} />
      <div className="loss-gap">
        <Stats items={[
          { k: "MSE loss", v: compact(mse), color: C.blue },
          { k: "MSE 的 ∂L/∂z", v: signed(gMse, 6), color: C.blue },
          { k: "CE loss", v: f3(ce), color: C.orange },
          { k: "BCE 的 ∂L/∂z", v: signed(gCe, 3), color: C.orange },
        ]} />
      </div>
      <Narr tone={p < 0.05 ? "bad" : p > 0.9 ? "good" : undefined}>
        {p < 0.05 && <>模型很自信地猜错了（p = {p.toFixed(4)}）。MSE 的 loss 贴着上限 1 几乎不再变，对 logit 的梯度只有 {signed(gMse, 6)}：sigmoid 在这里已经饱和，p(1 − p) = {compact(p * (1 - p))} 把梯度乘没了。BCE 的梯度是 {signed(gCe, 3)}，是 MSE 的 {ratio.toFixed(0)} 倍，纠错信号还在。</>}
        {p >= 0.05 && p <= 0.9 && <>p = {f2(p)}：两种 loss 都有可用的梯度，MSE 是 {signed(gMse, 3)}，BCE 是 {signed(gCe, 3)}，相差 {ratio.toFixed(1)} 倍。差距的来源是右图：MSE 的梯度曲线是个中间高、两头塌的钟形，BCE 的曲线在左边（错得越自信）反而贴近 1。</>}
        {p > 0.9 && <>p = {p.toFixed(4)}：已经猜对了，两种梯度都趋向 0（MSE {signed(gMse, 6)}，BCE {signed(gCe, 4)}），这是应该的。问题只出在左端：往左拖，看 MSE 的梯度先升后塌。</>}
      </Narr>
    </LossFrame>
  );
}

// ── Chapter 4.3: binary cross-entropy ──────────────────────────────────────

const Y_TABS: { key: "1" | "0"; label: string }[] = [
  { key: "1", label: "Ground truth y = 1" },
  { key: "0", label: "Ground truth y = 0" },
];

export function BceFigure() {
  const [yKey, setYKey] = useState<"1" | "0">("1");
  const [p, setP] = useState(0.7);
  const y = yKey === "1" ? 1 : 0;
  const loss = bce(p, y);
  const pc = correctProb(p, y);
  const grad = bceLogitGrad(p, y);
  return (
    <LossFrame title="Binary Cross-Entropy：两条曲线，标签决定用哪一条" description="p 是模型预测 y = 1 的概率。y = 1 时用 −ln p，y = 0 时用 −ln(1 − p)；两种情况都是「正确类别概率」的负对数。">
      <div className="viz-controls">
        <Tabs options={Y_TABS} value={yKey} onChange={setYKey} ariaLabel="真实标签" />
      </div>
      <Slider label="预测概率 p = P(y = 1)" min={0.01} max={0.99} step={0.01} value={p} onChange={setP} display={f2(p)} />
      <div className="viz-grid2 wide-left">
        <Chart id="bce" label={`BCE 曲线，y = ${y}，p = ${f2(p)}`} xDomain={[0, 1]} yDomain={[0, 5]} xTicks={P_TICKS} yTicks={[0, 1, 2, 3, 4, 5]} xLabel="预测概率 p" yLabel="loss">
          {(f) => (
            <>
              <Line f={f} points={sample((x) => bce(x, 1), 0.004, 1, 400)} color={y === 1 ? C.green : C.grey} width={y === 1 ? 2.6 : 1.4} dashed={y !== 1} />
              <Line f={f} points={sample((x) => bce(x, 0), 0, 0.996, 400)} color={y === 0 ? C.green : C.grey} width={y === 0 ? 2.6 : 1.4} dashed={y !== 0} />
              <text x={f.x(0.14)} y={f.y(4.4)} fontSize={11} fill={y === 1 ? C.green : C.sub}>−ln p</text>
              <text x={f.x(0.86)} y={f.y(4.4)} fontSize={11} textAnchor="end" fill={y === 0 ? C.green : C.sub}>−ln(1 − p)</text>
              <line x1={f.x(p)} y1={f.y(loss)} x2={f.x(p)} y2={f.y0} stroke={C.green} strokeWidth={1} strokeDasharray="3 3" />
              <Dot f={f} x={p} y={loss} color={C.green} label={f3(loss)} side={p > 0.6 ? "left" : "right"} />
            </>
          )}
        </Chart>
        <div>
          <Stats items={[
            { k: "正确类别概率", v: f2(pc), color: pc >= 0.5 ? C.green : C.red },
            { k: y === 1 ? "Loss = −ln p" : "Loss = −ln(1 − p)", v: f3(loss) },
            { k: "∂L/∂z = p − y", v: signed(grad, 2) },
          ]} />
        </div>
      </div>
      <Narr tone={pc >= 0.9 ? "good" : pc < 0.5 ? "bad" : undefined}>
        y = {y}，模型说「是 1 的概率」为 {f2(p)}，所以它给正确类别的概率是 {y === 1 ? "p" : "1 − p"} = {f2(pc)}，loss = −ln {f2(pc)} = {f3(loss)}。
        {pc >= 0.9 && <> 已经很有把握地猜对，loss 接近 0。</>}
        {pc < 0.5 && <> 猜到了错的一边：每再错一点，loss 涨得更快；正确类别概率趋向 0 时 loss 趋向无穷。</>}
        {" "}对 logit 的梯度是 p − y = {signed(grad, 2)}：{grad < 0 ? "负号表示要把 logit 调大" : "正号表示要把 logit 调小"}，大小正好等于猜错的那部分概率。
      </Narr>
    </LossFrame>
  );
}

// ── Chapter 4.4: three-class softmax + cross-entropy ───────────────────────

const CLASSES = ["猫 Cat", "狗 Dog", "猪 Pig"] as const;
const EXAMPLE_PROBS = [0.1, 0.7, 0.2];
// Logits that reproduce [0.1, 0.7, 0.2]; softmax ignores the shared shift.
const EXAMPLE_LOGITS = EXAMPLE_PROBS.map((p) => Math.log(p / 0.1));

export function MultiClassCeFigure() {
  const [logits, setLogits] = useState<number[]>(EXAMPLE_LOGITS);
  const [target, setTarget] = useState(1);
  const probs = softmax(logits);
  const loss = crossEntropy(probs, target);
  const grads = ceLogitGrad(probs, target);
  const maxGrad = Math.max(...grads.map(Math.abs), 0.001);
  const top = probs.indexOf(Math.max(...probs));
  const setLogit = (i: number, v: number) => setLogits(logits.map((z, k) => (k === i ? v : z)));
  return (
    <LossFrame title="三分类：Softmax 把所有类别绑在一起" description="拖动三个 logit。loss 只读正确类别那一格的概率，但梯度 p − y 每个类别都有：其他类别的 logit 会被往下压。">
      <div className="viz-controls">
        <span className="viz-k">Ground truth：</span>
        <div className="viz-chips">
          {CLASSES.map((c, i) => (
            <button key={c} type="button" className={`viz-chip${target === i ? " is-on" : ""}`} aria-pressed={target === i} onClick={() => setTarget(i)}>{c}</button>
          ))}
        </div>
        <button type="button" className="viz-btn" onClick={() => { setLogits(EXAMPLE_LOGITS); setTarget(1); }}>重置为 [0.1, 0.7, 0.2]</button>
      </div>
      <div className="loss-tablewrap">
        <table className="viz-table">
          <thead>
            <tr><th>类别</th><th className="num">one-hot y</th><th style={{ minWidth: 170 }}>logit z</th><th>Softmax 概率 p</th><th className="num">p</th><th>梯度 ∂L/∂z = p − y</th><th className="num">p − y</th></tr>
          </thead>
          <tbody>
            {CLASSES.map((c, i) => (
              <tr key={c}>
                <td style={{ fontWeight: i === target ? 600 : 400, color: i === target ? C.green : undefined }}>{c}</td>
                <td className="num">{i === target ? 1 : 0}</td>
                <td>
                  <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <input type="range" min={-3} max={4} step={0.01} value={logits[i]} aria-label={`${c} 的 logit`} onChange={(e) => setLogit(i, Number(e.target.value))} style={{ width: 110, accentColor: "var(--bah-c1)" }} />
                    <span className="viz-mono">{f2(logits[i])}</span>
                  </label>
                </td>
                <td><MiniBar value={probs[i]} color={i === target ? C.green : C.red} /></td>
                <td className="num">{f3(probs[i])}</td>
                <td><SignedBar value={grads[i]} max={maxGrad} /></td>
                <td className="num">{signed(grads[i], 3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="loss-gap">
        <Stats items={[
          { k: `正确类别概率 p(${CLASSES[target]})`, v: f3(probs[target]), color: C.green },
          { k: "Loss = −ln p(正确类别)", v: f4(loss) },
          { k: "三个梯度之和", v: f2(Math.abs(grads.reduce((s, g) => s + g, 0))) },
        ]} />
      </div>
      <Narr tone={top === target ? "good" : "bad"}>
        loss = −ln {f3(probs[target])} = {f4(loss)}，只用到了 {CLASSES[target]} 这一格。但梯度不是只有一格：正确类别是 {signed(grads[target], 3)}（绿色，往左，要把它的 logit 调大），其余两类分别是 {grads.filter((_, i) => i !== target).map((g) => signed(g, 3)).join(" 和 ")}（红色，往右，各自按自己现在的概率被压下去）。
        {top !== target && <> 现在概率最高的是 {CLASSES[top]}，它是错的，所以它被压得最重。</>}
        {" "}三个梯度加起来是 0：softmax 的概率总和固定为 1，抬高一个就必须压低别的。
      </Narr>
    </LossFrame>
  );
}

// ── Chapter 5.3: focal loss ────────────────────────────────────────────────

const EASY_FROM = 0.8;

export function FocalFigure() {
  const [gamma, setGamma] = useState(2);
  const groups = [AD_CLICK.easy, AD_CLICK.hard];
  const ce = focalShares(groups, 0);
  const fl = focalShares(groups, gamma);
  const easyOne = focal(AD_CLICK.easy.pt, gamma);
  const hardOne = focal(AD_CLICK.hard.pt, gamma);
  const rows = [
    { name: "Cross-Entropy（γ = 0）", shares: ce },
    { name: `Focal Loss（γ = ${gamma.toFixed(1)}）`, shares: fl },
  ];
  return (
    <LossFrame title="Focal Loss：γ 越大，简单样本的 loss 被压得越低" description="灰线是 Cross-Entropy，橙线是 Focal Loss。下面的条形是广告点击例子里两组样本各占 batch 总 loss 的比例：1000 条简单样本（pₜ = 0.99）和 10 条困难样本（pₜ = 0.5）。">
      <Slider label="γ（focusing parameter）" min={0} max={5} step={0.1} value={gamma} onChange={setGamma} display={gamma.toFixed(1)} />
      <div className="viz-grid2 wide-left">
        <Chart id="focal" label={`Focal loss 曲线，γ = ${gamma.toFixed(1)}`} xDomain={[0, 1]} yDomain={[0, 5]} xTicks={P_TICKS} yTicks={[0, 1, 2, 3, 4, 5]} xLabel="正确类别概率 pₜ" yLabel="loss">
          {(f) => (
            <>
              <rect x={f.x(EASY_FROM)} y={f.y1} width={f.x(1) - f.x(EASY_FROM)} height={f.y0 - f.y1} fill={C.greenFill} opacity={0.75} />
              <text x={f.x(0.9)} y={f.y1 + 14} fontSize={10.5} textAnchor="middle" fill={C.green}>easy</text>
              <Line f={f} points={sample((x) => focal(x, 0), 0.004, 1, 400)} color={C.grey} />
              <Line f={f} points={sample((x) => focal(x, gamma), 0.004, 1, 400)} color={C.orange} width={2.6} />
              <Dot f={f} x={AD_CLICK.hard.pt} y={hardOne} color={C.red} label={`hard ${f3(hardOne)}`} side="above" r={4.5} />
              <Dot f={f} x={AD_CLICK.easy.pt} y={easyOne} color={C.green} label={`easy ${compact(easyOne)}`} side="left" r={4.5} />
            </>
          )}
        </Chart>
        <div>
          {rows.map((row) => (
            <div key={row.name} style={{ marginBottom: 12 }}>
              <div className="viz-k" style={{ marginBottom: 4 }}>{row.name} 的 loss 构成</div>
              <div className="loss-split" role="img" aria-label={`easy ${pct(row.shares[0].share, 2)}，hard ${pct(row.shares[1].share, 2)}`}>
                <span style={{ width: `${row.shares[0].share * 100}%`, background: C.green }} />
                <span style={{ width: `${row.shares[1].share * 100}%`, background: C.red }} />
              </div>
              <div className="viz-mono" style={{ marginTop: 3 }}>easy {pct(row.shares[0].share, row.shares[0].share < 0.01 ? 3 : 1)} · hard {pct(row.shares[1].share, row.shares[1].share > 0.99 ? 3 : 1)}</div>
            </div>
          ))}
          <Legend items={[{ color: C.green, label: "1000 × easy（pₜ = 0.99）" }, { color: C.red, label: "10 × hard（pₜ = 0.5）" }]} />
        </div>
      </div>
      <div className="loss-gap">
        <Stats items={[
          { k: "easy 单条 loss", v: compact(easyOne), color: C.green },
          { k: "easy 调制因子 (1 − pₜ)^γ", v: compact(Math.pow(1 - AD_CLICK.easy.pt, gamma)) },
          { k: "hard 单条 loss", v: f3(hardOne), color: C.red },
          { k: "hard 调制因子 (1 − pₜ)^γ", v: compact(Math.pow(1 - AD_CLICK.hard.pt, gamma)) },
        ]} />
      </div>
      <Narr tone={gamma === 0 ? "warn" : fl[0].share < 0.05 ? "good" : undefined}>
        {gamma === 0
          ? <>γ = 0 时调制因子恒为 1，Focal Loss 就是 Cross-Entropy：两条曲线重合，1000 条简单样本靠数量占了 {pct(ce[0].share)} 的 loss。</>
          : <>γ = {gamma.toFixed(1)}：简单样本的调制因子是 0.01^γ = {compact(Math.pow(0.01, gamma))}，困难样本是 0.5^γ = {compact(Math.pow(0.5, gamma))}。两组都被打了折，但折扣差了 {compact(Math.pow(0.5, gamma) / Math.pow(0.01, gamma))} 倍，于是简单样本的 loss 占比从 {pct(ce[0].share)} 掉到 {pct(fl[0].share, fl[0].share < 0.01 ? 3 : 1)}。</>}
        {" "}这里比的是 loss 占比；梯度占比要对 logit 再求一次导，数值不同，方向一致。
      </Narr>
    </LossFrame>
  );
}
