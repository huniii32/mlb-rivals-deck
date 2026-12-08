import { useEffect, useRef, useState } from "react";
import { isDeck, normalizeDeck, type Deck } from "../../lib/deck";
import type { PublicRank } from "../../lib/supabase";
import "./public-decks.css";

type Listing = Pick<PublicRank, "id" | "deck_name" | "total" | "named">;

// The sandbox keeps its normal Supabase client disabled. Only read public ranking columns.
async function readRanking<T>(parameters: Record<string, string>, signal: AbortSignal): Promise<T[]> {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) throw Error("공개 랭킹 연결 설정을 확인해주세요.");
  const endpoint = new URL("rest/v1/rankings", url.replace(/\/+$/, "") + "/");
  endpoint.search = new URLSearchParams(parameters).toString();
  let response: Response;
  try {
    response = await fetch(endpoint, {signal, credentials:"omit", cache:"no-store", headers:{apikey:key}});
  } catch {
    throw Error("공개 랭킹에 연결할 수 없습니다. 네트워크를 확인한 뒤 다시 시도해주세요.");
  }
  if (!response.ok) throw Error("공개 랭킹에 연결할 수 없습니다. 다시 시도해주세요.");
  return response.json();
}

export default function PublicDeckBrowser({onPreview}: {onPreview: (deck: Deck) => void}) {
  const [rows, setRows] = useState<Listing[]>([]);
  const [query, setQuery] = useState("");
  const [revision, refresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [opening, setOpening] = useState("");
  const selection = useRef<AbortController | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setOpening("");
    async function load() {
      const listings: Listing[] = [];
      const limit = 100;
      for (let offset = 0; ; offset += limit) {
        const page = await readRanking<Listing>({select:"id,deck_name,total,named", order:"total.desc,id.asc", offset:String(offset), limit:String(limit)}, controller.signal);
        listings.push(...page);
        if (page.length < limit) break;
      }
      if (!controller.signal.aborted) setRows(listings);
    }
    void load().catch(e => {if (!controller.signal.aborted) setError(e.message);})
      .finally(() => {if (!controller.signal.aborted) setLoading(false);});
    return () => {controller.abort(); selection.current?.abort();};
  }, [revision]);

  async function open(row: Listing) {
    selection.current?.abort();
    const request = new AbortController();
    selection.current = request;
    setOpening(row.id);
    setError("");
    try {
      const [record] = await readRanking<Pick<PublicRank, "deck_name" | "deck_json">>({select:"deck_name,deck_json", id:"eq." + row.id}, request.signal);
      if (!record) throw Error("공개 목록에서 삭제된 덱입니다. 목록을 새로고침해주세요.");
      if (!isDeck(record.deck_json)) throw Error("이 덱의 라인업을 읽을 수 없습니다.");
      if (!request.signal.aborted) onPreview({...normalizeDeck(record.deck_json), name:record.deck_name});
    } catch (e) {
      if (!request.signal.aborted) setError(e instanceof Error ? e.message : "라인업을 불러올 수 없습니다.");
    } finally {
      if (!request.signal.aborted) setOpening("");
    }
  }

  const search = query.trim().toLocaleLowerCase();
  const visible = rows.map((row, i) => ({row, rank:i+1})).filter(({row}) => row.deck_name.toLocaleLowerCase().includes(search));
  return <section className="card public-deck-browser" aria-label="공개 덱 미리보기">
    <header><h2>공개 덱 미리보기</h2><a href={import.meta.env.BASE_URL+"event-control/?tab=portraits"}>관리자 미페 목록 ↗</a></header>
    <div className="public-deck-search"><label>덱 이름 검색<input type="search" value={query} onChange={e => setQuery(e.target.value)} /></label>
      <button onClick={() => refresh(v=>v+1)} disabled={loading}>새로고침</button></div>
    {error && <p role="alert">{error}</p>}
    {(loading || !error || rows.length > 0) && <p role="status">{loading ? "공개 덱을 불러오는 중…" : search ? visible.length+"개 검색됨 · 전체 "+rows.length+"개" : "공개 덱 "+rows.length+"개"}</p>}
    {!!visible.length && <ol aria-label="공개 덱 목록">{visible.map(({row,rank}) => <li key={row.id}>
      <button onClick={() => void open(row)} disabled={loading} aria-label={row.deck_name+" 라인업 보기"}>
        <span>{rank}위</span><strong>{row.deck_name}</strong><small>{row.named}명</small><b>{Number(row.total).toLocaleString("ko-KR",{maximumFractionDigits:1})}점</b><span aria-hidden="true">{opening===row.id ? "…" : "›"}</span>
      </button></li>)}</ol>}
    {!loading && !error && !visible.length && <p>{search ? "일치하는 덱이 없습니다." : "등록된 공개 덱이 없습니다."}</p>}
  </section>;
}
