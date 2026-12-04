import {lazy, Suspense, useState} from "react";
import Gallery from "../components/portraits/Gallery";

const ScoutRoster = lazy(() => import("./ScoutRoster"));

export default function PortraitPanel() {
  const [scout, setScout] = useState(false);
  return <section className="operator-portraits">
    <nav aria-label="미페 분류" className="operator-mail-tabs">
      <button aria-pressed={!scout} onClick={() => setScout(false)}>HOF 미페</button>
      <button aria-pressed={scout} onClick={() => setScout(true)}>등급별 선수 명단</button>
    </nav>
    {scout ? <Suspense fallback={<p>선수 명단을 불러오는 중입니다.</p>}><ScoutRoster onHof={()=>setScout(false)}/></Suspense> : <Gallery/>}
  </section>;
}
