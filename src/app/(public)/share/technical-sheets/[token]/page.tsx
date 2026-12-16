import { ShareView } from './_components/share-view';

export default async function ShareTechnicalSheetsPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <ShareView token={token} />;
}
