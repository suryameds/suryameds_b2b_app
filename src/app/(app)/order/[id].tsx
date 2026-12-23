import Ionicons from "@expo/vector-icons/Ionicons";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";

import { ExportSheet } from "@/components/export-sheet";
import {
  ActionRow,
  ActionTile,
  AppText,
  Badge,
  Button,
  BusyOverlay,
  Card,
  EmptyState,
  ErrorState,
  Field,
  Fields,
  LoadingState,
  Notice,
  Row,
  Screen,
  StatusBadge,
  TotalRow,
} from "@/components/ui";
import { useLayout } from "@/hooks/use-layout";
import { api } from "@/lib/api";
import { orderExport } from "@/lib/export";
import { shareDocument } from "@/lib/files";
import {
  addressLine,
  formatDate,
  formatDateTime,
  formatMoney,
  orderItemName,
  lineIncludesGst,
} from "@/lib/format";
import { toast } from "@/lib/toast";
import type { DocPayload, OrderDetail as Detail } from "@/lib/types";
import { colors, space } from "@/theme";

/** A section that folds away on phones, like the website's collapsible cards. */
function Section({
  title,
  children,
  defaultOpen = true,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const { isWide } = useLayout();
  const [open, setOpen] = useState(defaultOpen);
  const shown = open || isWide;
  return (
    <Card style={{ gap: space.md }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: shown }}
        onPress={() => setOpen((v) => !v)}
        style={{ flexDirection: "row", alignItems: "center" }}
      >
        <AppText weight="bold" style={{ flex: 1 }}>
          {title}
        </AppText>
        {!isWide && (
          <Ionicons
            name={shown ? "chevron-up" : "chevron-down"}
            size={18}
            color={colors.textMuted}
          />
        )}
      </Pressable>
      {shown && children}
    </Card>
  );
}

export default function OrderDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const [refresh, setRefresh] = useState(false);
  const [docBusy, setDocBusy] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const q = useQuery({
    queryKey: ["commerce", "order-detail", id, refresh],
    queryFn: () => api<Detail>("orders/detail", { orderId: id, refresh }),
    placeholderData: keepPreviousData,
  });

  const reorder = useMutation({
    mutationFn: () =>
      api<{ addedCount: number; excludedItems: unknown[] }>("orders/reorder", {
        orderId: id,
      }),
    onSuccess: async (res) => {
      await qc.invalidateQueries({ queryKey: ["commerce", "cart"] });
      if (res.addedCount === 0)
        return toast(
          "No items from this order are currently available to reorder.",
          "danger",
        );
      toast(
        res.excludedItems.length
          ? `${res.addedCount} items added to cart (${res.excludedItems.length} unavailable excluded).`
          : `${res.addedCount} items added to cart with current pricing.`,
      );
      router.push("/cart");
    },
    onError: (e) =>
      toast(e instanceof Error ? e.message : "Could not reorder.", "danger"),
  });

  const download = async (
    path: "invoices/pdf" | "delivery-proof/pdf",
    body: Record<string, string>,
    missing: string,
  ) => {
    setDocBusy(
      path === "invoices/pdf"
        ? "Getting the invoice PDF…"
        : "Getting the proof of delivery…",
    );
    try {
      const doc = await api<DocPayload>(path, body);
      if (!doc) return toast(missing, "danger");
      await shareDocument(doc);
    } catch (e) {
      toast(
        e instanceof Error ? e.message : "Could not download the document.",
        "danger",
      );
    } finally {
      setDocBusy(null);
    }
  };

  if (q.isLoading)
    return (
      <Screen title="Order" back>
        <LoadingState label="Loading order…" variant="detail" count={3} />
      </Screen>
    );
  if (q.isError)
    return (
      <Screen title="Order" back>
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      </Screen>
    );
  if (!q.data)
    return (
      <Screen title="Order" back>
        <EmptyState
          title="Order not found"
          text="This order does not exist or belongs to another organization."
          action={
            <Button
              title="Back to my orders"
              onPress={() => router.replace("/orders")}
            />
          }
        />
      </Screen>
    );

  const { order, items, events, invoices, dispatches, syncUnavailable } =
    q.data;
  const ship = order.shipping_address_snapshot;
  const bill = order.billing_address_snapshot;
  const hasDelivered =
    dispatches.some(
      (d) =>
        d.delivery_status === "DELIVERED" ||
        d.delivery_status === "PARTIALLY_DELIVERED",
    ) ||
    order.delivery_status === "DELIVERED" ||
    order.delivery_status === "PARTIALLY_DELIVERED" ||
    order.customer_status === "DELIVERED" ||
    order.customer_status === "PARTIALLY_DELIVERED";

  return (
    <Screen
      title={order.b2b_order_number}
      back
      onRefresh={() => {
        setRefresh(true);
        q.refetch();
      }}
      refreshing={q.isRefetching}
      busy={q.isFetching}
    >
      <BusyOverlay
        visible={!!docBusy || reorder.isPending}
        label={docBusy ?? "Adding the products to your cart…"}
      />
      <AppText size="sm" tone="muted">
        Placed {formatDateTime(order.created_at)}
        {order.erp_order_number ? ` · Sales order ${order.erp_order_number}` : ""}
      </AppText>
      <ExportSheet
        visible={exportOpen}
        onClose={() => setExportOpen(false)}
        title={`Download ${order.b2b_order_number}`}
        getDoc={() => (q.data ? orderExport(q.data) : null)}
      />
      <ActionRow>
        <ActionTile
          icon="download-outline"
          label="Download"
          primary
          onPress={() => setExportOpen(true)}
        />
        <ActionTile
          icon="receipt-outline"
          label="GST invoice"
          onPress={() =>
            router.push({
              pathname: "/invoice/[orderId]",
              params: { orderId: order.id },
            })
          }
        />
        <ActionTile
          icon="repeat-outline"
          label="Reorder"
          loading={reorder.isPending}
          onPress={() => reorder.mutate()}
        />
        <ActionTile
          icon="refresh-outline"
          label="Refresh"
          loading={q.isFetching}
          onPress={() => {
            setRefresh(true);
            q.refetch();
          }}
        />
        {hasDelivered && (
          <ActionTile
            icon="return-down-back-outline"
            label="Return"
            onPress={() =>
              router.push({
                pathname: "/return-new",
                params: { orderId: order.id },
              })
            }
          />
        )}
      </ActionRow>
      {order.is_mock && (
        <Notice tone="warning">This is a test order, not a real one.</Notice>
      )}
      {syncUnavailable && (
        <Notice tone="warning">
          Status temporarily unavailable.{" "}
          {order.last_synced_at
            ? `Last updated at ${formatDateTime(order.last_synced_at)}.`
            : "Showing last recorded order state."}
        </Notice>
      )}
      {order.delivery_status === "FAILED_DELIVERY" && (
        <Notice tone="danger">
          Delivery attempt unsuccessful. Please contact support or wait for
          updated carrier delivery status.
        </Notice>
      )}

      <Section title="Summary">
        <Fields>
          <Field label="B2B order number" value={order.b2b_order_number} mono />
          <Field label="Sales order number" value={order.erp_order_number} mono />
          <Field label="Customer PO" value={order.customer_po_number} mono />
          <Field label="Payment terms" value={order.payment_terms} />
          <Field
            label="Order status"
            value={<StatusBadge status={order.customer_status} />}
          />
          <Field
            label="Credit status"
            value={
              order.erp_credit_status ? (
                <StatusBadge status={order.erp_credit_status} />
              ) : (
                "—"
              )
            }
          />
          <Field
            label="Order total"
            value={formatMoney(Number(order.order_total), order.currency)}
          />
          <Field
            label="Last updated"
            value={formatDateTime(order.last_synced_at ?? order.updated_at)}
          />
        </Fields>
      </Section>

      <Section title={`Products (${items.length})`}>
        {items.map((it) => (
          <View
            key={it.id}
            style={{
              flexDirection: "row",
              gap: space.md,
              paddingVertical: space.sm,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <AppText weight="medium">{orderItemName(it)}</AppText>
              <AppText size="xs" tone="muted">
                {it.sku} · {it.pack_size ?? "—"} · Ordered {it.quantity}
              </AppText>
              {(it.confirmed_qty != null ||
                it.dispatched_qty != null ||
                it.delivered_qty != null) && (
                <AppText size="xs" tone="muted">
                  Confirmed: {it.confirmed_qty ?? it.quantity} · Dispatched:{" "}
                  {it.dispatched_qty ?? 0} · Delivered: {it.delivered_qty ?? 0}
                  {(it.returned_qty ?? 0) > 0
                    ? ` · Returned: ${it.returned_qty}`
                    : ""}
                </AppText>
              )}
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <AppText weight="medium">
                {formatMoney(Number(it.line_total), order.currency)}
              </AppText>
              <AppText size="xs" tone="muted">
                {formatMoney(Number(it.unit_price), order.currency)} ×{" "}
                {it.quantity}{" "}
                {lineIncludesGst(Number(it.unit_price), it.quantity, Number(it.line_total))
                  ? `· incl. ${it.gst_rate}% GST`
                  : `(+${it.gst_rate}% GST)`}
              </AppText>
            </View>
          </View>
        ))}
        <TotalRow
          label="Taxable value"
          value={formatMoney(Number(order.subtotal), order.currency)}
        />
        <TotalRow
          label="GST"
          value={formatMoney(Number(order.tax_total), order.currency)}
        />
        <TotalRow
          label="Total (incl. GST)"
          value={formatMoney(Number(order.order_total), order.currency)}
          strong
        />
      </Section>

      <Section title={`Dispatches & delivery (${dispatches.length})`}>
        {dispatches.length === 0 ? (
          <AppText size="sm" tone="muted">
            No dispatches yet.
          </AppText>
        ) : (
          dispatches.map((d) => (
            <View
              key={d.id}
              style={{
                gap: space.sm,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 8,
                padding: space.md,
              }}
            >
              <Row>
                <Ionicons name="car-outline" size={16} color={colors.primary} />
                <AppText weight="medium" style={{ flex: 1 }}>
                  {d.dispatch_number}
                </AppText>
                <StatusBadge status={d.delivery_status} />
                {d.pod_reference && (
                  <Button
                    small
                    variant="outline"
                    title="POD"
                    onPress={() =>
                      download(
                        "delivery-proof/pdf",
                        { dispatchId: d.id },
                        "Proof of delivery is not available yet.",
                      )
                    }
                  />
                )}
              </Row>
              <Fields>
                <Field
                  label="Dispatch date"
                  value={
                    d.dispatch_date ? formatDateTime(d.dispatch_date) : null
                  }
                />
                <Field label="Transporter" value={d.transporter} />
                <Field label="LR / Docket" value={d.lr_docket_number} mono />
                <Field
                  label="Mode / Vehicle"
                  value={
                    [d.transport_mode, d.vehicle_number]
                      .filter(Boolean)
                      .join(" · ") || null
                  }
                />
                <Field
                  label="Packages"
                  value={
                    d.package_count != null ? String(d.package_count) : null
                  }
                />
                <Field
                  label="Delivered date"
                  value={
                    d.delivery_date ? formatDateTime(d.delivery_date) : null
                  }
                />
                {d.receiver_name ? (
                  <Field label="Receiver" value={d.receiver_name} />
                ) : null}
                {d.delivery_reference ? (
                  <Field
                    label="Delivery ref"
                    value={d.delivery_reference}
                    mono
                  />
                ) : null}
                {d.delivery_remarks ? (
                  <Field label="Remarks" value={d.delivery_remarks} />
                ) : null}
              </Fields>
              {d.items.map((it) => (
                <AppText key={it.erpProductId} size="xs" tone="muted">
                  {it.name} ({it.sku}): Dispatched {it.dispatchedQty} ·
                  Delivered {it.deliveredQty}
                </AppText>
              ))}
            </View>
          ))
        )}
      </Section>

      <Section title={`Invoices (${invoices.length})`}>
        {invoices.length === 0 ? (
          <View style={{ gap: space.sm }}>
            <AppText size="sm" tone="muted">
              The tax invoice is not ready yet. You can view a proforma
              invoice for now.
            </AppText>
            <Button
              small
              variant="outline"
              title="View GST invoice"
              onPress={() =>
                router.push({
                  pathname: "/invoice/[orderId]",
                  params: { orderId: order.id },
                })
              }
            />
          </View>
        ) : (
          invoices.map((inv) => (
            <View
              key={inv.id}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: space.sm,
                flexWrap: "wrap",
                paddingVertical: space.xs,
              }}
            >
              <View style={{ flex: 1, minWidth: 160 }}>
                <AppText weight="medium">{inv.invoice_number}</AppText>
                <AppText size="xs" tone="muted">
                  {formatDate(inv.invoice_date)} · Total{" "}
                  {formatMoney(Number(inv.invoice_total), inv.currency)}
                </AppText>
              </View>
              <StatusBadge status={inv.status} />
              <Button
                small
                variant="outline"
                title="Download PDF"
                onPress={() =>
                  download(
                    "invoices/pdf",
                    { invoiceId: inv.id },
                    "Invoice document is not available yet.",
                  )
                }
              />
            </View>
          ))
        )}
      </Section>

      <Section title="Tracking timeline">
        {events.length === 0 ? (
          <AppText size="sm" tone="muted">
            No tracking events yet.
          </AppText>
        ) : (
          events.map((ev) => (
            <View key={ev.id} style={{ flexDirection: "row", gap: space.sm }}>
              <Ionicons
                name="checkmark-circle"
                size={18}
                color={colors.primary}
              />
              <View style={{ flex: 1 }}>
                <AppText size="sm" weight="medium">
                  {ev.title}
                </AppText>
                <AppText size="xs" tone="muted">
                  {formatDateTime(ev.event_timestamp)}
                </AppText>
              </View>
            </View>
          ))
        )}
      </Section>

      <Section title="Order addresses (snapshot)" defaultOpen={false}>
        <View style={{ gap: space.xs }}>
          <Badge label="Shipping" tone="info" />
          <AppText weight="medium">{ship?.label || ship?.city}</AppText>
          <AppText size="sm" tone="muted">
            {addressLine(ship)}
          </AppText>
        </View>
        <View style={{ gap: space.xs }}>
          <Badge label="Billing" />
          <AppText weight="medium">{bill?.label || bill?.city}</AppText>
          <AppText size="sm" tone="muted">
            {addressLine(bill)}
          </AppText>
        </View>
        {!!order.order_notes && (
          <AppText size="sm" tone="muted">
            Notes: {order.order_notes}
          </AppText>
        )}
      </Section>
    </Screen>
  );
}
