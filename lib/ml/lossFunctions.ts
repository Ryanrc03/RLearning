// Pure math behind the Loss Functions note (content/ml/training/loss-functions.mdx).
// Every number a figure on that page shows comes from a function in this file.
// Conventions: `e` is prediction − target; MSE is e² (gradient 2e), Huber keeps
// its usual ½e² inside the quadratic zone; logs are natural (nats).

export const sum = (xs: readonly number[]): number => xs.reduce((s, x) => s + x, 0);
export const mean = (xs: readonly number[]): number => (xs.length === 0 ? 0 : sum(xs) / xs.length);

// ── Regression losses, as functions of the error e = ŷ − y ─────────────────

export const squaredError = (e: number): number => e * e;
export const squaredErrorGrad = (e: number): number => 2 * e;

export const absoluteError = (e: number): number => Math.abs(e);
/** Subgradient of |e|: any value in [−1, 1] is valid at 0; we pick 0. */
export const absoluteErrorGrad = (e: number): number => Math.sign(e);

export function huber(e: number, delta: number): number {
  const a = Math.abs(e);
  return a <= delta ? 0.5 * e * e : delta * (a - 0.5 * delta);
}
export function huberGrad(e: number, delta: number): number {
  return Math.abs(e) <= delta ? e : delta * Math.sign(e);
}

export type RegressionLoss = "mse" | "mae" | "huber";

export function regressionLoss(kind: RegressionLoss, e: number, delta = 1): number {
  return kind === "mse" ? squaredError(e) : kind === "mae" ? absoluteError(e) : huber(e, delta);
}
export function regressionGrad(kind: RegressionLoss, e: number, delta = 1): number {
  return kind === "mse" ? squaredErrorGrad(e) : kind === "mae" ? absoluteErrorGrad(e) : huberGrad(e, delta);
}

/** Each sample's loss and its share of the batch total. */
export function lossShares(kind: RegressionLoss, targets: readonly number[], preds: readonly number[], delta = 1): { loss: number; share: number }[] {
  const losses = targets.map((t, i) => regressionLoss(kind, preds[i] - t, delta));
  const total = sum(losses);
  return losses.map((loss) => ({ loss, share: total === 0 ? 0 : loss / total }));
}

/** The watch-time example of the note: three ordinary samples and one outlier. */
export const WATCH_TIME = { targets: [10, 10, 10, 100], preds: [11, 12, 13, 10] } as const;

// ── A two-input linear neuron trained with squared error ───────────────────

export type Neuron = { w1: number; w2: number };
export const NEURON_X = [1, 1] as const;
export const NEURON_TARGET = 1;

export type NeuronPass = { pred: number; error: number; loss: number; dPred: number; dW1: number; dW2: number };

export function neuronPass(w: Neuron, x: readonly [number, number] = NEURON_X, target = NEURON_TARGET): NeuronPass {
  const pred = w.w1 * x[0] + w.w2 * x[1];
  const error = pred - target;
  const dPred = 2 * error;
  // Chain rule: ∂L/∂w_i = ∂L/∂ŷ · ∂ŷ/∂w_i = 2(ŷ − y) · x_i.
  return { pred, error, loss: error * error, dPred, dW1: dPred * x[0], dW2: dPred * x[1] };
}

export function neuronStep(w: Neuron, lr: number, x: readonly [number, number] = NEURON_X, target = NEURON_TARGET): Neuron {
  const g = neuronPass(w, x, target);
  return { w1: w.w1 - lr * g.dW1, w2: w.w2 - lr * g.dW2 };
}

// ── Gradient descent directly on the prediction ────────────────────────────

/** Predictions after 0 … steps updates of ŷ ← ŷ − lr · ∂L/∂ŷ. */
export function descend(kind: RegressionLoss, start: number, target: number, lr: number, steps: number, delta = 1): number[] {
  const out = [start];
  let p = start;
  for (let i = 0; i < steps; i++) {
    // Snap float dust to an exact hit, so sign(0) = 0 keeps the prediction there.
    const e = Math.abs(p - target) < 1e-9 ? 0 : p - target;
    p -= lr * regressionGrad(kind, e, delta);
    out.push(p);
  }
  return out;
}

// ── Probabilities ─────────────────────────────────────────────────────────

export const sigmoid = (z: number): number => (z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)));
export const logit = (p: number): number => Math.log(p / (1 - p));

const EPS = 1e-12;
const clampP = (p: number): number => Math.min(1 - EPS, Math.max(EPS, p));

/** Binary cross-entropy for one sample, p = P(y = 1). */
export function bce(p: number, y: 0 | 1): number {
  return y === 1 ? -Math.log(clampP(p)) : -Math.log(clampP(1 - p));
}
/** Probability the model gave to the true class. */
export const correctProb = (p: number, y: 0 | 1): number => (y === 1 ? p : 1 - p);

/** ∂/∂z of BCE(σ(z), y): the σ′ of the sigmoid cancels against the 1/p of the log. */
export const bceLogitGrad = (p: number, y: 0 | 1): number => p - y;
/** ∂/∂z of (σ(z) − y)²: the σ′ = p(1 − p) factor stays and vanishes at both ends. */
export const mseLogitGrad = (p: number, y: 0 | 1): number => 2 * (p - y) * p * (1 - p);

export function softmax(logits: readonly number[], temperature = 1): number[] {
  const scaled = logits.map((z) => z / temperature);
  const m = Math.max(...scaled);
  const ex = scaled.map((z) => Math.exp(z - m));
  const total = sum(ex);
  return ex.map((v) => v / total);
}

export const crossEntropy = (probs: readonly number[], target: number): number => -Math.log(clampP(probs[target]));

/** ∂CE/∂z_k = p_k − y_k: every class gets a gradient, not only the target. */
export const ceLogitGrad = (probs: readonly number[], target: number): number[] => probs.map((p, k) => p - (k === target ? 1 : 0));

export const entropy = (p: readonly number[]): number => -sum(p.map((x) => (x > 0 ? x * Math.log(x) : 0)));
export const crossEntropyDist = (p: readonly number[], q: readonly number[]): number => -sum(p.map((x, i) => (x > 0 ? x * Math.log(clampP(q[i])) : 0)));
export const klDiv = (p: readonly number[], q: readonly number[]): number => sum(p.map((x, i) => (x > 0 ? x * Math.log(x / clampP(q[i])) : 0)));

// ── Focal loss ────────────────────────────────────────────────────────────

/** FL(p_t) = −α (1 − p_t)^γ ln p_t; γ = 0 and α = 1 give cross-entropy back. */
export function focal(pt: number, gamma: number, alpha = 1): number {
  return -alpha * Math.pow(1 - pt, gamma) * Math.log(clampP(pt));
}

export type SampleGroup = { count: number; pt: number };
export const AD_CLICK = { easy: { count: 1000, pt: 0.99 }, hard: { count: 10, pt: 0.5 } } as const;

/** Total loss of each group and its share of the batch total. Loss share, not gradient share. */
export function focalShares(groups: readonly SampleGroup[], gamma: number): { total: number; share: number }[] {
  const totals = groups.map((g) => g.count * focal(g.pt, gamma));
  const all = sum(totals);
  return totals.map((total) => ({ total, share: all === 0 ? 0 : total / all }));
}

// ── InfoNCE ───────────────────────────────────────────────────────────────

export type InfoNce = { logits: number[]; probs: number[]; loss: number; grads: number[] };

/**
 * One anchor against its candidates: similarities / τ → softmax → −ln p(positive).
 * `grads` is ∂L/∂s_j = (p_j − y_j) / τ, the gradient on each raw similarity.
 */
export function infoNce(sims: readonly number[], positive: number, temperature: number): InfoNce {
  const logits = sims.map((s) => s / temperature);
  const probs = softmax(logits);
  return {
    logits,
    probs,
    loss: crossEntropy(probs, positive),
    grads: probs.map((p, j) => (p - (j === positive ? 1 : 0)) / temperature),
  };
}

export const CLIP_LABELS = ["Cat", "Dog", "Car"] as const;
/** Rows are images, columns are texts; the diagonal holds the matching pairs. */
export const CLIP_SIM: number[][] = [
  [0.7, 0.3, 0.1],
  [0.4, 0.8, 0.1],
  [0.1, 0.2, 0.9],
];

export type Symmetric = { rowProbs: number[][]; colProbs: number[][]; i2t: number; t2i: number; loss: number };

/** CLIP's symmetric loss: cross-entropy over rows (image → text) and over columns (text → image). */
export function symmetricInfoNce(sim: readonly (readonly number[])[], temperature: number): Symmetric {
  const n = sim.length;
  const rows = sim.map((row, i) => infoNce(row, i, temperature));
  const cols = Array.from({ length: n }, (_, j) => infoNce(sim.map((row) => row[j]), j, temperature));
  const i2t = mean(rows.map((r) => r.loss));
  const t2i = mean(cols.map((c) => c.loss));
  // colProbs[i][j]: probability text j gives to image i, laid out like the matrix.
  const colProbs = Array.from({ length: n }, (_, i) => cols.map((c) => c.probs[i]));
  return { rowProbs: rows.map((r) => r.probs), colProbs, i2t, t2i, loss: (i2t + t2i) / 2 };
}

// ── Next-token cross-entropy ───────────────────────────────────────────────

export const IGNORE_INDEX = -100;

/** logits[:, :-1] line up with input_ids[:, 1:]: position t predicts token t + 1. */
export function shiftForLm<T>(tokens: readonly T[]): { inputs: T[]; labels: T[] } {
  return { inputs: tokens.slice(0, -1), labels: tokens.slice(1) };
}

/** Labels for SFT: every target that belongs to the prompt (or padding) becomes −100. */
export function maskLabels(labels: readonly number[], keep: readonly boolean[]): number[] {
  return labels.map((id, i) => (keep[i] ? id : IGNORE_INDEX));
}

export type MaskedLoss = { total: number; count: number; mean: number };

/** What F.cross_entropy(..., ignore_index=-100) returns: the mean over the kept targets only. */
export function maskedMean(losses: readonly number[], keep: readonly boolean[]): MaskedLoss {
  const kept = losses.filter((_, i) => keep[i]);
  const total = sum(kept);
  return { total, count: kept.length, mean: kept.length === 0 ? 0 : total / kept.length };
}

export type LmToken = { text: string; role: "prompt" | "completion" };
export type LmTarget = { context: string[]; target: string; role: "prompt" | "completion"; loss: number };

/**
 * The note's example. The completion losses (0.21, 0.05, 1.30, 0.42) are the
 * note's teaching values; the two prompt-side losses are illustrative as well.
 */
export const LM_TOKENS: LmToken[] = [
  { text: "今天", role: "prompt" },
  { text: "天气", role: "prompt" },
  { text: "真", role: "prompt" },
  { text: "好", role: "completion" },
  { text: "，", role: "completion" },
  { text: "适合", role: "completion" },
  { text: "出门", role: "completion" },
];
export const LM_LOSSES = [2.4, 1.1, 0.21, 0.05, 1.3, 0.42] as const;

export function lmTargets(tokens: readonly LmToken[] = LM_TOKENS, losses: readonly number[] = LM_LOSSES): LmTarget[] {
  const { labels } = shiftForLm(tokens);
  return labels.map((tok, i) => ({ context: tokens.slice(0, i + 1).map((t) => t.text), target: tok.text, role: tok.role, loss: losses[i] }));
}

/** Which targets count: all of them in pre-training, only the completion in SFT. */
export function lmKeep(targets: readonly LmTarget[], mode: "pretrain" | "sft"): boolean[] {
  return targets.map((t) => mode === "pretrain" || t.role === "completion");
}
