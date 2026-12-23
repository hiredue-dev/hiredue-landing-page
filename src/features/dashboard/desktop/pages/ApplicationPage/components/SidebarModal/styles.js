// The desktop's job panel inline styles (SidebarModal/styles.js). Copied verbatim.
export const styles = {
  // Header Section
  header: {
    padding: '1.5rem 1.75rem 1.25rem 1.75rem',
    borderBottom: '0.07325rem solid var(--color-border-default)',
  },
  closeButton: {
    position: 'absolute',
    top: '1.125rem',
    right: '1.125rem',
    background: 'none',
    border: 'none',
    fontSize: '1.25rem',
    cursor: 'pointer',
    color: 'var(--color-content-secondary)',
    padding: '0.375rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 'var(--radius-md)',
  },
  jobTitle: {
    fontSize: '1.5rem',
    fontWeight: '700',
    color: 'var(--color-content-primary)',
    margin: 0,
    marginBottom: '0.25rem',
    lineHeight: 1.2,
    // Clamp to two lines so a long fallback title (e.g. raw post content for
    // scraped posts with no jobTitle) can't blow up the header layout.
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
    wordBreak: 'break-word',
  },
  companyName: {
    fontSize: '1rem',
    color: 'var(--color-content-secondary)',
    marginBottom: '0.875rem',
  },
  statusButton: {
    padding: '0.375rem 1rem',
    borderRadius: 'var(--radius-lg)',
    border: '0.07325rem solid var(--hd-purple-600)',
    backgroundColor: 'transparent',
    color: 'var(--hd-purple-600)',
    fontWeight: '600',
    fontSize: '0.82rem',
    cursor: 'default',
    letterSpacing: '0.02em',
  },

  // Meta Info Grid (Location, Salary, Date)
  metaGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '1rem 1.5rem',
    padding: '1.25rem 1.75rem',
    backgroundColor: 'transparent',
  },
  metaItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.375rem',
    minWidth: 0,
  },
  metaLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.82rem',
    color: 'var(--color-content-secondary)',
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  metaValue: {
    fontSize: '1rem',
    fontWeight: '600',
    color: 'var(--color-content-primary)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },

  // Tabs
  tabsContainer: {
    display: 'flex',
    padding: '0 1.75rem',
    borderBottom: '0.07325rem solid var(--color-border-default)',
  },
  tab: {
    padding: '0.85rem 0.3rem',
    marginRight: '1.75rem',
    background: 'none',
    border: 'none',
    fontSize: '0.95rem',
    fontWeight: '600',
    color: 'var(--color-content-secondary)',
    cursor: 'pointer',
    borderBottom: '0.17578rem solid transparent',
    marginBottom: '-0.07325rem',
  },
  activeTab: {
    color: 'var(--color-brand-primary)',
    borderBottom: '0.17578rem solid var(--color-brand-primary)',
  },

  // Scrollable Content Area
  contentArea: {
    flex: 1,
    overflowY: 'auto',
    padding: '1.5rem 1.75rem',
  },
  sectionTitle: {
    fontSize: '1.1rem',
    fontWeight: '700',
    color: 'var(--color-content-primary)',
    marginBottom: '0.625rem',
    marginTop: '0.25rem',
  },
  paragraph: {
    fontSize: '0.95rem',
    lineHeight: '1.55',
    color: 'var(--color-content-secondary)',
    marginBottom: '1rem',
  },
  list: {
    paddingLeft: '1.125rem',
    marginBottom: '1rem',
  },
  listItem: {
    fontSize: '0.95rem',
    lineHeight: '1.55',
    color: 'var(--color-content-secondary)',
    marginBottom: '0.375rem',
  },
  metaFieldLabel: {
    fontSize: '0.78rem',
    fontWeight: '600',
    color: 'var(--color-content-secondary)',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    marginBottom: '0.35rem',
  },

  // Actions
  actionGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.87891rem',
  },
};
