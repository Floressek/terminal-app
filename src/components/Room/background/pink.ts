const SEAM = 0.5;

/** As loud as white noise. */
export function level(data: Float32Array) {
  const power = data.reduce((sum, value) => sum + value ** 2, 0) / data.length;
  const gain = 1 / Math.sqrt(3 * power);
  data.forEach((value, i) => (data[i] = value * gain));
}

/** Softer than white noise. Its end runs into its start, so the loop has no seam. */
export default function pink(data: Float32Array, rate: number) {
  const seam = Math.floor(rate * SEAM);
  const slow = [
    { keep: 0.99886, add: 0.0555179, value: 0 },
    { keep: 0.99332, add: 0.0750759, value: 0 },
    { keep: 0.969, add: 0.153852, value: 0 },
    { keep: 0.8665, add: 0.3104856, value: 0 },
    { keep: 0.55, add: 0.5329522, value: 0 },
  ];
  const next = () => {
    const white = Math.random() * 2 - 1;
    let sum = white * 0.65;
    for (const part of slow) {
      part.value = part.keep * part.value + part.add * white;
      sum += part.value;
    }
    return sum;
  };
  for (let i = 0; i < data.length; i++) data[i] = next();
  for (let i = 0; i < seam; i++) {
    const t = i / seam;
    data[i] = (data[i] ?? 0) * Math.sqrt(t) + next() * Math.sqrt(1 - t);
  }
  level(data);
}
