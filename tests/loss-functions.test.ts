import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AD_CLICK,
  CLIP_SIM,
  IGNORE_INDEX,
  WATCH_TIME,
  absoluteErrorGrad,
  bce,
  bceLogitGrad,
  ceLogitGrad,
  crossEntropy,
  crossEntropyDist,
  descend,
  entropy,
  focal,
  focalShares,
  huber,
  huberGrad,
  infoNce,
  klDiv,
  lmKeep,
  lmTargets,
  logit,
  lossShares,
  maskLabels,
  maskedMean,
  mseLogitGrad,
  neuronPass,
  neuronStep,
  shiftForLm,
  sigmoid,
  softmax,
  squaredError,
  sum,
  symmetricInfoNce,
} from "@/lib/ml/lossFunctions";

const close = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≉ ${b}`);

test("the neuron example: prediction 0.3 → loss 0.49, prediction 0.7 → loss 0.09", () => {
  const before = neuronPass({ w1: 0.1, w2: 0.2 });
  close(before.pred, 0.3);
  close(before.loss, 0.49);
  close(before.dW1, -1.4);
  const after = neuronPass({ w1: 0.3, w2: 0.4 });
  close(after.pred, 0.7);
  close(after.loss, 0.09);
  // One step with lr 0.1 moves both weights against the gradient and lowers the loss.
  const stepped = neuronStep({ w1: 0.1, w2: 0.2 }, 0.1);
  close(stepped.w1, 0.24);
  close(stepped.w2, 0.34);
  assert.ok(neuronPass(stepped).loss < before.loss);
});

test("signed errors cancel, squared errors do not", () => {
  const errors = [8 - 10, 12 - 10];
  close(sum(errors), 0);
  close(sum(errors.map(squaredError)) / 2, 4);
});

test("watch-time example: the outlier owns 99.8% of the MSE, less under MAE and Huber", () => {
  const mse = lossShares("mse", WATCH_TIME.targets, WATCH_TIME.preds);
  assert.deepEqual(mse.map((s) => s.loss), [1, 4, 9, 8100]);
  close(mse[3].share, 8100 / 8114);
  const mae = lossShares("mae", WATCH_TIME.targets, WATCH_TIME.preds);
  assert.deepEqual(mae.map((s) => s.loss), [1, 2, 3, 90]);
  close(mae[3].share, 90 / 96);
  const hub = lossShares("huber", WATCH_TIME.targets, WATCH_TIME.preds, 1);
  assert.deepEqual(hub.map((s) => s.loss), [0.5, 1.5, 2.5, 89.5]);
});

test("Huber is quadratic inside δ, linear outside, with a continuous first derivative", () => {
  close(huber(0.5, 1), 0.125);
  close(huber(3, 1), 2.5);
  close(huber(-3, 2), 4);
  for (const delta of [0.5, 1, 2]) {
    close(huber(delta - 1e-7, delta), huber(delta + 1e-7, delta), 1e-6);
    close(huberGrad(delta - 1e-7, delta), huberGrad(delta + 1e-7, delta), 1e-6);
    close(huberGrad(-10, delta), -delta);
  }
  assert.equal(absoluteErrorGrad(0), 0);
  assert.equal(absoluteErrorGrad(-0.2), -1);
});

test("gradient descent from 10.35: MSE shrinks geometrically, MAE ends up bouncing ±0.05", () => {
  const mse = descend("mse", 10.35, 10, 0.1, 20);
  close(mse[1], 10.28);
  close(mse[20] - 10, 0.35 * Math.pow(0.8, 20));
  const mae = descend("mae", 10.35, 10, 0.1, 20);
  close(mae[3], 10.05);
  close(mae[4], 9.95);
  close(mae[19], 10.05, 1e-9);
  close(mae[20], 9.95, 1e-9);
});

test("MSE vs CE table for a positive sample", () => {
  const rows: [number, number, number][] = [
    [0.99, 0.0001, 0.01],
    [0.9, 0.01, 0.105],
    [0.5, 0.25, 0.693],
    [0.1, 0.81, 2.303],
    [0.01, 0.9801, 4.605],
    [0.001, 0.998001, 6.908],
  ];
  for (const [p, mse, ce] of rows) {
    close(squaredError(p - 1), mse, 1e-9);
    close(bce(p, 1), ce, 6e-4);
  }
});

test("logit gradients at y = 1, p = 0.001: MSE is saturated, BCE is not", () => {
  close(mseLogitGrad(0.001, 1), -0.001996002, 1e-9);
  close(bceLogitGrad(0.001, 1), -0.999);
  // Finite-difference check of both closed forms.
  const z = logit(0.3);
  const h = 1e-6;
  close((bce(sigmoid(z + h), 1) - bce(sigmoid(z - h), 1)) / (2 * h), bceLogitGrad(0.3, 1), 1e-6);
  close((squaredError(sigmoid(z + h) - 1) - squaredError(sigmoid(z - h) - 1)) / (2 * h), mseLogitGrad(0.3, 1), 1e-6);
  close(bce(0.2, 0), -Math.log(0.8));
});

test("three-class example: loss −ln 0.7, gradient p − y touches every class", () => {
  const probs = [0.1, 0.7, 0.2];
  close(crossEntropy(probs, 1), 0.356675, 1e-6);
  const g = ceLogitGrad(probs, 1);
  close(g[0], 0.1);
  close(g[1], -0.3);
  close(g[2], 0.2);
  close(sum(g), 0);
  const sm = softmax(probs.map(Math.log));
  probs.forEach((p, i) => close(sm[i], p));
});

test("cross-entropy = entropy + KL", () => {
  const p = [0.2, 0.5, 0.3];
  const q = [0.1, 0.7, 0.2];
  close(crossEntropyDist(p, q), entropy(p) + klDiv(p, q));
  // With a one-hot target the entropy is 0, so CE equals KL.
  close(crossEntropyDist([0, 1, 0], q), klDiv([0, 1, 0], q));
  close(entropy([0, 1, 0]), 0);
});

test("focal loss: γ = 0 is cross-entropy; the ad-click shares match the note", () => {
  close(focal(0.3, 0), -Math.log(0.3));
  close(focal(0.9, 2) / focal(0.9, 0), 0.01);
  const groups = [AD_CLICK.easy, AD_CLICK.hard];
  const ce = focalShares(groups, 0);
  close(ce[0].share, 0.592, 5e-4);
  close(ce[1].share, 0.408, 5e-4);
  const fl = focalShares(groups, 2);
  close(fl[0].share, 0.00058, 5e-6);
  close(fl[1].share, 0.99942, 5e-6);
});

test("InfoNCE is cross-entropy over candidates; temperature sharpens it", () => {
  const sims = [0.4, 0.8, 0.1];
  const warm = infoNce(sims, 1, 1);
  close(warm.probs[1], Math.exp(0.8) / (Math.exp(0.4) + Math.exp(0.8) + Math.exp(0.1)));
  close(warm.loss, -Math.log(warm.probs[1]));
  const cold = infoNce(sims, 1, 0.07);
  assert.ok(cold.probs[1] > 0.99);
  assert.ok(cold.loss < warm.loss);
  // Gradients on the similarities sum to zero; the positive is pulled up, the hard negative pushed hardest.
  const g = infoNce(sims, 1, 0.5).grads;
  close(sum(g), 0);
  assert.ok(g[1] < 0 && g[0] > g[2] && g[2] > 0);
  // Finite difference on the positive similarity.
  const h = 1e-6;
  const fd = (infoNce([0.4, 0.8 + h, 0.1], 1, 0.5).loss - infoNce([0.4, 0.8 - h, 0.1], 1, 0.5).loss) / (2 * h);
  close(fd, g[1], 1e-6);
});

test("symmetric loss averages the row and column cross-entropies", () => {
  const s = symmetricInfoNce(CLIP_SIM, 0.1);
  for (const row of s.rowProbs) close(sum(row), 1);
  for (let j = 0; j < 3; j++) close(sum(s.colProbs.map((row) => row[j])), 1);
  close(s.loss, (s.i2t + s.t2i) / 2);
  close(s.rowProbs[1][1], infoNce(CLIP_SIM[1], 1, 0.1).probs[1]);
  assert.notEqual(s.i2t.toFixed(6), s.t2i.toFixed(6));
});

test("next-token loss: shift, mask and the 0.495 mean", () => {
  const { inputs, labels } = shiftForLm(["I", "love", "machine", "learning", "EOS"]);
  assert.deepEqual(inputs, ["I", "love", "machine", "learning"]);
  assert.deepEqual(labels, ["love", "machine", "learning", "EOS"]);
  const targets = lmTargets();
  assert.equal(targets.length, 6);
  assert.deepEqual(targets[2].context, ["今天", "天气", "真"]);
  assert.equal(targets[2].target, "好");
  const sft = maskedMean(targets.map((t) => t.loss), lmKeep(targets, "sft"));
  assert.equal(sft.count, 4);
  close(sft.mean, 0.495);
  const pre = maskedMean(targets.map((t) => t.loss), lmKeep(targets, "pretrain"));
  assert.equal(pre.count, 6);
  close(pre.mean, (2.4 + 1.1 + 0.21 + 0.05 + 1.3 + 0.42) / 6);
  assert.deepEqual(maskLabels([5, 6, 7], [false, true, true]), [IGNORE_INDEX, 6, 7]);
  assert.equal(maskedMean([1, 2], [false, false]).mean, 0);
});
