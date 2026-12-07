import {lazy, Suspense, useState} from "react";
import { LineupMatchup } from "./LineupMatchup";
import { PlayerPortrait, gradeColor } from "../../components/CardArt";
import {withCatalogName} from "../../lib/playerPortraits";
import { PortraitPicker } from "./PortraitPicker";
import { SkillSlot } from "../../components/SkillInput";
import { cardDisplayName } from "../../lib/cardNames";
import { hofNotice, hofPlayer } from "../../lib/hofClubs";
import { portraitClub } from "../../lib/portraitIdentity";
import { findTeam, TEAMS } from "../../lib/mlbTeams";
import { WBC_COUNTRIES, isWbcCard } from "../../lib/wbcSkills";
import {
  BATTER_STATS,
  PITCHER_STATS,
  LOOKUP,
  isSigBlackCard,
  type PlayerInput,
  type PlayerResult,
  type SkillTables,
} from "../../lib/engine";
import {
  BULLPEN_ROLES,
  ROLE_LABELS,
  ROLE_LIMITS,
  bullpenRole,
  type BullpenRole,
} from "../../lib/bullpen";
const PlayerSkillPercentile = lazy(() => import("../PlayerSkillPercentile"));
const editorTabs = ["능력치", "추가 능력치", "스킬"] as const;
type NumberValue = number | "";
type StatField =
  | "base"
  | "train"
  | "spec"
  | "extra"
  | "synergy"
  | "locker"
  | "blackPos"
  | "blackBoost"
  | "leaderBonus"
  | "finalOv";
export function RenewalPlayerEditor({
  player: p, preferredTeam,
  players,
  result: r,
  results,
  update,
  counts,
  close,
  tables,
}: {
  tables: SkillTables;
  player: PlayerInput; preferredTeam?: string;
  players: PlayerInput[];
  result: PlayerResult;
  results: PlayerResult[];
  update: (patch: Partial<PlayerInput>) => void;
  counts: Record<BullpenRole, number>;
  close: () => void;
}) {
  const [tab, setTab] = useState(0);
  const [infoOpen, setInfoOpen] = useState(() => !p.name.trim());
  const [showPercentile, setShowPercentile] = useState(false);
  const stats = p.kind === "batter" ? BATTER_STATS : PITCHER_STATS;
  const role = bullpenRole(p);
  const black = isSigBlackCard(p.card);
  const hof = hofPlayer(p.card, p.name, p.enName, p.team);
  const teamCode = findTeam(portraitClub(p.team))?.id ?? "";
  const shownClub = teamCode || (!p.team.trim() ? hof?.teams[0] : "") || "";
  function updateIdentity(patch: Partial<Pick<PlayerInput, "name" | "enName" | "card">>) {
    const next = {...p, ...patch};
    const profile = hofPlayer(next.card, next.name, next.enName, next.team);
    update(profile && !profile.teams.includes(teamCode)
      ? {...patch, team: profile.teams[0]}
      : patch);
  }
  function numberInput(
    label: string,
    value: NumberValue,
    onChange: (v: NumberValue) => void,
    placeholder?: string,
  ) {
    return (
      <input
        key={label}
        type="number"
        aria-label={label}
        inputMode="decimal"
        value={value}
        placeholder={placeholder}
        onChange={(e) =>
          onChange(e.target.value === "" ? "" : Number(e.target.value))
        }
      />
    );
  }
  function statInput(field: StatField, label: string, index: number) {
    return numberInput(`${stats[index]} ${label}`, p[field]?.[index] ?? "", value => {
      const values: PlayerInput["base"] = [...(p[field] ?? ["", "", ""])];
      values[index] = value;
      update({ [field]: values });
    }, field === "finalOv" ? String(r.auto[index] - r.tactics[index]) : undefined);
  }
  function statRow(label: string, field: StatField) {
    return <div className="stat-input-row" key={field}>
      <span>{label}</span>
      {stats.map((_, i) => statInput(field, label, i))}
    </div>;
  }
  const autoRows: [string, number[]][] = [
    ["스킬 기본", [3, 3, 3]],
    ["초월", r.trans.map((n) => n ?? 0)],
    ["강화", r.enh.map((n) => n ?? 0)],
    ["포훈", r.poh.map((n) => n ?? 0)],
    ["덱스코어", r.deck],
    ["투수 전술", r.tactics],
  ];
  if (isWbcCard(p.card)) autoRows.push(["WBC 자팀 장착", stats.map(() => r.wbcClubOvr)]);
  return (
    <div
      className={`renewal-player-editor ${stats.length === 2 ? "pitcher-editor" : ""}`}
    >
      <div className="player-edit-summary">
        <div className="editor-art" style={{ borderColor: gradeColor(p.card) }}>
          <PlayerPortrait preferredTeam={preferredTeam} name={p.name} enName={p.enName} wbcCountry={p.wbcCountry} photoUrl={p.photoUrl} kind={p.kind} pos={p.pos} team={p.team} card={p.card} />
        </div>
        <div>
          <small>
            {role ? ROLE_LABELS[role] : p.pos} ·{" "}
            {cardDisplayName(p.card) || "카드 선택 전"}
          </small>
          <h3>{p.name || "신규 선수"}</h3>
        </div>
        <div className="editor-total">
          <span>최종 점수</span>
          <strong>{r.total.toFixed(1)}</strong>
        </div>
      </div>
      <div className="editor-player-selection">
        <label>
          카드
          <select aria-label="카드" value={p.card} onChange={e => updateIdentity({card:e.target.value})}>
            <option value="">카드 선택</option>
            {LOOKUP.cards.map(c => <option value={c} key={c}>{cardDisplayName(c)}</option>)}
          </select>
        </label>
        <PortraitPicker preferredTeam={preferredTeam} player={p} update={update} />
      </div>
      <LineupMatchup key={p.excelRow} players={players} results={results} editing={p}/>
      <div className="editor-tabs" role="tablist" aria-label="선수 편집 항목">
        {editorTabs.map((label, i) => (
          <button key={label} type="button" role="tab" id={`editor-tab-${i}`} aria-controls={`editor-panel-${i}`}
            aria-selected={tab === i} tabIndex={tab === i ? 0 : -1} onClick={() => setTab(i)}
            onKeyDown={e => {
              const count = editorTabs.length;
              const next = {
                ArrowLeft: (i + count - 1) % count,
                ArrowRight: (i + 1) % count,
                Home: 0,
                End: count - 1,
              }[e.key];
              if (next === undefined) return;
              e.preventDefault();
              setTab(next);
              e.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
            }}>{label}</button>
        ))}
      </div>
      <section role="tabpanel" id="editor-panel-0" aria-labelledby="editor-tab-0" hidden={tab !== 0}>
        <div className="stat-inputs">
          <div className="stat-input-row stat-head"><span>항목</span>{stats.map(stat => <b key={stat}>{stat}</b>)}</div>
          {statRow("기본", "base")}
          {statRow("훈련", "train")}
          {statRow("특훈", "spec")}
        </div>
        <details className="auto-breakdown" open={infoOpen} onToggle={e => setInfoOpen(e.currentTarget.open)}>
          <summary>선수 기본 정보</summary>
          <div className="player-info-grid">
            <details>
              <summary>선수 이름 직접 입력</summary>
              <label>선수 이름
                <input
                  aria-label="선수 이름"
                  value={p.name}
                  maxLength={40}
                  onChange={(e) => updateIdentity({ name: e.target.value, enName: "" })}
                  onBlur={() => {
                    const canonical = withCatalogName(p);
                    if (canonical !== p) updateIdentity({name:canonical.name, enName:canonical.enName});
                  }}
                />
              </label>
            </details>
            <label>
              구단
              <select aria-label="구단" value={shownClub} onChange={e => update({team: e.target.value})}>
                <option value="" disabled={!!hof}>{p.team && !teamCode ? `기존 구단 확인 · ${p.team}` : "구단 선택"}</option>
                {TEAMS.map(t => <option key={t.id} value={t.id} disabled={!!hof && !hof.teams.includes(t.id)}>{t.name} ({t.id})</option>)}
              </select>
            </label>

            <label>
              연도{numberInput("연도", p.year, (v) => update({ year: v }))}
            </label>
            <label>
              포지션
              <input
                value={p.pos}
                readOnly={!!role}
                onChange={(e) => update({ pos: e.target.value })}
              />
            </label>
            {p.kind === "batter" && (
              <label>
                타순{numberInput("타순", p.order, (v) => update({ order: v }))}
              </label>
            )}
            {role && (
              <label>
                불펜 역할
                <select
                  value={role}
                  onChange={(e) =>
                    update({ bullpenRole: e.target.value as BullpenRole })
                  }
                >
                  {BULLPEN_ROLES.map((k) => (
                    <option
                      key={k}
                      value={k}
                      disabled={k !== role && counts[k] >= ROLE_LIMITS[k]}
                    >
                      {ROLE_LABELS[k]}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>선수 OVR (스페셜 440점)
              {numberInput("선수 OVR", p.cardOvr ?? "", cardOvr => update({ cardOvr }))}
            </label>
            {isWbcCard(p.card) && <label>
              WBC 카드 국가
              <select aria-label="WBC 카드 국가" value={p.wbcCountry ?? ""} onChange={e => update({ wbcCountry: e.target.value })}>
                <option value="">카드 뒷면 국가 선택</option>
                {p.wbcCountry && !WBC_COUNTRIES[p.wbcCountry] && <option value={p.wbcCountry}>기존 값 확인: {p.wbcCountry}</option>}
                {Object.entries(WBC_COUNTRIES).map(([code, name]) => <option key={code} value={code}>{name} ({code})</option>)}
              </select>
            </label>}
          </div>
          {hof && <a href={hofNotice(hof)} target="_blank" rel="noreferrer">HOF 선택 구단 공지 ↗</a>}
          <details className="editor-section image-setting">
            <summary>카드 이미지</summary>
            <a href={import.meta.env.BASE_URL + "media/credits.html"} target="_blank" rel="noreferrer">선수 사진 출처</a>
            <label>
              영문 이름
              <input
                value={p.enName}
                onChange={(e) => updateIdentity({ enName: e.target.value })}
              />
            </label>
            <label>
              이미지 URL
              <input
                type="url"
                value={p.photoUrl}
                placeholder="비우면 선수 사진 또는 기본 일러스트"
                onChange={(e) => update({ photoUrl: e.target.value })}
              />
            </label>
          </details>
        </details>
        <details className="auto-breakdown">
          <summary>계산 내역·게임 수치 보정</summary>
          <div className="stat-inputs">
            <div className="stat-input-row stat-head">
              <span>항목</span>
              {stats.map(stat => <b key={stat}>{stat}</b>)}
            </div>
            <details className="auto-breakdown">
              <summary>자동 가산 내역 확인</summary>
              {autoRows.map(([label, values]) => (
                <div className="stat-input-row" key={label}>
                  <span>{label}</span>
                  {stats.map((_, i) => (
                    <b key={i} data-bonus={label}>
                      {values[i] >= 0 ? "+" : ""}
                      {values[i]}
                    </b>
                  ))}
                </div>
              ))}
            </details>
            <div className="stat-input-row auto-total">
              <span>자동 합계</span>
              {stats.map((_, i) => (
                <strong key={i} data-auto-stat={stats[i]}>
                  {r.auto[i]}
                </strong>
              ))}
            </div>
            <details className="manual-values">
              <summary>게임 수치와 다를 때만 맞추기 · 선택사항</summary>
              <p className="editor-hint">
                자동 계산이 게임에 표시된 능력치와 같다면 비워두세요. 다를 때만
                게임의 수치를 입력하면 됩니다.
              </p>
              <div className="manual-example">
                <strong>예: 자동 계산 175 → 게임에는 180</strong>
                <p>
                  180을 입력하면 적용 능력치가 180이 됩니다.
                  <br />
                  이후 강화로 +2가 붙으면 <b>182</b>로 자동 변경됩니다.
                </p>
              </div>
              <p className="editor-hint">
                훈련·초월·덱스코어를 바꿀 때도 변경된 만큼 더하거나 뺍니다.
                {p.kind === "pitcher"
                  ? " 투수는 전술 보너스를 더하기 전 수치를 입력하세요. 전술 보너스는 별도로 계산됩니다."
                  : ""}
              </p>
              {statRow(
                p.kind === "pitcher" ? "최종(전술 전)" : "최종",
                "finalOv",
              )}
              {p.finalOv.some((v) => v !== "") && (
                <button
                  className="reset-final"
                  onClick={() => update({ finalOv: ["", "", ""] })}
                >
                  입력값 지우고 자동 계산 사용
                </button>
              )}
            </details>
            <div className="stat-input-row final-total">
              <span>적용 능력치</span>
              {stats.map((_, i) => (
                <strong key={i} data-final-stat={stats[i]}>
                  {r.final[i]}
                </strong>
              ))}
            </div>
          </div>
        </details>
      </section>
      <section role="tabpanel" id="editor-panel-1" aria-labelledby="editor-tab-1" hidden={tab !== 1}>
        <h3>육성 단계</h3>
        <div className="growth-grid">
          <label>
            강화 Lv
            {numberInput(
              "강화 Lv",
              p.enhLv,
              (v) => update({ enhLv: v }),
              "미입력",
            )}
          </label>
          <label>
            초월 Lv
            {numberInput(
              "초월 Lv",
              p.transLv,
              (v) => update({ transLv: v }),
              "미입력",
            )}
          </label>
          <label>
            포지션훈련 Lv
            {numberInput(
              "포지션훈련 Lv",
              p.pohLv,
              (v) => update({ pohLv: v }),
              "미입력",
            )}
          </label>
        </div>
        <p className="editor-hint training-applied" role="status" aria-label="포지션훈련 적용량">
          포지션훈련 적용 · {stats.map((stat, i) => `${stat} +${r.poh[i] ?? 0}`).join(" / ")}
        </p>
        {typeof p.pohLv === "number" && p.pohLv > 20 && r.warnings.some(w => w.includes("포지션훈련")) && <p className="editor-hint" role="alert">
          {p.pohLv <= 26 && Number.isInteger(p.pohLv) ? "포지션훈련 21~26레벨은 선호 구단 조건과 증가표 확인이 필요합니다. 확인된 20레벨까지만 자동 반영하며, 추가 효과는 게임 수치와 대조하세요." : "포지션훈련 레벨을 확인하세요. 최대 26레벨이며 정수로 입력해야 합니다."} 블랙 S3 점수도 도감 수치 확인 후 지원합니다.
        </p>}
        <section aria-labelledby="extra-player-stats">
          <h4 id="extra-player-stats">추가 능력치</h4>
          <div className="stat-inputs">
            <div className="stat-input-row stat-head">
              <span>항목</span>
              {stats.map(stat => <b key={stat}>{stat}</b>)}
            </div>
            {statRow("포훈 보너스", "extra")}
            {statRow("시너지", "synergy")}
            {statRow("라커룸", "locker")}
            {statRow("리더 영향력", "leaderBonus")}
            {black && (
              <>
                {statRow("블랙포지션", "blackPos")}
                {statRow("블랙부스트", "blackBoost")}
              </>
            )}
          </div>
          <p className="editor-hint">
            포훈 보너스에는 레벨로 자동 적용된 값 외에 추가된 수치를, 리더 영향력에는 게임에 표시된 합산 버프를 입력하세요.
          </p>
        </section>
      </section>
      <section role="tabpanel" id="editor-panel-2" aria-labelledby="editor-tab-2" hidden={tab !== 2}>
        <div className="editor-skill-grid">
          {[0, 1, 2, 3].map((i) => (
            <SkillSlot
              key={i}
              label="스킬 "
              n={i + 1}
              kind={p.kind}
              value={p.skills[i]}
              applied={r.skillDetails[i]}
              baseline={Object.fromEntries(stats.map((stat, j) => [stat, r.final[j]]))}
              tables={tables}
              onChange={(name) => {
                const skills = [...p.skills] as PlayerInput["skills"];
                skills[i] = name;
                update({ skills });
              }}
            />
          ))}
        </div>
        <details className="auto-breakdown" onToggle={e=>setShowPercentile(e.currentTarget.open)}>
          <summary>등록 스킬 상위 비율</summary>
          {showPercentile && <Suspense fallback={<p>스킬 기준 불러오는 중…</p>}>
            <PlayerSkillPercentile key={p.excelRow} player={p} players={players} tables={tables}/>
          </Suspense>}
        </details>
        {p.skills.some(s => /WBC (키스톤|사령관|하모니)/.test(s)) && <p className="editor-hint">
          신규 WBC 스킬은 실제 카드·포지션으로 계산합니다. 하모니는 이름과 국가를 입력한 WBC 선수들을 타자·투수 전체에서 세며, 자신을 포함합니다. 스킬 비교의 조건 선택과 달리 덱에서는 라인업 변경에 따라 점수가 바뀝니다.
        </p>}
      </section>
      <div className="editor-score-parts">
        <div>
          <span>능력치 점수</span>
          <strong>{r.ability.toFixed(1)}</strong>
        </div>
        <div>
          <span>스킬 점수</span>
          <strong>{r.skill === null ? "표 없음" : r.skill.toFixed(2)}</strong>
        </div>
        <div>
          <span>최종 점수</span>
          <strong>{r.total.toFixed(1)}</strong>
        </div>
      </div>
      {r.warnings.length > 0 && (
        <div className="editor-warnings" role="status">
          {r.warnings.map((w, i) => (
            <p key={i}>{w}</p>
          ))}
        </div>
      )}
      <div className="editor-finish">
        <span>입력한 내용이 현재 덱에 즉시 반영됩니다.</span>
        <button className="primary" onClick={close}>
          입력 완료 · 라인업으로
        </button>
      </div>
    </div>
  );
}
