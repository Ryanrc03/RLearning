"use client";

import { useState } from "react";
import Slider from "@/components/visualization/ml/primitives/Slider";
import Tabs from "@/components/visualization/ml/primitives/Tabs";
import {
  NEURON_TARGET,
  NEURON_X,
  WATCH_TIME,
  descend,
  huber,
  huberGrad,
  lossShares,
  neuronPass,
  neuronStep,
  regressionGrad,
  regressionLoss,
  squaredError,
  squaredErrorGrad,
  type Neuron,
  type RegressionLoss,
} from "@/lib/ml/lossFunctions";
import { C, Chart, Dot, Legend, Line, LossFrame, MiniBar, Narr, Stats, f2, f3, pct, sample, signed } from "./kit";

// ── Chapter 1: a two-input neuron, forward → loss → backward → update ──────

const NEURON_INIT: Neuron = { w1: 0.1, w2: 0.2 };
const NEURON_AFTER: Neuron = { w1: 0.3, w2: 0.4 };
const NEURON_LR = 0.1;

export function NeuronLossFigure() {
  const [w, setW] = useState<Neuron>(NEURON_INIT);
  const pass = neuronPass(w);
  const next = neuronStep(w, NEURON_LR);
  const nextPass = neuronPass(next);
  const done = pass.loss < 1e-4;
  return (
    <LossFrame title="一个双输入神经元：Forward → Loss → Backward → Update" description="拖动 w₁、w₂ 看预测值和 loss 怎么变；或者按「走一步」让梯度替你改权重。输入固定为 x₁ = x₂ = 1，ground truth y = 1。">
      <div className="viz-scroll">
        <svg viewBox="0 0 716 236" role="img" aria-label={`神经元：预测 ${f2(pass.pred)}，loss ${f3(pass.loss)}`}>
          <defs>
            <marker id="nl-ink" viewBox="0 0 6 6" refX={5} refY={3} markerWidth={6} markerHeight={6} orient="auto"><path d="M0 0 L6 3 L0 6 z" fill={C.sub} /></marker>
            <marker id="nl-grey" viewBox="0 0 6 6" refX={5} refY={3} markerWidth={6} markerHeight={6} orient="auto"><path d="M0 0 L6 3 L0 6 z" fill={C.grey} /></marker>
          </defs>
          {/* inputs */}
          {[0, 1].map((i) => (
            <g key={i} transform={`translate(20 ${40 + i * 90})`}>
              <rect width={72} height={40} rx={6} fill={C.yellowFill} stroke={C.yellow} strokeWidth={1.3} />
              <text x={36} y={25} fontSize={12} fontWeight={600} textAnchor="middle" fill={C.ink}>x{i === 0 ? "₁" : "₂"} = {NEURON_X[i]}</text>
            </g>
          ))}
          <path d="M92 60 L226 98" stroke={C.sub} strokeWidth={1.4} fill="none" markerEnd="url(#nl-ink)" />
          <path d="M92 150 L226 112" stroke={C.sub} strokeWidth={1.4} fill="none" markerEnd="url(#nl-ink)" />
          <text x={150} y={66} fontSize={12} fontWeight={600} textAnchor="middle" fill={C.blue} className="mono">w₁ = {f2(w.w1)}</text>
          <text x={150} y={152} fontSize={12} fontWeight={600} textAnchor="middle" fill={C.blue} className="mono">w₂ = {f2(w.w2)}</text>
          {/* neuron */}
          <circle cx={254} cy={105} r={27} fill={C.blueFill} stroke={C.blue} strokeWidth={1.6} />
          <text x={254} y={102} fontSize={11} fontWeight={600} textAnchor="middle" fill={C.ink}>Σ wᵢxᵢ</text>
          <text x={254} y={116} fontSize={9} textAnchor="middle" fill={C.sub}>Forward</text>
          <path d="M281 105 L326 105" stroke={C.sub} strokeWidth={1.4} fill="none" markerEnd="url(#nl-ink)" />
          <rect x={330} y={84} width={96} height={42} rx={6} fill={C.yellowFill} stroke={C.yellow} strokeWidth={1.3} />
          <text x={378} y={101} fontSize={10} textAnchor="middle" fill={C.sub}>Prediction ŷ</text>
          <text x={378} y={118} fontSize={13} fontWeight={700} textAnchor="middle" fill={C.ink} className="mono">{f3(pass.pred)}</text>
          <path d="M426 105 L472 105" stroke={C.sub} strokeWidth={1.4} fill="none" markerEnd="url(#nl-ink)" />
          {/* ground truth */}
          <rect x={482} y={16} width={104} height={34} rx={6} fill={C.greenFill} stroke={C.green} strokeWidth={1.3} />
          <text x={534} y={38} fontSize={11.5} fontWeight={600} textAnchor="middle" fill={C.ink}>Ground truth y = {NEURON_TARGET}</text>
          <path d="M534 50 L534 78" stroke={C.sub} strokeWidth={1.4} fill="none" markerEnd="url(#nl-ink)" />
          {/* loss */}
          <rect x={476} y={82} width={116} height={46} rx={6} fill={C.orangeFill} stroke={C.orange} strokeWidth={1.6} />
          <text x={534} y={100} fontSize={10} textAnchor="middle" fill={C.sub}>Loss = (ŷ − y)²</text>
          <text x={534} y={118} fontSize={13} fontWeight={700} textAnchor="middle" fill={C.ink} className="mono">{f3(pass.loss)}</text>
          {/* backward */}
          <path d="M534 128 L534 196 L150 196 L150 164" stroke={C.grey} strokeWidth={1.4} strokeDasharray="4 3" fill="none" markerEnd="url(#nl-grey)" />
          <path d="M150 196 L10 196 L10 12 L150 12 L150 50" stroke={C.grey} strokeWidth={1.4} strokeDasharray="4 3" fill="none" markerEnd="url(#nl-grey)" />
          <text x={342} y={188} fontSize={11} textAnchor="middle" fill={C.sub}>Backward：∂L/∂ŷ = 2(ŷ − y) = <tspan className="mono" fontWeight={600} fill={C.ink}>{signed(pass.dPred)}</tspan></text>
          <text x={342} y={214} fontSize={11} textAnchor="middle" fill={C.sub}>∂L/∂w₁ = <tspan className="mono" fontWeight={600} fill={C.ink}>{signed(pass.dW1)}</tspan>　∂L/∂w₂ = <tspan className="mono" fontWeight={600} fill={C.ink}>{signed(pass.dW2)}</tspan></text>
          <text x={602} y={110} fontSize={10} fill={C.sub}>Optimizer</text>
          <text x={602} y={124} fontSize={10} fill={C.sub}>w ← w − η·∂L/∂w</text>
        </svg>
      </div>
      <div className="loss-sliders loss-gap">
        <Slider label="w₁" min={-0.5} max={1.5} step={0.05} value={w.w1} onChange={(v) => setW({ ...w, w1: v })} display={f2(w.w1)} />
        <Slider label="w₂" min={-0.5} max={1.5} step={0.05} value={w.w2} onChange={(v) => setW({ ...w, w2: v })} display={f2(w.w2)} />
      </div>
      <div className="viz-controls">
        <button type="button" className="viz-btn primary" disabled={done} onClick={() => setW(next)}>走一步梯度下降（η = {NEURON_LR}）</button>
        <button type="button" className="viz-btn" onClick={() => setW(NEURON_AFTER)}>更新后：ŷ = 0.7</button>
        <button type="button" className="viz-btn" onClick={() => setW(NEURON_INIT)}>重置：ŷ = 0.3</button>
      </div>
      <Stats items={[
        { k: "Prediction ŷ", v: f3(pass.pred) },
        { k: "Error ŷ − y", v: signed(pass.error, 3) },
        { k: "Squared error", v: f3(pass.loss), color: C.orange },
        { k: "下一步后的 loss", v: f3(nextPass.loss) },
      ]} />
      <Narr tone={done ? "good" : pass.error > 0 ? "warn" : undefined}>
        {done
          ? <>ŷ 已经贴在 1 上，loss 约为 0，梯度也约为 0：optimizer 没有理由再动权重。</>
          : <>现在 ŷ = {f3(pass.pred)}，{pass.error < 0 ? "比 1 小" : "比 1 大"}，squared error = {f3(pass.loss)}。梯度 {signed(pass.dW1)} 的符号告诉 optimizer 该把权重往{pass.error < 0 ? "大" : "小"}调：走一步后 w = ({f2(next.w1)}, {f2(next.w2)})，ŷ = {f3(nextPass.pred)}，loss 降到 {f3(nextPass.loss)}。loss function 只负责打分和给出梯度，改权重是 optimizer 的事。</>}
      </Narr>
    </LossFrame>
  );
}

// ── Chapter 2.3: who owns the batch loss ───────────────────────────────────

const SHARE_TABS: { key: RegressionLoss; label: string }[] = [
  { key: "mse", label: "MSE" },
  { key: "mae", label: "MAE" },
  { key: "huber", label: "Huber（δ = 1）" },
];
const SHARE_COLOR: Record<RegressionLoss, string> = { mse: C.blue, mae: C.orange, huber: C.purple };

export function OutlierShareFigure() {
  const [kind, setKind] = useState<RegressionLoss>("mse");
  const rows = lossShares(kind, WATCH_TIME.targets, WATCH_TIME.preds, 1);
  const total = rows.reduce((s, r) => s + r.loss, 0);
  const last = rows[rows.length - 1];
  return (
    <LossFrame title="一个异常样本占了多少 loss" description="观看时长预测：三条普通样本各差 1 到 3 分钟，一条用户看了 100 分钟、模型只猜 10。切换 loss，看第四条样本在 batch 总 loss 里的占比。">
      <div className="viz-controls">
        <Tabs options={SHARE_TABS} value={kind} onChange={setKind} ariaLabel="损失函数" />
      </div>
      <div className="loss-tablewrap">
        <table className="viz-table">
          <thead>
            <tr><th>样本</th><th className="num">y</th><th className="num">ŷ</th><th className="num">ŷ − y</th><th className="num">loss</th><th>占 batch 总 loss</th><th className="num">占比</th></tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>{i === rows.length - 1 ? "异常样本" : `样本 ${i + 1}`}</td>
                <td className="num">{WATCH_TIME.targets[i]}</td>
                <td className="num">{WATCH_TIME.preds[i]}</td>
                <td className="num">{signed(WATCH_TIME.preds[i] - WATCH_TIME.targets[i], 0)}</td>
                <td className="num">{r.loss}</td>
                <td><MiniBar value={r.share} color={i === rows.length - 1 ? C.red : SHARE_COLOR[kind]} /></td>
                <td className="num">{pct(r.share)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Narr tone={kind === "mse" ? "bad" : "warn"}>
        {kind === "mse" && <>MSE 下四条样本的 loss 加起来是 {total}，异常样本一条就是 {last.loss}，占 {pct(last.share)}。误差是别人的 30 到 90 倍，平方之后 loss 是别人的 900 到 8100 倍，这个 batch 的梯度几乎只在为它服务。</>}
        {kind === "mae" && <>MAE 下异常样本的 loss 是 {last.loss}，占 {pct(last.share)}。它仍然是最大的一项，但 loss 只和误差成正比；更重要的是它对 ŷ 的梯度和其他样本一样大，都是 ±1。</>}
        {kind === "huber" && <>Huber（δ = 1）下异常样本的 loss 是 {last.loss}，占 {pct(last.share)}，和 MAE 接近：误差超过 δ 后按线性算，梯度被截在 ±δ。</>}
      </Narr>
    </LossFrame>
  );
}

// ── Chapter 2.4: the MSE parabola ──────────────────────────────────────────

const ERR_TICKS = [-4, -2, 0, 2, 4];

export function MseCurveFigure() {
  const [e, setE] = useState(1.5);
  const loss = squaredError(e);
  const grad = squaredErrorGrad(e);
  const doubled = squaredError(2 * e);
  return (
    <LossFrame title="MSE 曲线：误差、loss 与梯度" description="横轴是预测误差 ŷ − y，纵轴是单个样本的 squared error。橙色线是这一点的切线，斜率就是 loss 对 ŷ 的梯度。">
      <Slider label="预测误差 ŷ − y" min={-4} max={4} step={0.1} value={e} onChange={setE} display={signed(e, 1)} />
      <div className="viz-grid2 wide-left">
        <Chart id="mse-curve" label={`MSE 曲线，误差 ${f2(e)}，loss ${f2(loss)}`} xDomain={[-4, 4]} yDomain={[0, 16]} xTicks={ERR_TICKS} yTicks={[0, 4, 8, 12, 16]} xLabel="ŷ − y" yLabel="loss">
          {(f) => (
            <>
              <Line f={f} points={sample(squaredError, -4, 4)} color={C.blue} />
              <Line f={f} points={[[e - 1.2, loss - 1.2 * grad], [e + 1.2, loss + 1.2 * grad]]} color={C.orange} width={1.8} />
              <line x1={f.x(e)} y1={f.y(loss)} x2={f.x(e)} y2={f.y0} stroke={C.blue} strokeWidth={1} strokeDasharray="3 3" />
              <Dot f={f} x={e} y={loss} color={C.blue} label={f2(loss)} side={e > 2.4 ? "left" : "right"} />
            </>
          )}
        </Chart>
        <div>
          <Stats items={[
            { k: "Prediction error", v: signed(e, 1) },
            { k: "Loss = e²", v: f2(loss), color: C.blue },
            { k: "Gradient ∂L/∂ŷ = 2e", v: signed(grad, 1), color: C.orange },
            { k: "误差翻倍后的 loss", v: f2(doubled) },
          ]} />
        </div>
      </div>
      <Narr tone={Math.abs(e) >= 3 ? "bad" : Math.abs(e) < 0.3 ? "good" : undefined}>
        {Math.abs(e) < 0.05
          ? <>误差为 0：loss 是 0，切线水平，梯度也是 0。这是 MSE 的一个好性质，越接近目标步子自动越小。</>
          : <>误差 {signed(e, 1)}：loss = {f2(loss)}，梯度 = {signed(grad, 1)}。正负误差的 loss 相同（符号被平方消掉），梯度符号相反（告诉模型往哪边改）。误差翻倍到 {signed(2 * e, 1)}，loss 变成 {f2(doubled)}，是原来的 4 倍；梯度只变成 2 倍。</>}
      </Narr>
    </LossFrame>
  );
}

// ── Chapter 3.2: MSE vs MAE under plain gradient descent ───────────────────

const GD_TARGET = 10;
const GD_START = 10.35;

export function DescentFigure() {
  const [lr, setLr] = useState(0.1);
  const [steps, setSteps] = useState(20);
  const mse = descend("mse", GD_START, GD_TARGET, lr, steps);
  const mae = descend("mae", GD_START, GD_TARGET, lr, steps);
  const mseEnd = mse[steps] - GD_TARGET;
  const maeEnd = mae[steps] - GD_TARGET;
  const maePrev = mae[steps - 1] - GD_TARGET;
  const maeBounces = maeEnd * maePrev < 0;
  const maeHit = Math.abs(maeEnd) < 1e-9;
  const xTicks = [0, Math.round(steps / 4), Math.round(steps / 2), Math.round((3 * steps) / 4), steps].filter((t, i, a) => a.indexOf(t) === i);
  return (
    <LossFrame title="同一个起点，MSE 与 MAE 各自做梯度下降" description="直接对预测值 ŷ 做梯度下降：target = 10，初始 ŷ = 10.35，固定学习率，没有 momentum 也没有 decay。">
      <div className="loss-sliders">
        <Slider label="Learning rate η" min={0.02} max={0.6} step={0.01} value={lr} onChange={setLr} display={f2(lr)} />
        <Slider label="Training steps" min={5} max={40} step={1} value={steps} onChange={setSteps} />
      </div>
      <Chart id="gd-sim" label="MSE 与 MAE 的优化轨迹" w={720} h={300} minWidth={480} xDomain={[0, steps]} yDomain={[9.6, 10.4]} xTicks={xTicks} yTicks={[9.6, 9.8, 10, 10.2, 10.4]} xLabel="step" yLabel="ŷ" yFormat={(v) => v.toFixed(1)}>
        {(f) => (
          <>
            <line x1={f.x0} y1={f.y(GD_TARGET)} x2={f.x1} y2={f.y(GD_TARGET)} stroke={C.green} strokeWidth={1.4} strokeDasharray="5 4" />
            <text x={f.x1 - 4} y={f.y(GD_TARGET) - 6} fontSize={11} textAnchor="end" fill={C.green}>target = 10</text>
            <Line f={f} points={mae.map((p, i) => [i, p] as const)} color={C.orange} width={1.8} />
            <Line f={f} points={mse.map((p, i) => [i, p] as const)} color={C.blue} width={1.8} />
            <g clipPath={f.clip}>
              {mae.map((p, i) => <circle key={`a${i}`} cx={f.x(i)} cy={f.y(p)} r={3} fill={C.orange} />)}
              {mse.map((p, i) => <circle key={`s${i}`} cx={f.x(i)} cy={f.y(p)} r={3} fill={C.blue} />)}
            </g>
          </>
        )}
      </Chart>
      <Legend items={[{ color: C.blue, label: "MSE：ŷ ← ŷ − η·2(ŷ − y)" }, { color: C.orange, label: "MAE：ŷ ← ŷ − η·sign(ŷ − y)" }, { color: C.green, label: "target", dashed: true }]} />
      <div className="loss-gap">
        <Stats items={[
          { k: `MSE：第 ${steps} 步的误差`, v: signed(mseEnd, 4), color: C.blue },
          { k: "MSE：此时的梯度 2e", v: signed(2 * mseEnd, 4) },
          { k: `MAE：第 ${steps} 步的误差`, v: signed(maeEnd, 4), color: C.orange },
          { k: "MAE：此时的梯度", v: signed(regressionGrad("mae", maeEnd), 0) },
        ]} />
      </div>
      <Narr tone={maeBounces ? "warn" : maeHit ? "good" : undefined}>
        MSE 每一步把误差乘上 1 − 2η = {f2(1 - 2 * lr)}{lr > 0.5 ? "（负数：每步都跨过目标再折回来，但幅度在缩小）" : ""}，梯度跟着误差一起变小，所以越走越慢、越走越稳。MAE 的梯度大小一直是 1，每一步都挪整整 η = {f2(lr)}。
        {maeBounces && <> 现在它在目标两侧 {signed(maePrev, 3)} 和 {signed(maeEnd, 3)} 之间来回跳，再训多少步也停不下来；要让它收敛只能把 η 调小或做 learning rate decay。</>}
        {maeHit && <> 这次它恰好停在 10 上，只是因为 0.35 正好是 η 的整数倍；把 η 换成 0.1 就会看到震荡。</>}
        {!maeBounces && !maeHit && <> 步数还不够它走到目标附近：还差 {f3(Math.abs(maeEnd))}，到了以后就会开始在两侧跳。</>}
      </Narr>
    </LossFrame>
  );
}

// ── Chapter 3.3: Huber with an adjustable δ ────────────────────────────────

export function HuberFigure() {
  const [delta, setDelta] = useState(1);
  const [e, setE] = useState(2.5);
  const loss = huber(e, delta);
  const grad = huberGrad(e, delta);
  const quadratic = Math.abs(e) <= delta;
  return (
    <LossFrame title="Huber Loss：δ 决定平方区和线性区在哪里交接" description="绿色带是 |e| ≤ δ 的平方区，两侧是线性区。虚线是两段各自延长出去的样子，实线是 Huber 实际取的那一段。">
      <div className="loss-sliders">
        <Slider label="δ" min={0.2} max={3} step={0.1} value={delta} onChange={setDelta} display={delta.toFixed(1)} />
        <Slider label="误差 e = ŷ − y" min={-4} max={4} step={0.1} value={e} onChange={setE} display={signed(e, 1)} />
      </div>
      <div className="viz-grid2 wide-left">
        <Chart id="huber" label={`Huber loss，δ = ${delta.toFixed(1)}`} xDomain={[-4, 4]} yDomain={[0, 8]} xTicks={ERR_TICKS} yTicks={[0, 2, 4, 6, 8]} xLabel="e = ŷ − y" yLabel="loss">
          {(f) => (
            <>
              <rect x={f.x(-delta)} y={f.y1} width={f.x(delta) - f.x(-delta)} height={f.y0 - f.y1} fill={C.greenFill} opacity={0.7} />
              <text x={f.x(0)} y={f.y1 + 14} fontSize={10.5} textAnchor="middle" fill={C.green}>平方区</text>
              <Line f={f} points={sample((x) => 0.5 * x * x, -4, 4)} color={C.blue} width={1.3} dashed opacity={0.8} />
              <Line f={f} points={sample((x) => delta * (Math.abs(x) - 0.5 * delta), -4, 4)} color={C.orange} width={1.3} dashed opacity={0.8} />
              <Line f={f} points={sample((x) => huber(x, delta), -4, 4, 320)} color={C.purple} width={2.6} />
              <Dot f={f} x={e} y={loss} color={C.purple} label={f2(loss)} side={e > 2.4 ? "left" : "right"} />
            </>
          )}
        </Chart>
        <div>
          <Stats items={[
            { k: "所在区域", v: quadratic ? "Quadratic" : "Linear", color: quadratic ? C.green : C.orange },
            { k: quadratic ? "Loss = ½e²" : "Loss = δ(|e| − ½δ)", v: f3(loss), color: C.purple },
            { k: quadratic ? "Gradient = e" : "Gradient = δ·sign(e)", v: signed(grad, 2) },
            { k: "交接点 |e| = δ 处的梯度", v: `±${delta.toFixed(1)}` },
          ]} />
          <Legend items={[{ color: C.purple, label: "Huber" }, { color: C.blue, label: "½e²", dashed: true }, { color: C.orange, label: "δ(|e| − ½δ)", dashed: true }]} />
        </div>
      </div>
      <Narr tone={quadratic ? "good" : "warn"}>
        {quadratic
          ? <>|e| = {Math.abs(e).toFixed(1)} ≤ δ = {delta.toFixed(1)}：在平方区，loss = ½e² = {f3(loss)}，梯度 = e = {signed(grad)}，和 MSE 一样越接近目标越小。</>
          : <>|e| = {Math.abs(e).toFixed(1)} &gt; δ = {delta.toFixed(1)}：在线性区，loss = δ(|e| − ½δ) = {f3(loss)}，梯度被截在 {signed(grad)}。同一个误差用 ½e² 算是 {f3(0.5 * e * e)}，Huber 少算了 {f3(0.5 * e * e - loss)}。</>}
        {" "}两段在 |e| = δ 处的值都是 ½δ² = {f3(0.5 * delta * delta)}，斜率都是 δ，所以曲线没有折角。δ 越大越像 MSE，越小越像 MAE。
      </Narr>
    </LossFrame>
  );
}

// ── Chapter 3.3: the three losses and their gradients side by side ─────────

const KINDS: { kind: RegressionLoss; label: string; color: string; formula: string; grad: string }[] = [
  { kind: "mse", label: "MSE", color: C.blue, formula: "e²", grad: "2e" },
  { kind: "mae", label: "MAE", color: C.orange, formula: "|e|", grad: "sign(e)" },
  { kind: "huber", label: "Huber（δ = 1）", color: C.purple, formula: "½e² 或 |e| − ½", grad: "clip(e, −1, 1)" },
];

export function RegressionCompareFigure() {
  const [e, setE] = useState(3);
  return (
    <LossFrame title="MSE、MAE、Huber：loss 曲线与梯度曲线" description="左图是 loss，右图是 loss 对预测值 ŷ 的梯度。拖动误差，三种 loss 在同一个误差上的取值列在下面。">
      <Slider label="误差 e = ŷ − y" min={-4} max={4} step={0.1} value={e} onChange={setE} display={signed(e, 1)} />
      <div className="viz-grid2">
        <Chart id="cmp-loss" label="三种 loss 的曲线" w={360} h={270} minWidth={260} xDomain={[-4, 4]} yDomain={[0, 8]} xTicks={ERR_TICKS} yTicks={[0, 2, 4, 6, 8]} xLabel="e" yLabel="loss">
          {(f) => (
            <>
              {KINDS.map((k) => <Line key={k.kind} f={f} points={sample((x) => regressionLoss(k.kind, x, 1), -4, 4, 240)} color={k.color} />)}
              <line x1={f.x(e)} y1={f.y1} x2={f.x(e)} y2={f.y0} stroke={C.sub} strokeWidth={1} strokeDasharray="3 3" />
              {KINDS.map((k) => <Dot key={k.kind} f={f} x={e} y={regressionLoss(k.kind, e, 1)} color={k.color} r={4} />)}
            </>
          )}
        </Chart>
        <Chart id="cmp-grad" label="三种 loss 的梯度曲线" w={360} h={270} minWidth={260} xDomain={[-4, 4]} yDomain={[-4, 4]} xTicks={ERR_TICKS} yTicks={[-4, -2, 0, 2, 4]} xLabel="e" yLabel="∂L/∂ŷ">
          {(f) => (
            <>
              <line x1={f.x0} y1={f.y(0)} x2={f.x1} y2={f.y(0)} stroke={C.sub} strokeWidth={1} />
              <Line f={f} points={sample((x) => regressionGrad("mse", x), -4, 4, 8)} color={C.blue} />
              <Line f={f} points={[[-4, -1], [0, -1]]} color={C.orange} />
              <Line f={f} points={[[0, 1], [4, 1]]} color={C.orange} />
              <Line f={f} points={[[-4, -1], [-1, -1], [1, 1], [4, 1]]} color={C.purple} dashed />
              <line x1={f.x(e)} y1={f.y1} x2={f.x(e)} y2={f.y0} stroke={C.sub} strokeWidth={1} strokeDasharray="3 3" />
              {KINDS.map((k) => <Dot key={k.kind} f={f} x={e} y={regressionGrad(k.kind, e, 1)} color={k.color} r={4} />)}
            </>
          )}
        </Chart>
      </div>
      <div className="loss-tablewrap">
        <table className="viz-table">
          <thead><tr><th>Loss</th><th>公式</th><th className="num">loss（e = {signed(e, 1)}）</th><th>∂L/∂ŷ</th><th className="num">梯度</th></tr></thead>
          <tbody>
            {KINDS.map((k) => (
              <tr key={k.kind}>
                <td><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: k.color, marginRight: 6 }} />{k.label}</td>
                <td className="viz-mono">{k.formula}</td>
                <td className="num">{f3(regressionLoss(k.kind, e, 1))}</td>
                <td className="viz-mono">{k.grad}</td>
                <td className="num">{signed(regressionGrad(k.kind, e, 1), 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Narr tone={Math.abs(e) > 1 ? "warn" : "good"}>
        {Math.abs(e) > 1
          ? <>|e| = {Math.abs(e).toFixed(1)} 是大误差：MSE 的梯度是 {signed(regressionGrad("mse", e), 1)}，随误差一直长；MAE 和 Huber 都截在 {signed(regressionGrad("mae", e), 0)}，这条样本拉模型的力气有上限。</>
          : <>|e| = {Math.abs(e).toFixed(1)} 是小误差：MAE 的梯度仍然是 {signed(regressionGrad("mae", e), 0)}，不会随着接近目标而变小；Huber 在这里和 MSE 一样随误差线性缩小（{signed(regressionGrad("huber", e, 1), 2)}），所以能稳稳停下。</>}
        {" "}右图里紫色虚线左右两段和橙线重合、中间一段是斜线：Huber 的梯度就是把 e 截断在 [−δ, δ]。
      </Narr>
    </LossFrame>
  );
}
