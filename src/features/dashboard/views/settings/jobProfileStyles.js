// The desktop's job profile styles (components/JobProfile/styles.js), copied as-is.

export const jobProfileStyles = {
  // Matches ProfileSetup's pageWrapper (the onboarding "info" page) so the two
  // onboarding steps share the same outer spacing and don't jump in width.
  // position:relative anchors the grid-line background decor (.hd-grid-bg, see
  // index.css) rendered as its first child (onboarding route only).
  pageWrapper: {
    padding: "2.5rem 2.25rem",
    display: "flex",
    justifyContent: "center",
    position: "relative",
  },

  // In-flow variant of the settings overlay — same centring, no fixed layer.
  inlineWrapper: {
    display: "flex",
    justifyContent: "center",
    position: "relative",
    width: "100%",
  },

  settingsOverlayStyle: {
    position: "fixed",
    inset: 0,
    zIndex: 100,
    display: "flex",
    justifyContent: "center",
    alignItems: "flex-start",
    overflowY: "auto",
    padding: "3.75rem 0",
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    backdropFilter: "blur(12px)",
    WebkitBackdropFilter: "blur(12px)",
  },

  // Same max width/radius/shadow/padding as ProfileSetup's formCard so the two
  // onboarding pages read as one consistent design instead of two different UIs.
  card: {
    width: "100%",
    maxWidth: "91.875rem",
    backgroundColor: "var(--color-surface-elevated)",
    borderRadius: "var(--radius-lg)",
    boxShadow: "0 0.375rem 0.5625rem rgba(0, 0, 0, 0.05)",
    padding: "2.25rem",
    boxSizing: "border-box",
  },

  // Title + Save button, pinned to the top of the card's scroll container (same
  // "sticky" technique as ProfileSetup) so the primary action stays reachable
  // while the (long) form scrolls underneath. Background matches the card so it
  // blends seamlessly with the content sliding beneath it.
  cardTopBar: {
    position: "sticky",
    top: 0,
    zIndex: 20,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "1.5rem",
    backgroundColor: "var(--color-surface-elevated)",
    marginBottom: "2.25rem",
    paddingBottom: "1.5rem",
    borderBottom: "1px solid var(--color-border-default)",
    flexWrap: "wrap",
  },

  cardBrand: {
    display: "flex",
    alignItems: "center",
    gap: "1.125rem",
  },

  cardLogo: {
    width: "3.1875rem",
    height: "3.1875rem",
    objectFit: "contain",
  },

  // Matches ProfileSetup's title size/weight (tabTitle) for visual consistency.
  cardTitle: {
    margin: 0,
    fontSize: "2rem",
    fontWeight: 700,
    letterSpacing: "0.005rem",
    lineHeight: 1.2,
    color: "var(--color-content-primary)",
  },

  saveTick: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
  },

  cardFooter: {
    margin: "3rem 0rem 0rem 0rem",
    padding: "2rem 3rem",
    borderTop: "1px solid var(--color-border-default)",
    backgroundColor: "var(--hd-white)",
    display: "flex",
    justifyContent: "flex-end",
    alignItems: "center",
    borderBottomLeftRadius: "1rem",
    borderBottomRightRadius: "1rem",
    flexWrap: "wrap",
    gap: "1rem",
  },

  sectionTitleRow: {
    display: "flex",
    alignItems: "center",
    gap: "0.9375rem",
    marginBottom: "0.9375rem",
    marginTop: "0.5625rem",
  },

  sectionTitle: {
    margin: 0,
    fontSize: "1.3125rem",
    fontWeight: 700,
    color: "var(--color-content-primary)",
  },

  sectionDivider: {
    flex: 1,
    height: "1px",
    borderRadius: "93.6563rem",
    backgroundColor: "var(--color-border-default)",
  },

  sectionLabel: {
    fontSize: "0.875rem",
    fontWeight: 600,
    color: "var(--color-content-secondary)",
    textTransform: "uppercase",
    letterSpacing: "0.07rem",
    marginBottom: "0.5rem",
  },

  jobTitle: {
    fontSize: "2.5rem",
    fontWeight: 700,
    color: "var(--hd-black)",
    letterSpacing: "0.07rem",
    marginBottom: "2.25rem",
    backgroundColor: "var(--hd-gray-50)",
    border: '2.5px solid color-mix(in srgb, var(--hd-gray-400) 13.33%, transparent)',
    outline: "none",
  },

  fieldsRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: "1.25rem",
    marginTop: "1.75rem",
    marginBottom: "1.75rem",
  },

  fieldGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "0.5rem",
    minWidth: "15rem",
    flex: "1 1 15rem",
  },

  fieldLabel: {
    fontSize: "0.875rem",
    fontWeight: 600,
    color: "var(--color-content-secondary)",
    textTransform: "uppercase",
    letterSpacing: "0.07rem",
  },

  selectInput: {
    height: "3.75rem",
    padding: "0 1.125rem",
    borderRadius: "var(--radius-lg)",
    border: "1px solid var(--color-border-default)",
    backgroundColor: "var(--color-input)",
    fontSize: "1.3125rem",
    color: "var(--color-content-primary)",
    letterSpacing: "0.07rem",
    outline: "none",
    cursor: "pointer",
  },

  skillWrapper: {
    backgroundColor: "rgba(255, 255, 255, 0.4)",
    backdropFilter: "blur(12px)",
    WebkitBackdropFilter: "blur(12px)",
    border: "1px solid var(--color-border-default)",
    borderRadius: "var(--radius-lg)",
    padding: "1.6875rem",
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    gap: "1.125rem",
    boxShadow: "0 0.25rem 0.75rem rgba(0, 0, 0, 0.05)",
  },

  /* Individual Skill Tag */
  addedSkill: {
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
    padding: "0.5625rem 1.125rem",
    fontSize: "1.2188rem",
    fontWeight: 600,
    backgroundColor: "var(--hd-sky-100)",
    color: "var(--hd-sky-600)",
    borderRadius: "var(--radius-lg)",
    cursor: "default",
  },

  skillRemove: {
    fontSize: "1.3125rem",
    cursor: "pointer",
    color: "var(--hd-sky-600)",
    fontWeight: 600,
  },

  skills: {
    list: {
      display: "flex",
      flexWrap: "wrap",
      alignItems: "center",
      marginTop: "1.25rem",
      gap: "0.625rem",
      width: "100%",
    },
    searchBarContainer: {
      boxSizing: "border-box",
      display: "flex",
      alignItems: "center",
      gap: "0.625rem",
      height: "3.4rem",
      backgroundColor: "var(--hd-white)",
      border: "0.1rem solid var(--hd-gray-200)",
      borderRadius: "var(--radius-lg)",
      padding: "0 1.125rem",
      transition: "all 0.2s ease",
    },
    searchBarContainerFocused: {
      border: "0.1rem solid var(--color-brand-primary)",
      boxShadow: "0 0 0 0.25rem rgba(37, 99, 235, 0.15)",
    },
    searchIcon: {
      color: "var(--color-content-secondary)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      transition: "color 0.2s ease",
    },
    searchIconFocused: {
      color: "var(--color-brand-primary)",
    },
    input: {
      width: "100%",
      minWidth: "0",
      height: "100%",
      border: "none",
      outline: "none",
      boxShadow: "none",
      WebkitAppearance: "none",
      backgroundColor: "transparent",
      fontSize: "1.0625rem",
      fontWeight: 500,
      lineHeight: 1.4,
      color: "var(--color-content-primary)",
      fontFamily: "inherit",
    },
  },
  tabs: {
    wrapper: {
      marginTop: "2.25rem",
      marginBottom: "1.875rem",
      display: "flex",
      gap: "0.25rem",
      borderBottom: "1px solid var(--color-border-default)",
    },
    button: {
      padding: "0.875rem 1rem",
      backgroundColor: "transparent",
      border: "none",
      borderBottom: "2px solid transparent",
      color: "var(--color-content-secondary)",
      fontSize: "1.3125rem",
      fontWeight: 600,
      cursor: "pointer",
      transition: "all 0.2s ease",
      marginBottom: "-1px",
      display: "inline-flex",
      alignItems: "center",
      gap: "0.5rem",
      lineHeight: 1,
    },
    buttonActive: {
      borderBottom: "2px solid var(--color-brand-primary)",
      color: "var(--color-brand-primary)",
      backgroundColor: "var(--hd-gray-100)",
      boxShadow: "none",
    },
  },
  projects: {
    wrapper: {
      marginTop: "2.25rem",
    },
    selectorRow: {
      display: "flex",
      alignItems: "center",
      flexWrap: "wrap",
      gap: "0.9375rem",
      marginBottom: "1.5rem",
    },
    projectPill: {
      display: "inline-flex",
      alignItems: "center",
      gap: "0.75rem",
      padding: "0.75rem 1.125rem",
      borderRadius: "93.6563rem",
      border: "1px solid var(--color-border-default)",
      backgroundColor: "var(--color-input)",
      color: "var(--color-content-secondary)",
      cursor: "pointer",
      fontSize: "1.2188rem",
      fontWeight: 500,
    },
    projectPillActive: {
      backgroundColor: "var(--hd-black-strong)",
      color: "var(--color-surface-elevated)",
      border: "1px solid var(--hd-black-strong)",
    },
    pillRemove: {
      fontSize: "1.3125rem",
      lineHeight: 1,
      cursor: "pointer",
    },
    addProjectButton: {
      width: "3rem",
      height: "3rem",
      borderRadius: "93.6563rem",
      border: "1px solid var(--color-border-default)",
      backgroundColor: "var(--color-surface-base)",
      color: "var(--color-content-secondary)",
      cursor: "pointer",
      fontSize: "1.6875rem",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: 0,
    },
    formGrid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(18.75rem, 1fr))",
      gap: "1.25rem 1.5rem",
      marginBottom: "1.5rem",
    },
    descriptionInput: {
      width: "100%",
      borderRadius: "var(--radius-lg)",
      border: "0.1rem solid var(--hd-gray-200)",
      backgroundColor: "var(--hd-white)",
      color: "var(--color-content-primary)",
      padding: "0.85rem 1.125rem",
      fontSize: "1.0625rem",
      lineHeight: 1.5,
      fontFamily: "inherit",
      resize: "vertical",
      outline: "none",
    },
  },
  experience: {
    wrapper: {
      marginTop: "2.25rem",
    },
    selectorRow: {
      display: "flex",
      alignItems: "center",
      flexWrap: "wrap",
      gap: "0.9375rem",
      marginBottom: "1.5rem",
    },
    itemPill: {
      display: "inline-flex",
      alignItems: "center",
      gap: "0.75rem",
      padding: "0.75rem 1.125rem",
      borderRadius: "93.6563rem",
      border: "1px solid var(--color-border-default)",
      backgroundColor: "var(--color-input)",
      color: "var(--color-content-secondary)",
      cursor: "pointer",
      fontSize: "1.2188rem",
      fontWeight: 500,
    },
    itemPillActive: {
      backgroundColor: "var(--hd-black-strong)",
      color: "var(--color-surface-elevated)",
      border: "1px solid var(--hd-black-strong)",
    },
    pillRemove: {
      fontSize: "1.3125rem",
      lineHeight: 1,
      cursor: "pointer",
    },
    addItemButton: {
      width: "3rem",
      height: "3rem",
      borderRadius: "93.6563rem",
      border: "1px solid var(--color-border-default)",
      backgroundColor: "var(--color-surface-base)",
      color: "var(--color-content-secondary)",
      cursor: "pointer",
      fontSize: "1.6875rem",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: 0,
    },
    formGrid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(18.75rem, 1fr))",
      gap: "1.25rem 1.5rem",
      marginBottom: "1.5rem",
    },
    checkboxRow: {
      display: "flex",
      alignItems: "center",
      gap: "0.625rem",
      marginTop: "0.25rem",
      marginBottom: "1.5rem",
      color: "var(--color-content-secondary)",
      fontSize: "1rem",
      fontWeight: 500,
    },
    descriptionInput: {
      width: "100%",
      borderRadius: "var(--radius-lg)",
      border: "0.1rem solid var(--hd-gray-200)",
      backgroundColor: "var(--hd-white)",
      color: "var(--color-content-primary)",
      padding: "0.85rem 1.125rem",
      fontSize: "1.0625rem",
      lineHeight: 1.5,
      fontFamily: "inherit",
      resize: "vertical",
      outline: "none",
    },
  },
};