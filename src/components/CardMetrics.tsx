import "./card-metrics.css";

export function CardMetrics({score, enhancement}: {score: number; enhancement: number | ""}) {
  return <span className="card-metrics">
    <span className="card-score" title="선수 점수">{score.toFixed(1)}</span>
    <span className="card-enhancement" title={enhancement === "" ? "강화 미입력" : "강화 단계"}>
      {enhancement === "" ? "—" : `+${enhancement}`}
    </span>
  </span>;
}
