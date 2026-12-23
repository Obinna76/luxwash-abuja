"use client";

import { IssuesCard } from "@/components/IssuesCard";
import { SupportChat } from "@/components/SupportChat";
import { Card, CardHeader } from "@/components/dashboard/ui";
import { MessageSquare } from "lucide-react";
import { SubPageHeader } from "@/components/SubPageHeader";
import { RequireRole } from "@/components/RequireRole";
import { useAuth } from "@/components/AuthProvider";

function Content() {
  const { user, profile } = useAuth();
  return (
    <div className="min-h-screen bg-[#f6f8fc]">
      <SubPageHeader title="Reports" backHref="/dashboard" />
      <main className="mx-auto w-full max-w-4xl space-y-5 px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
        {user && profile && (
          <Card>
            <CardHeader icon={MessageSquare} title="Support chat" subtitle="Message the Lux-Wash team about anything" />
            <div className="p-5 sm:p-6">
              <SupportChat customerId={user.uid} customerName={profile.name} staff={false} />
            </div>
          </Card>
        )}
        {user && <IssuesCard uid={user.uid} showEmpty />}
      </main>
    </div>
  );
}

export default function ReportsPage() {
  return (
    <RequireRole roles={["customer"]}>
      <Content />
    </RequireRole>
  );
}
