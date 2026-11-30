import archive from "../../docs/official-skill-effects.json";
import type { Kind } from "./engine";

const normalized = (name: string) => name.replace(/\s/g, "").toUpperCase();

// Only cite an archived row when its role and level can be identified.
// Superseded and unlabeled level arrays are never used to compute a delta.
export function archivedSkillEffect(kind: Kind, label: string) {
  const parsed = /^\[(S[0-4]?|[ABCD])\]\s*([^（(]+)/.exec(label.trim());
  if (!parsed) return;
  const role = kind === "batter" ? "타자" : "투수";
  const level = parsed[1] === "S" ? "S0" : parsed[1];
  const name = normalized(parsed[2]);
  for (const [heading, entries] of Object.entries(archive)) {
    if (normalized(heading.replace(/\((타자|투수)\)/g, "")) !== name) continue;
    for (const entry of entries) {
      const roleTag = heading.match(/\((타자|투수)\)/)?.[1];
      if (roleTag ? roleTag !== role : !entry.context.includes(`<${role}>`)) continue;
      const description = entry.columns.findIndex(s => s === "내용" || s === "설명");
      if (description < 0) continue;
      const i = entry.row_level_labels.findIndex(labels => labels.some(l => l.app_level === level));
      // Role-tagged Moment notices describe one fixed dedicated skill.
      const fixedMoment = roleTag && level === "S0" && entry.rows.length === 1 &&
        entry.context.some(s => s.includes("모먼트")) && !entry.rows[0][description].includes("/");
      const text = entry.rows[i]?.[description] ?? (fixedMoment ? entry.rows[0][description] : undefined);
      if (text) return { text: text.replace(/다\.(?=\S)/g, "다. "), source: entry.url, date: entry.published_at.slice(0, 10) };
    }
  }
}
