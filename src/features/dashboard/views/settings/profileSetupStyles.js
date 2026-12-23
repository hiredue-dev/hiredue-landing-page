// The desktop's profile form styles (components/ProfileSetup/styles.js), copied as-is.

export const profileSetupStyles = {
  // Page Wrapper (less boxed feeling). position:relative anchors the grid-line
  // background decor (.hd-grid-bg, see index.css) rendered as its first child.
  pageWrapper: {
    width: "100%",
    padding: "2.5rem 2.25rem",
    display: "flex",
    justifyContent: "center",
    position: "relative",
  },
  logo: {
    width: "3.9375rem",
    height: "3.9375rem",
    objectFit: "contain",
  },

  // Main Content Column (focused width). Raised above the grid-line decor.
  shell: {
    width: "100%",
    maxWidth: "91.875rem",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "1.25rem",
    fontFamily: "'Inter', system-ui, sans-serif",
    padding: "0.75rem 1.875rem 1.25rem",
    boxSizing: "border-box",
    position: "relative",
    zIndex: 1,
  },

  // Header Row (Tabs + Next Button)
  brandWrap: {
    display: "flex",
    alignItems: "center",
    gap: "0.9375rem",
    flexShrink: 0,
    padding: "0.375rem 0.5625rem",
  },

  brandText: {
    margin: 0,
    fontSize: "2.25rem",
    fontWeight: 700,
    lineHeight: 1,
    color: "var(--color-content-primary)",
  },

  topControls: {
    display: "flex",
    alignItems: "center",
    gap: "1.875rem",
    justifyContent: "space-between",
    width: "100%",
    padding: "0.1875rem 0.5625rem 0",
  },

  topDivider: {
    width: "100%",
    borderTop: "0.09375rem solid var(--color-border-default)",
    marginTop: "-0.5625rem",
  },

  // Tabs (more subtle & aligned)
  tabs: {
    display: "flex",
    gap: "1.875rem",
  },

  tabButton: {
    border: "none",
    background: "transparent",
    padding: "0.5625rem 0",
    fontWeight: 600,
    fontSize: "1.3125rem",
    cursor: "pointer",
    borderBottom: "0.1875rem solid transparent",
    opacity: 0.6,
    transition: "all 0.2s ease",
  },

  activeTab: {
    borderBottom: "0.28125rem solid var(--color-brand-primary)",
    opacity: 1,
  },

  tabTitle: {
    fontSize: "2rem",
    fontWeight: 700,
    margin: 0,
    lineHeight: 1.2,
    textAlign: "center",
    color: "var(--color-content-primary)",
  },

  tabSubtitle: {
    margin: "-0.5rem 0 0",
    fontSize: "1.0625rem",
    lineHeight: 1.5,
    textAlign: "center",
    color: "var(--color-content-secondary)",
    opacity: 0.85,
  },

  // Card surface. Matches the Jobs / dashboard cards (soft border + small
  // shadow) so Settings doesn't read as a different app. The max-width keeps
  // two-column rows from stretching across a 1440px window, where a text input
  // ends up ~700px wide and the form stops looking like a form.
  formCard: {
    backgroundColor: "var(--hd-white)",
    border: "0.09375rem solid var(--color-border-default, var(--hd-gray-200))",
    borderRadius: "var(--radius-lg)",
    width: "100%",
    maxWidth: "68rem",
    padding: "2rem 2.25rem 1.75rem",
    display: "flex",
    flexDirection: "column",
    gap: "1.5rem",
    boxShadow: "0 0.0625rem 0.1875rem rgba(15, 23, 42, 0.06)",
    boxSizing: "border-box",
  },

  // Better Responsive Grid (2 columns by default)
  grid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "1rem 1.5rem",
  },

  // Two column layout for medium screens (handle in media query)
  gridTwoColumn: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "1rem 1.5rem",
  },

  // Fields
  fieldWrap: {
    display: "flex",
    flexDirection: "column",
    gap: "0.5rem",
  },

  label: {
    fontSize: "1rem",
    fontWeight: 600,
    opacity: 0.8,
  },

  checkboxRow: {
    display: "flex",
    alignItems: "center",
    gap: "0.5rem",
  },

  input: {
    borderRadius: "var(--radius-lg)",
    minHeight: "3rem",
    backgroundColor: "var(--color-surface-base)",
    border: "0.09375rem solid var(--color-border-default)",
    padding: "0.75rem 1rem",
    fontSize: "1rem",
    outline: "none",
    transition: "all 0.2s ease",
    width: "100%",
    boxSizing: "border-box",
  },

  // Address Autocomplete Wrapper (full width)
  addressAutocompleteWrap: {
    width: "100%",
    display: "flex",
    flexDirection: "column",
    position: "relative",
  },

  // Add Education (more inviting)
  addItemContainer: {
    width: '100%',
    boxSizing: 'border-box',
    border: '0.1875rem dashed var(--color-border-default)',
    borderRadius: 'var(--radius-lg)',
    backgroundColor: 'var(--color-surface-base)',
    padding: '1.6875rem',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: '1.5rem',
    transition: 'all 0.2s ease',
  },

  addItemButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.75rem',
    fontSize: '1.3125rem',
    fontWeight: 600,
    color: 'var(--color-content-secondary)',
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
  },

  addItemIcon: {
    width: '1.6875rem',
    height: '1.6875rem',
    borderRadius: '50%',
    backgroundColor: 'var(--color-surface-elevated)',
    border: '0.09375rem solid var(--color-border-default)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.3125rem',
  },

  addItemButtonHover: {
    backgroundColor: "var(--color-surface-elevated)",
    borderColor: "var(--color-brand-secondary)",
    transform: "translateY(-0.09375rem)",
  },

  addItemButtonActive: {
    transform: "translateY(0)",
  },

  addItemButtonFocus: {
    outline: "none",
    boxShadow: "0 0 0 0.28125rem rgba(0, 0, 0, 0.06)",
  },

  // Items Container (for education and external links)
  itemsContainer: {
    display: "flex",
    flexDirection: "column",
    gap: "2.25rem",
  },

  sectionHeading: {
    display: "flex",
    alignItems: "center",
    gap: "0.625rem",
    paddingBottom: "1rem",
    marginBottom: "-0.75rem",
    borderBottom: "0.09375rem solid var(--color-border-default)",
  },

  sectionHeadingIcon: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    color: "var(--color-brand-primary)",
    height: "2rem",
    width: "2rem"
  },

  sectionHeadingText: {
    margin: 0,
    fontSize: "1.375rem",
    fontWeight: 700,
    letterSpacing: '0.01rem',
    lineHeight: 1.2,
    color: "var(--color-content-primary)",
  },
  instanceHeader: {
    // position: "absolute",
    top: '0',
    left: "0",
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
  },
  sectionTitle: {
    margin: 0,
    fontSize: "2rem",
    fontWeight: 600,
    letterSpacing: '0.01rem',
    lineHeight: 1.2,
    color: "var(--color-content-primary)",
  },

  // Item Row (card for each entry) - modified to be completely flat, no card in card!
  itemRow: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "1.875rem",
    padding: "5rem 0 1.875rem",
    borderRadius: "0",
    border: "none",
    borderBottom: "0.09375rem solid var(--color-border-default)",
    position: "relative",
    alignItems: "flex-end",
    transition: "all 0.2s ease",
  },

  // Info Box (less heavy)
  infoBox: {
    borderRadius: "var(--radius-lg)",
    padding: "1.6875rem 1.875rem",
    display: "flex",
    gap: "1.125rem",
    fontSize: "1.3125rem",
    lineHeight: 1.5,
    opacity: 0.85,
  },

  // Footer (better CTA placement)
  footer: {
    display: "flex",
    justifyContent: "flex-start",
    alignItems: "center",
    marginTop: "1.5rem",
  },

  stepText: {
    fontSize: "1.125rem",
    letterSpacing: "0.09375rem",
    opacity: 0.6,
  },

  nextButton: {
    border: "none",
    backgroundColor: "var(--color-brand-primary)",
    color: "var(--color-surface-base)",
    borderRadius: "var(--radius-lg)",
    padding: "1.125rem 2.25rem",
    fontWeight: 600,
    fontSize: "1.3125rem",
    cursor: "pointer",
    transition: "transform 0.15s ease",
  },

  tabDescriptionBox: {
    border: "0.09375rem solid var(--color-border-default)",
    borderLeft: "0.375rem solid var(--color-brand-primary)",
    borderRadius: "var(--radius-lg)",
    backgroundColor: "transparent",
    padding: "1.3125rem 1.5rem",
    marginTop: "1.125rem",
    display: "flex",
    alignItems: "flex-start",
    gap: "1.125rem",
  },

  tabDescriptionIcon: {
    width: "1.6875rem",
    height: "1.6875rem",
    color: "var(--color-brand-primary)",
    flexShrink: 0,
    marginTop: "0.1875rem",
  },

  tabDescriptionContent: {
    display: "flex",
    flexDirection: "column",
  },

  tabDescriptionText: {
    margin: 0,
    fontSize: "1.21875rem",
    lineHeight: 1.6,
    color: "var(--color-brand-secondary)",
  },

  removeButton: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "2.625rem",
    height: "2.625rem",
    top: "0",
    right: "0",
    padding: 0,
    border: "none",
    backgroundColor: "transparent",
    color: "var(--color-content-muted, var(--hd-gray-400))",
    cursor: "pointer",
    transition: "all 0.2s ease",
  },


	saveButton:{
		border: "none",
		backgroundColor: "var(--color-brand-primary)",
		color: "var(--color-surface-base)",
		borderRadius: "var(--radius-lg)",
		padding: "1.125rem 2.25rem",
		fontWeight: 600,
		fontSize: "1.3125rem",
		cursor: "pointer",
		transition: "transform 0.15s ease",
	},
	updateButton:{
		border: "none",
		backgroundColor: "var(--color-brand-primary)",
		color: "var(--color-surface-base)",
		borderRadius: "var(--radius-lg)",
		padding: "1.125rem 2.25rem",
		fontWeight: 600,
		fontSize: "1.3125rem",
		cursor: "pointer",
		transition: "transform 0.15s ease",
	}

};
