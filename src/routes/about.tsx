import { createFileRoute } from "@tanstack/react-router";
import { companyHead, companyRouteComponent } from "@/pages/company/CompanyRoute";
export const Route = createFileRoute("/about")({ component: companyRouteComponent("about"), head: () => companyHead("about") });
