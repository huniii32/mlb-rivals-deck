import portraits from "../../data/portraits/wbcPortraits.json";
import PortraitCollection from "./PortraitCollection";

export default function WbcPortraits() {
  return <PortraitCollection title="WBC 대표팀 미페" teamLabel="대표팀" portraits={portraits}/>;
}
