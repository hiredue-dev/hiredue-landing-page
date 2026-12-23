// The desktop's board styles (pages/AtsPage/stylesNew.js), used by Pipeline and Jobs. Copied verbatim.
export const atsPageStyles = {
  // Top-level page container
  pageContainer: {
    padding: '2.34375rem',
    fontFamily: "'Inter', Tahoma, Geneva, Verdana, sans-serif",
    backgroundColor: 'var(--hd-gray-50)',
    height: '100%',
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
  },

  // Step 1: boardWrapper — flex column, clips to page height
  boardWrapper: {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    minHeight: 0,         // lets it shrink inside the page flex column
    overflow: 'hidden',   // hard clip so nothing bleeds out of the rounded box
    padding: '1.17188rem 0.58594rem 1.17188rem 1.17188rem',
    border: '0.07325rem solid var(--hd-slate-200)',
    borderRadius: 'var(--radius-lg)',
    backgroundColor: 'var(--hd-white)',
    boxSizing: 'border-box',
  },

  // Step 2: boardContainer — takes the full wrapper height, scrolls horizontally
  boardContainer: {
    display: 'flex',
    flexDirection: 'row',
    gap: '1.17188rem',
    overflowX: 'auto',
    overflowY: 'hidden',   // prevents column content from pushing height
    flex: 1,
    minHeight: 0,
    height: '100%',        // concrete height anchor for child columns
    alignItems: 'stretch', // all columns grow to the same height
    paddingBottom: '0.58594rem',
    paddingRight: '0.58594rem',
    boxSizing: 'border-box',
    WebkitOverflowScrolling: 'touch',
    scrollSnapType: 'x proximity',
  },

  // Step 3: columnContainer — fixed width, fills row height, clips for border-radius
  columnContainer: {
    flex: '0 0 22rem',
    minWidth: '22rem',
    width: '22rem',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--hd-gray-50)',
    borderRadius: 'var(--radius-lg)',
    border: '0.07325rem solid var(--hd-gray-200)',
    overflow: 'hidden',    // required: clips cardList scroll at border-radius edge
    height: '100%',        // fills the boardContainer height
    boxSizing: 'border-box',
    boxShadow: '0 0.07325rem 0.29297rem rgba(0,0,0,0.05)',
    transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
    scrollSnapAlign: 'start',
  },

  columnContainerOver: {
    borderColor: 'var(--color-brand-primary, var(--hd-indigo-500))',
    boxShadow: '0 0 0 0.14648rem rgba(99,102,241,0.2), 0 0.29297rem 1.17188rem rgba(99,102,241,0.08)',
  },

  // columnHeader — fixed height, never scrolls
  columnHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.58594rem',
    padding: '1.02539rem 1.17188rem',
    borderBottom: '0.07325rem solid var(--hd-gray-200)',
    backgroundColor: 'var(--hd-white)',
    flexShrink: 0,          // never shrink — always visible at top
  },

  columnDot: {
    width: '0.73242rem',
    height: '0.73242rem',
    borderRadius: '50%',
    flexShrink: 0,
  },

  columnTitle: {
    fontSize: '1.02539rem',
    fontWeight: '700',
    color: 'var(--hd-slate-900)',
    flex: 1,
    margin: 0,
  },

  columnCount: {
    fontSize: '0.87891rem',
    color: 'var(--hd-gray-400)',
    fontWeight: '600',
    backgroundColor: 'var(--hd-gray-100)',
    padding: '0.14648rem 0.58594rem',
    borderRadius: '999px',
    border: '0.07325rem solid var(--hd-gray-200)',
  },

  // Step 4: cardList — takes remaining column height, scrolls vertically
  cardList: {
    flex: 1,
    minHeight: 0,           // critical: allows flex child to scroll instead of grow
    overflowY: 'auto',
    overflowX: 'hidden',
    padding: '0.73242rem',
    paddingBottom: '2.34375rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.73242rem',
    scrollbarWidth: 'none',
    msOverflowStyle: 'none',
    WebkitMaskImage: 'linear-gradient(to bottom, black 85%, transparent 100%)',
    maskImage: 'linear-gradient(to bottom, black 85%, transparent 100%)',
  },

  cardListOver: {
    backgroundColor: 'color-mix(in srgb, var(--hd-indigo-500) 3%, transparent)',
  },

  // Job Card
  jobCard: {
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--hd-white)',
    borderWidth: '0.07325rem',
    borderStyle: 'solid',
    borderColor: 'var(--hd-gray-200)',
    borderRadius: 'var(--radius-lg)',
    boxShadow: 'none',
    transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
    overflow: 'hidden',
    cursor: 'pointer',
    flexShrink: 0,          // cards must never compress — they define their own height
  },

  jobCardDragOverlay: {
    boxShadow: '0 1.17188rem 2.92969rem rgba(0,0,0,0.15), 0 0.29297rem 0.87891rem rgba(0,0,0,0.08)',
    borderColor: 'var(--color-brand-primary, var(--hd-indigo-500))',
    transform: 'rotate(1deg) scale(1.02)',
    cursor: 'grabbing',
    borderRadius: 'var(--radius-lg)',
    backgroundColor: 'var(--hd-white)',
  },

  dragHandle: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.41016rem',
    padding: '0.41016rem 1.02539rem',
    cursor: 'grab',
    color: '#CBD5E1',
    borderBottom: '0.07325rem solid var(--hd-gray-100)',
    backgroundColor: 'var(--hd-zinc-50)',
    userSelect: 'none',
    flexShrink: 0,
  },

  dragHandleIcon: {
    color: '#CBD5E1',
    flexShrink: 0,
  },

  dragHint: {
    fontSize: '0.65rem',
    fontWeight: '500',
    color: '#CBD5E1',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    userSelect: 'none',
  },

  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.73242rem',
    padding: '0.87891rem 1.17188rem 0.29297rem 1.17188rem',
    minWidth: 0,
  },

  cardHeaderLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.73242rem',
    minWidth: 0,
    flex: 1,
    overflow: 'hidden',
  },

  cardTitle: {
    fontSize: '1.02539rem',
    fontWeight: '700',
    color: 'var(--hd-slate-900)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    minWidth: 0,
  },

  matchBadge: {
    fontSize: '0.80566rem',
    fontWeight: '700',
    padding: '0.24414rem 0.65918rem',
    borderRadius: '999px',
    display: 'inline-flex',
    alignItems: 'center',
    flexShrink: 0,
    whiteSpace: 'nowrap',
  },

  avatarInitials: {
    flexShrink: 0,
    width: '2.34375rem',
    height: '2.34375rem',
    borderRadius: 'var(--radius-md)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.87891rem',
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: '0.02em',
  },

  cardBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.17578rem',
    padding: '0.41016rem 1.17188rem',
  },

  infoRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.17578rem 0',
  },

  infoLabel: {
    color: 'var(--hd-slate-400)',
    fontWeight: '500',
    fontSize: '0.87891rem',
  },

  infoValue: {
    color: 'var(--hd-slate-600)',
    fontWeight: '600',
    textAlign: 'right',
    maxWidth: '58%',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    fontSize: '0.87891rem',
  },

  cardFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.58594rem 1.17188rem 0.87891rem 1.17188rem',
    borderTop: '0.07325rem solid var(--hd-gray-100)',
    marginTop: '0.29297rem',
  },

  cardDate: {
    fontSize: '0.80566rem',
    color: 'var(--hd-gray-400)',
    fontWeight: '500',
  },

  viewDetails: {
    fontSize: '0.80566rem',
    fontWeight: '700',
    color: 'var(--color-brand-primary, var(--hd-indigo-500))',
  },

  cardPlaceholder: {
    backgroundColor: 'color-mix(in srgb, var(--hd-indigo-500) 5%, transparent)',
    border: '0.14648rem dashed color-mix(in srgb, var(--hd-indigo-500) 25%, transparent)',
    borderRadius: 'var(--radius-lg)',
    height: '8.78906rem',
    flexShrink: 0,
  },

  loadingMarker: {
    textAlign: 'center',
    padding: '1.17188rem',
    color: 'var(--hd-gray-400)',
    fontSize: '0.95rem',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },

  emptyState: {
    textAlign: 'center',
    padding: '2.92969rem 1.17188rem',
    color: 'var(--hd-gray-400)',
    fontSize: '0.95rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.58594rem',
  },

  emptyIcon: {
    fontSize: '1.75781rem',
    opacity: 0.45,
  },

  // Profile Prompt Overlay Styles
  overlayContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'color-mix(in srgb, var(--hd-white) 95%, transparent)',
    zIndex: 1000,
  },
  overlayContent: {
    textAlign: 'center',
    maxWidth: '46.875rem',
    padding: '3.75rem',
  },
  overlayGif: {
    width: '18.75rem',
    marginBottom: '1.875rem',
    objectFit: 'contain',
    marginLeft: '9.375rem',
  },
  overlayText: {
    fontSize: '1.8rem',
    color: 'var(--hd-gray-800)',
    marginBottom: '2.8125rem',
    lineHeight: '1.6',
  },
  completeProfileButton: {
    padding: '1.3125rem 3rem',
    backgroundColor: 'var(--color-brand-primary)',
    color: '#ffffff',
    border: 'none',
    borderRadius: 'var(--radius-lg)',
    fontSize: '1.5rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    boxShadow: '0 0.1875rem 0.5625rem rgba(0,0,0,0.1)',
  },
};