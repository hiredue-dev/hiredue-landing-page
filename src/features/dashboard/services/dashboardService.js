import { apiClient } from "@/features/auth/services/apiClient.js";

// The backend's read-only view of the signed-in user's desktop data (/me). GET only: the web dashboard never changes what the app does.

export const getAgent = () => apiClient.get("me/agent");
export const getDashboard = () => apiClient.get("me/dashboard");
export const getJobs = () => apiClient.get("me/jobs");
export const getJob = (kind, id) => apiClient.get(`me/jobs/${encodeURIComponent(kind)}/${encodeURIComponent(id)}`);
export const getPosts = () => apiClient.get("me/posts");
export const getPost = (id) => apiClient.get(`me/posts/${encodeURIComponent(id)}`);
export const getOutreach = () => apiClient.get("me/outreach");
export const getResumes = () => apiClient.get("me/resumes");
export const getResume = (id) => apiClient.get(`me/resumes/${encodeURIComponent(id)}`);
export const getInbox = (before) => apiClient.get(before ? `me/inbox?limit=50&before=${before}` : "me/inbox?limit=50");
export const getInboxItem = (id) => apiClient.get(`me/inbox/${encodeURIComponent(id)}`);
export const getProfile = () => apiClient.get("me/profile");
export const getNotifications = () => apiClient.get("me/notifications");
export const getMailSettings = () => apiClient.get("user/mail-settings");
export const getNotificationPreferences = () => apiClient.get("notifications/preferences");
