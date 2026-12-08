"use client";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import ServiceDetail from "@/components/pages/service-detail";

function Inner() { return <ServiceDetail slug={useSearchParams().get("slug") || ""} />; }
export default function Page() { return <Suspense><Inner /></Suspense>; }
