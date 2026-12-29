"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Bot, Loader2, Send, CheckCircle2, User } from "lucide-react"
import { toast } from "sonner"
import { generateInterviewEvaluation, generateNextQuestion, ChatMessage } from "@/app/actions/ai"
import { completeInterviewAction } from "@/app/actions/interviews"

type Job = { id: string; title: string; description: string; duration?: number; types?: string[] }

export default function TextInterviewRoom({
  job,
  interviewId,
  customQuestions,
}: {
  job: Job
  interviewId: string
  customQuestions?: { question: string; type: string }[] | null
}) {
  const [started, setStarted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [input, setInput] = useState("")
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [finished, setFinished] = useState(false)
  const [evaluation, setEvaluation] = useState<any>(null)

  const jobContext = { title: job.title, description: job.description, duration: job.duration, types: job.types }

  async function ask(history: ChatMessage[]) {
    const result: any = await generateNextQuestion(jobContext, history)
    if (result?.error || !result?.response) {
      toast.error(result?.error || "The interviewer could not respond. Try again.")
      return null
    }
    return result.response as { question: string; isFinished: boolean }
  }

  async function start() {
    setBusy(true)
    setStarted(true)
    const opener = customQuestions && customQuestions.length > 0
      ? `Hello, I am Alex, your interviewer for the ${job.title} role. Let us start here: ${customQuestions[0].question}`
      : null
    if (opener) {
      setMessages([{ role: "assistant", content: opener }])
      setBusy(false)
      return
    }
    const next = await ask([])
    if (next) setMessages([{ role: "assistant", content: next.question }])
    setBusy(false)
  }

  async function finish(history: ChatMessage[]) {
    setBusy(true)
    const result: any = await generateInterviewEvaluation(jobContext, history)
    if (result?.success && result.evaluation) {
      setEvaluation(result.evaluation)
      await completeInterviewAction(interviewId, result.evaluation, history as any)
      setFinished(true)
    } else {
      toast.error(result?.error || "Could not score the interview.")
    }
    setBusy(false)
  }

  async function send() {
    const answer = input.trim()
    if (!answer || busy) return
    setInput("")
    const history: ChatMessage[] = [...messages, { role: "user", content: answer }]
    setMessages(history)
    setBusy(true)
    const next = await ask(history)
    if (next) {
      const withQuestion: ChatMessage[] = [...history, { role: "assistant", content: next.question }]
      setMessages(withQuestion)
      if (next.isFinished) {
        await finish(withQuestion)
      }
    }
    setBusy(false)
  }

  if (!started) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <Card className="p-8 text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-primary text-white">
            <Bot className="size-6" />
          </div>
          <h1 className="text-2xl font-bold">AI Interview: {job.title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Alex will ask a few questions about your background and the role. Type your answers. About 4 to 6
            questions, then you get a scored evaluation.
          </p>
          {customQuestions && customQuestions.length > 0 ? (
            <p className="mt-3 text-xs text-muted-foreground">
              Questions were tailored to this role from your resume.
            </p>
          ) : null}
          <Button className="mt-6 h-11 w-full" onClick={start} disabled={busy}>
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Start interview
          </Button>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl p-6">
      <Card className="flex h-[70vh] flex-col p-0">
        <div className="border-b p-4">
          <p className="text-sm font-semibold">Interview: {job.title}</p>
          <p className="text-xs text-muted-foreground">Answers are scored by an LLM when the interview ends.</p>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {messages.map((m, i) => (
            <div key={i} className={m.role === "assistant" ? "flex gap-2" : "flex justify-end gap-2"}>
              {m.role === "assistant" && (
                <div className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                  <Bot className="size-4" />
                </div>
              )}
              <div
                className={
                  m.role === "assistant"
                    ? "max-w-[80%] rounded-2xl bg-muted px-4 py-2 text-sm"
                    : "max-w-[80%] rounded-2xl bg-primary px-4 py-2 text-sm text-white"
                }
              >
                {m.content}
              </div>
              {m.role === "user" && (
                <div className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-full bg-slate-200">
                  <User className="size-4" />
                </div>
              )}
            </div>
          ))}
          {busy && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-3 animate-spin" /> Alex is thinking
            </div>
          )}
        </div>

        {finished ? (
          <div className="border-t p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-green-700">
              <CheckCircle2 className="size-4" /> Interview complete and scored
            </div>
            {evaluation ? (
              <div className="mt-3 space-y-2 text-sm">
                <p>
                  Technical {evaluation.technicalScore}/10, communication {evaluation.communicationScore}/10. Verdict:{" "}
                  <strong>{evaluation.finalVerdict}</strong>
                </p>
                <p className="text-muted-foreground">{evaluation.summary}</p>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="flex gap-2 border-t p-4">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") send()
              }}
              placeholder="Type your answer"
              disabled={busy}
            />
            <Button onClick={send} disabled={busy || !input.trim()}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            </Button>
          </div>
        )}
      </Card>
    </div>
  )
}
