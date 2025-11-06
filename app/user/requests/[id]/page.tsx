import { RequestDetail } from "@/components/request-detail"

export default function RequestDetailPage({ params }: { params: { id: string } }) {
  return <RequestDetail requestId={params.id} />
}
