import { notFound } from "next/navigation"
import { getJobByLinkAction, getInterviewByIdAction } from "@/app/actions/interviews"
import ActiveInterviewRoom from "./active-room"
import TextInterviewRoom from "./text-room"

export default async function InterviewStartPage(props: { params: Promise<{ link: string }>; searchParams: Promise<{ interviewId?: string }> }) {
  const { link } = await props.params
  const { interviewId } = await props.searchParams
  
  if (!interviewId) {
    return notFound()
  }

  const [{ job, error }, { interview }] = await Promise.all([
    getJobByLinkAction(link),
    getInterviewByIdAction(interviewId)
  ])

  if (error || !job) {
    return notFound()
  }

  const customQuestions = (interview as any)?.custom_questions ?? null

  // The voice room needs a Vapi public key. Without one (the public demo build), run the
  // same interview over text against the same LLM pipeline so the flow still works end to end.
  const hasVoice = Boolean(process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY)

  return hasVoice ? (
    <ActiveInterviewRoom job={job} interviewId={interviewId} customQuestions={customQuestions} />
  ) : (
    <TextInterviewRoom job={job} interviewId={interviewId} customQuestions={customQuestions} />
  )
}
