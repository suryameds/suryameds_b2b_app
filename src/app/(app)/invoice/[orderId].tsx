import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { ExportSheet } from "@/components/export-sheet";
import {
  AppText,
  Badge,
  Button,
  Card,
  ErrorState,
  Field,
  Fields,
  LoadingState,
  Notice,
  Screen,
  SectionTitle,
  StatusBadge,
  TotalRow,
} from "@/components/ui";
import { api } from "@/lib/api";
import { invoiceExport } from "@/lib/export";
import { addressLine, formatMoney } from "@/lib/format";
import {
  fmt2,
  fmtShortDate,
  gstSplit,
  numToWordsIndian,
  taxSummary,
} from "@/lib/gst-invoice";
import type { GstInvoice } from "@/lib/types";
import { colors, space } from "@/theme";

export default function GstInvoiceScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const [exportOpen, setExportOpen] = useState(false);
  const q = useQuery({
    queryKey: ["commerce", "gst-invoice", orderId],
    queryFn: () => api<GstInvoice>("invoices/gst", { orderId }),
  });

  if (q.isLoading)
    return (
      <Screen title="Invoice" back>
        <LoadingState label="Loading invoice…" variant="detail" count={3} />
      </Screen>
    );
  if (q.isError || !q.data)
    return (
      <Screen title="Invoice" back>
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      </Screen>
    );

  const inv = q.data;
  const g = gstSplit(inv.isInterstate);

  return (
    <Screen
      title={inv.invoiceNumber}
      back
      onRefresh={() => q.refetch()}
      refreshing={q.isRefetching}
      busy={q.isFetching && !q.isLoading}
    >
      <ExportSheet
        visible={exportOpen}
        onClose={() => setExportOpen(false)}
        title={`Download ${inv.invoiceNumber}`}
        getDoc={() => invoiceExport(inv)}
      />
      <Card style={{ gap: space.md }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: space.sm,
            flexWrap: "wrap",
          }}
        >
          <AppText size="lg" weight="bold" style={{ flex: 1 }}>
            {inv.isTaxInvoice ? "GST invoice" : "Proforma — not a tax invoice"}
          </AppText>
          <StatusBadge status={inv.status} />
        </View>
        <Button title="Download / export" onPress={() => setExportOpen(true)} />
        <AppText size="xs" tone="muted">
          PDF, print, Word, Excel or CSV.
        </AppText>
        {!inv.isTaxInvoice && (
          <Notice>
            This is a proforma. The tax invoice appears here once our team
            issues it.
          </Notice>
        )}
      </Card>

      <Card style={{ gap: space.md }}>
        <Fields>
          <Field label="Invoice no" value={inv.invoiceNumber} mono />
          <Field label="Invoice date" value={fmtShortDate(inv.invoiceDate)} />
          <Field label="Due date" value={fmtShortDate(inv.dueDate)} />
          <Field label="Order no" value={inv.orderNumber} mono />
          <Field label="PO no" value={inv.poNumber} mono />
          <Field label="Terms" value={inv.paymentTerms} />
        </Fields>
      </Card>

      <Card style={{ gap: space.xs }}>
        <SectionTitle>Billed to</SectionTitle>
        <AppText weight="bold">M/s {inv.buyer.name}</AppText>
        <AppText size="sm" tone="muted">
          {addressLine(inv.buyer.address as never)}
        </AppText>
        <AppText size="sm" tone="muted">
          GSTIN: {inv.buyer.gstin || "—"} · D.L. No.: {inv.buyer.dlNo || "—"}
        </AppText>
        {!!inv.buyer.phone && (
          <AppText size="sm" tone="muted">
            Phone: {inv.buyer.phone}
          </AppText>
        )}
      </Card>

      <Card style={{ gap: 0, padding: 0 }}>
        <View style={{ padding: space.md }}>
          <SectionTitle>Items ({inv.items.length})</SectionTitle>
        </View>
        {inv.items.map((it) => {
          const lineTax = it.taxAmount || (it.taxable * it.gstRate) / 100;
          return (
            <View
              key={it.id}
              style={{
                padding: space.md,
                gap: 2,
                borderTopWidth: 1,
                borderTopColor: colors.border,
              }}
            >
              <View style={{ flexDirection: "row", gap: space.md }}>
                <AppText weight="medium" style={{ flex: 1 }}>
                  {it.name}
                </AppText>
                <AppText weight="bold">{fmt2(it.lineTotal)}</AppText>
              </View>
              <AppText size="xs" tone="muted">
                {[
                  it.manufacturer,
                  it.packSize,
                  `HSN ${it.hsn}`,
                  it.batchNo ? `Batch ${it.batchNo}` : null,
                  it.expiryDate
                    ? `Exp ${String(it.expiryDate).slice(0, 7)}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </AppText>
              <AppText size="xs" tone="muted">
                Qty {it.qty}
                {it.scheme ? ` ${it.scheme}` : ""} · Rate {fmt2(it.rate)}
                {it.mrp != null ? ` · MRP ${fmt2(it.mrp)}` : ""}
                {it.discountPct
                  ? ` · Disc ${fmt2(it.discountPct)}%`
                  : ""} · {g.first} {fmt2(it.gstRate * g.a)}% (
                {fmt2(lineTax * g.a)})
                {g.b
                  ? ` · ${g.second} ${fmt2(it.gstRate * g.b)}% (${fmt2(lineTax * g.b)})`
                  : ""}
              </AppText>
            </View>
          );
        })}
      </Card>

      <Card style={{ gap: space.sm }}>
        <SectionTitle>GST summary</SectionTitle>
        {taxSummary(inv)
          .filter(([rate, r]) => !(rate === 0 && r.sub === 0))
          .map(([rate, r]) => (
            <TotalRow
              key={rate}
              label={`GST ${rate}% on ${fmt2(r.sub)}`}
              value={fmt2(r.total)}
            />
          ))}
        <View style={{ height: 1, backgroundColor: colors.border }} />
        <TotalRow
          label="Sub total"
          value={formatMoney(inv.subtotal, inv.currency)}
        />
        <TotalRow
          label={`${g.first} payable`}
          value={formatMoney(inv.taxTotal * g.a, inv.currency)}
        />
        {g.b > 0 && (
          <TotalRow
            label={`${g.second} payable`}
            value={formatMoney(inv.taxTotal * g.b, inv.currency)}
          />
        )}
        <TotalRow
          label="Grand total"
          value={formatMoney(inv.orderTotal, inv.currency)}
          strong
        />
        <AppText size="xs" tone="muted">
          Rs. {numToWordsIndian(inv.orderTotal)} only
        </AppText>
      </Card>

      {inv.outstandingBills?.length > 0 && (
        <Card style={{ gap: space.sm }}>
          <SectionTitle>Outstanding / unpaid bills</SectionTitle>
          {inv.outstandingBills.map((b) => (
            <View
              key={b.billNo}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: space.sm,
              }}
            >
              <View style={{ flex: 1 }}>
                <AppText size="sm" weight="medium">
                  {b.billNo}
                </AppText>
                <AppText size="xs" tone="muted">
                  {fmtShortDate(b.date)} · {formatMoney(b.amount, inv.currency)}
                </AppText>
              </View>
              <Badge
                label={`${b.overdueDays} days`}
                tone={
                  b.overdueDays >= 100
                    ? "danger"
                    : b.overdueDays >= 30
                      ? "warning"
                      : "neutral"
                }
              />
            </View>
          ))}
        </Card>
      )}
    </Screen>
  );
}
