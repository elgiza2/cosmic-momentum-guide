import { createFileRoute } from "@tanstack/react-router";
import { companyHead, companyRouteComponent } from "@/pages/company/CompanyRoute";
export const Route = createFileRoute("/news")({ component: companyRouteComponent("news"), head: () => companyHead("news") });
