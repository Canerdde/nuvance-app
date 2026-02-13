import JoinClientPage from './JoinClientPage';

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function JoinGroupPage({ params }: { params: { token: string } }) {
    return <JoinClientPage token={params.token} />;
}
