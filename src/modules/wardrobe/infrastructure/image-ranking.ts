import sharp from "sharp";

const SIZE = 64;
const BORDER = 4;

/**
 * Scores how much a photo looks like a product shot: the item alone on a
 * plain, light background. Model and lifestyle photos have busy edges.
 * Returns a value between 0 and 1.
 */
export async function packshotScore(bytes: Uint8Array): Promise<number> {
  const { data } = await sharp(bytes)
    .flatten({ background: "#ffffff" })
    .resize(SIZE, SIZE, { fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const border: number[][] = [[], [], []];
  const centre: number[] = [];
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const offset = (y * SIZE + x) * 3;
      const onEdge =
        x < BORDER || y < BORDER || x >= SIZE - BORDER || y >= SIZE - BORDER;
      if (onEdge) {
        for (let channel = 0; channel < 3; channel += 1)
          border[channel]!.push(data[offset + channel]!);
      } else if (
        x > SIZE / 4 &&
        x < (SIZE * 3) / 4 &&
        y > SIZE / 4 &&
        y < (SIZE * 3) / 4
      ) {
        centre.push(
          (data[offset]! + data[offset + 1]! + data[offset + 2]!) / 3,
        );
      }
    }
  }

  const mean = (values: number[]) =>
    values.reduce((sum, value) => sum + value, 0) / values.length;
  const deviation = (values: number[]) => {
    const average = mean(values);
    return Math.sqrt(mean(values.map((value) => (value - average) ** 2)));
  };

  const borderDeviation = mean(border.map(deviation));
  const borderLight = mean(border.map(mean)) / 255;
  const uniformity = 1 - Math.min(borderDeviation / 40, 1);
  // An empty frame is not a product shot either.
  const hasSubject = Math.min(
    Math.abs(mean(centre) - borderLight * 255) / 30 + deviation(centre) / 30,
    1,
  );
  return (uniformity * 0.7 + borderLight * 0.3) * (0.5 + hasSubject / 2);
}
