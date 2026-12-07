import type {CSSProperties, ImgHTMLAttributes} from "react";
import {gradeTheme} from "../card/theme";
import {applyHofMask} from "./hofMask";
import "./card-effects.css";

export function GradePortrait({card, ...image}: ImgHTMLAttributes<HTMLImageElement> & {card: string}) {
  const theme = gradeTheme(card);
  const style = {"--portrait-color": theme.frame[1], "--portrait-edge": theme.frame[0],
    "--portrait-shadow": theme.frame[2]} as CSSProperties;
  const matte = image.src?.includes("/media/hof/");
  // Older illustrations include their own dark background. Feather its edges into the grade.
  const legacy = !matte && !image.src?.includes("/media/club/");
  return <span className={"grade-portrait" + (legacy ? " with-matte" : "")} data-grade={theme.key} style={style}>
    <img {...image} onLoad={matte ? e => applyHofMask(e.currentTarget) : undefined}/>
  </span>;
}
