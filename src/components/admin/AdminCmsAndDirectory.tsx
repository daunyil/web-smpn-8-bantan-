import React from 'react';
import type {
  Announcement,
  Classroom,
  CmsRevision,
  CmsSubTab,
  GalleryItem,
  MadingArticle,
  PublicFinanceSummary,
  PushNotificationRecord,
  SchoolEvent,
  SiteSettings,
  Teacher,
} from '../../types';
import { CmsWorkspace } from './cms/CmsWorkspace';
import { AdminTeachersDirectory } from './AdminTeachersDirectory';

interface AdminCmsAndDirectoryProps {
  mode: 'cms' | 'teachers';
  token: string;
  userId?: string;
  settings: SiteSettings;
  announcements: Announcement[];
  events: SchoolEvent[];
  gallery: GalleryItem[];
  teachers: Teacher[];
  mading?: MadingArticle[];
  classrooms?: Classroom[];
  financeSummary?: PublicFinanceSummary;
  pushNotifications?: PushNotificationRecord[];
  studentsCount?: number;
  cmsRevisions?: CmsRevision[];
  requestedSubTab?: { tab: CmsSubTab; seq: number } | null;
  previewSignal?: number;
  openTemplateSignal?: number;
  onDirtyChange?: (dirty: boolean) => void;
  onRefresh: () => Promise<void>;
}

const EMPTY_FINANCE_SUMMARY: PublicFinanceSummary = {
  fiscalYear: new Date().getFullYear(),
  totalIncome: 0,
  totalExpense: 0,
  currentBalance: 0,
  byQuarter: [],
  byCategory: [],
  recentPublicEntries: [],
};

export const AdminCmsAndDirectory: React.FC<AdminCmsAndDirectoryProps> = ({
  mode,
  token,
  userId = 'staff',
  settings,
  announcements,
  events,
  gallery,
  teachers,
  mading = [],
  classrooms = [],
  financeSummary = EMPTY_FINANCE_SUMMARY,
  pushNotifications = [],
  studentsCount = 0,
  cmsRevisions = [],
  requestedSubTab,
  previewSignal,
  openTemplateSignal,
  onDirtyChange,
  onRefresh,
}) => {
  if (mode === 'teachers') {
    return (
      <AdminTeachersDirectory
        token={token}
        settings={settings}
        teachers={teachers}
        gallery={gallery}
        mading={mading}
        onRefresh={onRefresh}
      />
    );
  }

  return (
    <CmsWorkspace
      token={token}
      userId={userId}
      settings={settings}
      announcements={announcements}
      events={events}
      gallery={gallery}
      teachers={teachers}
      mading={mading}
      classrooms={classrooms}
      financeSummary={financeSummary}
      pushNotifications={pushNotifications}
      studentsCount={studentsCount}
      cmsRevisions={cmsRevisions}
      requestedSubTab={requestedSubTab}
      previewSignal={previewSignal}
      openTemplateSignal={openTemplateSignal}
      onDirtyChange={onDirtyChange}
      onRefresh={onRefresh}
    />
  );
};
