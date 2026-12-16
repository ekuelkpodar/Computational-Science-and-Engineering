"use client";
import dynamic from "next/dynamic";
const GraphExplorer = dynamic(() => import("./GraphExplorer"), { ssr: false, loading: () => <p className="py-20 text-center text-fg-subtle">Loading graph explorer…</p> });
export default function GraphLoader() { return <GraphExplorer />; }
