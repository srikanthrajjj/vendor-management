import { useEffect } from "react";
import { HMAdList, HMPublish } from "./HMAds";
import HMAdDetail from "./HMAdDetail";
import { HMAwards, HMDashboard } from "./HMHome";
import { Nav } from "./ui";

export default function HMModule({ section, id, tab, go }: { section: string; id: string | null; tab: string; go: Nav }) {
  useEffect(() => { window.scrollTo(0, 0); document.querySelector("main")?.scrollTo?.(0, 0); }, [section, id]);
  if (section === "hm-ads") return id ? <HMAdDetail id={id} tab={tab} go={go} /> : <HMAdList tab={tab || "all"} go={go} />;
  if (section === "hm-publish") return <HMPublish id={id} go={go} />;
  if (section === "hm-awards") return <HMAwards go={go} />;
  return <HMDashboard go={go} />;
}
