import { createFileRoute } from "@tanstack/react-router";
import { companyHead, companyRouteComponent } from "@/pages/company/CompanyRoute";
export const Route = createFileRoute("/advisors")({ component: companyRouteComponent("advisors"), head: () => companyHead("advisors") });
