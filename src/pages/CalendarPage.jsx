import Calendar from '../ui/Calendar.jsx'

export default function CalendarPage() {
  return (
    <main className="mx-auto w-full max-w-[1480px] px-4 pt-6 pb-20 md:px-10 md:pt-8">
      <h1 className="mb-5 text-2xl font-extrabold tracking-tight">일정</h1>
      <Calendar initial="month" />
    </main>
  )
}
