"use client";

// Which resume went out for one job or post, for its detail panel (desktop components/ResumeSent): the first one that reached someone, and every send recorded for it, from the `resumesSent` the backend returns with the job or post.
import Link from "next/link";
import { ArrowRight, Info } from "lucide-react";
import Tooltip from "./ui/Tooltip.jsx";
import { useDashboardLinks } from "../../components/DashboardShell.jsx";
import "./ui/Button.css";

const PROVIDERS = { ashbyhq: "Ashby", workday: "Workday", greenhouse: "Greenhouse", lever: "Lever", smartrecruiters: "SmartRecruiters", bamboohr: "BambooHR" };

const channelOf = (send) => ({
  gmail: "Email",
  linkedin_message: "LinkedIn message",
  easy_apply: "Easy Apply",
  ats_apply: `Application on ${PROVIDERS[send.platformName] || "the company's site"}`,
}[send.channel] || send.channel);

const OUTCOMES = {
  sent: { label: "Sent", tone: "bg-emerald-50 text-emerald-700" },
  applied: { label: "Applied", tone: "bg-emerald-50 text-emerald-700" },
  failed: { label: "Failed", tone: "bg-red-50 text-red-700" },
  skipped: { label: "Held back", tone: "bg-slate-100 text-slate-600" },
};

const when = (date) => new Date(date).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

// The one-click portals, whose applications never carry a tailored resume.
const ONE_CLICK = { naukri: "Naukri", foundit: "Foundit", instahyre: "Instahyre" };

/**
 * What a job or post row itself says went out (desktop applicationOf), for when no send was recorded: every application before resume tracking.
 * @param {object} row  the post, or the job as getJob returns it (`application` already parsed)
 * @param {"post"|"job"|"external_job"} targetType
 * @returns {{sent: boolean, oneClick: string|null}}
 */
export function historyOf(row, targetType) {
  if (!row) return { sent: false, oneClick: null };
  if (targetType === "post") {
    return { sent: ["message sent", "responded"].includes(String(row.status || "").toLowerCase()) || !!row.isEmailSent, oneClick: null };
  }
  if (targetType === "job") {
    const sent = !!row.hasAppliedOnEasyApply;
    // An application on the company's site records its provider; Easy Apply records none.
    return { sent, oneClick: sent && !row.application?.provider ? "Easy Apply" : null };
  }
  const sent = !!(row.hasAppliedOnEasyApply || row.hasAppliedOnExternalJob);
  const platform = ONE_CLICK[String(row.platformName || "").toLowerCase()] || null;
  return { sent, oneClick: sent && !row.externalJobAtsProvider && platform ? `${platform} quick apply` : null };
}

/** The desktop's resumeSentFor, rebuilt from the backend's events (newest first): the first send that reached someone, and every send oldest first. */
function resumeSentOf(resumesSent) {
  const events = [...(resumesSent || [])].reverse();
  const sends = events.map((e) => ({ channel: e.channel, platformName: null, outcome: e.actionOutcome, kind: e.selectedKind, at: e.createdAt }));
  const first = events.find((e) => e.actionOutcome === "sent" || e.actionOutcome === "applied");
  if (!first) return { resume: null, sends };
  return {
    resume: { status: "sent", kind: first.selectedKind, variantId: first.variant?.id ?? null, fileName: null, changes: first.variant?.changes ?? null, coverage: first.variant?.coverage ?? null },
    sends,
  };
}

// The job panels are modal at z-index 1000; the tooltip has to open above them.
function InfoTip({ text }) {
  return (
    <Tooltip.Provider>
      <Tooltip.Root>
        <Tooltip.Trigger aria-label={text} className="grid size-6 cursor-help place-items-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700">
          <Info size={15} />
        </Tooltip.Trigger>
        <Tooltip.Content side="top" positionerClassName="z-[1100]" popupClassName="max-w-[260px]">{text}</Tooltip.Content>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}

// One resume, as a file: its name, one plain line, why it was or was not tailored behind the icon, and the one thing to do with it.
function ResumeRow({ fileName, detail, info, action }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-[var(--color-border-default,#e5e7eb)] px-4 py-3">
      <span className="grid h-10 w-9 shrink-0 place-items-center rounded-md bg-red-50 text-2xs font-bold tracking-wide text-red-600">PDF</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1">
          <p className="m-0 truncate !whitespace-nowrap text-base font-semibold text-slate-900">{fileName}</p>
          <InfoTip text={info} />
        </div>
        <p className="m-0 truncate !whitespace-nowrap text-sm text-slate-500">{detail}</p>
      </div>
      {action}
    </div>
  );
}

const tailoredDetail = (resume) => {
  const parts = [resume.status === "sent" ? "Tailored for this job" : "Tailored, not sent yet"];
  if (resume.coverage?.total) parts.push(`${resume.coverage.before} → ${resume.coverage.after} of ${resume.coverage.total} keywords`);
  return parts.join(" · ");
};

/**
 * @param {{resumesSent: Array<object>, history?: {sent: boolean, oneClick: string|null}|null}} props
 *   resumesSent is the job's or post's `resumesSent` from getJob/getPost; history is what the row itself says went out (historyOf), used when no send was recorded
 */
const ResumeSent = ({ resumesSent, history = null }) => {
  const { href } = useDashboardLinks();
  const { resume, sends } = resumeSentOf(resumesSent);
  const baseWent = resume?.kind === "base" || (!resume && !sends.length && history?.sent);

  if (!resume && !sends.length && !history?.sent) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 px-5 py-6 text-center">
        <p className="m-0 text-base font-medium text-slate-900">No resume has gone out for this yet</p>
        <p className="m-0 mt-1 text-sm leading-relaxed text-slate-500">When a message, email or application goes out, the resume it carried shows here, and every later one for this job uses the same file.</p>
      </div>
    );
  }

  const baseInfo = history?.oneClick || sends.some((send) => send.channel === "easy_apply")
    ? `Not tailored. Resumes aren't tailored for ${history?.oneClick || "Easy Apply"} applications.`
    : resume
      ? "Not tailored. Tailoring was off, or found nothing to change for this job."
      : "Not tailored. This went out before resume tailoring started.";

  return (
    <div className="flex flex-col gap-5">
      {baseWent ? (
        <ResumeRow fileName={resume?.fileName || "Your resume"} detail="Your resume on file" info={baseInfo} action={null} />
      ) : resume ? (
        <ResumeRow
          fileName={resume.fileName || "Tailored resume"}
          detail={tailoredDetail(resume)}
          info={resume.status === "sent"
            ? `Tailored for this job${resume.changes ? ` with ${resume.changes} changes` : ""}. Every later message or application for it sends this same file.`
            : "Tailored for this job but not sent yet. The next message or application for it will carry this one."}
          action={resume.variantId ? (
            <Link
              href={`${href("/tailor-resume")}?variant=${encodeURIComponent(resume.variantId)}`}
              className="ui-button ui-button--outline ui-button--size-sm shrink-0 gap-1.5"
            >
              Open <ArrowRight size={14} />
            </Link>
          ) : null}
        />
      ) : null}

      {sends.length ? (
        <div>
          <p className="m-0 mb-2 text-sm font-semibold text-slate-900">Where it went</p>
          <ul className="m-0 flex list-none flex-col divide-y divide-slate-100 p-0">
            {sends.map((send, i) => {
              const outcome = OUTCOMES[send.outcome] ?? { label: send.outcome, tone: "bg-slate-100 text-slate-600" };
              return (
                <li key={i} className="flex items-center gap-3 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-base text-slate-900">{channelOf(send)}</span>
                    <span className="block text-xs text-slate-500">{when(send.at)}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${outcome.tone}`}>{outcome.label}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
};

export default ResumeSent;
