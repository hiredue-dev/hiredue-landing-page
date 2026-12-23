"use client";

// The desktop's job/post detail panel (ApplicationPage SidebarModal, "JobDetailsSidebar"), read-only: it loads the selected post or job itself and shows it without any of the desktop's editing.
import { useEffect, useState } from 'react';
import { Briefcase, Calendar, Check, ExternalLink, MapPin, Target, X } from "lucide-react";
import Dialog from '../../../../components/ui/Dialog.jsx';
import Button from '../../../../components/ui/Button.jsx';
import ResumeSent, { historyOf } from '../../../../components/ResumeSent.jsx';
import FilledInfoTab from '../../../EasyApplyPage/FilledInfoTab.jsx';
import { useResource } from '../../../../../hooks/useResource.js';
import { getJob, getPost } from '../../../../../services/dashboardService.js';
import { styles } from './styles.js';
import '../../../../components/ui/Button.css';
import './SidebarModal.css';

// Render a raw post_date (often an ISO string) as a readable date; null for empty values so callers can fall back.
const formatPostDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return typeof value === 'string' ? value : null;
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const textareaStyle = {
  width: '100%',
  resize: 'vertical',
  padding: '0.875rem',
  fontSize: '0.95rem',
  lineHeight: '1.55',
  color: 'var(--color-content-primary)',
  backgroundColor: 'var(--color-surface-default, var(--hd-slate-50))',
  border: '0.07325rem solid',
  borderColor: 'var(--color-border-default)',
  borderRadius: 'var(--radius-lg)',
  fontFamily: 'inherit',
  outline: 'none',
  boxSizing: 'border-box',
  transition: 'border-color 0.2s ease, background-color 0.2s ease',
};

const inputStyle = {
  width: '100%',
  padding: '0.625rem 0.875rem',
  fontSize: '0.95rem',
  color: 'var(--color-content-primary)',
  backgroundColor: 'var(--color-surface-default, var(--hd-slate-50))',
  border: '0.07325rem solid var(--color-border-default)',
  borderColor: 'var(--color-border-default)',
  borderRadius: 'var(--radius-lg)',
  fontFamily: 'inherit',
  outline: 'none',
  boxSizing: 'border-box',
};

const sectionDivider = {
  borderTop: '0.07325rem solid var(--color-border-default)',
  marginTop: '1.5rem',
  paddingTop: '1.5rem',
};

// A link styled as the desktop's outline/primary Button; links leave the dashboard in a new tab.
const LinkButton = ({ href, variant = 'outline', size = 'sm', children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className={`ui-button ui-button--${variant} ui-button--size-${size}`}>
    {children}
  </a>
);

const MessageBlock = ({ value, rows = 8 }) => (
  <textarea readOnly value={value} rows={rows} style={textareaStyle} />
);

const SentBadge = ({ label = "Sent" }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: '0.375rem',
      color: 'var(--hd-green-600)',
      fontSize: '0.875rem',
      fontWeight: 600,
      background: 'var(--hd-green-100)',
      border: '1px solid var(--hd-green-300)',
      borderRadius: '999px',
      padding: '0.35rem 0.65rem',
    }}
  >
    <Check size="0.875rem" />
    {label}
  </div>
);

const MessagesTab = ({ job }) => {
  const showLinkedIn = !!job.linkedinMessageBody;
  const showEmail = !!job.emailMessageBody;
  const linkedInSent = job.status === 'message sent' || job.status === 'responded';
  const emailSent = !!job.isEmailSent;

  if (!showLinkedIn && !showEmail) {
    return (
      <p style={{ color: 'var(--color-content-secondary)', fontSize: '0.95rem' }}>
        No messages configured for this application.
      </p>
    );
  }

  return (
    <>
      {showLinkedIn && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <h3 style={styles.sectionTitle}>LinkedIn Message</h3>
            {linkedInSent && <SentBadge label="Message Sent" />}
          </div>
          <MessageBlock value={job.linkedinMessageBody || ''} rows={10} />
        </div>
      )}

      {showEmail && (
        <div style={sectionDivider}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <h3 style={styles.sectionTitle}>Email to Recruiter</h3>
            {emailSent && <SentBadge label="Email Sent" />}
          </div>

          {job.mentionedEmail && (
            <div style={{ marginBottom: '0.875rem' }}>
              <div style={styles.metaFieldLabel}>To</div>
              <div style={{ fontSize: '0.95rem', color: 'var(--color-content-primary)', fontWeight: '500' }}>
                {job.mentionedEmail}
              </div>
            </div>
          )}

          <div style={{ marginBottom: '0.75rem' }}>
            <div style={styles.metaFieldLabel}>Subject</div>
            <input type="text" value={job.emailMessageSubject || ''} style={inputStyle} readOnly />
          </div>

          <div>
            <div style={styles.metaFieldLabel}>Body</div>
            <MessageBlock value={job.emailMessageBody || ''} rows={10} />
          </div>
        </div>
      )}
    </>
  );
};

/** The backend's job in the shape the desktop panel reads (desktop AtsPage jobToCard). */
const jobToPanel = (job) => ({
  ...job,
  isDirectApply: true,
  jobTitle: job.jobTitle || 'Untitled Job',
  hiringCompany: job.hiringCompany || 'Unknown Company',
  jobLocation: job.location || 'Not specified',
  relevanceScore: job.matchPercentage ?? 0,
});

// Same cache keys as the rest of the dashboard, so a row opened twice is shown at once.
const keyOf = (s) => (s ? (s.kind === 'post' ? `post:${s.id}` : `job:${s.kind}:${s.id}`) : null);

const PanelState = ({ error, onRetry }) =>
  error ? (
    <div style={styles.contentArea}>
      <p style={{ ...styles.paragraph, color: 'var(--hd-red-600)' }}>{error}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>Try again</Button>
    </div>
  ) : (
    <div style={styles.contentArea} aria-busy="true" aria-label="Loading details">
      <div className="hd-skeleton" style={{ height: '2rem', width: '60%', borderRadius: 'var(--radius-md)', marginBottom: '0.75rem' }} />
      <div className="hd-skeleton" style={{ height: '1rem', width: '40%', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem' }} />
      <div className="hd-skeleton" style={{ height: '8rem', borderRadius: 'var(--radius-lg)' }} />
    </div>
  );

/**
 * @param {{selection: {kind: "post"|"job"|"external_job", id: string, title?: string}|null, onClose: () => void}} props
 */
const JobDetailsSidebar = ({ selection, onClose }) => {
  const [activeTab, setActiveTab] = useState('Description');

  // Retain the last selection so the panel keeps its content during the exit transition.
  const [shown, setShown] = useState(null);
  useEffect(() => {
    if (selection) setShown(selection);
  }, [selection]);

  const key = keyOf(shown);
  const { data, error, loading, reload } = useResource(
    key,
    () => (shown.kind === 'post' ? getPost(shown.id) : getJob(shown.kind, shown.id)),
    { refreshMs: 0 }
  );

  // A job and a post have different tabs, so a tab left open on the last one may not exist on this one.
  useEffect(() => {
    if (key) setActiveTab('Description');
  }, [key]);

  const isOpen = !!selection;

  const handleOpenChange = (open) => {
    if (!open) onClose();
  };

  if (!shown) return null;

  const isJob = shown.kind !== 'post';
  const currentJob = data ? (isJob ? jobToPanel(data) : data) : null;

  // Scraped posts that aren't job openings have no jobTitle; don't surface raw post content as the header.
  const rawTitle = currentJob ? currentJob.jobTitle || currentJob.title || '' : shown.title || '';
  const looksLikeContent = rawTitle.length > 80;
  const headerTitle = !rawTitle || looksLikeContent ? 'Post Details' : rawTitle;

  return (
    <Dialog.Root open={isOpen} onOpenChange={handleOpenChange} modal="trap-focus">
      <Dialog.Content
        popupClassName="sidebar-modal__popup"
        backdropClassName="sidebar-modal__backdrop"
      >
        <Dialog.Close
          style={styles.closeButton}
          aria-label="Close details"
        >
          <X size="1em" />
        </Dialog.Close>

        {!currentJob ? (
          <>
            <div style={styles.header}>
              <Dialog.Title style={styles.jobTitle} title={headerTitle}>
                {headerTitle}
              </Dialog.Title>
            </div>
            {loading ? (
              <PanelState />
            ) : (
              <PanelState error={error || "Couldn't find this item. It may have been removed in the desktop app."} onRetry={reload} />
            )}
          </>
        ) : (
          <PanelBody job={currentJob} isJob={isJob} kind={shown.kind} headerTitle={headerTitle} activeTab={activeTab} setActiveTab={setActiveTab} />
        )}
      </Dialog.Content>
    </Dialog.Root>
  );
};

const PanelBody = ({ job: currentJob, isJob, kind, headerTitle, activeTab, setActiveTab }) => {
  const description = currentJob.postContent || null;
  const requirements = currentJob.jobRequirements ? [currentJob.jobRequirements] : ['Not mentioned'];
  const tabs = isJob ? ['Description', 'Filled Info', 'Resume'] : ['Description', 'Author Details', 'Messages', 'Resume'];
  const status = String(currentJob.status || 'Applied');
  const jobLink = currentJob.atsApplyLink || currentJob.externalJobLink || currentJob.jobLink || null;
  const lastUpdate = currentJob.updatedAt || currentJob.createdAt ? new Date(currentJob.updatedAt || currentJob.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'Recent';

  return (
    <>
      <div style={styles.header}>
        <Dialog.Title style={styles.jobTitle} title={headerTitle}>
          {headerTitle}
        </Dialog.Title>
        <div style={styles.companyName}>
          {currentJob.hiringCompany || currentJob.company || 'Unknown Company'}
        </div>

        <span style={{ ...styles.statusButton, display: 'inline-block' }}>
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </span>
      </div>

      <div style={styles.metaGrid}>
        <div style={styles.metaItem}>
          <div style={styles.metaLabel}>
            <MapPin size="1em" /> Location
          </div>
          <div style={styles.metaValue}>
            {currentJob.jobLocation || currentJob.location || 'Not specified'}
          </div>
        </div>
        {isJob ? (
          <>
            <div style={styles.metaItem}>
              <div style={styles.metaLabel}>
                <Target size="1em" /> Match
              </div>
              <div style={styles.metaValue}>
                {currentJob.isRelevant == null ? 'Not evaluated' : `${currentJob.relevanceScore ?? 0}% • ${currentJob.isRelevant ? 'Relevant' : 'Not relevant'}`}
              </div>
            </div>
            <div style={styles.metaItem}>
              <div style={styles.metaLabel}>
                <Calendar size="1em" /> Last update
              </div>
              <div style={styles.metaValue}>{lastUpdate}</div>
            </div>
          </>
        ) : (
          <>
            <div style={styles.metaItem}>
              <div style={styles.metaLabel}>
                <Briefcase size="1em" /> Job Type
              </div>
              <div style={styles.metaValue}>
                {currentJob.jobType || 'Full-time'}
              </div>
            </div>
            <div style={styles.metaItem}>
              <div style={styles.metaLabel}>
                <Calendar size="1em" /> Date Posted
              </div>
              <div style={styles.metaValue}>
                {formatPostDate(currentJob.postDate) || formatPostDate(currentJob.createdAt) || 'Recent'}
              </div>
            </div>
          </>
        )}
      </div>

      <div style={styles.tabsContainer}>
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            style={
              activeTab === tab
                ? { ...styles.tab, ...styles.activeTab }
                : styles.tab
            }
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      <div style={styles.contentArea}>
        {activeTab === 'Description' && isJob && (
          <>
            {jobLink && (
              <div style={{ marginBottom: '1rem' }}>
                <LinkButton href={jobLink}>
                  Open job posting <ExternalLink size={13} style={{ marginLeft: '0.35rem' }} />
                </LinkButton>
              </div>
            )}
            <h3 style={styles.sectionTitle}>About the Role</h3>
            {currentJob.jobDescription ? (
              <pre style={{ ...styles.paragraph, whiteSpace: 'pre-wrap', fontFamily: 'inherit', margin: 0 }}>{currentJob.jobDescription}</pre>
            ) : (
              <p style={styles.paragraph}>No description captured for this job.</p>
            )}
          </>
        )}

        {activeTab === 'Filled Info' && <FilledInfoTab job={currentJob} />}

        {activeTab === 'Description' && !isJob && (
          <>
            {currentJob.postURL && (
              <div style={{ marginBottom: '1rem' }}>
                <LinkButton href={currentJob.postURL}>
                  Open post <ExternalLink size={13} style={{ marginLeft: '0.35rem' }} />
                </LinkButton>
              </div>
            )}

            <h3 style={styles.sectionTitle}>About the Role</h3>
            <p style={{ ...styles.paragraph, whiteSpace: 'pre-wrap' }}>{description || 'No description captured for this post.'}</p>

            <h3 style={styles.sectionTitle}>Requirements</h3>
            <ul style={styles.list}>
              {requirements.map((req, i) => (
                <li key={i} style={styles.listItem}>
                  {req}
                </li>
              ))}
            </ul>
          </>
        )}

        {activeTab === 'Author Details' && (
          <div>
            <h3 style={styles.sectionTitle}>Posted By</h3>
            <p style={styles.paragraph}>
              <strong>Name:</strong> {currentJob.author?.name || 'N/A'}
            </p>
            {currentJob.author?.designation && (
              <p style={styles.paragraph}>
                <strong>Role:</strong> {currentJob.author.designation}
              </p>
            )}
            <p style={styles.paragraph}>
              <strong>Company:</strong>{' '}
              {currentJob.author?.currentCompany || currentJob.hiringCompany}
            </p>
            {currentJob.author?.profileUrl && (
              <div style={styles.actionGroup}>
                <LinkButton href={currentJob.author.profileUrl} variant="primary" size="md">
                  View Profile
                </LinkButton>
              </div>
            )}
          </div>
        )}

        {activeTab === 'Messages' && <MessagesTab job={currentJob} />}

        {activeTab === 'Resume' && (
          <ResumeSent resumesSent={currentJob.resumesSent} history={historyOf(currentJob, kind)} />
        )}
      </div>
    </>
  );
};

export default JobDetailsSidebar;
