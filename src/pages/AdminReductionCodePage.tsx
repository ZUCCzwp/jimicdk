import { useEffect, useMemo, useState } from "react";
import { api } from "@/api/client";
import { useI18n } from "@/i18n";
import type { AdminReductionCodeResp } from "@/api/types";
import { Alert, Button, Card, Input, Label, Spinner, Surface, TextField } from "@heroui/react";

function toDateTimeLocal(iso: string): string {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes(),
  )}`;
}

function fromDateTimeLocal(v: string): string {
  // Backend accepts "2006-01-02T15:04" format; datetime-local already matches.
  return v;
}

function isExpired(iso?: string): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return false;
  return d.getTime() <= Date.now();
}

function formatExpiry(iso?: string): string {
  if (!iso) return "无限期";
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return iso;
  return d.toLocaleString();
}

export function AdminReductionCodePage() {
  const { te } = useI18n();
  const [busy, setBusy] = useState<"load" | "save" | number | null>("load");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [items, setItems] = useState<AdminReductionCodeResp[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [enabled, setEnabled] = useState(true);
  const [code, setCode] = useState("");
  const [amount, setAmount] = useState("2.00");

  // Infinite => expires_at == "" in backend.
  const [infinite, setInfinite] = useState(true);
  const [expiresAt, setExpiresAt] = useState("");

  const payloadPreview = useMemo(() => {
    const cents = Math.round(Number.parseFloat(amount) * 100);
    return { amount_cents: Number.isFinite(cents) ? cents : 0 };
  }, [amount]);

  function resetForm() {
    setEditingId(null);
    setEnabled(true);
    setCode("");
    setAmount("2.00");
    setInfinite(true);
    setExpiresAt("");
  }

  function startEdit(item: AdminReductionCodeResp) {
    setError(null);
    setNotice(null);
    setEditingId(item.id);
    setEnabled(!!item.enabled);
    setCode(item.code ?? "");
    setAmount((item.amount_cents / 100).toFixed(2));
    if (item.expires_at) {
      setInfinite(false);
      setExpiresAt(toDateTimeLocal(item.expires_at));
    } else {
      setInfinite(true);
      setExpiresAt("");
    }
  }

  async function reload(keepNotice = false) {
    setBusy("load");
    setError(null);
    if (!keepNotice) setNotice(null);
    try {
      const res = await api.adminListReductionCodes();
      setItems(Array.isArray(res.items) ? res.items : []);
    } catch (err) {
      setError(te(err, "api.failed"));
    } finally {
      setBusy(null);
    }
  }

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onSave() {
    setBusy("save");
    setError(null);
    setNotice(null);
    try {
      const trimmedCode = code.trim();
      const price = Number.parseFloat(amount);
      if (!trimmedCode) {
        setError("请输入立减码");
        return;
      }
      if (!Number.isFinite(price) || price <= 0) {
        setError("请输入大于 0 的减免金额");
        return;
      }
      if (!infinite && !expiresAt) {
        setError("请选择截止时间");
        return;
      }
      const amountCents = Math.round(price * 100);
      const body = {
        enabled,
        code: trimmedCode,
        amount_cents: amountCents,
        expires_at: infinite ? "" : fromDateTimeLocal(expiresAt),
      };
      if (editingId !== null) {
        const updated = await api.adminUpdateReductionCodeById(editingId, body);
        setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
        setNotice(`已更新立减码 ${updated.code}`);
      } else {
        const created = await api.adminCreateReductionCode(body);
        setItems((prev) => [...prev, created]);
        setNotice(`已新增立减码 ${created.code}`);
      }
      resetForm();
    } catch (err) {
      setError(te(err, "api.failed"));
    } finally {
      setBusy(null);
    }
  }

  async function onToggleEnabled(item: AdminReductionCodeResp) {
    setBusy(item.id);
    setError(null);
    setNotice(null);
    try {
      const updated = await api.adminUpdateReductionCodeById(item.id, {
        enabled: !item.enabled,
        code: item.code,
        amount_cents: item.amount_cents,
        expires_at: item.expires_at ?? "",
      });
      setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
      if (editingId === item.id) {
        setEnabled(updated.enabled);
      }
      setNotice(updated.enabled ? `已启用 ${updated.code}` : `已禁用 ${updated.code}`);
    } catch (err) {
      setError(te(err, "api.failed"));
    } finally {
      setBusy(null);
    }
  }

  async function onDelete(item: AdminReductionCodeResp) {
    if (!window.confirm(`确定删除立减码 ${item.code} 吗？`)) return;
    setBusy(item.id);
    setError(null);
    setNotice(null);
    try {
      await api.adminDeleteReductionCode(item.id);
      setItems((prev) => prev.filter((it) => it.id !== item.id));
      if (editingId === item.id) {
        resetForm();
      }
      setNotice(`已删除立减码 ${item.code}`);
    } catch (err) {
      setError(te(err, "api.failed"));
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="grid gap-8">
      <div className="max-w-3xl">
        <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">立减码</h1>
        <p className="mt-4 text-base leading-relaxed text-muted md:text-lg">
          支持配置多个立减码，用户端结算输入任意有效的立减码后，将从订单金额中固定减免。
        </p>
      </div>

      {error && (
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{error}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}
      {notice && (
        <Alert status="success">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{notice}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}

      <Surface className="min-w-0 rounded-3xl p-5 sm:p-6 md:p-9">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{editingId !== null ? "编辑立减码" : "新增立减码"}</h2>
          {editingId !== null ? (
            <Button size="sm" variant="ghost" onPress={resetForm} isDisabled={busy === "save"}>
              取消编辑
            </Button>
          ) : null}
        </div>

        <div className="grid gap-6">
          <Card className="p-4" variant="secondary">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-muted">状态</p>
                <p className="mt-1 text-sm">{enabled ? "已启用" : "已禁用"}</p>
              </div>
              <Button
                size="lg"
                variant={enabled ? "secondary" : "ghost"}
                onPress={() => setEnabled((v) => !v)}
                isDisabled={busy === "save"}
              >
                {enabled ? "禁用" : "启用"}
              </Button>
            </div>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField fullWidth name="reduction-code" value={code} onChange={setCode}>
              <Label>立减码</Label>
              <Input variant="secondary" placeholder="例如 SAVE5" disabled={busy === "save"} />
            </TextField>
            <TextField fullWidth name="reduction-amount" value={amount} onChange={setAmount}>
              <Label>减免金额（USD）</Label>
              <Input variant="secondary" disabled={busy === "save"} inputMode="decimal" />
            </TextField>
          </div>

          <Card className="p-4" variant="secondary">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-muted">有效期</p>
                <p className="mt-1 text-sm">{infinite ? "无限期" : "有截止时间"}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="lg"
                  variant={infinite ? "secondary" : "ghost"}
                  onPress={() => setInfinite(true)}
                  isDisabled={busy === "save"}
                >
                  无限期
                </Button>
                <Button
                  size="lg"
                  variant={!infinite ? "secondary" : "ghost"}
                  onPress={() => setInfinite(false)}
                  isDisabled={busy === "save"}
                >
                  有时效
                </Button>
              </div>
            </div>

            {!infinite ? (
              <TextField
                className="mt-4"
                fullWidth
                name="reduction-expires-at"
                value={expiresAt}
                onChange={setExpiresAt}
              >
                <Label>截止时间</Label>
                <Input type="datetime-local" variant="secondary" disabled={busy === "save"} />
              </TextField>
            ) : null}
          </Card>

          <div className="flex items-center gap-3">
            <Button size="lg" isPending={busy === "save"} onPress={() => void onSave()}>
              {busy === "save" ? <Spinner color="current" size="sm" /> : null}
              {editingId !== null ? "保存修改" : "添加立减码"}
            </Button>
            {enabled && payloadPreview.amount_cents > 0 ? (
              <span className="text-sm text-muted">减免：{(payloadPreview.amount_cents / 100).toFixed(2)} USD</span>
            ) : null}
          </div>
        </div>
      </Surface>

      <Surface className="min-w-0 rounded-3xl p-5 sm:p-6 md:p-9">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">已配置的立减码（{items.length}）</h2>
          <Button size="sm" variant="ghost" onPress={() => void reload()} isDisabled={busy === "load"}>
            刷新
          </Button>
        </div>

        {busy === "load" ? (
          <div className="grid place-items-center py-10">
            <Spinner size="lg" />
          </div>
        ) : items.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">暂无立减码，请在上方添加。</p>
        ) : (
          <div className="grid gap-3">
            {items.map((item) => {
              const expired = isExpired(item.expires_at);
              const itemBusy = busy === item.id;
              return (
                <Card key={item.id} className="p-4" variant="secondary">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-base font-semibold">{item.code}</span>
                        <span className="text-sm text-muted">
                          减免 ${(item.amount_cents / 100).toFixed(2)}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs ${
                            !item.enabled
                              ? "bg-default/60 text-muted"
                              : expired
                                ? "bg-warning/20 text-warning"
                                : "bg-success/20 text-success"
                          }`}
                        >
                          {!item.enabled ? "已禁用" : expired ? "已过期" : "生效中"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        有效期：{formatExpiry(item.expires_at)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        isDisabled={itemBusy || busy === "save"}
                        onPress={() => startEdit(item)}
                      >
                        编辑
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        isDisabled={itemBusy || busy === "save"}
                        onPress={() => void onToggleEnabled(item)}
                      >
                        {item.enabled ? "禁用" : "启用"}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        isDisabled={itemBusy || busy === "save"}
                        onPress={() => void onDelete(item)}
                      >
                        删除
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </Surface>
    </section>
  );
}

