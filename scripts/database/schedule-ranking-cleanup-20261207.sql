-- Supabase SQL Editor에서 마감 전에 한 번 실행. 아직 수정 중인 공개 덱은 예약 시점에 삭제하지 않는다.
begin;
create extension if not exists pg_cron;

do $setup$
begin
  if now() >= timestamptz '2026-12-07 23:00:00+09' then
    raise exception '예약 기한이 지났습니다. 정리 일정을 다시 확인하세요.';
  end if;
  if to_regprocedure('public._ranking_validate_roster(jsonb)') is null then
    raise exception '공개 랭킹 선수 검증 함수가 필요합니다.';
  end if;
end
$setup$;

-- 매 정시에 시각만 확인한다. 한국시간 월요일 23시에 한 번 정리한 뒤 예약을 해제한다.
select cron.schedule('ranking-cleanup-20261207', '0 * * * *', $job$
do $cleanup$
declare
  deadline constant timestamptz := '2026-12-07 23:00:00+09';
  entry record;
begin
  if now() < deadline then return; end if;
  if now() < deadline + interval '1 day' then
    -- 등록본별로 잠금을 잡은 후 최신 선수 역할과 이름을 서버 등록 기준으로 검사한다.
    for entry in select id, deck_json from public.rankings order by id for update loop
      begin
        perform public._ranking_validate_roster(entry.deck_json);
      exception when raise_exception then
        if sqlerrm = 'ranking_roster_incomplete' then
          delete from public.rankings where id = entry.id;
        elsif sqlerrm <> 'ranking_roster_invalid' then
          raise;
        end if;
      end;
    end loop;
  end if;
  perform cron.unschedule('ranking-cleanup-20261207');
end
$cleanup$;
$job$) as cleanup_job_id;
commit;
