import { ViewTransition } from "react";

const slides = { "nav-forward": "nav-forward", "nav-back": "nav-back", tab: "tab", default: "none" };

/** Page content: slides in when going deeper and slides back out when returning. */
export const Slide = ({ children }: { children: React.ReactNode }) =>
  <ViewTransition enter={slides} exit={slides} default="none"><div>{children}</div></ViewTransition>;

/** The same cover on two pages: it flies from one place to the other. */
export const Flying = ({ id, children }: { id: number; children: React.ReactNode }) =>
  <ViewTransition name={`cover-${id}`} share="morph" default="none">{children}</ViewTransition>;
