import { ArrowsClockwise, CopySimple, Prohibit, Trash } from "@phosphor-icons/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import {
  isCancellable,
  isInProgress,
  isProcessingHot,
  isRefreshable,
  isTerminal,
  planLabel,
} from "@/api/types";
import type { RefreshCdkResp, TaskStatus, TaskView } from "@/api/types";
import { ChallengePrompt } from "@/components/ChallengePrompt";
import { NewbieTip } from "@/components/NewbieTip";
import { StatusBadge } from "@/components/StatusBadge";
import { useOrders, useTaskPoll } from "@/hooks/useApi";
import { useUser } from "@/hooks/useUser";
import { useI18n } from "@/i18n";
import { splitCodes } from "@/lib/codes";
import {
  Alert,
  Button,
  Description,
  Label,
  Spinner,
  Surface,
  TextArea,
  TextField,
} from "@heroui/react";

export function OrdersPage() {
  const navigate = useNavigate();
  const { orders, trackMany, drop, replace } = useOrders();
  const { user } = useUser();
  const { t, tb, te } = useI18n();
  const [draft, setDraft] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [truncated, setTruncated] = useState(false);
  const [refreshing, setRefreshing] = useState<string | null>(null);
  const [refreshed, setRefreshed] = useState<RefreshCdkResp | null>(null);
  const [copied, setCopied] = useState(false);
  const [accountTasks, setAccountTasks] = useState<TaskView[]>([]);
  const [focusCodes, setFocusCodes] = useState<string[]>([]);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!user) {
      setAccountTasks([]);
      return;
    }
    let cancelled = false;
    api
      .userOrders()
      .then((res) => {
        if (!cancelled) setAccountTasks(res.tasks ?? []);
      })
      .catch(() => {
        if (!cancelled) setAccountTasks([]);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const accountCodes = useMemo(() => accountTasks.map((item) => item.cdk_code).filter(Boolean), [accountTasks]);
  const codes = useMemo(() => {
    const seen = new Set<string>();
    const next: string[] = [];
    for (const code of [...accountCodes, ...orders.map((o) => o.cdkCode)]) {
      if (!code || seen.has(code)) continue;
      seen.add(code);
      next.push(code);
    }
    return next;
  }, [accountCodes, orders]);
  const { tasks, error, loading } = useTaskPoll(codes);
  const byCode = new Map(tasks.map((item) => [item.cdk_code, item]));
  for (const item of accountTasks) {
    if (!byCode.has(item.cdk_code)) byCode.set(item.cdk_code, item);
  }

  function onLookup() {
    const parsed = splitCodes(draft);
    if (parsed.codes.length === 0) {
      setTruncated(false);
      setFormError(t("orders.batchEmpty"));
      return;
    }
    trackMany(parsed.codes);
    setFocusCodes(parsed.codes);
    setFormError(null);
    setTruncated(parsed.truncated);
  }

  async function onRefresh(cdkCode: string) {
    setRefreshing(cdkCode);
    setFormError(null);
    try {
      const res = await api.refreshCdk(cdkCode);
      replace(cdkCode, res.new_code);
      setAccountTasks((prev) =>
        prev.map((item) => (item.cdk_code === cdkCode ? { ...item, cdk_code: res.new_code } : item)),
      );
      setRefreshed(res);
      setCopied(false);
    } catch (err) {
      setFormError(te(err, "refresh.failed"));
    } finally {
      setRefreshing(null);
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

  const found = tasks.length;
  const focusSet = useMemo(() => new Set(focusCodes), [focusCodes]);

  const sortedCodes = useMemo(() => {
    const map = new Map(tasks.map((item) => [item.cdk_code, item]));
    for (const item of accountTasks) {
      if (!map.has(item.cdk_code)) map.set(item.cdk_code, item);
    }
    const rank = (status?: TaskStatus) => {
      if (isProcessingHot(status)) return 0;
      if (isInProgress(status)) return 1;
      if (!status) return 2;
      if (status === "failed") return 3;
      return 4;
    };
    const focused = focusCodes.filter((code) => codes.includes(code));
    const rest = codes.filter((code) => !focusSet.has(code));
    rest.sort((a, b) => rank(map.get(a)?.task_status) - rank(map.get(b)?.task_status));
    return [...focused, ...rest];
  }, [codes, tasks, accountTasks, focusCodes, focusSet]);

  useEffect(() => {
    if (focusCodes.length === 0) return;
    const first = focusCodes.find((code) => codes.includes(code));
    if (!first || !listRef.current) return;
    const frame = window.requestAnimationFrame(() => {
      const node = listRef.current?.querySelector(`[data-cdk="${CSS.escape(first)}"]`);
      node?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [focusCodes, codes]);

  function liveLabel(status?: TaskStatus) {
    if (status === "await_confirm") return t("orders.liveConfirm");
    if (isProcessingHot(status)) return t("orders.liveProcessing");
    if (isInProgress(status)) return t("orders.liveQueued");
    return null;
  }

  return (
    <section>
      <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">{t("orders.title")}</h1>
      <p className="mt-4 max-w-[48ch] text-base leading-relaxed text-muted md:text-lg">
        {user ? t("orders.signedInLead") : t("orders.lead")}
      </p>

      <NewbieTip className="mt-6" page="orders" />

      <Surface className="mt-10 flex min-w-0 flex-col gap-6 rounded-3xl p-5 sm:p-6 md:p-9">
        <form
          className="min-w-0 space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            onLookup();
          }}
        >
          <TextField fullWidth name="codes" value={draft} onChange={setDraft}>
            <Label>{t("orders.batchLabel")}</Label>
            <TextArea
              autoCapitalize="none"
              autoCorrect="off"
              className="min-h-32 w-full font-mono text-base sm:min-h-36 sm:text-sm"
              placeholder={t("orders.batchPlaceholder")}
              rows={5}
              spellCheck={false}
              variant="secondary"
            />
            <Description>{t("orders.batchHint")}</Description>
          </TextField>
          {formError && (
            <Alert status="danger">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Description>{formError}</Alert.Description>
              </Alert.Content>
            </Alert>
          )}
          <Button
            isDisabled={!draft.trim()}
            size="lg"
            type="button"
            onPress={onLookup}
          >
            {t("orders.batchQuery")}
          </Button>
        </form>
      </Surface>

      {refreshed && (
        <Alert className="mt-6" status="success">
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

      {error && (
        <Alert className="mt-6" status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>{t("orders.queryFailed")}</Alert.Title>
            <Alert.Description>{error}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}

      {codes.length === 0 ? (
        <div className="mt-10 max-w-lg rounded-3xl border border-border/80 bg-surface p-6">
          <p className="text-lg font-semibold">{t("orders.emptyTitle")}</p>
          <p className="mt-2 text-muted">{user ? t("orders.emptyDesc") : t("orders.emptyGuest")}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button onPress={() => navigate("/redeem")}>{t("orders.goRedeem")}</Button>
            {!user && (
              <Button variant="secondary" onPress={() => navigate("/login")}>
                {t("nav.login")}
              </Button>
            )}
          </div>
        </div>
      ) : (
        <Surface className="mt-6 min-w-0 rounded-3xl p-4 sm:p-5 md:p-7">
          <p className="text-sm text-muted">
            {t("orders.batchFound", { found, total: codes.length })}
            {truncated ? ` ${t("orders.batchTruncated")}` : ""}
          </p>
          <ul ref={listRef} className="mt-4 grid gap-3">
            {sortedCodes.map((cdkCode) => {
              const task = byCode.get(cdkCode);
              const localOnly = !accountCodes.includes(cdkCode);
              const focused = focusSet.has(cdkCode);
              const looking = !task && (loading || focused);
              const live = isInProgress(task?.task_status) || looking;
              const hot = isProcessingHot(task?.task_status) || looking;
              const label =
                liveLabel(task?.task_status) ??
                (loading && !task ? t("orders.looking") : null) ??
                (focused ? t("orders.justQueried") : null);
              return (
                <li key={cdkCode} data-cdk={cdkCode}>
                  <div
                    className={[
                      "order-card rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4",
                      live ? "order-card--live" : "",
                      hot ? "order-card--hot" : "",
                      focused ? "order-card--focus" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    {live ? (
                      <>
                        <span aria-hidden className="order-card__sheen" />
                        <span aria-hidden className="order-card__ring" />
                      </>
                    ) : null}
                    <div className="relative z-[1]">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <p className="break-all font-mono text-base font-medium">{cdkCode}</p>
                          <p className="mt-1 break-all text-sm text-muted">
                            {task?.plan_type
                              ? `${planLabel(task.plan_type)}  ${task.account_email}`
                              : loading
                                ? t("orders.looking")
                                : t("orders.notFound")}
                          </p>
                          {label ? (
                            <p className="order-card__live-label">
                              <span className="order-card__live-dot" />
                              {label}
                            </p>
                          ) : null}
                          {task?.task_status === "completed" && (task.completed_at || task.updated_at) ? (
                            <p className="mt-1 text-sm text-muted">
                              {t("orders.redeemedAt", { time: task.completed_at || task.updated_at })}
                            </p>
                          ) : null}
                        </div>
                        <div className="relative flex shrink-0 items-center gap-2 self-start sm:self-center">
                          {task?.task_status ? (
                            <StatusBadge size="lg" status={task.task_status} />
                          ) : loading ? (
                            <Spinner size="sm" />
                          ) : null}
                          {task && isCancellable(task.task_status) && (
                            <Button
                              isIconOnly
                              aria-label={t("orders.cancelAria")}
                              size="lg"
                              variant="ghost"
                              onPress={() => navigate(`/cancel?cdk=${encodeURIComponent(cdkCode)}`)}
                            >
                              <Prohibit size={16} />
                            </Button>
                          )}
                          {isRefreshable(task?.task_status) && (
                            <Button
                              isIconOnly
                              aria-label={t("orders.refreshAria")}
                              isPending={refreshing === cdkCode}
                              size="lg"
                              variant="ghost"
                              onPress={() => void onRefresh(cdkCode)}
                            >
                              <ArrowsClockwise size={16} />
                            </Button>
                          )}
                          {localOnly && (!task || isTerminal(task.task_status)) && (
                            <Button
                              isIconOnly
                              aria-label={t("orders.removeAria")}
                              size="lg"
                              variant="ghost"
                              onPress={() => drop(cdkCode)}
                            >
                              <Trash size={16} />
                            </Button>
                          )}
                        </div>
                      </div>
                      {task?.challenge ? (
                        <ChallengePrompt
                          cdkCode={cdkCode}
                          challenge={task.challenge}
                          taskId={task.task_id}
                        />
                      ) : null}
                      {task?.failure_reason && (
                        <p className="mt-3 text-sm text-danger">{tb(task.failure_reason)}</p>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Surface>
      )}
    </section>
  );
}
