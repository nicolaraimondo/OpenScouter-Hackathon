import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { formatDate, ROLE_VARIANT } from "@/lib/utils";

export default async function AdminUsersPage() {
  const supabase = createClient();

  const { data: users } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-mono text-lg font-semibold tracking-wider">
          MANAGE USERS
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          {users?.length ?? 0} registered users
        </p>
      </div>

      <Card>
        <CardContent className="p-0">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground p-4">
                  User
                </th>
                <th className="text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground p-4">
                  Role
                </th>
                <th className="text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground p-4">
                  Joined
                </th>
              </tr>
            </thead>
            <tbody>
              {users?.map((u) => (
                <tr
                  key={u.id}
                  className="border-b border-border last:border-0 hover:bg-white/[0.02]"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={u.full_name} src={u.avatar_url} size="sm" />
                      <div>
                        <p className="text-sm font-medium">{u.full_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {u.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <Badge variant={ROLE_VARIANT[u.role]}>{u.role}</Badge>
                  </td>
                  <td className="p-4 text-sm text-muted-foreground">
                    {formatDate(u.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
