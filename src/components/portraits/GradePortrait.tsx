import type {CSSProperties, ImgHTMLAttributes} from "react";
import {gradeTheme} from "../card/theme";
import "./card-effects.css";

export function GradePortrait({card, ...image}: ImgHTMLAttributes<HTMLImageElement> & {card: string}) {
  const theme = gradeTheme(card);
  const style = {"--portrait-color": theme.frame[1], "--portrait-edge": theme.frame[0],
    "--portrait-shadow": theme.frame[2]} as CSSProperties;
  return <span className="grade-portrait" data-grade={theme.key} style={style}>
    <img {...image}/>
  </span>;
}
