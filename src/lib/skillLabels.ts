/** v4.09.00 국문명 변경. 일부 공식 확률표와 기존 저장 덱은 변경 전 표기를 쓴다. */
export function currentSkillName(name: string): string {
  return name.replace(/레버리지(\s*)릴리퍼/g, "레버리지$1릴리버");
}

/** 닫는 괄호 뒤의 O/X도 보존한다. 예: 파워 피쳐(구속>인내) X */
export function skillCondition(name: string): string {
  const start = name.indexOf("(");
  if (start < 0) return "조건 없음";
  const end = name.lastIndexOf(")");
  if (end <= start) return name.slice(start + 1).trim();
  const condition = name.slice(start + 1, end).trim();
  const suffix = name.slice(end + 1).trim();
  return suffix ? `${condition} · ${suffix}` : condition;
}
