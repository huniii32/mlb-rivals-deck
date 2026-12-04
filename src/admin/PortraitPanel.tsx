import {lazy, Suspense, useState} from "react";
import Gallery from "../components/portraits/Gallery";
import samples from "../data/portraitSamples.json";
import "./portrait-samples.css";

const ScoutRoster = lazy(() => import("./ScoutRoster"));
const WbcPortraits = lazy(() => import("./WbcPortraits"));
const sections = ["HOF 미페", "시그니처", "WBC", "등급별 선수 명단"] as const;
type Section = typeof sections[number];

export default function PortraitPanel() {
  const [section, setSection] = useState<Section>("HOF 미페");
  return <section className="operator-portraits">
    <nav aria-label="미페 분류" className="operator-mail-tabs">
      {sections.map(label => <button key={label} aria-pressed={section === label}
        onClick={() => setSection(label)}>{label}</button>)}
    </nav>
    {section === "HOF 미페" && <Gallery/>}
    {section === "등급별 선수 명단" && <Suspense fallback={<p>선수 명단을 불러오는 중입니다.</p>}>
      <ScoutRoster onHof={() => setSection("HOF 미페")}/>
    </Suspense>}
    {section === "WBC" && <Suspense fallback={<p>대표팀 미페를 불러오는 중입니다.</p>}><WbcPortraits/></Suspense>}
    {section === "시그니처" && <section className="portrait-samples">
      <h2>{section} 미페 시안</h2>
      <div className="sample-grid">{samples.map(sample => {
        const src = import.meta.env.BASE_URL + "media/portrait-samples/" + sample.file;
        return <article key={sample.file}>
          <a className="sample-image" href={src} target="_blank" rel="noreferrer" aria-label={sample.team+" "+sample.name+" 원본 크기로 보기"}>
            <img src={src} width="720" height="720" alt={sample.team+" 유니폼을 입은 "+sample.name}/>
          </a>
          <h3>{sample.name}</h3><p>{sample.team} · {sample.role}</p>
          <details><summary>참고 사진과 출처</summary>
            <p><a href={sample.face} target="_blank" rel="noreferrer">ESPN 선수 프로필 사진 ↗</a></p>
            <p><a href={sample.source} target="_blank" rel="noreferrer">{sample.credit} · {sample.reference} ↗</a></p>
            {sample.fullBodyCheck && <p><a href={sample.fullBodyCheck.url} target="_blank" rel="noreferrer">{sample.fullBodyCheck.credit} · 전신 자세 확인 사진 ↗</a></p>}
            <p>사진을 참고한 AI 일러스트 · <a href={sample.licenseUrl} target="_blank" rel="noreferrer">{sample.license}</a></p>
          </details>
        </article>;
      })}</div>
    </section>}
  </section>;
}
