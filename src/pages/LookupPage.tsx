import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MagnifyingGlass, Receipt, Storefront } from "@phosphor-icons/react";
import { api } from "@/api/client";
import type { ShopOrderResp } from "@/api/types";
import { NewbieTip } from "@/components/NewbieTip";
import { OrderReceiptModal } from "@/components/OrderReceipt";
import { RecentPaidBanner } from "@/components/RecentPaidBanner";
import { useUser } from "@/hooks/useUser";
import { useI18n } from "@/i18n";
import { receiptFromPurchase, receiptFromShopOrder, type ReceiptData } from "@/lib/receipt";
import { getPurchases, upsertOrder, upsertPurchase, type StoredPurchase } from "@/lib/storage";
import { Alert, Button, Input, Label, Spinner, Surface, TextField } from "@heroui/react";

function usd(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

function rememberOrder(order: ShopOrderResp) {
  upsertPurchase({
    orderNo: order.order_no,
    claim: order.claim,
    productSlug: order.items?.map((item) => item.product_slug).join(" + ") || order.product_slug,
    codes: order.codes ?? [],
    amountCents: order.amount_cents,
    currency: order.currency,
    status: order.status,
    paidAt: order.paid_at || order.created_at,
  });
  for (const code of order.codes ?? []) {
    upsertOrder({ cdkCode: code, addedAt: new Date().toISOString() });
  }
}

export function LookupPage() {
  const { t, te } = useI18n();
  const { user } = useUser();
  const [mine, setMine] = useState<ShopOrderResp[]>([]);
  const [localPurchases, setLocalPurchases] = useState<StoredPurchase[]>(() => getPurchases());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lookupNo, setLookupNo] = useState("");
  const [lookupEmail, setLookupEmail] = useState("");
  const [lookupClaim, setLookupClaim] = useState("");
  const [lookedUp, setLookedUp] = useState<ShopOrderResp | null>(null);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);

  useEffect(() => {
    if (!user) {
      setMine([]);
      return;
    }
    let cancelled = false;
    api
      .shopMine()
      .then((data) => {
        if (!cancelled) setMine(data.orders ?? []);
      })
      .catch(() => {
        if (!cancelled) setMine([]);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  function openOrderReceipt(order: ShopOrderResp) {
    setReceipt(
      receiptFromShopOrder(order, {
        billToName: user?.display_name || user?.username,
        billToEmail: order.email || user?.email || lookupEmail.trim() || undefined,
      }),
    );
  }

  function openPurchaseReceipt(purchase: StoredPurchase) {
    setReceipt(
      receiptFromPurchase(purchase, {
        billToName: user?.display_name || user?.username,
        billToEmail: user?.email || lookupEmail.trim() || undefined,
      }),
    );
  }

  async function onQuery() {
    if (!lookupNo.trim()) return;
    if (!lookupEmail.trim() && !lookupClaim.trim()) {
      setError(t("shop.queryNeed"));
      return;
    }
    setBusy(true);
    setError(null);
    setLookedUp(null);
    try {
      const order = await api.shopQuery(lookupNo.trim(), {
        email: lookupEmail.trim() || undefined,
        claim: lookupClaim.trim() || undefined,
      });
      setLookedUp(order);
      rememberOrder(order);
      setLocalPurchases(getPurchases());
    } catch (err) {
      setError(te(err, "shop.queryFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="grid gap-8">
      <div className="max-w-2xl">
        <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">{t("shop.queryTitle")}</h1>
        <p className="mt-4 text-base leading-relaxed text-muted md:text-lg">{t("shop.queryLead")}</p>
      </div>

      <RecentPaidBanner />
      <NewbieTip page="lookup" />

      {error && (
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{error}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}

      <Surface className="min-w-0 rounded-3xl p-5 sm:p-6 md:p-9">
        <div className="grid gap-4 md:grid-cols-3">
          <TextField fullWidth name="orderNo" value={lookupNo} onChange={setLookupNo}>
            <Label>{t("shop.queryOrderNo")}</Label>
            <Input autoCapitalize="none" autoCorrect="off" variant="secondary" />
          </TextField>
          <TextField fullWidth name="lookupEmail" value={lookupEmail} onChange={setLookupEmail}>
            <Label>{t("shop.queryEmail")}</Label>
            <Input inputMode="email" type="email" variant="secondary" />
          </TextField>
          <TextField fullWidth name="claim" value={lookupClaim} onChange={setLookupClaim}>
            <Label>{t("shop.queryClaim")}</Label>
            <Input autoCapitalize="none" autoCorrect="off" variant="secondary" />
          </TextField>
        </div>
        <Button className="mt-5 w-full sm:w-auto" isPending={busy} size="lg" onPress={() => void onQuery()}>
          {({ isPending }) => (
            <>
              {isPending ? <Spinner color="current" size="sm" /> : <MagnifyingGlass size={18} weight="bold" />}
              {isPending ? t("shop.querying") : t("shop.query")}
            </>
          )}
        </Button>
        {lookedUp && (
          <div className="mt-5 rounded-2xl border border-border/80 px-4 py-3">
            <p className="break-all font-mono text-sm">{lookedUp.order_no}</p>
            <p className="mt-1 text-sm text-muted">
              {lookedUp.status === "paid" ? t("shop.status.paid") : t("shop.status.pending")} · {usd(lookedUp.amount_cents)}
            </p>
            {lookedUp.items?.length ? (
              <p className="mt-2 text-sm text-muted">
                {lookedUp.items.map((item) => `${item.product_slug} ×${item.quantity}`).join(" · ")}
              </p>
            ) : null}
            {lookedUp.status === "paid" && lookedUp.codes?.length ? (
              <p className="mt-3 break-all font-mono text-sm">{lookedUp.codes.join("  ")}</p>
            ) : null}
            {lookedUp.status === "paid" ? (
              <Button className="mt-3" size="sm" variant="secondary" onPress={() => openOrderReceipt(lookedUp)}>
                <Receipt size={16} weight="bold" />
                {t("receipt.view")}
              </Button>
            ) : null}
          </div>
        )}
      </Surface>

      <Surface className="min-w-0 rounded-3xl p-5 sm:p-6 md:p-9">
        <div className="flex items-center gap-3">
          <Storefront size={28} weight="bold" />
          <h2 className="text-xl font-semibold">{t("shop.purchases")}</h2>
        </div>
        <p className="mt-3 text-sm text-muted">{user ? t("shop.purchasesLeadUser") : t("shop.purchasesLeadGuest")}</p>
        {user ? (
          !mine.length ? (
            <p className="mt-4 text-sm text-muted">{t("shop.purchasesEmpty")}</p>
          ) : (
            <ul className="mt-4 grid gap-2">
              {mine.map((order) => (
                <PurchaseRow
                  key={order.order_no}
                  amount={usd(order.amount_cents)}
                  codes={order.codes ?? []}
                  paid={order.status === "paid"}
                  slug={order.items?.map((item) => item.product_slug).join(" + ") || order.product_slug}
                  time={order.paid_at || order.created_at}
                  title={order.order_no}
                  onReceipt={order.status === "paid" ? () => openOrderReceipt(order) : undefined}
                />
              ))}
            </ul>
          )
        ) : !localPurchases.length ? (
          <p className="mt-4 text-sm text-muted">{t("shop.purchasesEmpty")}</p>
        ) : (
          <ul className="mt-4 grid gap-2">
            {localPurchases.map((item) => (
              <PurchaseRow
                key={item.orderNo}
                amount={usd(item.amountCents)}
                codes={item.codes}
                paid={item.status === "paid"}
                slug={item.productSlug}
                time={item.paidAt}
                title={item.orderNo}
                onReceipt={item.status === "paid" ? () => openPurchaseReceipt(item) : undefined}
              />
            ))}
          </ul>
        )}
      </Surface>

      {receipt ? (
        <OrderReceiptModal
          data={receipt}
          open
          onClose={() => setReceipt(null)}
          onFinalized={(next) => {
            setReceipt(next);
            setMine((list) =>
              list.map((order) =>
                order.order_no === next.receiptNo
                  ? {
                      ...order,
                      bill_to_name: next.billToName,
                      bill_to_email: next.billToEmail,
                      receipt_downloaded_at: new Date().toISOString(),
                    }
                  : order,
              ),
            );
            setLookedUp((order) =>
              order && order.order_no === next.receiptNo
                ? {
                    ...order,
                    bill_to_name: next.billToName,
                    bill_to_email: next.billToEmail,
                    receipt_downloaded_at: new Date().toISOString(),
                  }
                : order,
            );
          }}
        />
      ) : null}
    </section>
  );
}

function PurchaseRow({
  title,
  slug,
  amount,
  time,
  paid,
  codes,
  onReceipt,
}: {
  title: string;
  slug: string;
  amount: string;
  time: string;
  paid: boolean;
  codes: string[];
  onReceipt?: () => void;
}) {
  const { t } = useI18n();
  return (
    <li className="flex flex-col gap-2 rounded-2xl border border-border/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="truncate font-mono text-sm">{title}</p>
        <p className="mt-1 text-xs text-muted">
          {slug} · {time}
        </p>
        {paid && codes.length > 0 && <p className="mt-2 break-all font-mono text-sm">{codes.join("  ")}</p>}
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 sm:justify-end sm:gap-3">
        <div className="sm:text-right">
          <p className="font-medium">{amount}</p>
          <p className="mt-1 text-xs text-muted">{paid ? t("shop.status.paid") : t("shop.status.pending")}</p>
        </div>
        {onReceipt ? (
          <Button size="sm" variant="secondary" onPress={onReceipt}>
            <Receipt size={16} weight="bold" />
            {t("receipt.view")}
          </Button>
        ) : null}
        {paid && codes[0] && (
          <Link className="button button--ghost text-sm" to="/redeem">
            {t("shop.goRedeem")}
          </Link>
        )}
      </div>
    </li>
  );
}
