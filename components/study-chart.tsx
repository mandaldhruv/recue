import type { Block } from "@/lib/schema";

const colors = ["#326b55", "#366caa", "#b96635", "#8052a1"];
const format = (number: number) => new Intl.NumberFormat("en", { maximumSignificantDigits: 4 }).format(number);

export function StudyChart({ block }: { block: Extract<Block, { type: "chart" }> }) {
  const { x, series, kind, title, description, xLabel, yLabel } = block;
  const bars = kind === "bar" || kind === "histogram";
  const numericX = !bars && x.every(value => typeof value === "number");
  const values = series.flatMap(item => item.values);
  let minY = Math.min(...values, ...(bars ? [0] : []));
  let maxY = Math.max(...values, ...(bars ? [0] : []));
  if (minY === maxY) { minY -= 1; maxY += 1; }
  const left = 72, right = 584, top = 20, bottom = 242;
  const height = bottom - top, width = right - left;
  const xNumbers = numericX ? x as number[] : [];
  const xMin = numericX ? Math.min(...xNumbers) : 0;
  const xMax = numericX ? Math.max(...xNumbers) : 0;
  const slot = width / x.length;
  const xAt = (index: number) => numericX
    ? left + (xMin === xMax ? width / 2 : (xNumbers[index] - xMin) / (xMax - xMin) * width)
    : left + slot * (index + 0.5);
  const yAt = (value: number) => bottom - (value - minY) / (maxY - minY) * height;
  const tickIndexes = x.map((_, index) => index).filter(index => index % Math.ceil(x.length / 6) === 0);
  const numericTicks = numericX ? (xMin === xMax ? [xMin] : Array.from({ length: 5 }, (_, index) => xMin + (xMax - xMin) * index / 4)) : [];
  const ticks = Array.from({ length: 5 }, (_, index) => minY + (maxY - minY) * index / 4);
  const barWidth = slot * (kind === "histogram" ? 1 : 0.77) / series.length;

  return <figure className="study-chart">
    <figcaption><strong>{title}</strong><span>{description}</span></figcaption>
    <div className="chart-scroll"><svg viewBox="0 0 610 300" role="img" aria-label={`${title}. ${description}`}>
      {ticks.map(tick => <g key={tick} className="chart-tick">
        <line x1={left} x2={right} y1={yAt(tick)} y2={yAt(tick)} />
        <text x={left - 8} y={yAt(tick) + 4} textAnchor="end">{format(tick)}</text>
      </g>)}
      <path className="chart-axis" d={`M ${left} ${top} V ${bottom} H ${right}`} />
      {bars && minY < 0 && maxY > 0 && <line className="chart-axis" x1={left} x2={right} y1={yAt(0)} y2={yAt(0)} />}
      {numericX ? numericTicks.map(tick => <text key={tick} className="chart-tick" x={left + (xMin === xMax ? width / 2 : (tick - xMin) / (xMax - xMin) * width)} y={bottom + 19} textAnchor="middle">{format(tick)}</text>) : tickIndexes.map(index => <text key={index} className="chart-tick" x={xAt(index)} y={bottom + 19} textAnchor="middle">{typeof x[index] === "number" ? format(x[index] as number) : x[index]}</text>)}
      <text className="chart-label" x={(left + right) / 2} y={292} textAnchor="middle">{xLabel}</text>
      <text className="chart-label" transform={`translate(15 ${(top + bottom) / 2}) rotate(-90)`} textAnchor="middle">{yLabel}</text>
      {series.map((item, seriesIndex) => <g key={seriesIndex} fill={colors[seriesIndex]}>
        {kind === "line" && <polyline fill="none" stroke={colors[seriesIndex]} strokeWidth="2.6" strokeLinejoin="round" points={item.values.map((value, index) => `${xAt(index)},${yAt(value)}`).join(" ")} />}
        {item.values.map((value, index) => bars
          ? <rect key={index} x={xAt(index) + (seriesIndex - series.length / 2) * barWidth} y={Math.min(yAt(value), yAt(0))} width={Math.max(1, barWidth - 1)} height={Math.abs(yAt(value) - yAt(0))} rx={kind === "histogram" ? 0 : 2}><title>{item.label}: {x[index]} — {format(value)}</title></rect>
          : <circle key={index} cx={xAt(index)} cy={yAt(value)} r={kind === "scatter" ? 4.7 : 3.1}><title>{item.label}: {x[index]} — {format(value)}</title></circle>)}
      </g>)}
    </svg></div>
    <div className="chart-legend">{series.map((item, index) => <span key={index}><i style={{ background: colors[index] }} />{item.label}</span>)}</div>
    <details className="chart-values"><summary>Data values</summary><div className="table-scroll"><table><thead><tr><th scope="col">{xLabel}</th>{series.map((item, index) => <th key={index} scope="col">{item.label}</th>)}</tr></thead><tbody>{x.map((label, index) => <tr key={index}><th scope="row">{label}</th>{series.map((item, seriesIndex) => <td key={seriesIndex}>{format(item.values[index])}</td>)}</tr>)}</tbody></table></div></details>
  </figure>;
}

export function StudyHeatmap({ block }: { block: Extract<Block, { type: "heatmap" }> }) {
  const min = Math.min(...block.values.flat()), max = Math.max(...block.values.flat());
  return <figure className="study-chart">
    <figcaption><strong>{block.title}</strong><span>{block.description}</span></figcaption>
    <div className="table-scroll heatmap"><table><thead><tr><th scope="col"> </th>{block.columnLabels.map((label, i) => <th key={i} scope="col">{label}</th>)}</tr></thead><tbody>{block.values.map((row, i) => <tr key={i}><th scope="row">{block.rowLabels[i]}</th>{row.map((value, j) => {
      const strength = min === max ? 0.5 : (value - min) / (max - min);
      return <td key={j} style={{ background: `rgba(36, 102, 78, ${0.1 + 0.86 * strength})`, color: strength > 0.48 ? "white" : "#183c30" }}>{format(value)}</td>;
    })}</tr>)}</tbody></table></div>
    <div className="heatmap-scale"><span>{format(min)}</span><i/><span>{format(max)}</span></div>
  </figure>;
}

export function StudyBoxplot({ block }: { block: Extract<Block, { type: "boxplot" }> }) {
  const [low, high] = block.whiskers;
  const [q1, median, q3] = block.quartiles;
  const values = [low, q1, median, q3, high, ...block.outliers];
  const min = Math.min(...values), max = Math.max(...values);
  const toX = (value: number) => 40 + (min === max ? 260 : (value - min) / (max - min) * 520);
  return <figure className="study-chart">
    <figcaption><strong>{block.title}</strong><span>{block.description}</span></figcaption>
    <div className="chart-scroll"><svg viewBox="0 0 600 135" role="img" aria-label={`${block.title}. ${block.description}`}>
      <path className="chart-axis" d={`M ${toX(low)} 48 H ${toX(high)} M ${toX(low)} 33 V 63 M ${toX(high)} 33 V 63`} />
      <rect x={toX(q1)} y="23" width={Math.max(1, toX(q3) - toX(q1))} height="50" rx="2" fill="#b9ddcb" stroke="#326b55" />
      <line x1={toX(median)} x2={toX(median)} y1="23" y2="73" stroke="#123d2d" strokeWidth="3" />
      {block.outliers.map((value, i) => <circle key={i} cx={toX(value)} cy="48" r="4" fill="#b96635"><title>Outlier: {format(value)}</title></circle>)}
      <path className="chart-axis" d="M 40 89 H 560" />
      {[min, max].filter((value, index, array) => array.indexOf(value) === index).map(value => <text key={value} className="chart-tick" x={toX(value)} y="105" textAnchor="middle">{format(value)}</text>)}
      <text className="chart-label" x="300" y="129" textAnchor="middle">{block.axisLabel}</text>
    </svg></div>
    <div className="chart-legend">{[["Lower whisker", low], ["Q1", q1], ["Median", median], ["Q3", q3], ["Upper whisker", high]].map(([label, value]) => <span key={label}>{label}: {format(value as number)}</span>)}{block.outliers.length > 0 && <span>Outliers: {block.outliers.map(format).join(", ")}</span>}</div>
  </figure>;
}
