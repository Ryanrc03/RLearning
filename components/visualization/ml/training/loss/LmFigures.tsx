"use client";

import { useState } from "react";
import Tabs from "@/components/visualization/ml/primitives/Tabs";
import { LM_TOKENS, lmKeep, lmTargets, maskedMean, shiftForLm } from "@/lib/ml/lossFunctions";
import { C, Legend, LossFrame, Narr, Stats, f2, f3 } from "./kit";

// ── Chapter 7.2 / 7.4: per-token loss under a causal Transformer ───────────

type LmMode = "pretrain" | "sft";
const LM_TABS: { key: LmMode; label: string }[] = [
  { key: "sft", label: "SFT：只算 completion" },
  { key: "pretrain", label: "Pre-training：所有 target 都算" },
];
const COL = { x: 74, step: 103, w: 90 };
const TARGETS = lmTargets();
const INPUTS = shiftForLm(LM_TOKENS).inputs;

export function NextTokenLossFigure() {
  const [mode, setMode] = useState<LmMode>("sft");
  const [sel, setSel] = useState(4);
  const keep = lmKeep(TARGETS, mode);
  const agg = maskedMean(TARGETS.map((t) => t.loss), keep);
  const cur = TARGETS[sel];
  const cx = (i: number) => COL.x + i * COL.step;
  const mid = (i: number) => cx(i) + COL.w / 2;
  const roleFill = (role: "prompt" | "completion") => (role === "prompt" ? C.blueFill : C.orangeFill);
  const roleStroke = (role: "prompt" | "completion") => (role === "prompt" ? C.blue : C.orange);
  return (
    <LossFrame title="Next-token loss：每个位置预测下一个 token，再把有效位置的 loss 聚合" description="Prompt「今天天气真」，completion「好，适合出门」，按教学用的简化分词。点一个位置看它能看到哪些 token；切换模式看哪些位置的 loss 被算进去。" footnote="每个位置的 CE 数值是示意值；有效位置数、求和、平均和 p = e^(−loss) 由它们算出。">
      <div className="viz-controls">
        <Tabs options={LM_TABS} value={mode} onChange={setMode} ariaLabel="训练阶段" />
      </div>
      <div className="viz-scroll">
        <svg viewBox="0 0 700 338" role="img" aria-label={`Causal Transformer 逐位置预测下一个 token，${agg.count} 个有效位置，平均 loss ${f3(agg.mean)}`} style={{ minWidth: 620 }}>
          <defs>
            <marker id="nt-ink" viewBox="0 0 6 6" refX={5} refY={3} markerWidth={6} markerHeight={6} orient="auto"><path d="M0 0 L6 3 L0 6 z" fill={C.sub} /></marker>
          </defs>
          {/* aggregate */}
          <rect x={210} y={10} width={280} height={36} rx={6} fill={C.greenFill} stroke={C.green} strokeWidth={1.6} />
          <text x={350} y={33} fontSize={12} fontWeight={600} textAnchor="middle" fill={C.ink}>mean over {agg.count} valid tokens = <tspan className="mono">{f3(agg.mean)}</tspan></text>
          {TARGETS.map((t, i) => keep[i] && <path key={i} d={`M${mid(i)} 76 L${mid(i)} 62 L350 62 L350 48`} fill="none" stroke={C.green} strokeWidth={1.1} opacity={0.8} />)}
          <text x={8} y={97} fontSize={10} fill={C.sub}>CE loss</text>
          <text x={8} y={149} fontSize={10} fill={C.sub}>target</text>
          <text x={8} y={290} fontSize={10} fill={C.sub}>input</text>
          {/* transformer */}
          <rect x={COL.x - 8} y={196} width={COL.step * 5 + COL.w + 16} height={44} rx={8} fill={C.blueFill} stroke={C.blue} strokeWidth={1.6} />
          <text x={mid(2) + COL.step / 2} y={223} fontSize={12} fontWeight={600} textAnchor="middle" fill={C.ink}>Causal Transformer · 所有位置共享同一组参数 θ</text>
          {TARGETS.map((t, i) => {
            const counted = keep[i];
            const inContext = i <= sel;
            const isSel = i === sel;
            const select = () => setSel(i);
            return (
              <g key={i} className="loss-click" role="button" tabIndex={0} aria-label={`位置 ${i}：预测 ${t.target}`} aria-pressed={isSel} onClick={select} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(); } }}>
                {/* input token */}
                <rect x={cx(i)} y={270} width={COL.w} height={32} rx={6} fill={roleFill(INPUTS[i].role)} stroke={roleStroke(INPUTS[i].role)} strokeWidth={inContext ? 2.2 : 1.2} opacity={inContext ? 1 : 0.3} />
                <text x={mid(i)} y={291} fontSize={13} fontWeight={600} textAnchor="middle" fill={C.ink} opacity={inContext ? 1 : 0.35}>{INPUTS[i].text}</text>
                <text x={mid(i)} y={318} fontSize={9.5} textAnchor="middle" fill={C.sub}>pos {i} · {INPUTS[i].role}</text>
                <path d={`M${mid(i)} 270 L${mid(i)} 244`} stroke={C.sub} strokeWidth={1.3} fill="none" markerEnd="url(#nt-ink)" opacity={inContext ? 1 : 0.3} />
                {/* predicted target */}
                <path d={`M${mid(i)} 196 L${mid(i)} 164`} stroke={C.sub} strokeWidth={1.3} fill="none" markerEnd="url(#nt-ink)" opacity={isSel ? 1 : 0.45} />
                <rect x={cx(i)} y={130} width={COL.w} height={30} rx={6} fill={C.yellowFill} stroke={isSel ? C.ink : C.yellow} strokeWidth={isSel ? 2.2 : 1.2} />
                <text x={mid(i)} y={150} fontSize={13} fontWeight={600} textAnchor="middle" fill={C.ink}>{t.target}</text>
                {/* loss chip */}
                <path d={`M${mid(i)} 130 L${mid(i)} 110`} stroke={counted ? C.green : C.grey} strokeWidth={1.2} strokeDasharray={counted ? undefined : "3 3"} fill="none" />
                <rect x={cx(i) + 10} y={78} width={COL.w - 20} height={30} rx={6} fill={counted ? C.greenFill : C.surface} stroke={counted ? C.green : C.grey} strokeWidth={isSel ? 2.2 : 1.2} strokeDasharray={counted ? undefined : "4 3"} />
                <text x={mid(i)} y={98} fontSize={12} fontWeight={600} textAnchor="middle" fill={counted ? C.ink : C.sub} className="mono">{counted ? f2(t.loss) : "−100"}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <Legend items={[{ color: C.blueFill, label: "prompt token" }, { color: C.orangeFill, label: "completion token" }, { color: C.greenFill, label: "算进 loss 的位置" }, { color: C.grey, label: "label = −100，不算", dashed: true }]} />
      <div className="loss-gap">
        <Stats items={[
          { k: "有效 target 数", v: agg.count },
          { k: "loss 之和", v: f2(agg.total) },
          { k: "Mean loss", v: f3(agg.mean), color: C.green },
          { k: `选中「${cur.target}」：p = e^(−loss)`, v: f3(Math.exp(-cur.loss)) },
        ]} />
      </div>
      <Narr tone={keep[sel] ? "good" : "warn"}>
        位置 {sel} 的输入是「{cur.context[cur.context.length - 1]}」，但因为 causal mask，它实际读到的是整段前缀「{cur.context.join("")}」，任务是在整个 vocabulary 上做一次分类，正确答案是「{cur.target}」。这个位置的 CE 是 {f2(cur.loss)}，等价于模型给「{cur.target}」的概率是 e^(−{f2(cur.loss)}) = {f3(Math.exp(-cur.loss))}。
        {keep[sel]
          ? <> 它算进 loss：{mode === "sft" ? "四个 completion 位置" : "六个位置"}的 CE 相加得 {f2(agg.total)}，除以 {agg.count} 得 {f3(agg.mean)}，对这一个标量做一次 backward。</>
          : <> SFT 模式下它的 target 属于 prompt，label 被改成 −100，这一格不产生 loss；但「{cur.context.join("")}」仍然是后面每个 completion 位置的上下文，梯度会经由 attention 流回这些 prompt token 的表示。</>}
      </Narr>
    </LossFrame>
  );
}

// ── Chapter 7.3: shifting logits and labels ────────────────────────────────

const SHIFT_TOKENS = ["I", "love", "machine", "learning", "EOS"];
const SHIFTED = shiftForLm(SHIFT_TOKENS);
type ShiftFocus = "none" | "logits" | "labels";

export function ShiftFigure() {
  const [focus, setFocus] = useState<ShiftFocus>("none");
  const n = SHIFT_TOKENS.length;
  const x = (i: number) => 150 + i * 104;
  const w = 92;
  const dim = (on: boolean) => (focus === "none" || on ? 1 : 0.28);
  return (
    <LossFrame title="Logits 与 Labels 的错位对齐" description="模型在每个位置都输出一组 logits，位置 t 的 logits 预测的是位置 t + 1 的 token。所以 logits 去掉最后一位，labels 去掉第一位，两者才能一一对上。">
      <div className="viz-controls">
        <button type="button" className={`viz-btn${focus === "logits" ? " is-on" : ""}`} onClick={() => setFocus("logits")}>logits[:, :-1]：丢掉最后一位</button>
        <button type="button" className={`viz-btn${focus === "labels" ? " is-on" : ""}`} onClick={() => setFocus("labels")}>input_ids[:, 1:]：丢掉第一位</button>
        <button type="button" className="viz-btn" onClick={() => setFocus("none")}>重置</button>
      </div>
      <div className="viz-scroll">
        <svg viewBox="0 0 690 262" role="img" aria-label="input_ids、logits 与 labels 的对齐方式" style={{ minWidth: 600 }}>
          <defs>
            <marker id="sh-ink" viewBox="0 0 6 6" refX={5} refY={3} markerWidth={6} markerHeight={6} orient="auto"><path d="M0 0 L6 3 L0 6 z" fill={C.sub} /></marker>
          </defs>
          <text x={10} y={38} fontSize={11} fontWeight={600} fill={C.ink}>input_ids</text>
          <text x={10} y={52} fontSize={9.5} fill={C.sub}>(seq_len = {n})</text>
          <text x={10} y={124} fontSize={11} fontWeight={600} fill={C.ink}>logits</text>
          <text x={10} y={138} fontSize={9.5} fill={C.sub}>每格 vocab_size 维</text>
          <text x={10} y={210} fontSize={11} fontWeight={600} fill={C.ink}>labels</text>
          <text x={10} y={224} fontSize={9.5} fill={C.sub}>= input_ids[:, 1:]</text>
          {SHIFT_TOKENS.map((tok, i) => {
            const droppedLabel = i === 0;
            const droppedLogit = i === n - 1;
            return (
              <g key={i}>
                {/* input row */}
                <g opacity={dim(focus === "labels" || focus === "logits")}>
                  <rect x={x(i)} y={22} width={w} height={34} rx={6} fill={C.yellowFill} stroke={focus === "labels" && droppedLabel ? C.red : C.yellow} strokeWidth={focus === "labels" && droppedLabel ? 2.2 : 1.2} strokeDasharray={focus === "labels" && droppedLabel ? "4 3" : undefined} />
                  <text x={x(i) + w / 2} y={44} fontSize={12.5} fontWeight={600} textAnchor="middle" fill={C.ink}>{tok}</text>
                  <text x={x(i) + w / 2} y={16} fontSize={9.5} textAnchor="middle" fill={C.sub}>pos {i}</text>
                </g>
                <path d={`M${x(i) + w / 2} 56 L${x(i) + w / 2} 100`} stroke={C.sub} strokeWidth={1.2} fill="none" markerEnd="url(#sh-ink)" opacity={dim(focus === "logits") * (droppedLogit ? 0.5 : 1)} />
                {/* logits row */}
                <g opacity={dim(focus === "logits")}>
                  <rect x={x(i)} y={104} width={w} height={40} rx={6} fill={droppedLogit ? C.surface : C.blueFill} stroke={droppedLogit ? C.grey : C.blue} strokeWidth={focus === "logits" && droppedLogit ? 2.2 : 1.3} strokeDasharray={droppedLogit ? "4 3" : undefined} />
                  <text x={x(i) + w / 2} y={121} fontSize={10.5} fontWeight={600} textAnchor="middle" fill={C.ink}>logits[{i}]</text>
                  <text x={x(i) + w / 2} y={136} fontSize={9.5} textAnchor="middle" fill={C.sub}>{droppedLogit ? "没有下一个 token" : `预测 pos ${i + 1}`}</text>
                </g>
                {/* label row */}
                {!droppedLogit && (
                  <g opacity={dim(focus === "labels")}>
                    <path d={`M${x(i) + w / 2} 190 L${x(i) + w / 2} 148`} stroke={C.green} strokeWidth={1.2} fill="none" />
                    <text x={x(i) + w / 2 + 6} y={172} fontSize={9.5} fill={C.green}>CE</text>
                    <rect x={x(i)} y={190} width={w} height={40} rx={6} fill={C.greenFill} stroke={C.green} strokeWidth={1.3} />
                    <text x={x(i) + w / 2} y={207} fontSize={12.5} fontWeight={600} textAnchor="middle" fill={C.ink}>{SHIFTED.labels[i]}</text>
                    <text x={x(i) + w / 2} y={222} fontSize={9.5} textAnchor="middle" fill={C.sub}>= input_ids[{i + 1}]</text>
                  </g>
                )}
              </g>
            );
          })}
          <text x={x(n - 1) + w / 2} y={214} fontSize={10} textAnchor="middle" fill={C.sub} opacity={dim(false)}>（无 label）</text>
          <text x={x(0)} y={252} fontSize={10.5} fill={C.sub}>对齐之后：logits 的 shape 是 (batch_size, {n - 1}, vocab_size)，labels 的 shape 是 (batch_size, {n - 1})。</text>
        </svg>
      </div>
      <Legend items={[{ color: C.yellowFill, label: "token id" }, { color: C.blueFill, label: "参与 loss 的 logits" }, { color: C.greenFill, label: "label（正确的下一个 token）" }, { color: C.grey, label: "被丢弃", dashed: true }]} />
      <Narr tone={focus === "logits" ? "warn" : focus === "labels" ? "good" : undefined}>
        {focus === "none" && <>序列有 {n} 个 token，模型输出 {n} 组 logits，但只有前 {n - 1} 组有答案可对：{SHIFTED.inputs.map((t, i) => `${t} → ${SHIFTED.labels[i]}`).join("，")}。</>}
        {focus === "logits" && <>最后一个位置（EOS）也会输出 logits，可是序列到此为止，没有「下一个 token」给它当答案，所以 <code>logits[:, :-1, :]</code> 把这一格切掉，留下 {n - 1} 组。</>}
        {focus === "labels" && <>labels 就是 input_ids 自己往左挪一位。第一个 token「{SHIFT_TOKENS[0]}」前面没有任何上下文，没有哪个位置负责预测它，所以 <code>input_ids[:, 1:]</code> 把它切掉，留下 {SHIFTED.labels.join("、")} 这 {n - 1} 个 label。</>}
      </Narr>
    </LossFrame>
  );
}

// ── Chapter 8: the map ─────────────────────────────────────────────────────

type MapFocus = "none" | "reg" | "prob";
const REG_LEAVES = [
  { name: "MSE", says: "误差平方，大误差罚得更重" },
  { name: "MAE", says: "误差绝对值，梯度大小恒定" },
  { name: "Huber Loss", says: "小误差平方，大误差线性" },
];
const PROB_LEAVES = [
  { name: "Binary CE", says: "两类：−ln(正确类别概率)" },
  { name: "Multi-class CE", says: "K 类：softmax 后取 −ln pᵧ" },
  { name: "Focal Loss", says: "给 CE 乘 (1 − pₜ)^γ，压低简单样本" },
  { name: "InfoNCE", says: "类别 = batch 里的候选样本" },
  { name: "Next-Token CE", says: "类别 = 整个 vocabulary，逐位置算" },
];

export function LossMapFigure() {
  const [focus, setFocus] = useState<MapFocus>("none");
  const op = (side: "reg" | "prob") => (focus === "none" || focus === side ? 1 : 0.28);
  const regY = (i: number) => 22 + i * 40;
  const probY = (i: number) => 156 + i * 40;
  const leafH = 30;
  return (
    <LossFrame title="Loss Function Map" description="两条主干：一条衡量数值差多少，一条衡量给正确答案的概率有多低。后一条上的五个 loss 都是 Cross-Entropy，差别只在「类别」是什么、要不要重新加权。">
      <div className="viz-controls">
        <button type="button" className={`viz-btn${focus === "reg" ? " is-on" : ""}`} onClick={() => setFocus("reg")}>看 Regression 一支</button>
        <button type="button" className={`viz-btn${focus === "prob" ? " is-on" : ""}`} onClick={() => setFocus("prob")}>看 Probability-based 一支</button>
        <button type="button" className="viz-btn" onClick={() => setFocus("none")}>重置</button>
      </div>
      <div className="viz-scroll">
        <svg viewBox="0 0 700 356" role="img" aria-label="损失函数分类图" style={{ minWidth: 620 }}>
          <rect x={8} y={150} width={104} height={44} rx={8} fill={C.surface} stroke={C.ink} strokeWidth={1.6} />
          <text x={60} y={177} fontSize={12} fontWeight={700} textAnchor="middle" fill={C.ink}>Loss Functions</text>
          {/* regression branch */}
          <g opacity={op("reg")} className="bah-fade">
            <path d="M112 164 C130 164 126 77 146 77" fill="none" stroke={C.blue} strokeWidth={1.5} />
            <rect x={146} y={56} width={116} height={42} rx={8} fill={C.blueFill} stroke={C.blue} strokeWidth={focus === "reg" ? 2.2 : 1.5} />
            <text x={204} y={74} fontSize={12} fontWeight={600} textAnchor="middle" fill={C.ink}>Regression</text>
            <text x={204} y={89} fontSize={9.5} textAnchor="middle" fill={C.sub}>数值差多少</text>
            {REG_LEAVES.map((leaf, i) => (
              <g key={leaf.name}>
                <path d={`M262 77 C300 77 300 ${regY(i) + leafH / 2} 336 ${regY(i) + leafH / 2}`} fill="none" stroke={C.blue} strokeWidth={1.2} />
                <rect x={336} y={regY(i)} width={118} height={leafH} rx={6} fill={C.blueFill} stroke={C.blue} strokeWidth={1.2} />
                <text x={395} y={regY(i) + 19} fontSize={11.5} fontWeight={600} textAnchor="middle" fill={C.ink}>{leaf.name}</text>
                <text x={464} y={regY(i) + 19} fontSize={10.5} fill={C.sub}>{leaf.says}</text>
              </g>
            ))}
          </g>
          {/* probability branch */}
          <g opacity={op("prob")} className="bah-fade">
            <path d="M112 180 C130 180 126 251 146 251" fill="none" stroke={C.orange} strokeWidth={1.5} />
            <rect x={146} y={230} width={116} height={42} rx={8} fill={C.orangeFill} stroke={C.orange} strokeWidth={focus === "prob" ? 2.2 : 1.5} />
            <text x={204} y={248} fontSize={11.5} fontWeight={600} textAnchor="middle" fill={C.ink}>Probability-based</text>
            <text x={204} y={263} fontSize={9.5} textAnchor="middle" fill={C.sub}>正确答案的概率多低</text>
            <path d="M262 251 L276 251" fill="none" stroke={C.orange} strokeWidth={1.5} />
            <rect x={276} y={236} width={40} height={30} rx={6} fill={C.orangeFill} stroke={C.orange} strokeWidth={1.5} />
            <text x={296} y={255} fontSize={11.5} fontWeight={700} textAnchor="middle" fill={C.ink}>CE</text>
            {PROB_LEAVES.map((leaf, i) => (
              <g key={leaf.name}>
                <path d={`M316 251 C328 251 324 ${probY(i) + leafH / 2} 336 ${probY(i) + leafH / 2}`} fill="none" stroke={C.orange} strokeWidth={1.2} />
                <rect x={336} y={probY(i)} width={118} height={leafH} rx={6} fill={C.orangeFill} stroke={C.orange} strokeWidth={1.2} />
                <text x={395} y={probY(i) + 19} fontSize={11.5} fontWeight={600} textAnchor="middle" fill={C.ink}>{leaf.name}</text>
                <text x={464} y={probY(i) + 19} fontSize={10.5} fill={C.sub}>{leaf.says}</text>
              </g>
            ))}
          </g>
        </svg>
      </div>
      <Narr tone={focus === "reg" ? "warn" : focus === "prob" ? "good" : undefined}>
        {focus === "none" && <>选 loss 的第一步是看模型输出什么：输出一个数，走上面一支；输出一组概率，走下面一支。</>}
        {focus === "reg" && <>Regression 一支的三个 loss 都是误差 e = ŷ − y 的函数，区别只在对大误差的态度：MSE 平方放大，MAE 一视同仁，Huber 在 δ 处从前者切到后者。选哪个取决于数据里的大误差是「必须修的错」还是「该忽略的噪声」。</>}
        {focus === "prob" && <>Probability-based 一支只有一个公式 −ln p(正确答案)。Binary / Multi-class 是固定类别；Focal 给它乘一个随 pₜ 变化的权重；InfoNCE 把 batch 里的候选当类别；Next-Token CE 把 vocabulary 当类别、在每个位置各算一次。</>}
      </Narr>
    </LossFrame>
  );
}
