import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { SiteSettings } from '../../types/cms';
import type {
  DapodikEducationLevel,
  DapodikIncomeBracket,
  DapodikReligion,
  DapodikResidenceType,
  DapodikTransportMode,
  SpmbDocumentKind,
  SpmbDocumentMeta,
  SpmbPathway,
  SpmbRegistration,
} from '../../types/spmb';
import { apiRequest, ApiError } from '../../lib/api';
import {
  ALLOWED_SPMB_MIME_TYPES,
  DAPODIK_EDUCATION_LEVELS,
  DAPODIK_INCOME_BRACKETS,
  DAPODIK_OCCUPATIONS,
  DAPODIK_RELIGIONS,
  DAPODIK_RESIDENCE_TYPES,
  DAPODIK_TRANSPORT_MODES,
  evaluateSpmbCompleteness,
  MAX_SPMB_FILE_BYTES,
  SPMB_DOCUMENT_SLOTS,
} from '../../lib/schoolLogic';
import {
  calculateStudentAgeWarning,
  clearSpmbDraft,
  DEFAULT_SPMB_DRAFT,
  evaluateSpmbSectionProgress,
  hasSpmbDraftContent,
  loadSpmbDraft,
  PATHWAYS,
  saveSpmbDraft,
  type SpmbFormDraft,
} from './spmbFormHelpers';
import { SpmbReceiptCard } from './SpmbReceiptCard';

interface SpmbRegistrationFormProps {
  settings: SiteSettings;
}

const INPUT_BASE =
  'w-full px-3 py-2 rounded-lg bg-white border border-slate-300/90 text-sm focus:outline-none focus:border-bantan focus:ring-2 focus:ring-bantan/20 transition-colors';
const INPUT_ERR = 'border-crimson ring-2 ring-crimson/20 focus:border-crimson focus:ring-crimson/20';
const INPUT_CLS = INPUT_BASE;
const MONO_INPUT_CLS = `${INPUT_BASE} font-mono tabular-nums`;
const SELECT_CLS = INPUT_BASE;

const inputClass = (base: string, isInvalid: boolean) => (isInvalid ? `${base} ${INPUT_ERR}` : base);

const onlyDigits = (value: string, maxLen: number) => value.replace(/\D/g, '').slice(0, maxLen);

const makeDigitPasteHandler =
  (maxLen: number, apply: (digits: string) => void) =>
  (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text');
    if (/\D/.test(pasted)) {
      e.preventDefault();
      apply(onlyDigits(pasted, maxLen));
    }
  };

const DigitCounter: React.FC<{ value: string; target: number }> = ({ value, target }) => {
  const done = value.length === target;
  return (
    <span
      className={`font-mono tabular-nums text-[11px] shrink-0 ${
        done ? 'text-leaf font-semibold' : 'text-slate-400 font-normal'
      }`}
    >
      {value.length}/{target}
      {done ? ' ✓' : ''}
    </span>
  );
};

const FieldLabel: React.FC<{
  htmlFor: string;
  children: React.ReactNode;
  counter?: React.ReactNode;
}> = ({ htmlFor, children, counter }) => (
  <label
    htmlFor={htmlFor}
    className="flex items-center justify-between gap-2 text-xs font-semibold text-ocean mb-1"
  >
    <span className="truncate">{children}</span>
    {counter}
  </label>
);

const StepHeader: React.FC<{ num: string; title: string; subtitle: string }> = ({
  num,
  title,
  subtitle,
}) => (
  <div className="flex items-baseline gap-2 pb-2 border-b border-ocean/[0.06]">
    <span className="font-mono text-xs font-bold text-bantan">{num}</span>
    <div className="min-w-0">
      <h3 className="font-heading font-bold text-sm text-ocean leading-snug">{title}</h3>
      <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>
    </div>
  </div>
);

const ParentBlock: React.FC<{
  prefix: 'father' | 'mother';
  title: string;
  accent?: boolean;
  nameLabel: string;
  namePlaceholder: string;
  yearPlaceholder: string;
  values: {
    name: string;
    nik: string;
    birthYear: string;
    education: DapodikEducationLevel;
    occupation: string;
    income: DapodikIncomeBracket;
  };
  invalidFieldId?: string | null;
  onChange: (patch: Partial<SpmbFormDraft>, clearedFieldId?: string) => void;
}> = ({
  prefix,
  title,
  accent,
  nameLabel,
  namePlaceholder,
  yearPlaceholder,
  values,
  invalidFieldId,
  onChange,
}) => {
  const keys =
    prefix === 'father'
      ? {
          name: 'fatherName' as const,
          nik: 'fatherNik' as const,
          year: 'fatherBirthYear' as const,
          edu: 'fatherEducation' as const,
          job: 'fatherOccupation' as const,
          income: 'fatherIncome' as const,
        }
      : {
          name: 'motherName' as const,
          nik: 'motherNik' as const,
          year: 'motherBirthYear' as const,
          edu: 'motherEducation' as const,
          job: 'motherOccupation' as const,
          income: 'motherIncome' as const,
        };

  return (
    <div
      className={
        prefix === 'mother'
          ? 'pt-3.5 border-t border-ocean/[0.06] space-y-3'
          : 'space-y-3'
      }
    >
      <div
        className={`text-[11px] font-bold uppercase tracking-wider ${
          accent ? 'text-bantan' : 'text-slate-500'
        }`}
      >
        {title}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="sm:col-span-2">
          <FieldLabel htmlFor={`spmb-${prefix}-name`}>{nameLabel}</FieldLabel>
          <input
            id={`spmb-${prefix}-name`}
            type="text"
            required
            value={values.name}
            onChange={(e) => onChange({ [keys.name]: e.target.value }, `spmb-${prefix}-name`)}
            placeholder={namePlaceholder}
            className={inputClass(INPUT_CLS, invalidFieldId === `spmb-${prefix}-name`)}
          />
        </div>
        <div>
          <FieldLabel
            htmlFor={`spmb-${prefix}-nik`}
            counter={<DigitCounter value={values.nik} target={16} />}
          >
            NIK {prefix === 'father' ? 'Ayah' : 'Ibu'}{' '}
            <span className="text-slate-400 font-normal">(Opsional)</span>
          </FieldLabel>
          <input
            id={`spmb-${prefix}-nik`}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={16}
            value={values.nik}
            onChange={(e) =>
              onChange({ [keys.nik]: onlyDigits(e.target.value, 16) }, `spmb-${prefix}-nik`)
            }
            onPaste={makeDigitPasteHandler(16, (digits) =>
              onChange({ [keys.nik]: digits }, `spmb-${prefix}-nik`)
            )}
            placeholder={`16 digit NIK ${prefix === 'father' ? 'Ayah' : 'Ibu'}`}
            className={inputClass(MONO_INPUT_CLS, invalidFieldId === `spmb-${prefix}-nik`)}
          />
        </div>
        <div>
          <FieldLabel htmlFor={`spmb-${prefix}-year`}>
            Tahun Lahir {prefix === 'father' ? 'Ayah' : 'Ibu'}{' '}
            <span className="text-slate-400 font-normal">(Opsional)</span>
          </FieldLabel>
          <input
            id={`spmb-${prefix}-year`}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={4}
            value={values.birthYear}
            onChange={(e) => onChange({ [keys.year]: onlyDigits(e.target.value, 4) })}
            placeholder={yearPlaceholder}
            className={MONO_INPUT_CLS}
          />
        </div>
        <div>
          <FieldLabel htmlFor={`spmb-${prefix}-edu`}>Pendidikan Terakhir *</FieldLabel>
          <select
            id={`spmb-${prefix}-edu`}
            value={values.education}
            onChange={(e) => onChange({ [keys.edu]: e.target.value as DapodikEducationLevel })}
            className={SELECT_CLS}
          >
            {DAPODIK_EDUCATION_LEVELS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div>
          <FieldLabel htmlFor={`spmb-${prefix}-job`}>Pekerjaan *</FieldLabel>
          <select
            id={`spmb-${prefix}-job`}
            value={values.occupation}
            onChange={(e) => onChange({ [keys.job]: e.target.value })}
            className={SELECT_CLS}
          >
            {DAPODIK_OCCUPATIONS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <FieldLabel htmlFor={`spmb-${prefix}-income`}>Penghasilan Bulanan *</FieldLabel>
          <select
            id={`spmb-${prefix}-income`}
            value={values.income}
            onChange={(e) => onChange({ [keys.income]: e.target.value as DapodikIncomeBracket })}
            className={SELECT_CLS}
          >
            {DAPODIK_INCOME_BRACKETS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};

export const SpmbRegistrationForm: React.FC<SpmbRegistrationFormProps> = ({ settings }) => {
  const initialDraftRef = useRef<{ draft: SpmbFormDraft; restored: boolean } | null>(null);
  if (initialDraftRef.current === null) {
    initialDraftRef.current = loadSpmbDraft();
  }

  const [form, setForm] = useState<SpmbFormDraft>(initialDraftRef.current.draft);
  const [hasGuardian, setHasGuardian] = useState(() =>
    Boolean(initialDraftRef.current?.draft.guardianName.trim())
  );
  const [activeStep, setActiveStep] = useState<number>(0);
  const [draftRestored, setDraftRestored] = useState(initialDraftRef.current.restored);
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [documents, setDocuments] = useState<SpmbDocumentMeta[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [invalidFieldId, setInvalidFieldId] = useState<string | null>(null);
  const [createdReg, setCreatedReg] = useState<SpmbRegistration | null>(null);
  const didMountRef = useRef(false);

  const updateForm = (patch: Partial<SpmbFormDraft>, clearedFieldId?: string) => {
    setForm((prev) => ({ ...prev, ...patch }));
    if (clearedFieldId && invalidFieldId === clearedFieldId) {
      setInvalidFieldId(null);
      setFormError('');
    }
  };

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    const timer = window.setTimeout(() => {
      if (hasSpmbDraftContent(form)) {
        if (saveSpmbDraft(form)) {
          setDraftSavedAt(
            new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
          );
        }
      } else {
        clearSpmbDraft();
        setDraftSavedAt(null);
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [form]);

  const formCompleteness = useMemo(() => evaluateSpmbCompleteness(documents), [documents]);
  const hasDraft = useMemo(() => hasSpmbDraftContent(form), [form]);
  const ageWarning = useMemo(
    () => calculateStudentAgeWarning(form.birthDate, settings.spmbAcademicYear),
    [form.birthDate, settings.spmbAcademicYear]
  );
  const sectionProgress = useMemo(
    () => evaluateSpmbSectionProgress(form, formCompleteness.isComplete),
    [form, formCompleteness.isComplete]
  );

  const getStepChecks = (stepIndex: number): Array<{ ok: boolean; id: string; msg: string }> => {
    if (stepIndex === 0) {
      return [
        { ok: Boolean(form.studentName.trim()), id: 'spmb-name', msg: 'Mohon isi Nama Lengkap Calon Siswa sesuai Akta/Ijazah SD.' },
        { ok: form.nisn.length === 10, id: 'spmb-nisn', msg: 'NISN wajib tepat 10 digit angka.' },
        { ok: form.nik.length === 16, id: 'spmb-nik', msg: 'NIK Calon Siswa wajib tepat 16 digit angka.' },
        { ok: form.kkNumber.length === 16, id: 'spmb-kk', msg: 'Nomor Kartu Keluarga wajib tepat 16 digit angka.' },
        { ok: Boolean(form.birthPlace.trim()), id: 'spmb-birthplace', msg: 'Mohon isi Tempat Lahir calon siswa.' },
        { ok: Boolean(form.birthDate), id: 'spmb-dob', msg: 'Mohon pilih Tanggal Lahir calon siswa.' },
        {
          ok: Boolean(form.birthOrder.trim()) && Number(form.birthOrder) >= 1 && Number(form.birthOrder) <= 20,
          id: 'spmb-birthorder',
          msg: 'Mohon isi urutan Anak ke- (1–20).',
        },
      ];
    }
    if (stepIndex === 1) {
      return [
        { ok: Boolean(form.address.trim()), id: 'spmb-address', msg: 'Mohon isi Alamat Jalan / Dusun / Gang domisili.' },
        { ok: Boolean(form.rt.trim()), id: 'spmb-rt', msg: 'Mohon isi nomor RT.' },
        { ok: Boolean(form.rw.trim()), id: 'spmb-rw', msg: 'Mohon isi nomor RW.' },
        { ok: Boolean(form.village.trim()), id: 'spmb-village', msg: 'Mohon isi Desa / Kelurahan.' },
        { ok: Boolean(form.district.trim()), id: 'spmb-district', msg: 'Mohon isi Kecamatan.' },
      ];
    }
    if (stepIndex === 2) {
      return [
        { ok: Boolean(form.originSchool.trim()), id: 'spmb-school', msg: 'Mohon isi Asal Sekolah (SD / MI).' },
      ];
    }
    if (stepIndex === 3) {
      return [
        { ok: Boolean(form.fatherName.trim()), id: 'spmb-father-name', msg: 'Mohon isi Nama Ayah Kandung sesuai Kartu Keluarga.' },
        {
          ok: form.fatherNik.length === 0 || form.fatherNik.length === 16,
          id: 'spmb-father-nik',
          msg: 'NIK Ayah jika diisi harus tepat 16 digit angka.',
        },
        { ok: Boolean(form.motherName.trim()), id: 'spmb-mother-name', msg: 'Mohon isi Nama Ibu Kandung sesuai Kartu Keluarga.' },
        {
          ok: form.motherNik.length === 0 || form.motherNik.length === 16,
          id: 'spmb-mother-nik',
          msg: 'NIK Ibu jika diisi harus tepat 16 digit angka.',
        },
        {
          ok: form.parentPhone.trim().length >= 8,
          id: 'spmb-phone',
          msg: 'Mohon isi Nomor HP / WhatsApp aktif orang tua.',
        },
      ];
    }
    return [];
  };

  const focusInvalidField = (stepIndex: number, fieldId: string, message: string) => {
    setActiveStep(stepIndex);
    setInvalidFieldId(fieldId);
    setFormError(message);
    window.setTimeout(() => {
      const el = document.getElementById(fieldId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus({ preventScroll: true });
      }
    }, 60);
  };

  const handleGoToStep = (nextStep: number) => {
    setActiveStep(Math.max(0, Math.min(4, nextStep)));
    setFormError('');
    setInvalidFieldId(null);
    const card = document.getElementById('spmb-form-card');
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleNextStep = () => {
    const firstInvalid = getStepChecks(activeStep).find((c) => !c.ok);
    if (firstInvalid) {
      focusInvalidField(activeStep, firstInvalid.id, firstInvalid.msg);
      return;
    }
    handleGoToStep(activeStep + 1);
  };

  const handleFileAttach = (kind: SpmbDocumentKind, file: File | null) => {
    setFormError('');
    if (!file) return;
    if (!ALLOWED_SPMB_MIME_TYPES.includes(file.type.toLowerCase())) {
      setFormError(`Berkas ${file.name} ditolak: format harus PDF, JPG, atau PNG.`);
      return;
    }
    if (file.size > MAX_SPMB_FILE_BYTES) {
      setFormError(`Berkas ${file.name} melebihi batas maksimal 2 MB.`);
      return;
    }

    const baseDoc: SpmbDocumentMeta = {
      kind,
      fileName: file.name,
      sizeBytes: file.size,
      mimeType: file.type,
    };

    if (file.type.toLowerCase().startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        const previewDataUrl = typeof reader.result === 'string' ? reader.result : undefined;
        setDocuments((prev) => [
          ...prev.filter((d) => d.kind !== kind),
          { ...baseDoc, previewDataUrl },
        ]);
      };
      reader.readAsDataURL(file);
    } else {
      setDocuments((prev) => [...prev.filter((d) => d.kind !== kind), baseDoc]);
    }
  };

  const handleRemoveFile = (kind: SpmbDocumentKind) => {
    setDocuments((prev) => prev.filter((d) => d.kind !== kind));
  };

  const resetForm = () => {
    clearSpmbDraft();
    setForm({ ...DEFAULT_SPMB_DRAFT });
    setHasGuardian(false);
    setDocuments([]);
    setActiveStep(0);
    setDraftRestored(false);
    setDraftSavedAt(null);
    setInvalidFieldId(null);
    setFormError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setInvalidFieldId(null);

    for (let s = 0; s < 4; s += 1) {
      const firstInvalid = getStepChecks(s).find((item) => !item.ok);
      if (firstInvalid) {
        focusInvalidField(s, firstInvalid.id, firstInvalid.msg);
        return;
      }
    }

    if (documents.length === 0) {
      setActiveStep(4);
      setFormError('Lampirkan minimal 1 berkas (Kartu Keluarga, Akta Kelahiran, atau SKL/Rapor).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ registration: SpmbRegistration }>('/api/public/spmb/register', {
        method: 'POST',
        body: {
          ...form,
          birthOrder: Number(form.birthOrder),
          siblingsCount: form.siblingsCount === '' ? 0 : Number(form.siblingsCount),
          parentName: form.guardianName.trim() || form.fatherName.trim() || form.motherName.trim(),
          documents,
        },
      });
      setCreatedReg(res.registration);
      resetForm();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Gagal mengirim pendaftaran SPMB.');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdReg) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl bg-emerald-500/[0.08] p-4 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-leaf">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>
              Pendaftaran berhasil! Simpan nomor{' '}
              <strong className="font-mono">{createdReg.registrationNumber}</strong> untuk memantau verifikasi.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCreatedReg(null)}
            className="text-xs font-bold text-ocean hover:underline shrink-0 cursor-pointer"
          >
            Daftar Lain
          </button>
        </div>
        <SpmbReceiptCard reg={createdReg} settings={settings} />
      </div>
    );
  }

  return (
    <form
      id="spmb-form-card"
      onSubmit={handleSubmit}
      noValidate
      className="scroll-mt-20 max-w-2xl mx-auto rounded-2xl bg-[#FAFBFD] shadow-sm shadow-ocean/[0.04] ring-1 ring-ocean/[0.06] p-4 sm:p-5 space-y-4"
    >
      {/* Compact Top Meta Row (No Redundant Huge H2) */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <span>
          Siapkan <strong className="text-ocean">KK, Akta &amp; SKL/Rapor</strong> · Kolom{' '}
          <strong className="text-ocean">*</strong> wajib (Dapodik F-PD).
        </span>
        {(hasDraft || draftSavedAt) && (
          <div className="flex items-center gap-2 shrink-0">
            {draftSavedAt && (
              <span className="text-leaf font-medium">Tersimpan {draftSavedAt}</span>
            )}
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 hover:border-crimson hover:text-crimson text-[11px] font-semibold text-slate-600 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Draf</span>
            </button>
          </div>
        )}
      </div>

      {/* Full-Width 5-Step Stepper (grid-cols-5) */}
      <nav
        aria-label="Langkah formulir SPMB"
        className="grid grid-cols-5 gap-1 rounded-xl bg-[#E9EFF6] p-1"
      >
        {sectionProgress.map((sec, idx) => {
          const isActive = idx === activeStep;
          return (
            <button
              key={sec.id}
              type="button"
              aria-current={isActive ? 'step' : undefined}
              onClick={() => handleGoToStep(idx)}
              className={`min-w-0 px-1.5 py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 ${
                isActive
                  ? 'bg-ocean text-white shadow-xs'
                  : sec.complete
                  ? 'bg-emerald-500/[0.15] text-leaf hover:bg-emerald-500/[0.22]'
                  : 'bg-[#FAFBFD] text-slate-600 hover:text-ocean'
              }`}
            >
              <span className="font-mono text-[10px] sm:text-[11px] opacity-85">{sec.num}</span>
              <span className="truncate max-w-full">{sec.label}</span>
              {sec.complete && !isActive && (
                <span aria-label="Lengkap" className="hidden sm:inline">
                  ✓
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {draftRestored && (
        <div
          role="status"
          className="rounded-lg bg-bantan/[0.08] px-3.5 py-2 text-xs text-ocean flex items-center justify-between gap-2"
        >
          <span>Draf terakhir dipulihkan otomatis. Berkas lampiran perlu dipilih ulang.</span>
          <button
            type="button"
            onClick={() => setDraftRestored(false)}
            className="text-xs font-bold text-bantan hover:underline shrink-0 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {formError && (
        <div
          role="alert"
          className="rounded-lg bg-crimson/[0.08] px-3.5 py-2.5 flex items-start gap-2 text-xs sm:text-sm text-crimson"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{formError}</span>
        </div>
      )}

      {/* LANGKAH 01: IDENTITAS */}
      {activeStep === 0 && (
        <div id="spmb-sec-01" className="space-y-3.5">
          <StepHeader
            num="01"
            title="Identitas Calon Peserta Didik"
            subtitle="Pastikan ejaan nama, NISN, NIK, dan No. KK sama persis dengan KK & Akta."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <FieldLabel htmlFor="spmb-name">Nama Lengkap Calon Siswa *</FieldLabel>
              <input
                id="spmb-name"
                type="text"
                required
                value={form.studentName}
                onChange={(e) => updateForm({ studentName: e.target.value }, 'spmb-name')}
                placeholder="Sesuai Akta Kelahiran / Ijazah SD"
                className={inputClass(INPUT_CLS, invalidFieldId === 'spmb-name')}
              />
            </div>

            <div>
              <FieldLabel htmlFor="spmb-nisn" counter={<DigitCounter value={form.nisn} target={10} />}>
                NISN *
              </FieldLabel>
              <input
                id="spmb-nisn"
                type="text"
                required
                inputMode="numeric"
                pattern="[0-9]*"
                minLength={10}
                maxLength={10}
                value={form.nisn}
                onChange={(e) => updateForm({ nisn: onlyDigits(e.target.value, 10) }, 'spmb-nisn')}
                onPaste={makeDigitPasteHandler(10, (digits) =>
                  updateForm({ nisn: digits }, 'spmb-nisn')
                )}
                placeholder="Contoh: 0148009200"
                className={inputClass(MONO_INPUT_CLS, invalidFieldId === 'spmb-nisn')}
              />
            </div>
            <div>
              <FieldLabel htmlFor="spmb-gender">Jenis Kelamin *</FieldLabel>
              <select
                id="spmb-gender"
                value={form.gender}
                onChange={(e) => updateForm({ gender: e.target.value as 'L' | 'P' })}
                className={SELECT_CLS}
              >
                <option value="L">Laki-laki</option>
                <option value="P">Perempuan</option>
              </select>
            </div>

            <div>
              <FieldLabel htmlFor="spmb-nik" counter={<DigitCounter value={form.nik} target={16} />}>
                NIK Calon Siswa *
              </FieldLabel>
              <input
                id="spmb-nik"
                type="text"
                required
                inputMode="numeric"
                pattern="[0-9]*"
                minLength={16}
                maxLength={16}
                value={form.nik}
                onChange={(e) => updateForm({ nik: onlyDigits(e.target.value, 16) }, 'spmb-nik')}
                onPaste={makeDigitPasteHandler(16, (digits) =>
                  updateForm({ nik: digits }, 'spmb-nik')
                )}
                placeholder="16 digit NIK di KK"
                className={inputClass(MONO_INPUT_CLS, invalidFieldId === 'spmb-nik')}
              />
            </div>
            <div>
              <FieldLabel
                htmlFor="spmb-kk"
                counter={<DigitCounter value={form.kkNumber} target={16} />}
              >
                Nomor Kartu Keluarga *
              </FieldLabel>
              <input
                id="spmb-kk"
                type="text"
                required
                inputMode="numeric"
                pattern="[0-9]*"
                minLength={16}
                maxLength={16}
                value={form.kkNumber}
                onChange={(e) =>
                  updateForm({ kkNumber: onlyDigits(e.target.value, 16) }, 'spmb-kk')
                }
                onPaste={makeDigitPasteHandler(16, (digits) =>
                  updateForm({ kkNumber: digits }, 'spmb-kk')
                )}
                placeholder="16 digit No. KK"
                className={inputClass(MONO_INPUT_CLS, invalidFieldId === 'spmb-kk')}
              />
            </div>

            <div>
              <FieldLabel htmlFor="spmb-birthplace">Tempat Lahir *</FieldLabel>
              <input
                id="spmb-birthplace"
                type="text"
                required
                value={form.birthPlace}
                onChange={(e) => updateForm({ birthPlace: e.target.value }, 'spmb-birthplace')}
                placeholder="Contoh: Bengkalis"
                className={inputClass(INPUT_CLS, invalidFieldId === 'spmb-birthplace')}
              />
            </div>
            <div>
              <FieldLabel htmlFor="spmb-dob">Tanggal Lahir *</FieldLabel>
              <input
                id="spmb-dob"
                type="date"
                required
                value={form.birthDate}
                onChange={(e) => updateForm({ birthDate: e.target.value }, 'spmb-dob')}
                className={inputClass(INPUT_CLS, invalidFieldId === 'spmb-dob')}
              />
              {ageWarning && (
                <p role="status" className="mt-1 text-[11px] text-amber-700 font-medium">
                  {ageWarning.message}
                </p>
              )}
            </div>

            <div>
              <FieldLabel htmlFor="spmb-religion">Agama *</FieldLabel>
              <select
                id="spmb-religion"
                value={form.religion}
                onChange={(e) => updateForm({ religion: e.target.value as DapodikReligion })}
                className={SELECT_CLS}
              >
                {DAPODIK_RELIGIONS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <FieldLabel htmlFor="spmb-birthorder">Anak ke- *</FieldLabel>
                <input
                  id="spmb-birthorder"
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={form.birthOrder}
                  onChange={(e) => updateForm({ birthOrder: e.target.value }, 'spmb-birthorder')}
                  className={inputClass(MONO_INPUT_CLS, invalidFieldId === 'spmb-birthorder')}
                />
              </div>
              <div>
                <FieldLabel htmlFor="spmb-siblings">Jml Saudara</FieldLabel>
                <input
                  id="spmb-siblings"
                  type="number"
                  min={0}
                  max={20}
                  value={form.siblingsCount}
                  onChange={(e) => updateForm({ siblingsCount: e.target.value })}
                  className={MONO_INPUT_CLS}
                />
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="spmb-akta-no">
                No. Registrasi Akta Lahir{' '}
                <span className="text-slate-400 font-normal">(Opsional)</span>
              </FieldLabel>
              <input
                id="spmb-akta-no"
                type="text"
                value={form.birthCertRegNo}
                onChange={(e) => updateForm({ birthCertRegNo: e.target.value })}
                placeholder="Nomor di bagian atas Akta"
                className={MONO_INPUT_CLS}
              />
            </div>
            <div>
              <FieldLabel htmlFor="spmb-kip">
                No. KIP / PKH / KKS <span className="text-slate-400 font-normal">(Opsional)</span>
              </FieldLabel>
              <input
                id="spmb-kip"
                type="text"
                value={form.kpsPkhKipNumber}
                onChange={(e) => updateForm({ kpsPkhKipNumber: e.target.value })}
                placeholder="Kosongkan jika bukan penerima"
                className={MONO_INPUT_CLS}
              />
            </div>
          </div>
        </div>
      )}

      {/* LANGKAH 02: ALAMAT & DATA PERIODIK */}
      {activeStep === 1 && (
        <div id="spmb-sec-02" className="space-y-3.5">
          <StepHeader
            num="02"
            title="Alamat Domisili & Data Periodik"
            subtitle="Untuk pemetaan jalur Zonasi serta data periodik Dapodik siswa."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <FieldLabel htmlFor="spmb-address">Alamat Jalan / Dusun / Gang *</FieldLabel>
              <input
                id="spmb-address"
                type="text"
                required
                value={form.address}
                onChange={(e) => updateForm({ address: e.target.value }, 'spmb-address')}
                placeholder="Contoh: Jl. Parit Tengah Dusun Tengah"
                className={inputClass(INPUT_CLS, invalidFieldId === 'spmb-address')}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <FieldLabel htmlFor="spmb-rt">RT *</FieldLabel>
                <input
                  id="spmb-rt"
                  type="text"
                  required
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={3}
                  value={form.rt}
                  onChange={(e) => updateForm({ rt: onlyDigits(e.target.value, 3) }, 'spmb-rt')}
                  placeholder="02"
                  className={inputClass(MONO_INPUT_CLS, invalidFieldId === 'spmb-rt')}
                />
              </div>
              <div>
                <FieldLabel htmlFor="spmb-rw">RW *</FieldLabel>
                <input
                  id="spmb-rw"
                  type="text"
                  required
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={3}
                  value={form.rw}
                  onChange={(e) => updateForm({ rw: onlyDigits(e.target.value, 3) }, 'spmb-rw')}
                  placeholder="01"
                  className={inputClass(MONO_INPUT_CLS, invalidFieldId === 'spmb-rw')}
                />
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="spmb-village">Desa / Kelurahan *</FieldLabel>
              <input
                id="spmb-village"
                type="text"
                required
                value={form.village}
                onChange={(e) => updateForm({ village: e.target.value }, 'spmb-village')}
                placeholder="Desa Muntai"
                className={inputClass(INPUT_CLS, invalidFieldId === 'spmb-village')}
              />
            </div>

            <div>
              <FieldLabel htmlFor="spmb-district">Kecamatan *</FieldLabel>
              <input
                id="spmb-district"
                type="text"
                required
                value={form.district}
                onChange={(e) => updateForm({ district: e.target.value }, 'spmb-district')}
                placeholder="Bantan (Kab. Bengkalis)"
                className={inputClass(INPUT_CLS, invalidFieldId === 'spmb-district')}
              />
            </div>
            <div>
              <FieldLabel htmlFor="spmb-postal">
                Kode Pos <span className="text-slate-400 font-normal">(5 Digit)</span>
              </FieldLabel>
              <input
                id="spmb-postal"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={5}
                value={form.postalCode}
                onChange={(e) => updateForm({ postalCode: onlyDigits(e.target.value, 5) })}
                placeholder="28763"
                className={MONO_INPUT_CLS}
              />
            </div>

            <div>
              <FieldLabel htmlFor="spmb-residence">Jenis Tempat Tinggal *</FieldLabel>
              <select
                id="spmb-residence"
                value={form.residenceType}
                onChange={(e) =>
                  updateForm({ residenceType: e.target.value as DapodikResidenceType })
                }
                className={SELECT_CLS}
              >
                {DAPODIK_RESIDENCE_TYPES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="spmb-transport">Moda Transportasi *</FieldLabel>
              <select
                id="spmb-transport"
                value={form.transportMode}
                onChange={(e) =>
                  updateForm({ transportMode: e.target.value as DapodikTransportMode })
                }
                className={SELECT_CLS}
              >
                {DAPODIK_TRANSPORT_MODES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <FieldLabel htmlFor="spmb-distance">Jarak (km)</FieldLabel>
                <input
                  id="spmb-distance"
                  type="number"
                  step="0.1"
                  min={0}
                  max={200}
                  value={form.distanceToSchoolKm}
                  onChange={(e) => updateForm({ distanceToSchoolKm: e.target.value })}
                  placeholder="1.5"
                  className={MONO_INPUT_CLS}
                />
              </div>
              <div>
                <FieldLabel htmlFor="spmb-traveltime">Waktu (mnt)</FieldLabel>
                <input
                  id="spmb-traveltime"
                  type="number"
                  min={1}
                  max={300}
                  value={form.travelTimeMinutes}
                  onChange={(e) => updateForm({ travelTimeMinutes: e.target.value })}
                  placeholder="10"
                  className={MONO_INPUT_CLS}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <FieldLabel htmlFor="spmb-height">Tinggi (cm)</FieldLabel>
                <input
                  id="spmb-height"
                  type="number"
                  min={60}
                  max={230}
                  value={form.heightCm}
                  onChange={(e) => updateForm({ heightCm: e.target.value })}
                  placeholder="148"
                  className={MONO_INPUT_CLS}
                />
              </div>
              <div>
                <FieldLabel htmlFor="spmb-weight">Berat (kg)</FieldLabel>
                <input
                  id="spmb-weight"
                  type="number"
                  min={12}
                  max={200}
                  value={form.weightKg}
                  onChange={(e) => updateForm({ weightKg: e.target.value })}
                  placeholder="39"
                  className={MONO_INPUT_CLS}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LANGKAH 03: ASAL SEKOLAH & JALUR */}
      {activeStep === 2 && (
        <div id="spmb-sec-03" className="space-y-3.5">
          <StepHeader
            num="03"
            title="Asal Sekolah & Jalur Pendaftaran"
            subtitle="NPSN SD/MI mempermudah tarik data otomatis dari Dapodik sebelumnya."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <FieldLabel htmlFor="spmb-school">Asal Sekolah (SD / MI) *</FieldLabel>
              <input
                id="spmb-school"
                type="text"
                required
                value={form.originSchool}
                onChange={(e) => updateForm({ originSchool: e.target.value }, 'spmb-school')}
                placeholder="Contoh: SDN 14 Bantan"
                className={inputClass(INPUT_CLS, invalidFieldId === 'spmb-school')}
              />
            </div>
            <div>
              <FieldLabel
                htmlFor="spmb-origin-npsn"
                counter={<DigitCounter value={form.originSchoolNpsn} target={8} />}
              >
                NPSN SD/MI <span className="text-slate-400 font-normal">(Opsional)</span>
              </FieldLabel>
              <input
                id="spmb-origin-npsn"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={8}
                value={form.originSchoolNpsn}
                onChange={(e) => updateForm({ originSchoolNpsn: onlyDigits(e.target.value, 8) })}
                onPaste={makeDigitPasteHandler(8, (digits) =>
                  updateForm({ originSchoolNpsn: digits })
                )}
                placeholder="Contoh: 10400814"
                className={MONO_INPUT_CLS}
              />
            </div>
            <div>
              <FieldLabel htmlFor="spmb-pathway">Jalur Pendaftaran *</FieldLabel>
              <select
                id="spmb-pathway"
                value={form.pathway}
                onChange={(e) => updateForm({ pathway: e.target.value as SpmbPathway })}
                className={SELECT_CLS}
              >
                {PATHWAYS.map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.name} ({p.quota})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* LANGKAH 04: DATA ORANG TUA / WALI */}
      {activeStep === 3 && (
        <div id="spmb-sec-04" className="space-y-4">
          <StepHeader
            num="04"
            title="Data Orang Tua / Wali"
            subtitle="Nama Ibu Kandung wajib sesuai KK sebagai kunci validasi NISN & VervalPD."
          />
          <ParentBlock
            prefix="father"
            title="Data Ayah Kandung"
            nameLabel="Nama Ayah Kandung *"
            namePlaceholder="Sesuai Kartu Keluarga"
            yearPlaceholder="Contoh: 1981"
            values={{
              name: form.fatherName,
              nik: form.fatherNik,
              birthYear: form.fatherBirthYear,
              education: form.fatherEducation,
              occupation: form.fatherOccupation,
              income: form.fatherIncome,
            }}
            invalidFieldId={invalidFieldId}
            onChange={updateForm}
          />
          <ParentBlock
            prefix="mother"
            title="Data Ibu Kandung (Wajib VervalPD)"
            accent
            nameLabel="Nama Ibu Kandung *"
            namePlaceholder="Sesuai Kartu Keluarga (wajib)"
            yearPlaceholder="Contoh: 1984"
            values={{
              name: form.motherName,
              nik: form.motherNik,
              birthYear: form.motherBirthYear,
              education: form.motherEducation,
              occupation: form.motherOccupation,
              income: form.motherIncome,
            }}
            invalidFieldId={invalidFieldId}
            onChange={updateForm}
          />
          <div className="pt-3.5 border-t border-ocean/[0.06] grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
            <div>
              <FieldLabel htmlFor="spmb-phone">Nomor HP / WhatsApp Orang Tua *</FieldLabel>
              <input
                id="spmb-phone"
                type="tel"
                inputMode="tel"
                required
                value={form.parentPhone}
                onChange={(e) => updateForm({ parentPhone: e.target.value }, 'spmb-phone')}
                placeholder="Contoh: 081276543210"
                className={inputClass(MONO_INPUT_CLS, invalidFieldId === 'spmb-phone')}
              />
            </div>
            <div className="space-y-2 sm:pt-5">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-ocean cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={hasGuardian}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setHasGuardian(checked);
                    if (!checked) updateForm({ guardianName: '' });
                  }}
                  className="w-4 h-4 accent-[#165BD8] rounded"
                />
                <span>Punya Wali selain Ayah/Ibu</span>
              </label>
              {hasGuardian && (
                <div>
                  <FieldLabel htmlFor="spmb-guardian">Nama Wali</FieldLabel>
                  <input
                    id="spmb-guardian"
                    type="text"
                    value={form.guardianName}
                    onChange={(e) => updateForm({ guardianName: e.target.value })}
                    placeholder="Masukkan nama lengkap wali"
                    className={INPUT_CLS}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* LANGKAH 05: BERKAS PERSYARATAN */}
      {activeStep === 4 && (
        <div id="spmb-sec-05" className="space-y-3.5">
          <div className="flex items-start justify-between gap-2 pb-2 border-b border-ocean/[0.06]">
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="font-mono text-xs font-bold text-bantan">05</span>
              <div>
                <h3 className="font-heading font-bold text-sm text-ocean leading-snug">
                  Unggah Berkas Persyaratan
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Format PDF, JPG, atau PNG · Maks. 2 MB per berkas.
                </p>
              </div>
            </div>
            <span
              className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                formCompleteness.isComplete ? 'text-leaf' : 'text-bantan'
              }`}
            >
              {formCompleteness.requiredAttached}/{formCompleteness.requiredTotal} Wajib (
              {formCompleteness.percentage}%)
            </span>
          </div>

          <div className="space-y-1">
            <div className="h-1.5 rounded-full bg-[#E9EFF6] overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  formCompleteness.isComplete ? 'bg-leaf' : 'bg-bantan'
                }`}
                style={{ width: `${formCompleteness.percentage}%` }}
              />
            </div>
            {!formCompleteness.isComplete && (
              <p className="text-[11px] text-slate-500">
                Belum dilampirkan:{' '}
                <strong className="text-ocean">
                  {formCompleteness.missingRequiredLabels.join(', ')}
                </strong>
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {SPMB_DOCUMENT_SLOTS.map((slot) => {
              const attached = documents.find((d) => d.kind === slot.kind);
              return (
                <div
                  key={slot.kind}
                  className={`rounded-xl border border-dashed p-3 transition-colors flex flex-col justify-between gap-2 ${
                    attached
                      ? 'border-leaf bg-emerald-500/[0.06]'
                      : 'border-slate-300 hover:border-bantan bg-[#F3F6FA]'
                  }`}
                >
                  <label className="block cursor-pointer space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-ocean">
                        {attached ? (
                          <FileCheck2 className="w-4 h-4 text-leaf shrink-0" />
                        ) : (
                          <Upload className="w-4 h-4 text-bantan shrink-0" />
                        )}
                        <span>{slot.label}</span>
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase shrink-0 ${
                          slot.required ? 'text-crimson' : 'text-slate-500'
                        }`}
                      >
                        {slot.required ? 'Wajib' : 'Opsional'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 truncate">
                      {attached
                        ? `${attached.fileName} (${Math.max(1, Math.round(attached.sizeBytes / 1024))} KB)`
                        : 'Klik untuk pilih berkas...'}
                    </div>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      className="sr-only"
                      onChange={(e) => {
                        handleFileAttach(slot.kind, e.target.files?.[0] || null);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {attached && (
                    <div className="flex items-center justify-between pt-1.5 border-t border-emerald-200/70">
                      <span className="text-[11px] font-semibold text-leaf">Terlampir</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(slot.kind)}
                        aria-label={`Hapus berkas ${slot.label}`}
                        className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-crimson cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Wizard Navigation Bar */}
      <div className="pt-3.5 border-t border-ocean/[0.06] flex items-center justify-between gap-3">
        {activeStep > 0 ? (
          <button
            type="button"
            onClick={() => handleGoToStep(activeStep - 1)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 hover:border-ocean text-ocean text-xs font-bold cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Sebelumnya</span>
          </button>
        ) : (
          <span className="text-[11px] text-slate-500">Langkah 1 dari 5</span>
        )}

        {activeStep > 0 && activeStep < 4 && (
          <span className="hidden sm:inline text-[11px] text-slate-500 font-medium">
            Langkah {activeStep + 1} dari 5
          </span>
        )}

        {activeStep < 4 ? (
          <button
            type="button"
            onClick={handleNextStep}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-bantan hover:bg-ocean text-white font-heading font-bold text-xs sm:text-sm cursor-pointer"
          >
            <span>Lanjut</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-leaf hover:bg-emerald-800 disabled:opacity-60 text-white font-heading font-bold text-xs sm:text-sm cursor-pointer"
          >
            <span>{submitting ? 'Mengirim...' : 'Kirim Pendaftaran SPMB'}</span>
          </button>
        )}
      </div>
    </form>
  );
};
