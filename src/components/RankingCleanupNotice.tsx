import { useEffect, useRef, useState } from "react";
import { RANKING_REQUIREMENT } from "../lib/rankingEligibility";
import "./ranking-cleanup-notice.css";

const end = Date.parse("2026-12-07T23:00:00+09:00");
const seenKey = "rivals-ranking-cleanup-20261207-seen";

function shouldShow() {
  if (Date.now() >= end || window.location.hostname !== "mlb-rivals-deck.pages.dev") return false;
  try { return localStorage.getItem(seenKey) !== "1"; }
  catch { return true; }
}

export function RankingCleanupNotice() {
  const [open, setOpen] = useState(shouldShow);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!open) return;
    const el = dialog.current!;
    el.showModal();
    const timer = window.setTimeout(() => setOpen(false), Math.max(0, end - Date.now()));
    const sync = (e: StorageEvent) => { if (e.key === seenKey && e.newValue === "1") setOpen(false); };
    window.addEventListener("storage", sync);
    return () => { clearTimeout(timer); window.removeEventListener("storage", sync); el.close(); };
  }, [open]);
  const acknowledge = () => {
    try { localStorage.setItem(seenKey, "1"); } catch { /* 저장 제한 시 현재 화면에서만 닫는다. */ }
    setOpen(false);
  };
  if (!open) return null;
  return <dialog className="ranking-cleanup-notice" ref={dialog} aria-labelledby="ranking-cleanup-title"
    onCancel={event => { event.preventDefault(); acknowledge(); }}>
    <h2 id="ranking-cleanup-title">공개 덱랭킹 선수 등록 안내</h2>
    <p><strong>12월 7일(월) 밤 11시부터</strong> 한국시간 기준으로 필수 선수가 부족한 덱을 공개 랭킹에서 삭제합니다.</p>
    <p className="ranking-cleanup-minimum">{RANKING_REQUIREMENT}</p>
    <p>중계투수는 승리조·추격조·롱릴리프를 합산합니다. 마감 전 내 라인업에서 부족한 선수의 이름을 입력하고 <strong>덱 저장</strong>을 눌러 공개 랭킹을 갱신해주세요.</p>
    <p>기기에 저장한 개인 덱은 계속 사용할 수 있습니다. 삭제된 공개 덱의 쪽지함도 함께 삭제됩니다.</p>
    <button type="button" autoFocus onClick={acknowledge}>확인했습니다</button>
  </dialog>;
}
