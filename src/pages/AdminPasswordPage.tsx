import { useState, type FormEvent } from "react";
import { api } from "@/api/client";
import { useI18n } from "@/i18n";
import { setAdminSession } from "@/lib/storage";
import { Alert, Button, Input, Label, Spinner, Surface, TextField } from "@heroui/react";

export function AdminPasswordPage() {
  const { te } = useI18n();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!currentPassword.trim()) {
      setError("请输入当前密码");
      return;
    }
    if (newPassword.trim().length < 6) {
      setError("新密码长度至少 6 位");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("两次输入的新密码不一致");
      return;
    }

    setBusy(true);
    try {
      const res = await api.adminChangePassword(currentPassword.trim(), newPassword.trim());
      setAdminSession({
        token: res.token,
        username: res.username,
        expiresAt: res.expires_at,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setNotice("密码已更新");
    } catch (err) {
      setError(te(err, "api.failed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="grid gap-8">
      <div className="max-w-3xl">
        <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">修改密码</h1>
        <p className="mt-4 text-base leading-relaxed text-muted md:text-lg">
          更新管理员登录密码，保存后新密码立即生效并持久保存到数据库。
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

      <Surface className="max-w-xl min-w-0 rounded-3xl p-5 sm:p-6 md:p-9">
        <form className="grid gap-5" onSubmit={onSubmit}>
          <TextField fullWidth name="current-password" value={currentPassword} onChange={setCurrentPassword}>
            <Label>当前密码</Label>
            <Input
              autoComplete="current-password"
              type="password"
              variant="secondary"
              disabled={busy}
            />
          </TextField>

          <TextField fullWidth name="new-password" value={newPassword} onChange={setNewPassword}>
            <Label>新密码（至少 6 位）</Label>
            <Input
              autoComplete="new-password"
              type="password"
              variant="secondary"
              disabled={busy}
            />
          </TextField>

          <TextField fullWidth name="confirm-password" value={confirmPassword} onChange={setConfirmPassword}>
            <Label>确认新密码</Label>
            <Input
              autoComplete="new-password"
              type="password"
              variant="secondary"
              disabled={busy}
            />
          </TextField>

          <div className="pt-1">
            <Button
              size="lg"
              type="submit"
              isPending={busy}
              isDisabled={!currentPassword || !newPassword || !confirmPassword}
            >
              {busy ? <Spinner color="current" size="sm" /> : null}
              保存新密码
            </Button>
          </div>
        </form>
      </Surface>
    </section>
  );
}
