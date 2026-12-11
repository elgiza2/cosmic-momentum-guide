import { createFileRoute } from "@tanstack/react-router";
import { companyHead, companyRouteComponent } from "@/pages/company/CompanyRoute";
export const Route = createFileRoute("/contact")({ component: companyRouteComponent("contact"), head: () => companyHead("contact") });
