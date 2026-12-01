/* RMSNorm 的教学数据:一行 8 个数,平方和 32,mean = 4,r = 0.5。
   RmsNormViz(数学)和 KernelRunViz(线程)共用同一组数。 */
export const X = [4, 0, -2, 2, 2, 0, -2, 0];
export const W = [1, 1, 0.5, 2, 1, 1, 2, 1];

export const SQUARES = X.map((x) => x * x);
export const SUM = SQUARES.reduce((sum, value) => sum + value, 0);
export const MEAN = SUM / X.length;
export const R = 1 / Math.sqrt(MEAN);
export const SCALED = X.map((x) => x * R);
export const Y = SCALED.map((value, index) => value * W[index]);

/** -0 显示成 0,小数最多保留两位 */
export function fmt(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return String(rounded === 0 ? 0 : rounded);
}
