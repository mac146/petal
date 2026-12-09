import Link from "next/link";
import type { ReactNode } from "react";
import { Card, Eyebrow, PageTitle } from "@/components/ui";
import { BackIcon, CalendarIcon, ChatIcon, JournalIcon, LeafIcon, PersonIcon, ReportIcon, SunIcon } from "@/components/Icons";

export const metadata = { title: "How to use Petal" };

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-marigold-soft text-[12.5px] font-semibold text-marigold-deep">
        {n}
      </span>
      <span className="text-[15px] leading-relaxed">{children}</span>
    </li>
  );
}

function Section({ icon, title, when, steps }: { icon: ReactNode; title: string; when: string; steps: ReactNode[] }) {
  return (
    <Card>
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-paper text-ink-2">{icon}</span>
        <div>
          <h2 className="font-display text-[20px] leading-tight">{title}</h2>
          <p className="text-[13px] text-ink-3">{when}</p>
        </div>
      </div>
      <ol className="mt-4 space-y-3">
        {steps.map((s, i) => (
          <Step key={i} n={i + 1}>
            {s}
          </Step>
        ))}
      </ol>
    </Card>
  );
}

const B = ({ children }: { children: ReactNode }) => <strong className="font-semibold">{children}</strong>;

export default function GuidePage() {
  return (
    <div className="animate-rise space-y-4">
      <Link href="/" className="-ml-1 inline-flex min-h-11 items-center gap-1.5 text-[15px] text-ink-2">
        <BackIcon width={18} height={18} /> Today
      </Link>
      <PageTitle
        eyebrow="Guide"
        title="How to use Petal"
        sub="Two minutes a day is enough. Here is what each part does and what you need to do."
      />

      <Card className="!bg-leaf-soft !border-transparent">
        <Eyebrow>Set up once</Eyebrow>
        <ol className="mt-3 space-y-3">
          <Step n={1}>
            <B>Add Petal to your home screen.</B> In Chrome, tap the ⋮ menu, then <B>Add to home screen</B> or{" "}
            <B>Install app</B>. It then opens like any other app, even without internet.
          </Step>
          <Step n={2}>
            <B>Check your reminders</B> in the <B>Me</B> tab. Switch off any meal reminder you don&apos;t want, or add your own, like “drink water at 4”.
          </Step>
          <Step n={3}>
            <B>Add your latest blood report</B> in the <B>Reports</B> tab, so Petal plans around your own results.
          </Step>
        </ol>
      </Card>

      <Section
        icon={<SunIcon width={20} height={20} />}
        title="Today"
        when="After each meal, or all at once at night"
        steps={[
          <>Under <B>Today’s meals</B>, tap <B>Breakfast</B>, <B>Lunch</B>, <B>Evening snack</B> or <B>Dinner</B>. The meal it’s time for is marked.</>,
          <>
            Write what you had the way you’d say it, like “2 roti, rajma, salad” or “maggi”. Hindi-English words are fine.
            Or tap dishes you often eat, or <B>Same as yesterday</B>.
          </>,
          <>Tap <B>Save</B>. Didn’t eat? Tap <B>I skipped it</B>. That’s fine too.</>,
          <>Logging any meal opens today’s petal on your week flower. Petal then shows what your day brought and one easy thing to add next.</>,
          <>If you like, tell Petal how eating went today. Missed a day? Nothing is lost. There are no streaks.</>,
        ]}
      />

      <Section
        icon={<LeafIcon width={20} height={20} />}
        title="Plan"
        when="Once a week, or when you're deciding what to cook"
        steps={[
          <>Swipe through the week’s meals. They are built from everyday food: roti, rice, dal, sabzi and more.</>,
          <>Tap <B>Why this?</B> on a meal to see how it helps and where that advice comes from.</>,
          <>Don’t like something? Ask Petal for a swap.</>,
        ]}
      />

      <Section
        icon={<ReportIcon width={20} height={20} />}
        title="Reports"
        when="Whenever you get a new blood test"
        steps={[
          <>Tap <B>Add a report</B> and choose a PDF, or take a clear photo of the report.</>,
          <>Petal reads it in a few seconds. <B>Check every value</B> against your paper report and fix anything that looks off. Highlighted rows need a careful look.</>,
          <>Tap <B>Looks right</B> to save. Each result is shown against your lab’s own range, in plain words.</>,
          <>Results outside the range are worth showing a doctor. Petal explains words; it does not diagnose.</>,
        ]}
      />

      <Section
        icon={<ChatIcon width={20} height={20} />}
        title="Ask Petal"
        when="Any time you have a question"
        steps={[
          <>Tap <B>Ask Petal</B> at the bottom of Today.</>,
          <>Ask things like “What does ferritin mean?”, “What can I add to my dinner for iron?” or “Remind me to drink water at 4”.</>,
          <>Petal knows your results, your plan and your foods, so you don’t need to repeat them.</>,
        ]}
      />

      <Section
        icon={<JournalIcon width={20} height={20} />}
        title="Log"
        when="When you feel off"
        steps={[
          <>Note how you feel: tired, dizzy, low or anything else.</>,
          <>Over time this helps you, and your doctor, see patterns.</>,
        ]}
      />

      <Section
        icon={<CalendarIcon width={20} height={20} />}
        title="Cycle"
        when="For women who turn it on, on period days"
        steps={[
          <>Cycle tracking is offered to women only. Turn it on during setup, or later in <B>Me</B>.</>,
          <>When your period starts, open the cycle card on Today and tap <B>My period started today</B>.</>,
          <>Tap any past day in the calendar to mark it as a period day, and add flow, pain and signs like cramps, bloating or cravings.</>,
          <>Pain is a scale from 0 (none) to 10 (worst you can imagine). If it is often 8 or more, please see a gynaecologist.</>,
          <><B>Food for you today</B> changes with your phase and what you logged, fits your food style and skips what you already ate.</>,
          <>Not every cycle is 28 days. Tell Petal your usual length under <B>Your cycle</B>. After two periods it uses your own dates and shows a likely range, wider if your cycles vary.</>,
          <>Using ovulation tests? Log a positive one and Petal re-times your fertile window and next period from it.</>,
          <>Expected dates are estimates. They can&apos;t be used for birth control.</>,
        ]}
      />

      <Section
        icon={<PersonIcon width={20} height={20} />}
        title="Me"
        when="Once, then whenever things change"
        steps={[
          <>Tap <B>Edit</B> next to <B>Your details</B> to set your name, food style, allergies and foods you never want suggested.</>,
          <>Tap <B>Edit</B> next to <B>Your day</B> to set your meal times. Today&apos;s meals and reminders follow them.</>,
          <>Turn on discreet wording if others may see your phone.</>,
          <>Seeing a doctor? Open <B>Summary for your doctor</B> and tap <B>Save as PDF or print</B>.</>,
          <>Tap <B>Turn on safe copy</B> and keep your Petal code (save it in Google Password Manager or send it to yourself). If the browser forgets you or you change phones, tap <B>Used Petal before?</B> on the first screen and type the code.</>,
          <>You can also save a backup file and keep it in Drive or WhatsApp.</>,
          <><B>Delete everything</B> removes all your data from this phone. Petal asks before it deletes.</>,
        ]}
      />

      <Card>
        <Eyebrow>What Petal won’t do</Eyebrow>
        <p className="mt-2 text-[15px] leading-relaxed">
          Petal never counts calories, weighs you, gives medicine doses or tells you to cut foods. It suggests foods to{" "}
          <em>add</em>. It is not a doctor.
        </p>
        <p className="mt-3 rounded-2xl bg-petal-soft p-4 text-[14.5px] leading-relaxed text-[#8f3f2b]">
          Fainting, chest pain, trouble breathing or very heavy bleeding? Call <B>108</B> for an ambulance, or <B>112</B> for any emergency. Feeling very low? Call
          Tele-MANAS on <B>14416</B>, free, any time.
        </p>
      </Card>

      <Link
        href="/"
        className="flex min-h-14 items-center justify-center rounded-card bg-ink px-5 text-[15.5px] font-medium text-paper"
      >
        Start with today’s check-in
      </Link>
    </div>
  );
}
