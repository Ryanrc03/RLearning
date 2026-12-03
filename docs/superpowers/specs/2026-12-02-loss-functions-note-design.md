# Loss Functions note design

已按自治模式确定并实施（来源：owner 的 handoff「RLearning Handoff — Loss Functions」）。

- 页面：`content/ml/training/loss-functions.mdx`，slug `ml/training/loss-functions`，Training 一章的第 1 个节点（series order 1，其余三页顺延）。
- 结构按 handoff 的九章，不套用 500–800 字的短节点模板；每章按 Motivation → Formula → Limitation 写。
- 数学全部在 `lib/ml/lossFunctions.ts`，测试 `tests/loss-functions.test.ts` 固定了 handoff 里的每个数值例子。
- 图在 `components/visualization/ml/training/loss/`，共用 `kit.tsx`；颜色用 `.bah-note` 的 token 加 `.loss-note` 的红色，跟随系统深色模式。

| 组件 | 章节 | 内容 |
| --- | --- | --- |
| `NeuronLossFigure` | 1 | 双输入神经元，调 w₁、w₂ 或走一步梯度下降 |
| `MseCurveFigure` | 2 | MSE 抛物线、切线、误差 / loss / 梯度 |
| `OutlierShareFigure` | 2 | 观看时长例子，MSE / MAE / Huber 下异常样本的 loss 占比 |
| `DescentFigure` | 3 | target 10、起点 10.35，MSE 与 MAE 的梯度下降轨迹 |
| `HuberFigure` | 3 | 可调 δ 的 Huber，平方区与线性区 |
| `RegressionCompareFigure` | 3 | 三种 loss 的 loss 曲线与梯度曲线 |
| `CeVsMseFigure` | 4 | y = 1 时 MSE 与 CE 的 loss、对 logit 的梯度 |
| `BceFigure` | 4 | 切换 y，调 p，看 BCE |
| `MultiClassCeFigure` | 4 | 三分类 softmax + CE，梯度 p − y |
| `FocalFigure` | 5 | γ 滑块，CE 与 Focal 曲线，easy / hard 的 loss 占比 |
| `DualEncoderFigure` | 6 | 双塔结构与 3×3 矩阵，按行 / 按列 softmax |
| `InfoNceFigure` | 6 | τ 与三个 similarity，概率、loss、梯度 |
| `NextTokenLossFigure` | 7 | 逐位置 loss，pre-training / SFT mask，聚合 |
| `ShiftFigure` | 7 | logits 与 labels 的错位对齐 |
| `LossMapFigure` | 8 | loss 分类图 |
