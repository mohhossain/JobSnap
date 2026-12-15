import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import {
  newCaptureSession,
  saveCapturedPhotos,
  saveComparison,
  updatePhotos,
  type CaptureSession,
} from './photo-data';
import {
  normalizeBusiness,
  sampleBusiness,
  setCustomerArchived,
  validateBusiness,
  validateCustomer,
  writeCustomer,
  type BusinessProfile,
  type CustomerDraft,
} from '../contacts/data';
import { addPhotoPolishFixture } from './photo-polish-fixture';
import { sampleWorkspace } from './fixtures';
import {
  addWorkNote,
  deleteWorkNote,
  emptyWorkspace,
  nextProjectId,
  saveMockJob,
  transitionProject,
  type Category,
  type PhotoComparison,
  type JobDraft,
  type ProjectStatus,
  type Upload,
  type Workspace,
  type WorkspaceMode,
} from './model';

type Store = {
  workspace: Workspace;
  mode: WorkspaceMode;
  businessProfile: BusinessProfile;
  updateBusinessProfile: (profile: BusinessProfile) => void;
  saveCustomer: (draft: CustomerDraft, id?: string) => string | undefined;
  archiveCustomer: (id: string, archived: boolean) => void;
  setMode: (mode: WorkspaceMode) => void;
  loadPhotoPolishFixture: () => void;
  save: (draft: JobDraft, projectId?: string) => string;
  status: (id: string, status: ProjectStatus) => void;
  saveNote: (id: string, text: string, noteId?: string) => void;
  removeNote: (id: string, noteId: string) => void;
  drafts: Partial<Record<string, JobDraft>>;
  setDraft: (key: string, draft?: JobDraft) => void;
  capture: CaptureSession | undefined;
  startCapture: () => void;
  editCapture: (transform: (session: CaptureSession) => CaptureSession) => void;
  finishCapture: (save: boolean) => void;
  updatePhotos: (
    projectId: string,
    ids: readonly string[],
    changes: { category?: Category; caption?: string } | null,
  ) => void;
  saveComparison: (comparison: Omit<PhotoComparison, 'id'> & { id?: string }) => void;
  removeComparison: (projectId: string, id: string) => void;
  changeUpload: (id: string, status: Upload['status']) => void;
};

const WorkspaceContext = createContext<Store | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [workspace, setWorkspace] = useState(() => sampleWorkspace(new Date()));
  const [businessProfile, setBusinessProfile] = useState(sampleBusiness);
  const [mode, setMode] = useState<WorkspaceMode>('populated');
  const [drafts, setDrafts] = useState<Store['drafts']>({});
  const [capture, setCapture] = useState<CaptureSession>();
  const currentCapture = useRef<CaptureSession | undefined>(undefined);
  const sequence = useRef(0);
  function setSession(session: CaptureSession | undefined) {
    currentCapture.current = session;
    setCapture(session);
  }
  const visible = mode === 'empty' ? emptyWorkspace : workspace;
  return (
    <WorkspaceContext.Provider
      value={{
        workspace: visible,
        mode,
        setMode,
        businessProfile,
        updateBusinessProfile(profile) {
          if (!Object.keys(validateBusiness(profile)).length)
            setBusinessProfile(normalizeBusiness(profile));
        },
        saveCustomer(draft, id) {
          if (
            Object.keys(validateCustomer(draft)).length ||
            (id && !visible.customers.some((customer) => customer.id === id))
          )
            return;
          const key = id ?? `directory-customer-${++sequence.current}`;
          setWorkspace((current) =>
            writeCustomer(mode === 'empty' ? emptyWorkspace : current, draft, id, key),
          );
          if (mode === 'empty') setMode('populated');
          return key;
        },
        archiveCustomer(id, archived) {
          setWorkspace((current) => setCustomerArchived(current, id, archived));
        },
        loadPhotoPolishFixture() {
          if (!__DEV__) return;
          const now = new Date();
          setWorkspace((current) => addPhotoPolishFixture(current, now));
          setMode('populated');
        },
        drafts,
        setDraft(key, draft) {
          setDrafts((current) => {
            const next = { ...current };
            if (draft) next[key] = draft;
            else delete next[key];
            return next;
          });
        },
        save(draft, id) {
          const key = id ?? nextProjectId(visible);
          const now = new Date();
          setWorkspace((current) =>
            saveMockJob(mode === 'empty' ? emptyWorkspace : current, draft, now, key, Boolean(id)),
          );
          if (mode === 'empty') setMode('populated');
          return key;
        },
        status(id, status) {
          const at = Date.now();
          setWorkspace((current) => transitionProject(current, id, status, at));
        },
        saveNote(id, text, noteId) {
          const at = Date.now();
          setWorkspace((current) => addWorkNote(current, id, text, at, noteId));
        },
        removeNote(id, noteId) {
          const at = Date.now();
          setWorkspace((current) => deleteWorkNote(current, id, noteId, at));
        },
        capture,
        startCapture() {
          if (!currentCapture.current)
            setSession(newCaptureSession(`capture-${++sequence.current}`));
        },
        editCapture(transform) {
          if (currentCapture.current) setSession(transform(currentCapture.current));
        },
        finishCapture(save) {
          const session = currentCapture.current;
          if (!session) return;
          setSession(undefined);
          if (save) {
            const at = Date.now();
            setWorkspace((current) => saveCapturedPhotos(current, session, at));
          }
        },
        updatePhotos(projectId, ids, changes) {
          setWorkspace((current) => updatePhotos(current, projectId, ids, changes));
        },
        saveComparison(comparison) {
          const id = comparison.id ?? `comparison-${++sequence.current}`;
          setWorkspace((current) => saveComparison(current, { ...comparison, id }));
        },
        removeComparison(projectId, id) {
          setWorkspace((current) => ({
            ...current,
            comparisons: current.comparisons.filter(
              (item) => item.id !== id || item.projectId !== projectId,
            ),
          }));
        },
        changeUpload(id, status) {
          setWorkspace((current) => ({
            ...current,
            uploads: current.uploads.map((upload) =>
              upload.id === id ? { ...upload, status } : upload,
            ),
          }));
        },
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error('Missing workspace provider');
  return context;
}
