import { useMemo, useRef, useState } from "react";
import type { DragEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowsClockwise, CopySimple, FileText, UploadSimple } from "@phosphor-icons/react";
import { api } from "@/api/client";
import { ApiError, planLabel } from "@/api/types";
import type { RefreshCdkResp, VerifyCdkResp } from "@/api/types";
import { ChallengePrompt } from "@/components/ChallengePrompt";
import { CredentialNotice } from "@/components/CredentialNotice";
import { NewbieTip } from "@/components/NewbieTip";
import { RecentPaidBanner } from "@/components/RecentPaidBanner";
import { RedeemFaq } from "@/components/RedeemFaq";
import { RedeemStepper } from "@/components/RedeemStepper";
import { SessionGuide } from "@/components/SessionGuide";
import { useOrders, useTaskPoll } from "@/hooks/useApi";
import { useI18n } from "@/i18n";
import { countryName } from "@/lib/region";
import { sessionEmail, sessionIssue } from "@/lib/session";
import {
  Alert,
  Button,
  Description,
  FieldError,
  Input,
  Label,
  Spinner,
  Surface,
  TextArea,
  TextField,
} from "@heroui/react";

type Step = 1 | 2 | 3;

const MAX_SESSION_FILE_BYTES = 1024 * 1024;

export function RedeemPage() {
  const navigate = useNavigate();
  const { track } = useOrders();
  const { t, tb, te, locale } = useI18n();
  const [step, setStep] = useState<Step>(1);
  const [cdk, setCdk] = useState("");
  const [session, setSession] = useState("");
  const [importedFile, setImportedFile] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [draggingFile, setDraggingFile] = useState(false);
  const [verify, setVerify] = useState<VerifyCdkResp | null>(null);
  const [busy, setBusy] = useState<"verify" | "create" | "refresh" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [refreshed, setRefreshed] = useState<RefreshCdkResp | null>(null);
  const [copied, setCopied] = useState(false);
  const sessionFileInputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);

  const issue = useMemo(() => (session.trim() ? sessionIssue(session) : null), [session]);
  const sessionError = issue ? t(issue.key, issue.vars) : null;
  const email = useMemo(() => sessionEmail(session), [session]);
  const { tasks: liveTasks } = useTaskPoll(submitted ? [cdk.trim()] : []);
  const liveTask = liveTasks.find((item) => item.cdk_code === cdk.trim());
  const region = verify?.country ? countryName(verify.country, locale) : "";

  async function onVerifyNext(code = cdk) {
    const value = code.trim();
    if (!value) return;
    setCdk(value);
    setBusy("verify");
    setError(null);
    try {
      const res = await api.verifyCdk(value);
      setVerify(res);
      if (res.valid) {
        setStep(2);
        return;
      }
      setError(tb(res.error, res.code) || t("verify.unavailable"));
    } catch (err) {
      setVerify(null);
      setError(te(err, "verify.failed"));
    } finally {
      setBusy(null);
    }
  }

  function onSessionNext() {
    const nextIssue = sessionIssue(session);
    if (nextIssue) {
      setError(t(nextIssue.key, nextIssue.vars));
      return;
    }
    setError(null);
    setStep(3);
  }

  async function importSessionFile(file: File) {
    setFileError(null);
    setError(null);
    if (file.size > MAX_SESSION_FILE_BYTES) {
      setImportedFile(null);
      setFileError(t("session.fileTooLarge"));
      return;
    }
    try {
      const raw = await file.text();
      if (raw.includes("\0")) {
        setImportedFile(null);
        setFileError(t("session.fileBinary"));
        return;
      }
      const content = raw.replace(/^\uFEFF/, "");
      if (!content.trim()) {
        setImportedFile(null);
        setFileError(t("session.fileEmpty"));
        return;
      }
      setSession(content);
      setImportedFile(file.name);
    } catch {
      setImportedFile(null);
      setFileError(t("session.fileReadFailed"));
    } finally {
      if (sessionFileInputRef.current) {
        sessionFileInputRef.current.value = "";
      }
    }
  }

  function hasDraggedFiles(e: DragEvent<HTMLElement>) {
    return Array.from(e.dataTransfer.types).includes("Files");
  }

  function onSessionDragEnter(e: DragEvent<HTMLElement>) {
    if (!hasDraggedFiles(e)) return;
    e.preventDefault();
    dragDepthRef.current += 1;
    setDraggingFile(true);
  }

  function onSessionDragOver(e: DragEvent<HTMLElement>) {
    if (!hasDraggedFiles(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  }

  function onSessionDragLeave(e: DragEvent<HTMLElement>) {
    if (!hasDraggedFiles(e)) return;
    e.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setDraggingFile(false);
    }
  }

  function onSessionDrop(e: DragEvent<HTMLElement>) {
    if (!hasDraggedFiles(e)) return;
    e.preventDefault();
    dragDepthRef.current = 0;
    setDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void importSessionFile(file);
  }

  async function onCreate() {
    const nextIssue = sessionIssue(session);
    if (nextIssue) {
      setError(t(nextIssue.key, nextIssue.vars));
      return;
    }
    setBusy("create");
    setError(null);
    try {
      const res = await api.createTask(cdk.trim(), session.trim());
      track(cdk.trim(), res.task_id);
      setSubmitted(true);
      setVerify({
        valid: false,
        pending: true,
        cancellable: true,
        error: t("verify.pending"),
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.taskId) {
        track(cdk.trim(), err.taskId);
        setError(te(err, "create.failed"));
        return;
      }
      setError(te(err, "create.failed"));
    } finally {
      setBusy(null);
    }
  }

  async function onRefresh() {
    const value = cdk.trim();
    if (!value) return;
    setBusy("refresh");
    setError(null);
    try {
      const res = await api.refreshCdk(value);
      setCdk(res.new_code);
      setRefreshed(res);
      setCopied(false);
      setVerify({
        valid: true,
        plan_type: res.plan_type,
        refresh_remaining: res.refresh_remaining || undefined,
      });
    } catch (err) {
      setError(te(err, "refresh.failed"));
    } finally {
      setBusy(null);
    }
  }

  async function copyNewCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  function resetCdk(next: string) {
    setCdk(next);
    setVerify(null);
    setSubmitted(false);
    setError(null);
    setRefreshed(null);
  }

  return (
    <section>
        <h1 className="max-w-[18ch] text-4xl font-semibold tracking-tight md:text-5xl">
          {t("redeem.title")}
        </h1>
        <p className="mt-4 max-w-[44ch] text-base leading-relaxed text-muted md:text-lg">
          {t("redeem.lead")}
        </p>
        <Link
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-accent"
          to="/guide"
        >
          {t("faq.openGuide")}
          <ArrowRight size={14} weight="bold" />
        </Link>

        <RecentPaidBanner className="mt-6" />
        <NewbieTip className="mt-6" page="redeem" />

        <div className="mt-10">
          <RedeemStepper step={step} />
        </div>

        {step === 2 ? (
          <div className="mt-6 space-y-6">
            <CredentialNotice />
            <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
            <SessionGuide />
            <Surface className="flex min-w-0 flex-col gap-6 rounded-3xl p-5 sm:p-6 md:p-9">
              <form
                className="min-w-0 space-y-6 sm:space-y-7"
                onSubmit={(e) => {
                  e.preventDefault();
                  onSessionNext();
                }}
              >
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight">{t("session.title")}</h2>
                  <p className="mt-2 text-base text-muted">{t("session.lead")}</p>
                </div>
                <div
                  className="min-w-0 space-y-3"
                  onDragEnter={onSessionDragEnter}
                  onDragLeave={onSessionDragLeave}
                  onDragOver={onSessionDragOver}
                  onDrop={onSessionDrop}
                >
                  <input
                    ref={sessionFileInputRef}
                    aria-label={t("session.importFile")}
                    className="hidden"
                    type="file"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void importSessionFile(file);
                    }}
                  />
                  <TextField
                    fullWidth
                    isInvalid={Boolean(sessionError || fileError)}
                    name="session"
                    value={session}
                    onChange={(v) => {
                      setSession(v);
                      setImportedFile(null);
                      setFileError(null);
                      setError(null);
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
                      <Label>{t("session.label")}</Label>
                      <Button
                        className="min-h-10 shrink-0 px-3.5 sm:min-h-8 sm:px-3"
                        size="sm"
                        type="button"
                        variant="secondary"
                        onPress={() => sessionFileInputRef.current?.click()}
                      >
                        <UploadSimple size={16} weight="bold" />
                        {t("session.importFile")}
                      </Button>
                    </div>
                    <div
                      className={`relative min-w-0 rounded-2xl transition ${
                        draggingFile ? "ring-2 ring-accent ring-offset-2 ring-offset-surface" : ""
                      }`}
                    >
                      <TextArea
                        autoCapitalize="none"
                        autoCorrect="off"
                        className="min-h-44 w-full font-mono text-base sm:min-h-52 sm:text-sm"
                        placeholder='{"accessToken":"...","sessionToken":"...","user":{"email":"you@example.com"}}'
                        rows={7}
                        spellCheck={false}
                        variant="secondary"
                      />
                      {draggingFile && (
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-2xl bg-surface/85 px-3 backdrop-blur-[2px]">
                          <span className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-center text-sm font-medium text-accent-foreground">
                            <UploadSimple size={16} weight="bold" />
                            {t("session.dropHint")}
                          </span>
                        </div>
                      )}
                    </div>
                    {fileError ? (
                      <FieldError className="break-words">{fileError}</FieldError>
                    ) : sessionError ? (
                      <FieldError className="break-words">{sessionError}</FieldError>
                    ) : email ? (
                      <Description className="break-all">{t("session.account", { email })}</Description>
                    ) : (
                      <Description>
                        {region ? `${t("verify.country", { name: region })} ` : ""}
                        {t("session.hint")}
                      </Description>
                    )}
                  </TextField>
                  {importedFile && !fileError && (
                    <p className="flex max-w-full items-start gap-1.5 text-sm leading-snug text-muted">
                      <FileText className="mt-0.5 shrink-0" size={16} />
                      <span className="min-w-0 break-all">
                        {t("session.imported", { name: importedFile })}
                      </span>
                    </p>
                  )}
                </div>
                {error && <FormError title={t("cannotContinue")} message={error} />}
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Button
                    className="sm:flex-1"
                    type="button"
                    variant="ghost"
                    onPress={() => {
                      setError(null);
                      setStep(1);
                    }}
                  >
                    <ArrowLeft size={16} weight="bold" />
                    {t("back")}
                  </Button>
                  <Button
                    className="sm:flex-1"
                    isDisabled={!session.trim()}
                    size="lg"
                    type="button"
                    onPress={onSessionNext}
                  >
                    {t("verify.next")}
                    <ArrowRight size={16} weight="bold" />
                  </Button>
                </div>
              </form>
            </Surface>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid items-start gap-10 lg:grid-cols-[minmax(280px,0.85fr)_minmax(0,1.15fr)] lg:gap-12">
            <aside className="order-2 lg:sticky lg:top-28 lg:order-1">
              <RedeemFaq />
            </aside>
            <Surface className="order-1 flex min-w-0 flex-col gap-6 rounded-3xl p-5 sm:p-6 md:p-9 lg:order-2">
            {step === 1 && (
              <form
                className="space-y-7"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (cdk.trim() && busy === null) void onVerifyNext();
                }}
              >
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight">{t("verify.title")}</h2>
                  <p className="mt-2 text-base text-muted">{t("verify.lead")}</p>
                </div>
                <TextField
                  fullWidth
                  isInvalid={Boolean(verify && !verify.valid)}
                  name="cdk"
                  value={cdk}
                  onChange={resetCdk}
                >
                  <Label>{t("verify.label")}</Label>
                  <Input
                    autoCapitalize="none"
                    autoComplete="off"
                    autoCorrect="off"
                    className="min-h-12 font-mono text-base"
                    placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                    variant="secondary"
                  />
                  {verify?.valid ? (
                    <Description className="text-base">
                      {t("verify.ok", { plan: planLabel(verify.plan_type) || verify.plan_type || "" })}
                      {region ? ` · ${t("verify.country", { name: region })}` : ""}
                      {verify.refresh_remaining
                        ? ` · ${t("refresh.remaining", { n: verify.refresh_remaining })}`
                        : ""}
                    </Description>
                  ) : verify?.error && !error ? (
                    <FieldError>{tb(verify.error, verify.code)}</FieldError>
                  ) : (
                    <Description>{t("verify.hint")}</Description>
                  )}
                </TextField>
                {refreshed && (
                  <Alert status="success">
                    <Alert.Indicator />
                    <Alert.Content>
                      <Alert.Title>{t("refresh.success")}</Alert.Title>
                      <Alert.Description>
                        <span className="mt-2 flex flex-wrap items-center gap-2">
                          <span className="break-all font-mono text-sm">{refreshed.new_code}</span>
                          <Button
                            size="lg"
                            type="button"
                            variant="secondary"
                            onPress={() => void copyNewCode(refreshed.new_code)}
                          >
                            <CopySimple size={14} />
                            {copied ? t("refresh.copied") : t("refresh.copy")}
                          </Button>
                          {refreshed.refresh_remaining > 0
                            ? t("refresh.remaining", { n: refreshed.refresh_remaining })
                            : null}
                        </span>
                      </Alert.Description>
                    </Alert.Content>
                  </Alert>
                )}
                {error && <FormError title={t("cannotContinue")} message={error} />}
                <div className="flex flex-col-reverse gap-3 sm:flex-row">
                  <Button
                    className="sm:flex-1"
                    isDisabled={!cdk.trim() || Boolean(verify?.pending) || busy === "verify"}
                    isPending={busy === "refresh"}
                    size="lg"
                    type="button"
                    variant="secondary"
                    onPress={() => void onRefresh()}
                  >
                    {({ isPending }) => (
                      <>
                        {isPending ? <Spinner color="current" size="sm" /> : null}
                        {isPending ? t("refresh.working") : t("refresh.button")}
                        {!isPending ? <ArrowsClockwise size={16} weight="bold" /> : null}
                      </>
                    )}
                  </Button>
                  <Button
                    className="sm:flex-1"
                    isDisabled={!cdk.trim() || busy === "refresh"}
                    isPending={busy === "verify"}
                    size="lg"
                    type="button"
                    onPress={() => void onVerifyNext()}
                  >
                    {({ isPending }) => (
                      <>
                        {isPending ? <Spinner color="current" size="sm" /> : null}
                        {isPending ? t("verify.checking") : t("verify.next")}
                        {!isPending ? <ArrowRight size={16} weight="bold" /> : null}
                      </>
                    )}
                  </Button>
                </div>
                {verify?.cancellable && (
                  <Button
                    fullWidth
                    type="button"
                    variant="ghost"
                    onPress={() => navigate(`/cancel?cdk=${encodeURIComponent(cdk.trim())}`)}
                  >
                    {t("verify.cancelQueued")}
                  </Button>
                )}
              </form>
            )}

            {step === 3 && (
              <div className="space-y-7">
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight">
                    {submitted ? t("confirm.submitted") : t("confirm.title")}
                  </h2>
                  <p className="mt-2 text-base text-muted">
                    {submitted ? t("confirm.doneLead") : t("confirm.lead")}
                  </p>
                </div>
                <dl className="grid gap-5 text-base">
                  <div>
                    <dt className="text-muted">{t("confirm.cdk")}</dt>
                    <dd className="mt-1 break-all font-mono">{cdk}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">{t("confirm.plan")}</dt>
                    <dd className="mt-1">{planLabel(verify?.plan_type) || t("confirm.noPlan")}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">{t("confirm.account")}</dt>
                    <dd className="mt-1 truncate">{email ?? t("confirm.noEmail")}</dd>
                  </div>
                </dl>
                {error && <FormError title={t("cannotSubmit")} message={error} />}
                {submitted && liveTask?.challenge ? (
                  <ChallengePrompt
                    cdkCode={cdk.trim()}
                    challenge={liveTask.challenge}
                    taskId={liveTask.task_id}
                  />
                ) : null}
                {submitted ? (
                  <p className="text-sm text-muted">{t("confirm.stay")}</p>
                ) : null}
                {submitted ? (
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Button className="sm:flex-1" size="lg" onPress={() => navigate("/orders")}>
                      {t("confirm.viewOrders")}
                    </Button>
                    {verify?.cancellable && (
                      <Button
                        className="sm:flex-1"
                        type="button"
                        variant="ghost"
                        onPress={() => navigate(`/cancel?cdk=${encodeURIComponent(cdk.trim())}`)}
                      >
                        {t("confirm.cancel")}
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Button
                      className="sm:flex-1"
                      type="button"
                      variant="ghost"
                      onPress={() => {
                        setError(null);
                        setStep(2);
                      }}
                    >
                      <ArrowLeft size={16} weight="bold" />
                      {t("back")}
                    </Button>
                    <Button
                      className="sm:flex-1"
                      isPending={busy === "create"}
                      size="lg"
                      onPress={() => void onCreate()}
                    >
                      {({ isPending }) => (
                        <>
                          {isPending ? <Spinner color="current" size="sm" /> : null}
                          {isPending ? t("confirm.submitting") : t("confirm.submit")}
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </div>
            )}
            </Surface>
          </div>
        )}
    </section>
  );
}

function FormError({ title, message }: { title: string; message: string }) {
  return (
    <Alert status="danger">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{title}</Alert.Title>
        <Alert.Description>{message}</Alert.Description>
      </Alert.Content>
    </Alert>
  );
}
