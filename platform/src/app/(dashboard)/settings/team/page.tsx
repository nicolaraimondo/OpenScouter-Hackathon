"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { formatDate } from "@/lib/utils";
import { MOCK_TEAM } from "@/lib/mock-data";
import type { OrgMember, OrgMemberRole } from "@/types/database";

const ROLE_BADGE_VARIANT: Record<OrgMemberRole, "warning" | "default" | "secondary"> = {
  admin: "warning",
  member: "default",
  viewer: "secondary",
};

export default function TeamPage() {
  const [members, setMembers] = useState<OrgMember[]>(MOCK_TEAM);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<OrgMemberRole>("member");

  function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    const newMember: OrgMember = {
      id: `m-${Date.now()}`,
      organization_id: "org-1",
      user_id: `u-${Date.now()}`,
      role: inviteRole,
      created_at: new Date().toISOString(),
      profiles: {
        full_name: inviteEmail.split("@")[0],
        email: inviteEmail,
        avatar_url: null,
      },
    };

    setMembers((prev) => [...prev, newMember]);
    setInviteEmail("");
    setInviteRole("member");
    setShowInvite(false);
  }

  function handleRemove(memberId: string) {
    setMembers((prev) => prev.filter((m) => m.id !== memberId));
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-b2b-h2">Team</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your team members
          </p>
        </div>
        <Button onClick={() => setShowInvite(!showInvite)}>
          {showInvite ? "Cancel" : "Invite Member"}
        </Button>
      </div>

      {/* Invite form */}
      {showInvite && (
        <Card>
          <CardHeader>
            <CardTitle>Invite a team member</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleInvite} className="flex items-end gap-4">
              <div className="flex-1 space-y-2">
                <label htmlFor="invite-email" className="text-xs uppercase tracking-wider text-muted-foreground">
                  Email address
                </label>
                <Input
                  id="invite-email"
                  type="email"
                  placeholder="colleague@company.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  required
                />
              </div>
              <div className="w-40 space-y-2">
                <label htmlFor="invite-role" className="text-xs uppercase tracking-wider text-muted-foreground">
                  Role
                </label>
                <select
                  id="invite-role"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as OrgMemberRole)}
                  className="flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="admin">Admin</option>
                  <option value="member">Member</option>
                  <option value="viewer">Viewer</option>
                </select>
              </div>
              <Button type="submit">Send Invite</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Team table */}
      <Card>
        <CardContent className="p-0">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left text-[10px] uppercase tracking-wider text-muted-foreground p-4">
                  Name
                </th>
                <th className="text-left text-[10px] uppercase tracking-wider text-muted-foreground p-4">
                  Email
                </th>
                <th className="text-left text-[10px] uppercase tracking-wider text-muted-foreground p-4">
                  Role
                </th>
                <th className="text-left text-[10px] uppercase tracking-wider text-muted-foreground p-4">
                  Joined
                </th>
                <th className="text-right text-[10px] uppercase tracking-wider text-muted-foreground p-4">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr
                  key={member.id}
                  className="border-b border-border last:border-0 hover:bg-muted/50"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <Avatar
                        name={member.profiles?.full_name ?? "Unknown"}
                        src={member.profiles?.avatar_url}
                        size="sm"
                      />
                      <p className="text-sm font-medium">
                        {member.profiles?.full_name}
                      </p>
                    </div>
                  </td>
                  <td className="p-4 text-sm text-muted-foreground">
                    {member.profiles?.email}
                  </td>
                  <td className="p-4">
                    <Badge variant={ROLE_BADGE_VARIANT[member.role]}>
                      {member.role}
                    </Badge>
                  </td>
                  <td className="p-4 text-sm text-muted-foreground">
                    {formatDate(member.created_at)}
                  </td>
                  <td className="p-4 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemove(member.id)}
                    >
                      Remove
                    </Button>
                  </td>
                </tr>
              ))}
              {members.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="p-8 text-center text-sm text-muted-foreground"
                  >
                    No team members yet. Invite someone to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
