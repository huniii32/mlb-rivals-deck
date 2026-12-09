import { applyHofMask } from "./portraits/hofMask";
import patchnotes from "../data/news/patchnotes.json";
import "./portraits/card-effects.css";
import { Modal } from "./Modal";

/** 공지사항: 이 페이지 패치 내역 (버전별 접기/펼치기, 최신 버전만 펼쳐서 시작) */
export function PatchNotesModal({ close }: { close: () => void }) {
  const notes = patchnotes as {
    date: string;
    version: string;
    sections: { title: string; items: string[] }[];
  }[];
  return (
    <Modal title="공지사항 · 패치 내역" close={close}>
      {(import.meta.env.DEV || import.meta.env.VITE_DEVELOPMENT_SANDBOX === "1") &&
        <a className="hof-gallery-link" href={import.meta.env.BASE_URL + "demo/hof-art/?view=illustrations"}>
          <span><strong>HOF 선수 미페 모음</strong><small>공식 공지 카드 · 구단별 전신 일러스트 ↗</small></span>
          <span className="hof-notice-cards" aria-hidden="true">{["andruw-jones-atl", "richie-ashburn-phi", "bob-gibson-stl"].map(slug =>
            <span className="portrait-stage" key={slug}><img onLoad={e=>applyHofMask(e.currentTarget)} src={import.meta.env.BASE_URL + "media/hof/" + slug + ".webp"} alt=""/></span>)}</span>
        </a>}
      <p className="muted">같은 날 여러 번 업데이트해도 버전은 하루에 하나입니다. 버전을 눌러 펼치거나 접을 수 있어요.</p>
      <div className="patchnotes">
        {notes.map((n, i) => (
          <details key={n.version} className="patchnote-day" open={i === 0}>
            <summary className="patchnote-day-head">
              <span className="pill">{n.version}</span>
              <span className="muted">{n.date}</span>
              <span className="patchnote-brief muted">{n.sections.map((s) => s.title).join(" · ")}</span>
            </summary>
            {n.sections.map((s, j) => (
              <div key={j} className="patchnote-section">
                <div className="patchnote-section-title">{s.title}</div>
                <ul>
                  {s.items.map((it, k) => (
                    <li key={k}>{it}</li>
                  ))}
                </ul>
              </div>
            ))}
          </details>
        ))}
      </div>
    </Modal>
  );
}
