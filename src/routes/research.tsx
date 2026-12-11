import { createFileRoute } from "@tanstack/react-router";
import { companyHead, companyRouteComponent } from "@/pages/company/CompanyRoute";
export const Route = createFileRoute("/research")({ component: companyRouteComponent("research"), head: () => companyHead("research") });
