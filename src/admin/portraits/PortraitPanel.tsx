import {lazy, Suspense, useState} from "react";
import Gallery from "../../components/portraits/Gallery";
import "./portrait-samples.css";

const SignaturePortraits = lazy(() => import("./SignaturePortraits"));
const ScoutRoster = lazy(() => import("./ScoutRoster"));
const WbcPortraits = lazy(() => import("./WbcPortraits"));
const sections = ["HOF 미페", "구단 미페", "WBC", "등급별 선수 명단"] as const;
type Section = typeof sections[number];

export default function PortraitPanel() {
  const [section, setSection] = useState<Section>("HOF 미페");
  return <section className="operator-portraits">
    <nav aria-label="미페 분류" className="operator-mail-tabs">
      {sections.map(label => <button key={label} aria-pressed={section === label}
        onClick={() => setSection(label)}>{label}</button>)}
      {import.meta.env.VITE_DEVELOPMENT_SANDBOX === "1" && <a href={import.meta.env.BASE_URL+"#ranking"}>공개 덱 미리보기 ↗</a>}
    </nav>
    {section === "HOF 미페" && <Gallery/>}
    {section === "등급별 선수 명단" && <Suspense fallback={<p>선수 명단을 불러오는 중입니다.</p>}>
      <ScoutRoster onHof={() => setSection("HOF 미페")}/>
    </Suspense>}
    {section === "WBC" && <Suspense fallback={<p>대표팀 미페를 불러오는 중입니다.</p>}><WbcPortraits/></Suspense>}
    {section === "구단 미페" && <Suspense fallback={<p>구단 미페를 불러오는 중입니다.</p>}><SignaturePortraits/></Suspense>}
  </section>;
}
