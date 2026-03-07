import { redirect } from "next/navigation";

/**
 * /session/[id]/brief
 *
 * The briefing UI is embedded in the WebTestSession component's phase system.
 * Redirect users to /session/[id]/test which handles the briefing phase natively.
 */
export default function PreTestBriefingPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { token?: string };
}) {
  const token = searchParams.token;
  const destination = token
    ? `/session/${params.id}/test?token=${token}`
    : `/session/${params.id}/test`;

  redirect(destination);
}
