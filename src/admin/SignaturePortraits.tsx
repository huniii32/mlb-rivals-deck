import pending from "../data/clubPortraitPending.json";
import extra from "../data/clubPortraits.json";
import samples from "../data/portraitSamples.json";
import {findTeam} from "../lib/mlbTeams";
import PortraitCollection, {type Portrait} from "./PortraitCollection";

const batches = import.meta.glob<Portrait[]>("../data/signaturePortraits/*.json", {import: "default", eager: true});
const collection: Portrait[] = [...extra, ...Object.entries(batches).flatMap(([path, rows]) => {
  const batch = Number(path.split("/").pop()?.split(".")[0]);
  return rows.map(row => ({...row, batch}));
})].sort((a, b) => b.batch - a.batch || a.team.localeCompare(b.team) || a.ko.localeCompare(b.ko));
for (const sample of samples) {
  collection.push({...sample, ko: sample.name, file: "portrait-samples/" + sample.file, batch: 0});
}

function teamName(code: string) {
  return findTeam(code)?.name ?? code;
}

export default function SignaturePortraits() {
  return <PortraitCollection title="구단 미페" teamLabel="구단" portraits={collection} pending={pending} teamName={teamName}/>;
}
