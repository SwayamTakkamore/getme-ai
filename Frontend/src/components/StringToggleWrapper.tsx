"use client";
import dynamic from "next/dynamic";

const StringToggle = dynamic(() => import("./StringToggle"), { ssr: false });

export default function StringToggleWrapper() {
  return <StringToggle />;
}
